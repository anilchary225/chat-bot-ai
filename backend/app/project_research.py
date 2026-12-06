"""Public project references for a candidate to review alongside their own notes."""

import asyncio
import re
from urllib.parse import urlsplit

import httpx

from .resume import WORK_ACTION, _skill_groups, clean_live_url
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


async def project_references(name: str, public_url: str) -> list[dict]:
    """Use only the project identifier in lookup requests. Results are unconfirmed context."""
    url = public_project_url(public_url)
    name = " ".join(name.split()).replace('"', "")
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

    # Resume project titles often append a purpose after the name used in public sources.
    short_name = re.split(r"\s+to\s+", name, maxsplit=1, flags=re.I)[0]
    qualifier = name[len(short_name):].strip().split()
    qualifier = " ".join(qualifier[1:9]) if len(short_name.split()) > 1 else ""
    search_name = short_name if len(short_name.split()) > 1 else name
    try:
        async with asyncio.timeout(8):
            query = " ".join(part for part in (f'"{search_name}"' if search_name else "", url or qualifier) if part)
            results = await web_search(query, limit=5)
    except (SearchError, TimeoutError):
        return []
    references = []
    for item in results:
        candidate = public_project_url(item["url"])
        if not candidate:
            continue
        if url:
            if candidate.rstrip("/") != url.rstrip("/") and not candidate.startswith(url.rstrip("/") + "/"):
                continue
        else:
            listing = re.sub(r"[^\w]+", " ", f'{item["title"]} {item["snippet"]}').strip()
            key = re.sub(r"[^\w]+", " ", search_name).strip()
            if not key or not re.search(rf"(?<!\w){re.escape(key)}(?!\w)", listing, re.I):
                continue
        if item["snippet"]:
            references.append({**item, "url": candidate})
    return references[:3]
