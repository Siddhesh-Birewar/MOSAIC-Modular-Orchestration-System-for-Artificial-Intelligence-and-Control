"""Explicit owner inputs; none is editable by model tool calls."""
from datetime import datetime
from typing import Literal
from pydantic import BaseModel,ConfigDict,Field

class Input(BaseModel):model_config=ConfigDict(extra='forbid')
class ProjectCreate(Input):
    name: str=Field(min_length=1,max_length=100)
    root: str=Field(min_length=1,max_length=2000)
    description: str=Field(default='',max_length=2000)
    kind: str=Field(default='software',max_length=50)
    github_repo: str | None=Field(default=None,max_length=200)
    stack: list[str]=Field(default_factory=list,max_length=30)
    goals: list[str]=Field(default_factory=list,max_length=30)
    settings: dict[Literal['include_documentation'],bool]=Field(default_factory=dict)
class ProjectUpdate(Input):
    name: str | None=Field(default=None,min_length=1,max_length=100)
    description: str | None=Field(default=None,max_length=2000)
    status: Literal['active','archived'] | None=None
    github_repo: str | None=Field(default=None,max_length=200)
    stack: list[str] | None=Field(default=None,max_length=30)
    goals: list[str] | None=Field(default=None,max_length=30)
    settings: dict[Literal['include_documentation'],bool] | None=None
class MemoryInput(Input):
    text: str=Field(min_length=1,max_length=4000)
    category: Literal['goal','architecture','rationale','limitation','note','problem_solution','milestone','plan']='note'
    provenance: Literal['owner_confirmed','repository_derived','model_suggestion']='owner_confirmed'
    source: str=Field(default='explicit_owner_entry',max_length=300)
class TaskInput(Input):
    title: str=Field(min_length=1,max_length=200)
    description: str=Field(default='',max_length=4000)
    status: Literal['pending','in_progress','blocked','completed','cancelled']='pending'
    priority: int=Field(default=2,ge=1,le=4)
    deadline: datetime | None=None
    dependencies: list[str]=Field(default_factory=list,max_length=30)
    related: list[str]=Field(default_factory=list,max_length=30)
    github_issue: int | None=Field(default=None,ge=1)
class MilestoneInput(Input):
    title: str=Field(min_length=1,max_length=200)
    status: Literal['pending','in_progress','completed','cancelled']='pending'
    notes: str=Field(default='',max_length=2000)
class SearchInput(Input):
    query: str=Field(min_length=1,max_length=2000)
    mode: Literal['semantic','keyword','hybrid']='hybrid'
    path: str | None=Field(default=None,max_length=500)
    symbol: str | None=Field(default=None,max_length=200)
