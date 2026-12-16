"""Read-only local system monitoring tools."""

from datetime import timedelta
import asyncio
import platform
import sys
from pydantic import Field
import shutil
import time

import psutil

from app.security.permissions import PermissionRequirement
from app.tools.base import RiskLevel, Tool, ToolContext
from app.tools.schemas import EmptyInput, ObjectOutput


SYSTEM_READ = (PermissionRequirement("system", "read"),)


class CpuUsageTool(Tool):
    tool_id = "system_cpu_usage"
    description = "Read a brief system-wide CPU utilization measurement."
    input_model = EmptyInput
    output_model = ObjectOutput
    risk = RiskLevel.LOW
    required_permissions = SYSTEM_READ
    timeout_seconds = 2

    async def execute(self, arguments, context: ToolContext) -> ObjectOutput:
        try:
            value = psutil.cpu_percent(interval=0.1)
        except (OSError, PermissionError, NotImplementedError):
            value = None
        return ObjectOutput(result={"available": value is not None, "cpu_percent": value})


class MemoryTool(Tool):
    tool_id = "system_memory"
    description = "Read total and currently available physical memory."
    input_model = EmptyInput
    output_model = ObjectOutput
    risk = RiskLevel.LOW
    required_permissions = SYSTEM_READ

    async def execute(self, arguments, context: ToolContext) -> ObjectOutput:
        try:
            memory = psutil.virtual_memory()
        except (OSError, PermissionError, NotImplementedError):
            return ObjectOutput(result={"available": False, "total_bytes": None, "available_bytes": None})
        return ObjectOutput(result={"available": True, "total_bytes": memory.total, "available_bytes": memory.available})


class BatteryTool(Tool):
    tool_id = "system_battery"
    description = "Read battery percentage and charging state when the device reports them."
    input_model = EmptyInput
    output_model = ObjectOutput
    risk = RiskLevel.LOW
    required_permissions = SYSTEM_READ

    async def execute(self, arguments, context: ToolContext) -> ObjectOutput:
        try:
            battery = psutil.sensors_battery()
        except (OSError, NotImplementedError):
            battery = None
        if battery is None:
            return ObjectOutput(result={"available": False, "percentage": None, "charging": None})
        return ObjectOutput(result={
            "available": True,
            "percentage": round(battery.percent, 1),
            "charging": battery.power_plugged,
        })


class DiskTool(Tool):
    tool_id = "system_disk"
    description = "Read total and available capacity for the system volume."
    input_model = EmptyInput
    output_model = ObjectOutput
    risk = RiskLevel.LOW
    required_permissions = SYSTEM_READ

    async def execute(self, arguments, context: ToolContext) -> ObjectOutput:
        try:
            disk = shutil.disk_usage("/")
        except OSError:
            return ObjectOutput(result={"available": False, "total_bytes": None, "available_bytes": None})
        return ObjectOutput(result={"available": True, "total_bytes": disk.total, "available_bytes": disk.free})


class OperatingSystemTool(Tool):
    tool_id = "system_macos_version"
    description = "Read the operating system name and macOS version without device identifiers."
    input_model = EmptyInput
    output_model = ObjectOutput
    risk = RiskLevel.LOW
    required_permissions = SYSTEM_READ

    async def execute(self, arguments, context: ToolContext) -> ObjectOutput:
        version, _, _ = platform.mac_ver()
        return ObjectOutput(result={"system": platform.system(), "version": version or None})


class UptimeTool(Tool):
    tool_id = "system_uptime"
    description = "Read approximate system uptime."
    input_model = EmptyInput
    output_model = ObjectOutput
    risk = RiskLevel.LOW
    required_permissions = SYSTEM_READ

    async def execute(self, arguments, context: ToolContext) -> ObjectOutput:
        try:
            seconds = max(0, int(time.time() - psutil.boot_time()))
        except (OSError, PermissionError, NotImplementedError):
            return ObjectOutput(result={"available": False, "seconds": None, "human": None})
        return ObjectOutput(result={"available": True, "seconds": seconds, "human": str(timedelta(seconds=seconds))})


class RunningOllamaModelsTool(Tool):
    tool_id = "system_ollama_models"
    description = "List Ollama models currently loaded in memory."
    input_model = EmptyInput
    output_model = ObjectOutput
    risk = RiskLevel.LOW
    required_permissions = SYSTEM_READ

    async def execute(self, arguments, context: ToolContext) -> ObjectOutput:
        models = await context.services["ollama"].running_models()
        return ObjectOutput(result={"models": [
            {key: item[key] for key in ("name", "size", "size_vram", "expires_at") if key in item}
            for item in models
        ]})


class ResourceStatusTool(Tool):
    tool_id = 'system_resource_status'
    description = 'Read bounded backend resource telemetry and policy counters.'
    input_model = EmptyInput
    output_model = ObjectOutput
    risk = RiskLevel.LOW
    required_permissions = SYSTEM_READ
    expose_to_model = False  # Dashboard diagnostics, not extra prompt context.
    timeout_seconds = 4

    async def execute(self, arguments, context: ToolContext) -> ObjectOutput:
        manager = context.services.get('resources')
        return ObjectOutput(result=await manager.status() if manager else {'available':False})


class LocalClockTool(Tool):
    tool_id = "system_clock"
    description = "Read the current local system date, time and UTC offset."
    input_model = EmptyInput
    output_model = ObjectOutput
    risk = RiskLevel.LOW
    required_permissions = SYSTEM_READ
    expose_to_model = False

    async def execute(self, arguments, context: ToolContext) -> ObjectOutput:
        from datetime import datetime
        current = datetime.now().astimezone()
        return ObjectOutput(result={"local": current.strftime("%A, %d %B %Y, %I:%M %p %Z"),
                                    "instant": current.isoformat(timespec="seconds")})


class VolumeInput(EmptyInput):
    level: int = Field(strict=True, ge=0, le=100)


class SetVolumeTool(Tool):
    tool_id = "system_volume_set"
    description = "Set the macOS output volume and read back the resulting level."
    input_model = VolumeInput
    output_model = ObjectOutput
    risk = RiskLevel.HIGH
    requires_approval = True
    expose_to_model = False
    required_permissions = (PermissionRequirement("system", "volume"),)

    async def execute(self, arguments: VolumeInput, context: ToolContext) -> ObjectOutput:
        if sys.platform != "darwin":
            raise RuntimeError("System volume control requires macOS")
        process = await asyncio.create_subprocess_exec(
            "/usr/bin/osascript", "-e", f"set volume output volume {arguments.level}",
            "-e", "output volume of (get volume settings)", env={},
            stdin=asyncio.subprocess.DEVNULL, stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.DEVNULL,
        )
        try:
            stdout, _ = await process.communicate()
        finally:
            if process.returncode is None:
                process.kill()
                await process.wait()
        if process.returncode or not stdout.strip().isdigit() or not 0 <= int(stdout) <= 100:
            raise RuntimeError("System volume readback unavailable")
        return ObjectOutput(result={"level": int(stdout)})
