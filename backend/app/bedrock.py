"""Bedrock Converse adapter for the app's text conversations."""

import asyncio
from contextlib import closing


def _client(region: str | None):
    import boto3
    from botocore.config import Config

    return boto3.client(
        "bedrock-runtime",
        region_name=region or None,
        config=Config(connect_timeout=3, read_timeout=15, retries={"total_max_attempts": 1}),
    )


def request(model_id: str, messages: list[dict], temperature: float, max_tokens: int) -> dict:
    system = []
    turns = []
    for message in messages:
        role = message["role"]
        content = {"text": message["content"]}
        if role == "system":
            system.append(content)
        else:
            turns.append({"role": role, "content": [content]})
    if turns and turns[0]["role"] == "assistant":
        turns.insert(0, {"role": "user", "content": [{"text": "Begin the conversation."}]})
    payload = {
        "modelId": model_id,
        "messages": turns,
        "inferenceConfig": {"temperature": temperature, "maxTokens": max_tokens},
    }
    if system:
        payload["system"] = system
    return payload


def complete(region: str | None, payload: dict) -> str:
    with closing(_client(region)) as client:
        result = client.converse(**payload)
    return "".join(block.get("text", "") for block in result["output"]["message"]["content"])


def _tokens(region: str | None, payload: dict):
    with closing(_client(region)) as client, closing(client.converse_stream(**payload)["stream"]) as events:
        finished = False
        for event in events:
            if any(key.endswith("Exception") for key in event):
                raise RuntimeError("Bedrock stream failed")
            if "messageStop" in event:
                finished = True
            text = event.get("contentBlockDelta", {}).get("delta", {}).get("text")
            if text:
                yield text
        if not finished:
            raise RuntimeError("Bedrock stream ended early")


async def stream(region: str | None, payload: dict):
    # Boto3 is synchronous. Keep socket reads off the event loop and allow
    # only one outstanding read, including when the browser disconnects.
    loop = asyncio.get_running_loop()
    tokens = _tokens(region, payload)
    pending = None
    try:
        while True:
            pending = loop.run_in_executor(None, next, tokens, None)
            token = await asyncio.shield(pending)
            if token is None:
                return
            yield token
    finally:
        if pending is not None and not pending.done():
            def close_after_read(future):
                future.exception()
                loop.run_in_executor(None, tokens.close)
            pending.add_done_callback(close_after_read)
        else:
            await loop.run_in_executor(None, tokens.close)
