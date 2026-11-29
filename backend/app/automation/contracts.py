"""Closed workflow vocabulary. No expressions, code, URLs or argument interpolation."""

from datetime import datetime, time
import json
from typing import Annotated, Literal
from uuid import UUID
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.knowledge.types import KnowledgeError


class Input(BaseModel):
    model_config = ConfigDict(extra='forbid', allow_inf_nan=False)


def encoded(value) -> str:
    try:
        return json.dumps(value, ensure_ascii=False, allow_nan=False, sort_keys=True, separators=(',', ':'))
    except (ValueError, TypeError, RecursionError) as exc:
        raise KnowledgeError('automation_invalid_data', 422) from exc


def zone(name: str) -> ZoneInfo:
    try:
        return ZoneInfo(name)
    except (ZoneInfoNotFoundError, ValueError) as exc:
        raise ValueError('Unknown timezone') from exc


class Manual(Input):
    kind: Literal['manual'] = 'manual'


class Once(Input):
    kind: Literal['once']
    at: datetime

    @field_validator('at', mode='before')
    @classmethod
    def timestamp(cls, value):
        if not isinstance(value, (str, datetime)):
            raise ValueError('Use an ISO timestamp with an offset')
        return value

    @field_validator('at')
    @classmethod
    def aware(cls, value):
        if value.utcoffset() is None or not 1900 <= value.year <= 9900:
            raise ValueError('Use a supported timestamp with an offset')
        return value


class WallTime(Input):
    at: time

    @field_validator('at')
    @classmethod
    def wall_time(cls, value):
        if value.tzinfo is not None:
            raise ValueError('Use a local time without an offset')
        return value


class Daily(WallTime):
    kind: Literal['daily']


class Weekly(WallTime):
    kind: Literal['weekly']
    weekdays: set[Annotated[int, Field(ge=0, le=6)]] = Field(min_length=1, max_length=7)


class Interval(Input):
    kind: Literal['interval']
    seconds: int = Field(ge=60, le=604800)


class Condition(Input):
    kind: Literal['condition']
    metric: Literal['battery', 'disk', 'project_deadlines', 'learning_due', 'project_status',
                    'git_revision', 'github_issues', 'github_pulls']
    operator: Literal['lt', 'lte', 'gt', 'gte', 'changed']
    threshold: float | None = Field(default=None, ge=0, le=10**16)
    item_number: int | None = Field(default=None, ge=1, le=2147483647, strict=True)
    poll_seconds: int = Field(default=300, ge=60, le=86400)
    cooldown_seconds: int = Field(default=900, ge=60, le=604800)

    @model_validator(mode='after')
    def check_metric(self):
        changes = {'project_status', 'git_revision', 'github_issues', 'github_pulls'}
        if self.metric in changes:
            if self.operator != 'changed' or self.threshold is not None:
                raise ValueError('Use changed without a threshold')
        elif self.operator == 'changed' or self.threshold is None:
            raise ValueError('Use a numeric comparison and threshold')
        if self.metric == 'battery' and self.threshold > 100:
            raise ValueError('Battery threshold is a percentage')
        if self.item_number is not None and not self.metric.startswith('github_'):
            raise ValueError('Item numbers are for GitHub conditions')
        if self.metric.startswith('github_') and self.poll_seconds < 300:
            raise ValueError('GitHub polls require at least 300 seconds')
        return self


Trigger = Annotated[Manual | Once | Daily | Weekly | Interval | Condition, Field(discriminator='kind')]
StepID = Annotated[str, Field(pattern=r'^[a-z][a-z0-9_]{0,31}$')]


class Step(Input):
    id: StepID
    depends_on: list[StepID] = Field(default_factory=list, max_length=7)


class ReadTool(Step):
    kind: Literal['read_tool']
    tool: Literal['system_battery', 'system_disk', 'system_memory', 'system_uptime']


class Query(Step):
    kind: Literal['query']
    source: Literal['learning', 'project_tasks', 'project_git', 'knowledge_count']
    query: str = Field(default='', max_length=200)

    @model_validator(mode='after')
    def check_query(self):
        if bool(self.query.strip()) != (self.source == 'knowledge_count'):
            raise ValueError('Only knowledge_count accepts a nonempty query')
        return self


class Compute(Step):
    kind: Literal['compute']
    operation: Literal['sum_counts']
    depends_on: list[StepID] = Field(min_length=1, max_length=7)


class Notify(Step):
    kind: Literal['notify']
    title: str = Field(min_length=1, max_length=120)
    message: str = Field(min_length=1, max_length=600)
    severity: Literal['info', 'warning'] = 'info'


class Gate(Step):
    kind: Literal['approval']
    title: str = Field(min_length=1, max_length=120)


class Plugin(Step):
    kind: Literal['plugin']
    tool: str = Field(pattern=r'^(music_(status|play_pause|next|previous)|mcp_[a-z0-9_]{3,90})$')
    arguments: dict = Field(default_factory=dict, max_length=30)


Action = Annotated[ReadTool | Query | Compute | Notify | Gate | Plugin, Field(discriminator='kind')]


class Definition(Input):
    name: str = Field(min_length=1, max_length=120)
    description: str = Field(default='', max_length=600)
    timezone: str | None = Field(default=None, max_length=100)
    trigger: Trigger
    workflow: list[Action] = Field(min_length=1, max_length=8)
    scope: UUID | None = None
    collection: UUID | None = None
    permissions: set[str] = Field(max_length=16)
    missed: Literal['skip', 'once', 'notify'] = 'skip'
    grace_seconds: int = Field(default=60, ge=5, le=900)
    timeout_seconds: int = Field(default=30, ge=1, le=120)
    retries: Literal[0, 1] = 0

    @property
    def sensitive(self) -> bool:
        return any(isinstance(step, (Gate, Plugin)) for step in self.workflow)

    @property
    def can_retry(self) -> bool:
        return not any(isinstance(step, (Notify, Gate, Plugin)) for step in self.workflow)

    @model_validator(mode='after')
    def validate_workflow(self):
        if self.timezone is not None:
            zone(self.timezone)
        required = set()
        earlier = set()
        project = False
        knowledge = False
        if isinstance(self.trigger, Condition):
            required.add('condition:'+self.trigger.metric)
            project = self.trigger.metric in {'project_deadlines', 'project_status', 'git_revision',
                                              'github_issues', 'github_pulls'}
        for step in self.workflow:
            dependencies = set(step.depends_on)
            if step.id in earlier or not dependencies <= earlier or len(dependencies) != len(step.depends_on):
                raise ValueError('Step IDs must be unique and dependencies must appear earlier')
            earlier.add(step.id)
            if isinstance(step, (ReadTool, Plugin)):
                required.add(step.kind+':'+step.tool)
            elif isinstance(step, Query):
                required.add('query:'+step.source)
                project |= step.source.startswith('project_')
                knowledge |= step.source == 'knowledge_count'
            elif isinstance(step, (Notify, Gate)):
                required.add(step.kind)
        if required != self.permissions:
            raise ValueError('Explicit permissions must match the workflow and trigger')
        if project != bool(self.scope) or knowledge != bool(self.collection):
            raise ValueError('Project and collection scopes must match their use')
        if self.scope and self.collection:
            raise ValueError('Project and knowledge scopes cannot mix')
        if (self.scope or self.collection) and any(isinstance(step, Plugin) for step in self.workflow):
            raise ValueError('Scoped workflows cannot call plugins')
        if self.sensitive and self.missed == 'once':
            raise ValueError('Interactive actions cannot catch up after missed runs')
        if self.retries and not self.can_retry:
            raise ValueError('Retry requires a workflow with no notification or interactive action')
        if len(encoded(self.model_dump(mode='json')).encode()) > 8192:
            raise ValueError('Definition is too large')
        return self
