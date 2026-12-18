"""API routes only. All logic is in agent.py."""

import json
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

import agent

app = FastAPI(title="iFlow Sherlock")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class Turn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=8000)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=agent.MAX_INPUT_CHARS)
    history: list[Turn] = Field(default_factory=list, max_length=50)
    mode: Literal["team", "solo"] = "team"


@app.post("/api/chat")
def chat(request: ChatRequest):
    """The finished answer in one reply."""
    try:
        return agent.chat(request.message, [turn.model_dump() for turn in request.history], mode=request.mode)
    except agent.AgentUnavailable as error:
        raise HTTPException(status_code=503, detail=str(error)) from error


@app.post("/api/chat/stream")
def chat_stream(request: ChatRequest):
    """One JSON event per line: what each bot is doing, then the answer."""
    events = agent.chat_events(request.message, [turn.model_dump() for turn in request.history], request.mode)
    return StreamingResponse((json.dumps(event) + "\n" for event in events), media_type="application/x-ndjson")


@app.get("/api/triage")
def triage():
    return agent.triage()
