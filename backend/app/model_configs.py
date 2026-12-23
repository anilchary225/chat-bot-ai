"""Account-scoped, write-only credentials for the three model settings panels."""
import base64
import hashlib
from contextlib import asynccontextmanager
from typing import Literal

from cryptography.fernet import Fernet, InvalidToken
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field, SecretStr, ValidationError

from .auth import current_user
from .config import settings
from .db import get_db
from .openrouter import PROVIDER_BASES, custom_model

router = APIRouter(prefix="/api/user/models")
Scope = Literal["chat", "resume", "agents"]


class ModelConfig(BaseModel):
    provider: Literal["openai", "gemini", "anthropic", "openrouter"]
    model: str = Field(pattern=r"^[A-Za-z0-9][A-Za-z0-9._:/@+-]{0,159}$")
    apiKey: SecretStr = SecretStr("")


def cipher(owner, scope, provider):
    secret = settings.model_encryption_secret or settings.auth_secret
    if not secret or len(secret.strip()) < 32:
        raise HTTPException(503, "Model key storage needs a server encryption secret.")
    context = f"model-config:{owner}:{scope}:{provider}:".encode()
    return Fernet(base64.urlsafe_b64encode(hashlib.sha256(context + secret.encode()).digest()))


def identity(owner, scope):
    return {"_id": f"{owner}:{scope}", "owner_id": owner}


def public(row):
    return {k: row[k] for k in ("scope", "provider", "model", "last4")}


@router.get("")
async def list_configs(response: Response, user: dict = Depends(current_user)):
    response.headers["Cache-Control"] = "private, no-store"
    rows = get_db().user_model_configs.find({"owner_id": user["_id"]}, {"encrypted": 0})
    return [public(row) async for row in rows]


@router.put("/{scope}")
async def save_config(scope: Scope, request: Request, user: dict = Depends(current_user)):
    # Avoid echoing submitted secrets in FastAPI validation responses.
    try:
        config = ModelConfig.model_validate(await request.json())
    except (ValidationError, ValueError):
        raise HTTPException(422, "Check your provider and model ID.") from None
    owner = user["_id"]
    lookup = identity(owner, scope)
    store = get_db().user_model_configs
    key = config.apiKey.get_secret_value().strip()
    data = {"scope": scope, "provider": config.provider, "model": config.model}
    if key:
        if not 12 <= len(key) <= 1024 or not key.isascii() or not key.isprintable() or " " in key:
            raise HTTPException(422, "Enter a valid provider API key.")
        data["encrypted"] = cipher(owner, scope, config.provider).encrypt(key.encode()).decode()
        data["last4"] = key[-4:]
        await store.update_one(lookup, {"$set": data}, upsert=True)
        return public(data)
    # A model change never reuses credentials belonging to a different provider.
    row = await store.find_one_and_update({**lookup, "provider": config.provider},
                                          {"$set": {"model": config.model}}, projection={"encrypted": 0})
    if not row:
        raise HTTPException(422, "Enter an API key for the selected provider.")
    return public({**row, **data})


@router.delete("/{scope}")
async def delete_config(scope: Scope, user: dict = Depends(current_user)):
    await get_db().user_model_configs.delete_one(identity(user["_id"], scope))
    return {"deleted": True}


async def saved_model(owner, scope):
    row = await get_db().user_model_configs.find_one(identity(owner, scope))
    if not row:
        return None
    provider = row["provider"]
    if provider not in PROVIDER_BASES:
        raise HTTPException(503, "Check your saved model provider.")
    try:
        key = cipher(owner, scope, provider).decrypt(row["encrypted"].encode()).decode()
    except InvalidToken:
        raise HTTPException(503, "Could not read the saved model key. Re-enter it in API settings.") from None
    return provider, row["model"], key


async def model_user(request: Request, user: dict = Depends(current_user)):
    # Explicit per-request headers remain supported for API clients.
    scope = {"chats": "chat", "resume": "resume", "agents": "agents"}[request.url.path.split("/")[2]]
    selected = custom_model.get() or await saved_model(user["_id"], scope)
    marker = custom_model.set(selected)
    try:
        yield user
    finally:
        custom_model.reset(marker)


@asynccontextmanager
async def agent_model(agent):
    # Public widget calls must use the agent owner's credentials, never the visitor's.
    selected = None
    if agent.get("owner_id") and not agent.get("ai_key_enc"):
        selected = await saved_model(agent["owner_id"], "agents")
    marker = custom_model.set(selected)
    try:
        yield
    finally:
        custom_model.reset(marker)
