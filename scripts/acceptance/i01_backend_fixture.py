"""I01 disposable localhost fixture: real API/auth, in-memory DB, synthetic runtime/host.

Not an owner-service launcher. No model loads, audio, personal DB or tool execution.
"""
from contextlib import asynccontextmanager
from app.core.config import Settings
from app.main import create_app
from app.resources import HostSample
import os

class FixtureRuntime:
    async def list_models(self) -> list[dict[str, str | int]]:
        return [{'name': 'i01-fixture:1', 'size': 1073741824}]
    async def running_models(self) -> list[dict[str, str | int]]:
        return [{'name': 'i01-fixture:1', 'size': 1073741824}]
    async def close(self) -> None:
        pass

class FixtureMonitor:
    def read(self) -> HostSample:
        return HostSample(123, 16 * 1024**3, 8 * 1024**3, 0, 12.5, 100 * 1024**3, 'normal', 'synthetic', 64 * 1024**2, 30)

settings = Settings(api_token=os.environ['MOSAIC_I01_FIXTURE_TOKEN'], database_path=':memory:', neural_warmup=False,
                    automation_enabled=False, allowed_roots=(), allowed_applications=())
app = create_app(settings, FixtureRuntime())
original_lifespan = app.router.lifespan_context
@asynccontextmanager
async def lifespan(application):
    async with original_lifespan(application):
        application.state.resources.monitor = FixtureMonitor()
        yield
app.router.lifespan_context = lifespan
