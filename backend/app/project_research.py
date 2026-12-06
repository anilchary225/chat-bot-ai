"""Public project references for a candidate to review alongside their own notes."""

import asyncio
import json
import re
from urllib.parse import urlsplit

import httpx

from .resume import STOP, WORK_ACTION, _skill_groups, clean_live_url
from .search import SearchError, web_search

_GITHUB_PATH = re.compile(r"/([A-Za-z0-9-]+)/([A-Za-z0-9_.-]+)/?")
_MAX_README_BYTES = 64_000


def public_project_url(value: str) -> str:
    safe = clean_live_url(value)
    return urlsplit(safe)._replace(query="", fragment="").geturl() if safe else ""


async def _repository_reference(url: str, name: str) -> dict | None:
    parsed = urlsplit(url)
    path = _GITHUB_PATH.fullmatch(parsed.path)
    if parsed.hostname != "github.com" or not path:
        return None
    owner, repo = path.groups()
    repo = repo.removesuffix(".git")
    if repo in {"", ".", ".."}:
        return None
    endpoint = f"https://api.github.com/repos/{owner}/{repo}/readme"
    data = bytearray()
    async with httpx.AsyncClient(timeout=5, follow_redirects=False) as client:
        async with client.stream("GET", endpoint, headers={"Accept": "application/vnd.github.raw+json"}) as response:
            response.raise_for_status()
            async for chunk in response.aiter_bytes(chunk_size=4096):
                data.extend(chunk[:_MAX_README_BYTES - len(data)])
                if len(data) >= _MAX_README_BYTES:
                    break
    excerpt = []
    in_code = False
    for line in data.decode("utf-8", errors="ignore").splitlines():
        line = line.strip()
        if line.startswith(("```", "~~~")):
            in_code = not in_code
            continue
        if in_code or not line or line.startswith(("#", "!", "<", "[")):
            continue
        line = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", line).strip("- *`")
        if 24 <= len(line) <= 650:
            excerpt.append(line)
    if excerpt:
        excerpt.sort(key=lambda line: (
            bool(_skill_groups(line, explicit=False)), bool(WORK_ACTION.search(line))
        ), reverse=True)
        return {"title": f"{name or repo} · GitHub README",
                "url": f"https://github.com/{owner}/{repo}#readme",
                "snippet": "\n".join(excerpt[:3])[:1400]}
    return None


async def _exa_search(query: str, name: str) -> list[dict]:
    """Search the public Exa index when the primary engine misses a project."""
    request = {
        "jsonrpc": "2.0", "id": 1, "method": "tools/call",
        "params": {"name": "web_search_exa", "arguments": {
            "query": query, "numResults": 8, "type": "auto", "contextMaxCharacters": 6500,
        }},
    }
    async with httpx.AsyncClient(timeout=8) as client:
        response = await client.post(
            "https://mcp.exa.ai/mcp?tools=web_search_exa", json=request,
            headers={"Accept": "application/json, text/event-stream"},
        )
        response.raise_for_status()
    if "text/event-stream" in response.headers.get("content-type", ""):
        events = [json.loads(line[6:]) for line in response.text.splitlines() if line.startswith("data: {")]
        data = next((event for event in events if event.get("id") == 1), {})
    else:
        data = response.json()
    result = data.get("result", {})
    if data.get("error") or result.get("isError"):
        raise SearchError("Additional project search failed.")
    matches = []
    for content in result.get("content", []):
        for passage in re.split(r"(?m)^Title: ", content.get("text", ""))[1:]:
            header, _, excerpt = passage.partition("Highlights:\n")
            title = header.splitlines()[0]
            link = re.search(r"(?m)^URL: (.+)$", header)
            if not link or not excerpt:
                continue
            candidate = excerpt.strip().removesuffix("---").strip()
            parts = [" ".join(line.strip("# *-").split()) for line in candidate.splitlines() if line.strip()]
            # Prefer the lines around the project name on pages that list several projects.
            found = next((i for i, line in enumerate(parts) if name and name.casefold() in line.casefold()), None)
            if found is not None:
                parts = parts[found:found + 2]
                offset = parts[0].casefold().find(name.casefold())
                parts[0] = parts[0][max(0, offset - 120):]
            matches.append({"title": title, "url": link[1], "snippet": " ".join(parts)[:700]})
    return matches


async def project_references(name: str, public_url: str, *, hint: str = "") -> list[dict]:
    """Use only the project identifier in lookup requests. Results are unconfirmed context."""
    url = public_project_url(public_url)
    name = " ".join(name.split()).replace('"', "")
    hint = " ".join(hint.split()).replace('"', "")
    if not name and not url:
        return []
    if url:
        try:
            async with asyncio.timeout(6):
                reference = await _repository_reference(url, name)
            if reference:
                return [reference]
        except (httpx.HTTPError, TimeoutError):
            pass

    # Resume titles often append a purpose that the public source omits.
    short_name = re.split(r"\s+to\s+", name, maxsplit=1, flags=re.I)[0]
    search_name = short_name if len(short_name.split()) > 1 else name
    purpose = name[len(search_name):].strip()
    context_words = list(dict.fromkeys(
        word for word in re.findall(r"[a-z0-9]+", purpose.casefold())
        if len(word) >= 4 and word not in STOP and word not in {"enhance", "improve", "through", "using"}
    ))
    quoted_name = f'"{search_name}"' if search_name else ""
    if url:
        queries = [" ".join(filter(None, (quoted_name, url))), url]
    elif context_words:
        queries = [
            f"{quoted_name} {' '.join(context_words[-3:])}",
            f"{quoted_name} {' '.join(context_words[:3])}",
            quoted_name,
        ]
    else:
        queries = [quoted_name]

    async def search(query: str) -> list[dict] | None:
        try:
            async with asyncio.timeout(12):
                return await web_search(query, limit=8)
        except (SearchError, TimeoutError):
            return None

    key = re.sub(r"[^\w]+", " ", search_name).strip()
    matches = {}

    def add(item):
        candidate = public_project_url(item["url"])
        if not candidate or not item["snippet"]:
            return
        if url:
            if candidate.rstrip("/") != url.rstrip("/") and not candidate.startswith(url.rstrip("/") + "/"):
                return
            relevance = 0
        else:
            listing = re.sub(r"[^\w]+", " ", f'{item["title"]} {item["snippet"]}').strip()
            if not key or not re.search(rf"(?<!\w){re.escape(key)}(?!\w)", listing, re.I):
                return
            words = set(listing.casefold().split())
            relevance = len(words.intersection(context_words))
            if context_words and not relevance:
                return
        previous = matches.get(candidate)
        if previous is None or (relevance, len(item["snippet"])) > (previous[0], len(previous[1]["snippet"])):
            matches[candidate] = (relevance, {**item, "url": candidate})

    async def alternate_search() -> list[dict] | None:
        query = " ".join(filter(None, (hint, search_name,
                                       "publication" if hint else url or " ".join(context_words[-3:]))))
        try:
            async with asyncio.timeout(9):
                return await _exa_search(query, search_name)
        except (httpx.HTTPError, SearchError, TimeoutError, ValueError):
            return None

    batches = []
    if hint and not url:
        hinted_batch = await alternate_search()
        batches.append(hinted_batch)
        for item in hinted_batch or []:
            add(item)
    if not matches:
        primary_batches = await asyncio.gather(*(search(query) for query in dict.fromkeys(queries)))
        batches.extend(primary_batches)
        for batch in primary_batches:
            for item in batch or []:
                add(item)
    if not matches and not (hint and not url):
        alternative = await alternate_search()
        batches.append(alternative)
        for item in alternative or []:
            add(item)
    if all(batch is None for batch in batches):
        raise SearchError("Project search is temporarily unavailable.")
    return [reference for _, reference in sorted(matches.values(), key=lambda pair: -pair[0])[:3]]
