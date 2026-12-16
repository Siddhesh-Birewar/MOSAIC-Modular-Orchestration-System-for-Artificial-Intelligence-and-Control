"""Environment-based application configuration."""

from dataclasses import dataclass, field
import os
from collections.abc import Mapping
from types import MappingProxyType

from app.resources import ResourceBudgets
from app.database import default_database_path
from app.security.local_service import local_model_name


@dataclass(frozen=True)
class ModelRuntimeProfile:
    """Per-model request limits; an empty Settings profile keeps legacy behavior."""

    context_window: int
    max_output_tokens: int
    prompt_safety_tokens: int = 512
    disable_thinking: bool = False
    require_resident: bool = False

    def __post_init__(self) -> None:
        if type(self.disable_thinking) is not bool:
            raise ValueError("Invalid model thinking setting")
        if type(self.require_resident) is not bool:
            raise ValueError("Invalid resident-only setting")
        if type(self.context_window) is not int or not 512 <= self.context_window <= 1_000_000:
            raise ValueError("Invalid model context window")
        if type(self.max_output_tokens) is not int or self.max_output_tokens < 1:
            raise ValueError("Invalid model output limit")
        if type(self.prompt_safety_tokens) is not int or self.prompt_safety_tokens < 0:
            raise ValueError("Invalid model prompt safety margin")
        if self.max_output_tokens + self.prompt_safety_tokens >= self.context_window:
            raise ValueError("Model profile leaves no prompt capacity")


@dataclass(frozen=True)
class Settings:
    ollama_url: str = "http://127.0.0.1:11434"
    primary_model: str = "gpt-oss:20b"
    request_timeout: float = 120.0
    log_level: str = "INFO"
    allowed_models: tuple[str, ...] = ("gpt-oss:20b", "qwen3:8b")
    context_limit: int = 20
    keep_alive: str = "5m"
    resources: ResourceBudgets = field(default_factory=ResourceBudgets)
    desktop_actions_enabled: bool = False
    capture_enabled: bool = False
    system_prompt: str = ""
    personality_preferences: str = ""
    api_token: str = field(default="", repr=False)
    guest_api_token: str = field(default="", repr=False)
    tts_provider: str = "macos"
    neural_python: str = "/opt/anaconda3/envs/mosaic-voice/bin/python"
    kokoro_model: str = ""
    neural_lock_dir: str = ""
    neural_warmup: bool = True
    neural_timeout: float = 60
    neural_idle_seconds: float = 180
    neural_queue_size: int = 3
    neural_min_available_mb: int = 1024
    tts_fallback: bool = False
    whisper_executable: str = ""
    whisper_model: str = ""
    database_path: str = ":memory:"
    allowed_roots: tuple[str, ...] = ()
    allowed_applications: tuple[str, ...] = (
        "Visual Studio Code", "Finder", "Calculator", "Notes", "Safari", "Google Chrome"
    )
    audit_capacity: int = 500
    max_tool_calls: int = 3
    max_tool_seconds: float = 30.0
    max_tool_iterations: int = 3
    max_orchestration_seconds: float = 180.0
    embedding_model: str = 'nomic-embed-text:latest'
    ocr_model: str = 'glm-ocr:latest'
    automation_enabled: bool = True
    reminders_only: bool = False
    automation_timezone: str = 'Asia/Kolkata'
    mcp_config_path: str = ''
    github_enabled: bool = False
    github_token: str = field(default='',repr=False)
    knowledge_chunk_tokens: int = 500
    knowledge_overlap_tokens: int = 75
    knowledge_batch_size: int = 8
    knowledge_context_tokens: int = 2400
    model_profiles: Mapping[str, ModelRuntimeProfile] = field(default_factory=dict)

    def __post_init__(self) -> None:
        local_model_name(self.ocr_model)
        if not isinstance(self.model_profiles, Mapping) or len(self.model_profiles) > 64:
            raise ValueError("Invalid model runtime profile map")
        profiles = dict(self.model_profiles)
        for name, profile in profiles.items():
            local_model_name(name)
            if not isinstance(profile, ModelRuntimeProfile):
                raise ValueError("Invalid model runtime profile")
        object.__setattr__(self, "model_profiles", MappingProxyType(profiles))

    @classmethod
    def from_env(cls) -> "Settings":
        timeout = float(os.getenv("MOSAIC_REQUEST_TIMEOUT", "120"))
        if timeout <= 0:
            raise ValueError("MOSAIC_REQUEST_TIMEOUT must be positive")
        context_limit = int(os.getenv("MOSAIC_CONTEXT_LIMIT", "20"))
        if context_limit < 2:
            raise ValueError("MOSAIC_CONTEXT_LIMIT must be at least 2")
        allowed_models = tuple(
            model.strip()
            for model in os.getenv("MOSAIC_ALLOWED_MODELS", "gpt-oss:20b,qwen3:8b").split(",")
            if model.strip()
        )
        allowed_roots = tuple(
            root.strip() for root in os.getenv("MOSAIC_ALLOWED_ROOTS", "").split(os.pathsep) if root.strip()
        )
        allowed_applications = tuple(
            name.strip()
            for name in os.getenv(
                "MOSAIC_ALLOWED_APPLICATIONS",
                "Visual Studio Code,Finder,Calculator,Notes,Safari,Google Chrome",
            ).split(",")
            if name.strip()
        )
        provider = os.getenv("MOSAIC_TTS_PROVIDER", "kokoro")
        if provider not in {"kokoro", "macos"}:
            raise ValueError("Invalid MOSAIC_TTS_PROVIDER")
        queue_size = int(os.getenv("MOSAIC_NEURAL_QUEUE_SIZE", "3"))
        idle = float(os.getenv("MOSAIC_NEURAL_IDLE_SECONDS", "180"))
        neural_timeout = float(os.getenv("MOSAIC_NEURAL_TIMEOUT", "60"))
        min_available_mb = int(os.getenv("MOSAIC_NEURAL_MIN_AVAILABLE_MB", "1024"))
        if not 1 <= queue_size <= 8 or not 5 <= idle <= 3600 or not 1 <= neural_timeout <= 180:
            raise ValueError("Invalid neural voice lifecycle limits")
        if min_available_mb < 1:
            raise ValueError("MOSAIC_NEURAL_MIN_AVAILABLE_MB must be positive")
        return cls(
            resources=ResourceBudgets.from_env(os.environ),
            automation_enabled=os.getenv('MOSAIC_AUTOMATION_ENABLED','1')=='1',
            automation_timezone=os.getenv('MOSAIC_AUTOMATION_TIMEZONE','Asia/Kolkata'),
            mcp_config_path=os.getenv('MOSAIC_MCP_CONFIG',''),
            github_enabled=os.getenv('MOSAIC_GITHUB_ENABLED','0')=='1',
            github_token=os.getenv('MOSAIC_GITHUB_TOKEN',''),
            embedding_model=os.getenv('MOSAIC_EMBEDDING_MODEL','nomic-embed-text:latest'),
            ocr_model=os.getenv('MOSAIC_OCR_MODEL',cls.ocr_model),
            knowledge_chunk_tokens=int(os.getenv('MOSAIC_KNOWLEDGE_CHUNK_TOKENS','500')),
            knowledge_overlap_tokens=int(os.getenv('MOSAIC_KNOWLEDGE_OVERLAP_TOKENS','75')),
            knowledge_batch_size=int(os.getenv('MOSAIC_KNOWLEDGE_BATCH_SIZE','8')),
            knowledge_context_tokens=int(os.getenv('MOSAIC_KNOWLEDGE_CONTEXT_TOKENS','2400')),
            tts_provider=provider,
            neural_python=os.getenv("MOSAIC_NEURAL_PYTHON", cls.neural_python),
            kokoro_model=os.getenv("MOSAIC_KOKORO_MODEL", ""),
            neural_lock_dir=os.getenv("MOSAIC_NEURAL_LOCK_DIR", ""),
            neural_warmup=os.getenv("MOSAIC_NEURAL_WARMUP", "1") == "1",
            neural_timeout=neural_timeout, neural_idle_seconds=idle, neural_queue_size=queue_size,
            neural_min_available_mb=min_available_mb,
            tts_fallback=os.getenv("MOSAIC_TTS_FALLBACK", "0") == "1",
            ollama_url=os.getenv("MOSAIC_OLLAMA_URL", cls.ollama_url).rstrip("/"),
            primary_model=os.getenv("MOSAIC_PRIMARY_MODEL", cls.primary_model),
            request_timeout=timeout,
            log_level=os.getenv("MOSAIC_LOG_LEVEL", cls.log_level).upper(),
            allowed_models=allowed_models,
            context_limit=context_limit,
            keep_alive=os.getenv("MOSAIC_KEEP_ALIVE", "5m"),
            system_prompt=os.getenv("MOSAIC_SYSTEM_PROMPT", ""),
            personality_preferences=os.getenv("MOSAIC_PERSONALITY_PREFERENCES", ""),
            whisper_executable=os.getenv("MOSAIC_WHISPER_EXECUTABLE", ""),
            whisper_model=os.getenv("MOSAIC_WHISPER_MODEL", ""),
            api_token=os.getenv("MOSAIC_API_TOKEN", ""),
            guest_api_token=os.getenv("MOSAIC_GUEST_API_TOKEN", ""),
            database_path=os.getenv("MOSAIC_DB_PATH", "").strip() or str(default_database_path()),
            allowed_roots=allowed_roots,
            allowed_applications=allowed_applications,
            audit_capacity=int(os.getenv("MOSAIC_AUDIT_CAPACITY", "500")),
            max_tool_calls=int(os.getenv("MOSAIC_MAX_TOOL_CALLS", "3")),
            max_tool_seconds=float(os.getenv("MOSAIC_MAX_TOOL_SECONDS", "30")),
            max_tool_iterations=int(os.getenv("MOSAIC_MAX_TOOL_ITERATIONS", "3")),
            max_orchestration_seconds=float(os.getenv("MOSAIC_MAX_ORCHESTRATION_SECONDS", "180")),
        )
