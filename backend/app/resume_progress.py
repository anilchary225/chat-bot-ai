"""One AI call per resume section, with a real event when each step finishes."""
import asyncio
import json
from contextvars import ContextVar

listener: ContextVar = ContextVar("resume_progress", default=None)
PARTS = {"summary": ("summary",), "experience": ("experience",), "projects": ("projects",),
         "skills": ("name", "headline", "contact", "education", "skills", "certifications", "activities", "personal")}


def step(name: str, status: str = "done") -> None:
    if queue := listener.get():
        queue.put_nowait({"step": name, "status": status})


async def draft_by_section(complete, messages: list[dict], *, max_concurrent=4) -> str:
    semaphore = asyncio.Semaphore(max_concurrent)

    async def one(name, keys):
        step(name, "running")
        ask = {"role": "user", "content": f"For this reply return ONLY a JSON object with these keys: {', '.join(keys)}."}
        try:
            for attempt in (0, 1):  # retry only the section that failed
                try:
                    raw = await complete([*messages, ask], temperature=0.3, require=False)
                    data = json.loads(raw[raw.index("{"):raw.rindex("}") + 1])
                    break
                except ValueError:
                    if attempt:
                        raise
        except Exception:
            step(name, "failed")
            raise
        step(name)
        return {key: data[key] for key in keys if key in data}

    async def bounded(name, keys):
        async with semaphore:
            return await one(name, keys)

    tasks = [asyncio.create_task(bounded(*item)) for item in PARTS.items()]
    merged = {}
    try:
        for part in await asyncio.gather(*tasks):
            merged.update(part)
    finally:
        for task in tasks:
            if not task.done():
                task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
    return json.dumps(merged)
