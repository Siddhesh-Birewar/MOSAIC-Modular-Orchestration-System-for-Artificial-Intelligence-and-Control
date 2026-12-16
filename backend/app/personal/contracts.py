"""Closed owner-facing library/task contracts; AI provenance does not grant approval."""
from datetime import datetime,timezone
from typing import Literal
from uuid import UUID
from pydantic import BaseModel,ConfigDict,Field,field_validator,model_validator

class Input(BaseModel):
    model_config=ConfigDict(extra='forbid',allow_inf_nan=False)

class Note(Input):
    title: str=Field(min_length=1,max_length=200)
    content: str=Field(min_length=1,max_length=50000)
    category: str | None=Field(default=None,max_length=80)
    subject_id: UUID | None=None
    tags: list[str]=Field(default_factory=list,max_length=20)
    archived: bool=Field(default=False,strict=True)
    @field_validator('tags')
    @classmethod
    def normalized(cls,tags):
        values=sorted(set(t.strip().casefold() for t in tags))
        if any(not v or len(v)>40 or any(ord(c)<32 for c in v) for v in values):raise ValueError('Invalid tags')
        return values

class NoteUpdate(Note):
    revision: int=Field(ge=1,strict=True)

class Checkpoint(Input):
    source_id: str=Field(pattern=r'^C[0-9]{4}$')
    record_sequence: int=Field(ge=1,strict=True)
    start_frame: int=Field(ge=0,strict=True)
    end_frame: int=Field(gt=0,strict=True)
    text_sha256: str=Field(pattern=r'^[a-f0-9]{64}$')
    @model_validator(mode='after')
    def ordered(self):
        if self.end_frame<=self.start_frame:raise ValueError('Invalid source range')
        return self

class CaptureSource(Input):
    session_id: UUID
    raw_sha256: str=Field(pattern=r'^[a-f0-9]{64}$')
    raw_reference: str=Field(default='transcript.jsonl',min_length=1,max_length=500)
    notes_revision: int=Field(ge=1,strict=True)
    cleaned_revision: int=Field(ge=1,strict=True)
    notes_sha256: str=Field(pattern=r'^[a-f0-9]{64}$')
    checkpoints: list[Checkpoint]=Field(min_length=1,max_length=500)
    linguistic_completeness: Literal['unverified']='unverified'
    @model_validator(mode='after')
    def unique(self):
        if len({c.source_id for c in self.checkpoints})!=len(self.checkpoints):raise ValueError('Duplicate source')
        return self

class TextCaptureSource(Input):
    source_kind: Literal['desktop_text']
    session_id: UUID
    raw_sha256: str=Field(pattern=r'^[a-f0-9]{64}$')
    raw_reference: str=Field(min_length=1,max_length=500)
    notes_revision: int=Field(ge=1,strict=True)
    cleaned_revision: int=Field(ge=1,strict=True)
    notes_sha256: str=Field(pattern=r'^[a-f0-9]{64}$')
    linguistic_completeness: Literal['unverified']='unverified'

class CaptureImport(Note):
    approved: bool=Field(strict=True)
    capture: CaptureSource | TextCaptureSource

class Revision(Input):
    revision: int=Field(ge=1,strict=True)

class Decision(Revision):
    approved: bool=Field(strict=True)

class Task(Input):
    title: str=Field(min_length=1,max_length=200)
    description: str=Field(default='',max_length=4000)
    note_id: UUID | None=None
    origin: Literal['manual','ai_proposal']='manual'
    priority: Literal['low','normal','high']='normal'
    due_at: datetime | None=None
    remind_at: datetime | None=None
    @field_validator('due_at','remind_at',mode='before')
    @classmethod
    def explicit(cls,value):
        if value is not None and not isinstance(value,(str,datetime)):raise ValueError('Use an ISO timestamp with an offset')
        return value

    @field_validator('due_at','remind_at')
    @classmethod
    def instant(cls,value):
        if value is not None:
            if value.tzinfo is None or value.utcoffset() is None:raise ValueError('An explicit timezone offset is required')
            value=value.astimezone(timezone.utc)
        return value

class TaskUpdate(Task):
    revision: int=Field(ge=1,strict=True)
