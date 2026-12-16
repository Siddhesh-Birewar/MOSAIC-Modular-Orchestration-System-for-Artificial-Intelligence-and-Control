"""FastAPI application entry point."""

from contextlib import AsyncExitStack, asynccontextmanager
from pathlib import Path
import asyncio
import sqlite3
from uuid import uuid4
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError

from app.api.automation import router as automation_router
from app.automation.actions import Actions
from app.automation.contracts import zone
from app.automation.scheduler import Scheduler
from app.api.guest import router as guest_router
from app.api.health import router as health_router
from app.api.intelligence import router as intelligence_router
from app.api.personal_data import router as personal_data_router
from app.api.personal_library import router as library_router
from app.personal.library import Library
from app.personal.tasks import Tasks
from app.api.tools import router as tools_router
from app.api.desktop_actions import router as desktop_actions_router, DesktopActionState
from app.api.voice import router as voice_router
from app.api.capture_notes import router as capture_notes_router
from app.api.capture_recovery import router as capture_recovery_router
from app.api.microphone import router as microphone_router
from app.api.native_wake import router as native_wake_router
from app.api.live_capture import router as live_capture_router
from app.api.text_notes import router as text_notes_router
from app.api.shortcuts import router as shortcuts_router
from app.api.power import router as power_router
from app.personal.live_capture import LiveCapture
from app.display_awake import DisplayAwake
from app.api.knowledge import router as knowledge_router
from app.api.projects import router as projects_router
from app.api.plugins import router as plugins_router
from app.plugins.contracts import load_config
from app.plugins.manager import PluginManager
from app.plugins.tools import MUSIC, MusicTool, MusicAssistantTool
from app.projects.service import Projects
from app.knowledge.models import LocalKnowledgeModels
from app.knowledge.service import KnowledgeService
from app.knowledge.types import KnowledgeError, Limits
from app.voice.providers import MacOSTTS, WhisperCpp
from app.voice.neural import KokoroWorker, VoiceEngine
from app.resources import ResourceManager, HostMonitor
from app.core.config import Settings
from app.core.logging import configure_logging
from app.database import Database
from app.conversations import ConversationStore
from app.models.ollama_client import OllamaClient
from app.models.scheduling import PriorityInferenceLock
from app.security.approvals import ApprovalManager
from app.security.auth import validate_credentials
from app.security.audit import AuditLog
from app.security.permissions import PermissionManager
from app.security.policy import ApplicationPolicy
from app.security.http_boundary import LocalHTTPBoundary
from app.tools.builtin.files import FileAccess
from app.tools.builtin.registry import build_registry
from app.tools.builtin.applications import installed_application_path
from app.tools.executor import ToolExecutor


def create_app(settings: Settings | None = None, ollama: OllamaClient | None = None) -> FastAPI:
    config = settings or Settings.from_env()
    validate_credentials(config.api_token, config.guest_api_token)
    if config.guest_api_token and config.guest_api_token == config.github_token:
        raise ValueError("Guest credentials cannot be reused for providers")
    configure_logging(config.log_level)
    zone(config.automation_timezone)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        app.state.ollama = ollama or OllamaClient(config.ollama_url, config.request_timeout)
        app.state.settings = config
        try:
            servers = load_config(config.mcp_config_path)
            host_credentials = {value for value in (config.api_token, config.guest_api_token, config.github_token) if value}
            if any(value in host_credentials for server in servers.values() for value in server.environment().values()):
                raise KnowledgeError('mcp_host_credential_reuse',422)
            app.state.plugin_config_error = None
        except KnowledgeError as exc:
            servers = {}
            app.state.plugin_config_error = exc.code
        plugin_secrets = [value for server in servers.values() for value in server.environment().values()]
        app.state.policy = ApplicationPolicy(config.api_token, config.guest_api_token, config.github_token, *plugin_secrets)
        async with AsyncExitStack() as cleanup:
            app.state.database = Database(config.database_path)
            cleanup.callback(app.state.database.close)
            app.state.conversations = ConversationStore(app.state.database)
            app.state.inference_lock = PriorityInferenceLock()
            app.state.resources = ResourceManager(config.resources, app.state.ollama,
                app.state.inference_lock, set(config.allowed_models) | {config.embedding_model, config.ocr_model},
                HostMonitor(str(Path(config.database_path).parent)),
                profile_contexts={name:profile.context_window for name,profile in config.model_profiles.items()})
            if config.resources.enabled:
                app.state.resources.monitor.read()  # Prime CPU interval without loading models.
            cleanup.push_async_callback(app.state.resources.close)
            if isinstance(app.state.ollama, OllamaClient):
                app.state.ollama.resources = app.state.resources
            app.state.voice_lock = asyncio.Lock()
            app.state.live_capture = LiveCapture(app.state, Path(config.database_path).absolute().parent/'capture-sessions')
            app.state.voice_requests = {}
            app.state.voice_cancelled_sessions = {}
            app.state.stt = WhisperCpp(config.whisper_executable, config.whisper_model)
            if expiry := getattr(app.state,'native_wake_expiry',None):
                from app.voice.native_wake import NativeWake
                app.state.native_wake = NativeWake(app.state, Path(config.database_path).parent/'wake-profile.json', expiry)
                cleanup.push_async_callback(app.state.native_wake.close)
            app.state.neural = KokoroWorker(config.neural_python, config.kokoro_model,
                warmup=config.neural_warmup, timeout=config.neural_timeout,
                idle_seconds=config.neural_idle_seconds, queue_size=config.neural_queue_size,
                min_available_mb=config.neural_min_available_mb, lock_dir=config.neural_lock_dir)
            app.state.neural.resources = app.state.resources
            cleanup.push_async_callback(app.state.neural.close)
            app.state.voice_engine = VoiceEngine(app.state.neural, config.tts_provider, config.tts_fallback)
            app.state.tts = app.state.voice_engine if config.tts_provider == "kokoro" else MacOSTTS()
            app.state.file_access = FileAccess(config.allowed_roots)
            app.state.knowledge = KnowledgeService(app.state.database,
                LocalKnowledgeModels(config.ollama_url,config.embedding_model,ocr_model=config.ocr_model,resources=app.state.resources),app.state.policy,app.state.inference_lock,
                Limits(chunk_tokens=config.knowledge_chunk_tokens,overlap_tokens=config.knowledge_overlap_tokens,
                       batch_size=config.knowledge_batch_size,context_tokens=config.knowledge_context_tokens))
            app.state.projects=Projects(app.state.knowledge,app.state.file_access,config.github_enabled,config.github_token)
            app.state.permission_manager = PermissionManager(
                app.state.file_access, config.allowed_applications,
                application_available=lambda name: installed_application_path(name) is not None,
            )
            app.state.approvals = ApprovalManager()
            app.state.desktop_action_state = DesktopActionState()
            app.state.display_awake=DisplayAwake(config.desktop_actions_enabled)
            cleanup.push_async_callback(app.state.display_awake.stop)
            app.state.audit = AuditLog(config.audit_capacity)
            app.state.tool_registry = build_registry()
            for action in MUSIC:
                app.state.tool_registry.register(MusicTool(action))
            app.state.tool_registry.register(MusicAssistantTool())
            app.state.plugins = PluginManager(app.state.database,app.state.policy,servers,app.state.tool_registry)
            cleanup.push_async_callback(app.state.plugins.close)
            app.state.audit.persist = app.state.plugins.record
            app.state.tool_services = {
                "resources": app.state.resources,
                "plugins": app.state.plugins,
                "policy": app.state.policy,
                "display_awake":app.state.display_awake,
                "file_access": app.state.file_access,
                "ollama": app.state.ollama,
                "allowed_applications": config.allowed_applications,
                'knowledge':app.state.knowledge,
                'projects':app.state.projects,
            }
            app.state.tool_executor = ToolExecutor(
                app.state.tool_registry,
                app.state.permission_manager,
                app.state.approvals,
                app.state.audit,
            )
            app.state.automation = Scheduler(
                Actions(app.state.database, app.state.policy, app.state.tool_executor, app.state.tool_services),
                app.state.approvals, config.automation_timezone,
                enabled=config.automation_enabled and bool(config.api_token),reminders_only=config.reminders_only,
                resources=app.state.resources,
            )
            app.state.library=Library(app.state.database,app.state.knowledge,app.state.policy)
            app.state.tasks=Tasks(app.state.database,app.state.library,app.state.automation,app.state.policy)
            cleanup.push_async_callback(app.state.automation.close)
            app.state.resources.start()
            app.state.automation.start()
            cleanup.push_async_callback(app.state.live_capture.close)
            yield

    # MOSAIC exposes only explicit, authenticated local diagnostics. Ambient OTel
    # providers/exporter variables must not activate request logging or tracing.
    app = FastAPI(title="MOSAIC API", version="0.6.0", lifespan=lifespan,
        telemetry={'tracing':False, 'metrics':False, 'logs':False,
                   'operation_spans':False, 'auto_configure':False})
    app.add_middleware(LocalHTTPBoundary)
    app.state.service_instance = str(uuid4())

    @app.exception_handler(KnowledgeError)
    async def knowledge_error(_request: Request,exc: KnowledgeError) -> JSONResponse:
        return JSONResponse(status_code=exc.status,content={'detail':exc.code,
            **({'document_id':exc.document_id} if hasattr(exc,'document_id') else {})},headers={'Cache-Control':'no-store'})
    @app.exception_handler(sqlite3.IntegrityError)
    async def integrity_error(_request: Request, _exc: sqlite3.IntegrityError) -> JSONResponse:
        return JSONResponse(status_code=409, content={"detail": "Record conflicts with stored data"})

    @app.exception_handler(RequestValidationError)
    async def validation_error(_request: Request, exc: RequestValidationError) -> JSONResponse:
        # Default validation responses echo submitted personal content.
        # Error locations may contain arbitrary submitted dictionary keys.
        errors = [{"loc": [error["loc"][0]] if error["loc"] else [], "type": error["type"]}
                  for error in exc.errors()]
        return JSONResponse(status_code=422, content={"detail": errors})

    app.include_router(health_router)
    app.include_router(guest_router)
    app.include_router(intelligence_router)
    app.include_router(tools_router)
    app.include_router(desktop_actions_router)
    app.include_router(personal_data_router)
    app.include_router(library_router)
    app.include_router(voice_router)
    app.include_router(capture_notes_router)
    app.include_router(capture_recovery_router)
    app.include_router(microphone_router)
    app.include_router(native_wake_router)
    app.include_router(live_capture_router)
    app.include_router(text_notes_router)
    app.include_router(shortcuts_router)
    app.include_router(power_router)
    app.include_router(knowledge_router)
    app.include_router(projects_router)
    app.include_router(plugins_router)
    app.include_router(automation_router)
    return app


app = create_app()
