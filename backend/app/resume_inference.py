"""The opt-in Bedrock path for résumé drafts, separate from chat and site agents."""
import asyncio
import json
import logging
import time
from contextlib import closing

import httpx

from .config import settings
from . import bedrock
from .openrouter import _output_budget, complete_chat, custom_model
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


def _invoke_claude(model_id, region, messages):
    from botocore.config import Config
    import boto3

    payload = bedrock.request(model_id, messages, 0, 6000)
    payload["inferenceConfig"].pop("temperature")
    with closing(boto3.client("bedrock-runtime", region_name=region,
                              config=Config(connect_timeout=3, read_timeout=35,
                                            retries={"total_max_attempts": 1}))) as client:
        result = client.converse(**payload)
    if result.get("stopReason") != "end_turn":
        raise ValueError("Incomplete Claude response")
    text = "".join(block.get("text", "") for block in result["output"]["message"]["content"])
    usage = result.get("usage", {})
    return text, usage.get("inputTokens", 0), usage.get("outputTokens", 0)


async def complete_resume(messages: list[dict], *, temperature: float, prefer_ergo: bool = True, require: bool = True) -> str:
    _output_budget(messages, 4000)  # Apply the existing global input limit before either provider.
    model_id = settings.resume_bedrock_model_id.strip()
    if model_id and prefer_ergo and not custom_model.get():
        start = time.monotonic()
        claude = "anthropic.claude" in model_id
        invoke = _invoke_claude if claude else _invoke_ergo
        for attempt in range(2 if not claude else 1):
            try:
                async with asyncio.timeout(40 if claude else _ERGO_TIMEOUT):
                    raw, prompt_tokens, output_tokens = await asyncio.to_thread(
                        invoke, model_id, settings.aws_region, messages,
                    )
                draft = parse_json(raw)
                if require and not (isinstance(draft.get("summary"), str) and draft["summary"].strip()) and not any(
                        isinstance(draft.get(field), list) and draft[field]
                           for field in ("education", "skills", "experience", "projects")):
                    raise ValueError("Missing resume fields")
                logger.info(
                    "Resume model answered provider=bedrock model=%s input_tokens=%d output_tokens=%d duration_ms=%d",
                    model_id, prompt_tokens, output_tokens, int((time.monotonic() - start) * 1000),
                )
                return raw
            except (json.JSONDecodeError, ValueError) as exc:
                # Ergo can occasionally return a truncated or malformed envelope.
                # Retry just that response once before using the configured fallback.
                if attempt == 0 and not claude:
                    logger.warning("Resume Bedrock malformed response; retrying once")
                    continue
                logger.warning("Resume Bedrock failure model=%s error_type=%s code=unknown",
                               model_id, type(exc).__name__)
                break
            except Exception as exc:
                # Do not log résumé text, prompts, model output, or AWS request details.
                response = getattr(exc, "response", None)
                code = response.get("Error", {}).get("Code", "unknown") if isinstance(response, dict) else "unknown"
                logger.warning("Resume Bedrock failure model=%s error_type=%s code=%s",
                               model_id, type(exc).__name__, code)
                break

    try:
        return await complete_chat(messages, temperature=temperature, max_tokens=4000)
    except httpx.HTTPStatusError as exc:
        # OpenRouter marks keys cooling after 5xx responses. Retry once after the
        # short server-error cooldown; this keeps transient 502s from aborting the
        # summary and draft flow while still bounding extra provider work.
        if exc.response.status_code < 500:
            raise
        await asyncio.sleep(2.1)
        return await complete_chat(messages, temperature=temperature, max_tokens=4000)
