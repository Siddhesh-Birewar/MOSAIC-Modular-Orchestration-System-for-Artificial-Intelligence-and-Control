"""HTTP request and response schemas."""

from typing import Any, Literal

from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    # I02: explicitly isolate text chat from tools, saved memory and proposals.
    text_only: bool = Field(default=False, strict=True)
    speech_segments: bool = Field(default=False, strict=True)
    project_context: bool = False
    project_id: str | None = Field(default=None,max_length=100)
    project_online: bool = False
    rag: bool = False
    rag_mode: Literal['semantic','keyword','hybrid'] = 'hybrid'
    rag_top_k: int = Field(default=5,ge=1,le=20)
    collection_ids: list[str] = Field(default_factory=list,max_length=20)
    document_ids: list[str] = Field(default_factory=list,max_length=20)
    voice_playback: Literal["stable", "fast", "balanced"] = "stable"
    voice_mode: bool = False
    voice_tools: bool = True
    voice_language: Literal["auto", "en", "hi", "hinglish"] = "auto"
    reasoning: Literal["default", "off", "low", "medium", "high"] = "default"
    message: str = Field(min_length=1, max_length=20_000)
    conversation_id: str | None = None
    model: str | None = Field(default=None, min_length=1, max_length=200)


class ChatResponse(BaseModel):
    conversation_id: str
    model: str
    response: str
    metrics: dict[str, Any]
    citations: list[dict[str,Any]] = Field(default_factory=list)
    retrieved_sources: list[dict[str,Any]] = Field(default_factory=list)
    rag: dict[str,Any] | None = None
    automation_proposal: dict[str, Any] | None = None


class ConversationCreate(BaseModel):
    model: str | None = Field(default=None, min_length=1, max_length=200)


class ConversationModelRequest(BaseModel):
    model: str = Field(min_length=1, max_length=200)
