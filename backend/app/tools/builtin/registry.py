"""Construction of MOSAIC's explicit built-in tool registry."""

from app.tools.builtin.applications import LaunchApplicationTool, InstalledApplicationsTool
from app.tools.builtin.display_awake import DisplayAwakeStart,DisplayAwakeStop,DisplayAwakeStatus
from app.tools.builtin.files import (
    FileAccess,
    FileMetadataTool,
    ListDirectoryTool,
    ReadTextFileTool,
    SearchFilesTool,
)
from app.tools.builtin.system import (
    BatteryTool, LocalClockTool, SetVolumeTool,
    CpuUsageTool,
    DiskTool,
    MemoryTool,
    ResourceStatusTool,
    OperatingSystemTool,
    RunningOllamaModelsTool,
    UptimeTool,
)
from app.tools.registry import ToolRegistry
from app.knowledge.tool import IngestDocumentTool
from app.projects.tool import ProjectReadTool,ProjectRegisterTool


def build_registry() -> ToolRegistry:
    registry = ToolRegistry()
    for tool in (
        InstalledApplicationsTool(), LocalClockTool(), SetVolumeTool(), DisplayAwakeStart(),DisplayAwakeStop(),DisplayAwakeStatus(),ResourceStatusTool(), CpuUsageTool(), MemoryTool(), BatteryTool(), DiskTool(), OperatingSystemTool(),
        UptimeTool(), RunningOllamaModelsTool(), ListDirectoryTool(), SearchFilesTool(),
        ReadTextFileTool(), FileMetadataTool(), LaunchApplicationTool(), IngestDocumentTool(),ProjectReadTool(),ProjectRegisterTool(),
    ):
        registry.register(tool)
    return registry


__all__ = ["FileAccess", "build_registry"]
