"""The only execution path for registered tools."""

import asyncio
from collections.abc import Callable
from dataclasses import dataclass, replace
import json
import time
from typing import Any

from pydantic import ValidationError

from app.security.approvals import ApprovalError, ApprovalManager
from app.security.audit import AuditLog
from app.security.permissions import Decision, PermissionManager
from app.tools.base import ToolContext
from app.tools.registry import ToolRegistry


class ToolExecutionError(RuntimeError):
    def __init__(self, message: str, category: str, status_code: int | None = None) -> None:
        super().__init__(message)
        self.category = category
        self.status_code = status_code


@dataclass
class ToolInvocation:
    state: str
    tool_id: str
    result: dict[str, Any] | None = None
    approval_id: str | None = None
    approval_expires_in: int | None = None
    safe_arguments: dict[str, Any] | None = None


class ToolExecutor:
    def __init__(
        self,
        registry: ToolRegistry,
        permissions: PermissionManager,
        approvals: ApprovalManager,
        audit: AuditLog,
        *,
        max_result_bytes: int = 32_768,
    ) -> None:
        self.registry = registry
        self.permissions = permissions
        self.approvals = approvals
        self.audit = audit
        self.max_result_bytes = max_result_bytes

    async def invoke(
        self,
        tool_id: str,
        raw_arguments: dict[str, Any],
        context: ToolContext,
        approval_id: str | None = None,
        timeout_cap: float | None = None,
        before_dispatch: Callable[[], None] | None = None,
        require_fresh_approval: bool = False,
    ) -> ToolInvocation:
        plugins = context.services.get('plugins')
        policy = context.services.get('policy')
        try:
            try:
                tool = self.registry.get(tool_id)
            except KeyError:
                tool = plugins.lookup(tool_id) if plugins else None
                if tool is None:
                    raise
        except KeyError as exc:
            self.audit.record(
                tool_id="mcp_unknown" if tool_id.startswith("mcp_") else "unknown",
                conversation_id=context.conversation_id,
                decision=Decision.DENY.value, execution_result="denied", error_category="unknown_tool",
            )
            raise ToolExecutionError("Unknown tool", "unknown_tool") from exc
        try:
            arguments = tool.input_model.model_validate(raw_arguments)
        except ValidationError as exc:
            self.audit.record(
                tool_id=tool_id, conversation_id=context.conversation_id,
                decision=Decision.DENY.value, execution_result="denied", error_category="invalid_arguments",
            )
            raise ToolExecutionError("Invalid tool arguments", "invalid_arguments") from exc

        binding = {}
        try:
            if plugins:
                from app.plugins.manager import native_owner
                owner = native_owner(tool_id)
                if owner:
                    row = plugins.row(owner)
                    if not row['enabled']:
                        raise ToolExecutionError('Plugin is disabled','plugin_disabled')
                    binding = {'plugin':owner,'generation':row['generation'],
                               'scope':'owner' if context.visible_tools is None else 'conversation'}
            if hasattr(tool,'approval_binding'):
                binding = tool.approval_binding(arguments,context)
        except ToolExecutionError as exc:
            self.audit.record(tool_id=tool_id,conversation_id=context.conversation_id,decision='deny',
                              execution_result='denied',error_category=exc.category)
            raise
        if binding and (tool_id.startswith('mcp_') or tool_id.startswith('music_')):
            decision = Decision.REQUIRE_APPROVAL
        else:
            decision = self.permissions.evaluate(tool_id, tool.required_permissions, arguments)
        if decision == Decision.DENY:
            self.audit.record(
                tool_id=tool_id, conversation_id=context.conversation_id,
                decision=decision.value, execution_result="denied", error_category="permission_denied",
            )
            raise ToolExecutionError("Permission denied", "permission_denied")
        if tool.requires_approval:
            decision = Decision.REQUIRE_APPROVAL
        if context.personal_desktop_command and not require_fresh_approval:
            key = {'system_volume_set':'System volume', 'display_awake_start':'Display keep-awake'}.get(tool_id)
            if tool_id == 'applications_launch':
                key = getattr(arguments, 'application', None)
            mode = self.permissions.desktop_policy.get(key) if key else None
            if mode == 'never':
                raise ToolExecutionError("Permission denied", "permission_denied")
            if mode == 'always' and approval_id is None:
                decision = Decision.ALLOW

        if require_fresh_approval and decision != Decision.REQUIRE_APPROVAL:
            raise ToolExecutionError("Fresh approval required", "automation_fresh_approval_required")
        validated_arguments = arguments.model_dump(mode="json")
        if policy and policy.secret_data(validated_arguments):
            self.audit.record(tool_id=tool_id, conversation_id=context.conversation_id, decision='deny',
                              execution_result='denied', error_category='secret_tool_argument')
            raise ToolExecutionError('Secret tool arguments withheld', 'secret_tool_argument')
        approval_arguments = {'arguments':validated_arguments,'binding':binding} if binding else validated_arguments
        if decision == Decision.REQUIRE_APPROVAL and approval_id is None:
            approval = self.approvals.create(context.conversation_id, tool_id, approval_arguments)
            self.audit.record(
                tool_id=tool_id, conversation_id=context.conversation_id,
                decision=decision.value, approval_outcome="requested", execution_result="pending",
            )
            return ToolInvocation(
                state="approval_required",
                tool_id=tool_id,
                approval_id=approval.id,
                approval_expires_in=self.approvals.ttl_seconds,
                safe_arguments=validated_arguments,
            )
        if decision != Decision.REQUIRE_APPROVAL and approval_id is not None:
            raise ToolExecutionError("Unexpected approval for this action", "approval_mismatch")
        if decision == Decision.REQUIRE_APPROVAL:
            try:
                approval = self.approvals.consume(
                    approval_id or "", context.conversation_id, tool_id, approval_arguments
                )
            except ApprovalError as exc:
                self.audit.record(
                    tool_id=tool_id, conversation_id=context.conversation_id,
                    decision=decision.value, approval_outcome="invalid", execution_result="denied",
                    error_category="approval_invalid",
                )
                raise ToolExecutionError("Approval is invalid, expired, or already used", "approval_invalid") from exc
        else:
            approval = None

        started = time.monotonic()
        try:
            timeout = min(tool.timeout_seconds, timeout_cap) if timeout_cap is not None else tool.timeout_seconds
            if timeout <= 0:
                raise asyncio.TimeoutError
            async with asyncio.timeout(timeout):
                if plugins and binding:
                    row = plugins.row(binding['plugin'])
                    if not row['enabled'] or row['generation'] != binding['generation']:
                        raise ToolExecutionError('Plugin permission changed','plugin_capability_changed')
                if before_dispatch is not None:
                    before_dispatch()
                    context = replace(context, before_dispatch=before_dispatch)
                output = await tool.execute(arguments, context)
            validated_output = tool.output_model.model_validate(output)
            result = validated_output.model_dump(mode="json")
            if policy and policy.secret_data(result):
                raise ToolExecutionError("Secret tool result withheld", "secret_tool_result")
            if len(json.dumps(result, ensure_ascii=False).encode("utf-8")) > self.max_result_bytes:
                raise ToolExecutionError("Tool result exceeds size limit", "result_too_large")
        except asyncio.CancelledError:
            self.audit.record(tool_id=tool_id,conversation_id=context.conversation_id,decision=decision.value,
                              execution_result='cancelled',error_category='cancelled')
            raise
        except asyncio.TimeoutError as exc:
            self.audit.record(
                tool_id=tool_id, conversation_id=context.conversation_id, decision=decision.value,
                approval_outcome="approved" if approval else None, execution_result="failed",
                duration_seconds=round(time.monotonic() - started, 6), error_category="timeout",
            )
            raise ToolExecutionError("Tool execution timed out", "timeout") from exc
        except ToolExecutionError as exc:
            self.audit.record(
                tool_id=tool_id, conversation_id=context.conversation_id, decision=decision.value,
                approval_outcome="approved" if approval else None, execution_result="failed",
                duration_seconds=round(time.monotonic() - started, 6), error_category=exc.category,
            )
            raise
        except Exception as exc:
            self.audit.record(
                tool_id=tool_id, conversation_id=context.conversation_id, decision=decision.value,
                approval_outcome="approved" if approval else None, execution_result="failed",
                duration_seconds=round(time.monotonic() - started, 6),
                error_category=type(exc).__name__.lower(),
            )
            raise ToolExecutionError("Tool execution failed", "execution_error") from exc

        self.audit.record(
            tool_id=tool_id, conversation_id=context.conversation_id, decision=decision.value,
            approval_outcome="approved" if approval else None, execution_result="succeeded",
            duration_seconds=round(time.monotonic() - started, 6),
        )
        return ToolInvocation(state="completed", tool_id=tool_id, result=result)
