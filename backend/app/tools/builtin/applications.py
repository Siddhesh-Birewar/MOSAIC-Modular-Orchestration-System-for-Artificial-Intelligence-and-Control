"""Allowlisted application launcher; launches always require approval."""

import asyncio
import sys
import plistlib
import os
import pwd
from pathlib import Path

from app.security.permissions import PermissionRequirement
from app.tools.base import RiskLevel, Tool, ToolContext
from app.tools.schemas import ApplicationInput, ObjectOutput


DESKTOP_ACTION_PERMISSIONS = ('System volume', 'Display keep-awake', 'Task commands')

APPLICATION_CANDIDATES = {
    "Visual Studio Code": ("/Applications/Visual Studio Code.app",),
    "Ollama": ("/Applications/Ollama.app",),
    "Finder": ("/System/Library/CoreServices/Finder.app",),
    "Calculator": ("/System/Applications/Calculator.app",),
    "Notes": ("/System/Applications/Notes.app",),
    "Safari": ("/System/Applications/Safari.app", "/Applications/Safari.app"),
    "Google Chrome": ("/Applications/Google Chrome.app",),
}


def installed_application_path(name: str) -> str | None:
    fixed = next((path for path in APPLICATION_CANDIDATES.get(name, ()) if Path(path).is_dir()), None)
    if fixed or name != "Visual Studio Code" or sys.platform != "darwin":
        return fixed
    for root in (Path("/Applications"), Path(pwd.getpwuid(os.getuid()).pw_dir) / "Applications"):
        for filename in ("Visual Studio Code.app", "Code.app"):
            bundle = root / filename
            try:
                with (bundle / "Contents/Info.plist").open("rb") as info:
                    if plistlib.load(info).get("CFBundleIdentifier") == "com.microsoft.VSCode":
                        return str(bundle)
            except (OSError, ValueError, AttributeError, plistlib.InvalidFileException):
                continue
    return None


class LaunchApplicationTool(Tool):
    tool_id = "applications_launch"
    description = "Open one named, allowlisted macOS application after explicit user approval."
    input_model = ApplicationInput
    output_model = ObjectOutput
    risk = RiskLevel.HIGH
    required_permissions = (PermissionRequirement("application", "launch"),)
    timeout_seconds = 3
    requires_approval = True

    async def execute(self, arguments, context: ToolContext) -> ObjectOutput:
        name = arguments.application
        if sys.platform != "darwin":
            raise RuntimeError("macOS application launching is unavailable")
        if name not in context.services["allowed_applications"]:
            raise PermissionError("Application is not on the configured allowlist")
        installed = installed_application_path(name)
        if installed is None:
            raise FileNotFoundError("Allowlisted application is not installed")
        process = await asyncio.create_subprocess_exec(
            "/usr/bin/open", "-a", installed, env={}, stdin=asyncio.subprocess.DEVNULL,
            stdout=asyncio.subprocess.DEVNULL, stderr=asyncio.subprocess.DEVNULL,
        )
        try:
            if await process.wait() != 0:
                raise RuntimeError("Application launch submission failed")
        finally:
            if process.returncode is None:
                process.kill()
                await process.wait()
        return ObjectOutput(result={"application": name, "status": "launch_requested"})


from app.tools.schemas import EmptyInput


class InstalledApplicationsTool(Tool):
    tool_id = "system_known_applications"
    description = "Check installation of registered applications only."
    input_model = EmptyInput
    output_model = ObjectOutput
    risk = RiskLevel.LOW
    required_permissions = (PermissionRequirement("system", "read"),)
    expose_to_model = False

    async def execute(self, arguments, context: ToolContext) -> ObjectOutput:
        return ObjectOutput(result={name: installed_application_path(name) is not None
                                    for name in APPLICATION_CANDIDATES})
