"""The opt-in Bedrock path for résumé drafts, separate from chat and site agents."""
import asyncio
import json
import logging
import time
from contextlib import closing

from .config import settings
from .openrouter import _output_budget, complete_chat
from .resume import parse_json

logger = logging.getLogger("uvicorn.error.zenoxi.resume")
_ERGO_MAX_TOKENS = 8192
_ERGO_TIMEOUT = 27


def _invoke_ergo(model_id: str, region: str | None, messages: list[dict]) -> tuple[str, int, int]:
    import boto3
    from botocore.config import Config

    # Ergo's Chat Completions shape counts reasoning in max_tokens and rejects temperature.
    # Use SDK role credentials, with no SDK-level retry of billable requests.
    body = json.dumps({"messages": messages, "max_tokens": _ERGO_MAX_TOKENS})
    with closing(boto3.client(
        "bedrock-runtime", region_name=region,
        config=Config(connect_timeout=3, read_timeout=23, retries={"total_max_attempts": 1}),
    )) as client:
        result = client.invoke_model(
            modelId=model_id, body=body, contentType="application/json", accept="application/json",
        )
        with closing(result["body"]) as stream:
            response = json.load(stream)
    choice = response["choices"][0]
    if choice.get("finish_reason") != "stop":
        raise ValueError("Ergo did not finish the draft")
    answer = choice["message"]["content"]
    if not isinstance(answer, str) or not answer.strip():
        raise ValueError("Ergo returned no draft")
    usage = response.get("usage") or {}
    return answer, int(usage.get("prompt_tokens", 0)), int(usage.get("completion_tokens", 0))


async def complete_resume(messages: list[dict], *, temperature: float, prefer_ergo: bool = True) -> str:
    _output_budget(messages, 4000)  # Apply the existing global input limit before either provider.
    model_id = settings.resume_bedrock_model_id.strip()
    if model_id and prefer_ergo:
        start = time.monotonic()
        try:
            async with asyncio.timeout(_ERGO_TIMEOUT):
                raw, prompt_tokens, output_tokens = await asyncio.to_thread(
                    _invoke_ergo, model_id, settings.aws_region, messages,
                )
            draft = parse_json(raw)
            if not any(isinstance(draft.get(field), list) and draft[field]
                       for field in ("education", "skills", "experience", "projects")):
                raise ValueError("Ergo returned no resume fields")
            logger.info(
                "Resume model answered provider=bedrock model=%s input_tokens=%d output_tokens=%d duration_ms=%d",
                model_id, prompt_tokens, output_tokens, int((time.monotonic() - start) * 1000),
            )
            return raw
        except Exception as exc:
            # Do not log résumé text, prompts, model output, or AWS request details.
            logger.warning("Resume Bedrock attempt failed; using default provider error_type=%s", type(exc).__name__)
    return await complete_chat(messages, temperature=temperature, max_tokens=4000)
