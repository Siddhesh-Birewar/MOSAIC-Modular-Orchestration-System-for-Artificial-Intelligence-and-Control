"""Local administrative configuration and host-owned capability policy."""
from collections.abc import AsyncIterator
from dataclasses import dataclass
import hashlib
import json
import os
from pathlib import Path
import re
from typing import Literal, Protocol

from pydantic import BaseModel, ConfigDict, Field

from app.knowledge.types import KnowledgeError

ID = r'^[a-z][a-z0-9_]{0,23}$'
TOOL_NAME = r'^[A-Za-z0-9_.-]{1,64}$'


def canonical(value: object) -> bytes:
    return json.dumps(value, sort_keys=True, separators=(',', ':'), ensure_ascii=False, allow_nan=False).encode()


def fingerprint(value: object) -> str:
    return hashlib.sha256(canonical(value)).hexdigest()


class ServerConfig(BaseModel):
    model_config = ConfigDict(extra='forbid', frozen=True)
    id: str = Field(pattern=ID)
    name: str = Field(min_length=1, max_length=80)
    transport: Literal['stdio'] = 'stdio'
    executable: str
    executable_sha256: str = Field(pattern=r'^[a-f0-9]{64}$')
    script_sha256: str | None = Field(default=None, pattern=r'^[a-f0-9]{64}$')
    args: tuple[str, ...] = Field(default=(), max_length=12)
    cwd: str
    env_refs: tuple[str, ...] = Field(default=(), max_length=8)
    tools: dict[str, Literal['read_only', 'local_write', 'external_write', 'sensitive']] = Field(default_factory=dict, max_length=16)
    resources: tuple[str, ...] = Field(default=(), max_length=16)
    timeout: float = Field(default=8, ge=1, le=20, allow_inf_nan=False)
    max_bytes: int = Field(default=16384, ge=1024, le=32768)
    network: Literal[False] = False

    def environment(self) -> dict[str, str]:
        # Dedicated names cannot override Python, loader, PATH or application settings.
        return {name: os.environ[name] for name in self.env_refs if name in os.environ}

    def validate_launch(self) -> None:
        try:
            exe, cwd = Path(self.executable), Path(self.cwd)
            if not exe.is_absolute() or exe.resolve(strict=True) != exe or not exe.is_file() or not os.access(exe, os.X_OK):
                raise ValueError
            if not cwd.is_absolute() or cwd.resolve(strict=True) != cwd or not cwd.is_dir():
                raise ValueError
            if exe.name.lower() in {'sh','bash','dash','zsh','fish','osascript','env','sudo','npm','npx','pip','pip3','uv','uvx','node','ruby','perl'}:
                raise ValueError
            with exe.open('rb') as handle:
                magic = handle.read(4)
            if magic not in {b'\x7fELF', b'\xcf\xfa\xed\xfe', b'\xfe\xed\xfa\xcf', b'\xca\xfe\xba\xbe', b'\xca\xfe\xba\xbf'}:
                raise ValueError
            if file_digest(exe) != self.executable_sha256:
                raise ValueError
            if self.script_sha256 or exe.name.startswith('python'):
                if len(self.args) != 2 or self.args[0] != '-I' or not self.script_sha256:
                    raise ValueError
                script = Path(self.args[1])
                if not script.is_absolute() or script.resolve(strict=True) != script or script.suffix != '.py' or file_digest(script) != self.script_sha256:
                    raise ValueError
            if any(len(arg)>400 or '\0' in arg or '://' in arg for arg in self.args):
                raise ValueError
            if any(not re.fullmatch('MOSAIC_MCP_'+self.id.upper()+r'_[A-Z0-9_]{1,32}', ref) for ref in self.env_refs):
                raise ValueError
            if any(not re.fullmatch(TOOL_NAME, name) for name in self.tools):
                raise ValueError
            if any(not uri or len(uri)>200 or any(ord(ch)<32 for ch in uri) for uri in self.resources):
                raise ValueError
        except (OSError, ValueError, RuntimeError) as exc:
            raise KnowledgeError('unsafe_mcp_configuration', 422) from exc


def file_digest(path: Path) -> str:
    if path.stat().st_size > 128_000_000:
        raise ValueError('Executable size limit')
    with path.open('rb') as handle:
        return hashlib.file_digest(handle, 'sha256').hexdigest()


class LocalConfig(BaseModel):
    model_config = ConfigDict(extra='forbid')
    servers: list[ServerConfig] = Field(default_factory=list, max_length=8)


def load_config(path: str) -> dict[str, ServerConfig]:
    if not path:
        return {}
    try:
        with Path(path).expanduser().open('rb') as handle:
            raw = handle.read(32769)
        if len(raw)>32768:
            raise ValueError
        config = LocalConfig.model_validate_json(raw)
        servers = {item.id:item for item in config.servers}
        if len(servers)!=len(config.servers):
            raise ValueError
        for server in servers.values():
            server.validate_launch()
        return servers
    except (OSError, ValueError, KnowledgeError) as exc:
        raise KnowledgeError('invalid_local_mcp_config', 422) from exc


@dataclass(frozen=True)
class PluginMetadata:
    id: str
    name: str
    version: str
    description: str
    provider: Literal['native','mcp']
    network: bool = False


@dataclass(frozen=True)
class NativePlugin:
    """Declare trusted ownership of existing typed Tool implementations."""
    metadata: PluginMetadata
    tool_ids: tuple[str, ...]
    enabled_by_default: bool = True


class Session(Protocol):
    async def initialize(self) -> dict: ...
    async def list_items(self, kind: str) -> list[dict]: ...
    async def request(self, method: str, params: dict) -> dict: ...


class CalendarProvider(Protocol):
    async def upcoming(self, limit: int) -> list[dict]: ...


class ReminderProvider(Protocol):
    async def pending(self, limit: int) -> list[dict]: ...


class WebSearchProvider(Protocol):
    def search(self, query: str, limit: int) -> AsyncIterator[dict]: ...
