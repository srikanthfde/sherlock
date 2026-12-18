"""API routes only. All agent logic is in agent.py."""

import hmac
import json
import os
from typing import Literal
from urllib.parse import unquote

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

import agent

app = FastAPI(title="iFlow Sherlock", docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "X-Access-Code"],
)


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=8000)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=agent.MAX_INPUT_CHARS)
    history: list[Turn] = Field(default_factory=list, max_length=50)
    mode: Literal["team", "solo"] = "team"


def require_access(x_access_code: str = Header("")) -> None:
    """Chat spends model credit, so a hosted app needs APP_ACCESS_CODE. Local use does not."""
    expected = os.getenv("APP_ACCESS_CODE", "").strip()
    if not expected:
        if os.getenv("VERCEL"):
            raise HTTPException(status_code=503, detail="Chat is switched off until APP_ACCESS_CODE is set on the server.")
        return
    if not hmac.compare_digest(unquote(x_access_code).encode(), expected.encode()):
        raise HTTPException(status_code=401, detail="The access code is missing or wrong.")


@app.post("/api/chat", dependencies=[Depends(require_access)])
def chat(request: ChatRequest):
    """The finished answer in one reply."""
    try:
        return agent.chat(request.message, [turn.model_dump() for turn in request.history], mode=request.mode)
    except agent.AgentUnavailable as error:
        raise HTTPException(status_code=503, detail=str(error)) from error


@app.post("/api/chat/stream", dependencies=[Depends(require_access)])
def chat_stream(request: ChatRequest):
    """One JSON event per line: what each bot is doing, then the answer."""
    events = agent.chat_events(request.message, [turn.model_dump() for turn in request.history], request.mode)
    return StreamingResponse((json.dumps(event) + "\n" for event in events), media_type="application/x-ndjson",
                             headers={"Cache-Control": "no-cache"})


@app.get("/api/status")
def status():
    """A hosted app without an access code plays recorded runs instead of calling the model."""
    live = bool(os.getenv("APP_ACCESS_CODE", "").strip()) or not os.getenv("VERCEL")
    return {"chat": "live" if live else "recorded"}


@app.get("/api/triage")
def triage():
    return agent.triage()
