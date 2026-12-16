"""Single local scheduler owner, bounded dispatch, and durable workflow state."""

import asyncio
from collections.abc import Callable
from dataclasses import dataclass
import json
import logging
import os
from pathlib import Path
import time
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.resources import ResourceManager
from uuid import uuid4

from app.automation.actions import Actions
from app.automation.contracts import Compute, Condition, Definition, Gate, Notify, Plugin, Query, ReadTool, encoded
from app.automation.schedule import advance, display
from app.automation.store import ACTIVE, Store
from app.knowledge.types import KnowledgeError
from app.security.approvals import ApprovalError, ApprovalManager
from app.security.file_lock import acquire_file_lock
from app.tools.base import ToolContext
from app.tools.executor import ToolExecutionError

log = logging.getLogger(__name__)
RUN_LIMIT = 2
POLL_LIMIT = 2
TICK_SECONDS = 5
MAX_QUEUED = 24
SIDE_EFFECT_FREE_FAILURES = {'invalid_arguments','permission_denied','plugin_disabled',
    'plugin_capability_changed','plugin_capability_not_approved','approval_invalid','mcp_schema_unsupported',
    'mcp_schema_invalid','mcp_open_object_unsupported','mcp_duplicate_capability','mcp_secret_metadata',
    'music_unavailable','music_automation_denied','plugin_rate_limited','plugin_busy',
    'automation_authorization_changed','automation_tool_permission_or_arguments','automation_secret_input'}


@dataclass
class Pending:
    automation_id: str
    revision: int
    id: str
    run: str
    step: str
    title: str
    tool: str | None
    expires: float
    arguments: dict | None


class Ownership:
    """Nonblocking kernel lock on a private companion file, released on process exit."""

    def __init__(self, path: str) -> None:
        self.path = path
        self.fd: int | None = None
        self.held = False
        self.error: str | None = None

    def acquire(self) -> bool:
        if self.held:
            return True
        if self.path == ':memory:':
            self.held = True  # Each connection owns a different in-memory database.
            return True
        try:
            database = Path(self.path).resolve(strict=True)
            if database.stat().st_nlink != 1:
                raise OSError('Use a single filesystem name for the automation database')
            fd = acquire_file_lock(database.with_name(database.name+'.automation.lock'))
        except (AttributeError, OSError) as exc:
            self.error = 'another_scheduler' if isinstance(exc, BlockingIOError) else 'ownership_unavailable'
            return False
        self.fd, self.held, self.error = fd, True, None
        return True

    def close(self) -> None:
        if self.fd is not None:
            os.close(self.fd)
            self.fd = None
        self.held = False


class Scheduler:
    def __init__(self, actions: Actions, approvals: ApprovalManager, timezone: str,
                 *, reminders_only: bool=False, clock: Callable[[], float] = time.time, enabled: bool = True, resources: 'ResourceManager | None' = None) -> None:
        self.reminders_only = reminders_only
        self.resources = resources
        self.actions, self.db, self.approvals = actions, actions.db, approvals
        self.clock, self.enabled = clock, enabled
        self.store = Store(actions, clock, timezone)
        self.owner = Ownership(self.db.path)
        self.wake = asyncio.Event()
        self.loop_task: asyncio.Task | None = None
        self.runs: dict[str, asyncio.Task] = {}
        self.polls: dict[str, asyncio.Task] = {}
        self.pending: dict[str, Pending] = {}
        self.recovered = 0
        self.last_tick: float | None = None
        self.closing = False
        self.error: str | None = None

    def acquire(self) -> bool:
        if self.owner.held:
            return True
        if self.enabled and self.owner.acquire():
            try:
                self.recovered = self.store.recover()
            except Exception:
                self.owner.close()
                raise
            return True
        return False

    def start(self) -> None:
        if self.enabled:
            self.acquire()
            self.loop_task = asyncio.create_task(self.loop())

    def require_owner(self) -> None:
        if self.closing or not self.owner.held or self.error:
            raise KnowledgeError('automation_scheduler_unavailable', 409)

    def status(self) -> dict:
        return {'enabled': self.enabled, 'owner': self.owner.held, 'closing': self.closing,
                'error': self.error or self.owner.error, 'active_runs': len(self.runs),
                'active_polls': len(self.polls), 'pending_approvals': len(self.pending),
                'last_tick': display(self.last_tick), 'recovered': self.recovered,
                'run_limit': RUN_LIMIT, 'poll_limit': POLL_LIMIT, 'tick_seconds': TICK_SECONDS}

    async def loop(self) -> None:
        while True:
            self.wake.clear()
            delay = 15
            try:
                acquired = self.acquire()
                self.error = None
                if acquired:
                    delay = TICK_SECONDS
                    delay = self.tick()
            except Exception:
                if not self.error:
                    log.error('Automation scheduler state error')
                self.error = 'scheduler_state_error'
            try:
                await asyncio.wait_for(self.wake.wait(), delay)
            except TimeoutError:
                pass

    def permitted_schedule(self, row: dict, definition: Definition) -> bool:
        if not self.reminders_only:return True
        if definition.trigger.kind!='once' or len(definition.workflow)!=1 or not isinstance(definition.workflow[0],Notify):
            return False
        with self.db.transaction() as conn:
            return conn.execute("""SELECT 1 FROM personal_tasks WHERE automation_id=?
                AND state='open' AND approved_at IS NOT NULL AND remind_at IS NOT NULL""",(row['id'],)).fetchone() is not None

    def tick(self) -> float:
        self.require_owner()
        now = self.last_tick = self.clock()
        with self.db.transaction() as conn:
            rows = [dict(row) for row in conn.execute("""SELECT * FROM automations
                WHERE enabled=1 AND next_due<=? ORDER BY next_due,id""", (now,))]
        for row in rows:
            definition = self.store.definition(row)
            if not self.permitted_schedule(row,definition): continue
            if isinstance(definition.trigger, Condition):
                identity = row['id']
                if identity not in self.polls and len(self.polls) < POLL_LIMIT:
                    if self.resources and not self.resources.background_allowed():
                        continue  # Leave next_due unchanged; retry next tick, never replay actions.
                    self.track(self.polls, identity, self.poll(row, definition, now))
            else:
                self.schedule(row, definition, now)
        with self.db.transaction() as conn:
            ready = conn.execute("""SELECT id FROM automation_runs WHERE state='queued' AND ready<=?
                ORDER BY ready,rowid LIMIT ?""", (now, max(0, RUN_LIMIT-len(self.runs)))).fetchall()
        for (identity,) in ready:
            if identity not in self.runs:
                self.track(self.runs, identity, self.execute(identity))

        # A known future due time can wake the scheduler before its clock-check interval.
        # Ignore slots already being processed so a busy pool never causes a spin.
        with self.db.transaction() as conn:
            deadline = conn.execute("""SELECT min(due) FROM (
                SELECT min(next_due) AS due FROM automations WHERE enabled=1 AND next_due>?
                UNION ALL SELECT min(ready) FROM automation_runs WHERE state='queued' AND ready>?)""",
                (now, now)).fetchone()[0]
        return TICK_SECONDS if deadline is None else min(TICK_SECONDS, max(.02, deadline-self.clock()))

    def track(self, tasks: dict, identity: str, work) -> None:
        task = tasks[identity] = asyncio.create_task(work)
        def done(finished):
            tasks.pop(identity, None)
            if not finished.cancelled() and finished.exception() is not None:
                log.error('Automation task state error')
            self.wake.set()
        task.add_done_callback(done)

    def validated(self, row: dict, definition: Definition) -> None:
        if not self.permitted_schedule(row,definition):
            raise KnowledgeError('automation_authorization_changed',403)
        current = self.store.get(row['id'])
        if not current['enabled'] or current['revision'] != row['revision'] or current['grant'] != row['grant']:
            raise KnowledgeError('automation_authorization_changed', 403)
        if current['grant'] != self.actions.authorization(row['id'], row['revision'], definition):
            raise KnowledgeError('automation_authorization_changed', 403)

    def dispatch_check(self, row: dict, definition: Definition, run_id: str) -> None:
        task = self.runs.get(run_id)
        if task is None or task.cancelling():
            raise ToolExecutionError('Automation dispatch cancelled', 'automation_authorization_changed')
        try:
            self.validated(row, definition)
        except KnowledgeError as exc:
            raise ToolExecutionError('Automation authorization changed', 'automation_authorization_changed') from exc

    def enqueue(self, conn, row, due, slot, now) -> str | None:
        if conn.execute("SELECT count(*) FROM automation_runs WHERE state='queued'").fetchone()[0] >= MAX_QUEUED:
            return self.store.queue(conn, row, due, slot, now, 'skipped', 'queue_limit')
        identity = self.store.queue(conn, row, due, slot, now)
        if identity is None:
            self.store.queue(conn, row, due, slot, now, 'skipped', 'automation_busy')
        return identity

    def schedule(self, row: dict, definition: Definition, now: float) -> None:
        due = row['next_due']
        missed = now-due > definition.grace_seconds
        slot = 'time:'+str(due)
        with self.db.transaction() as conn:
            self.store.update_schedule(conn, row, due, next_due=advance(definition, due, now))
            if missed and (definition.missed != 'once' or definition.sensitive):
                rid = self.store.queue(conn, row, due, slot, now, 'skipped', 'missed')
                if rid and definition.missed == 'notify':
                    self.store.inbox(conn, row, 'missed:'+rid, 'Automation missed',
                                     'The backend missed a scheduled occurrence.', 'warning', run_id=rid)
            else:
                self.enqueue(conn, row, due, slot, now)

    async def poll(self, row: dict, definition: Definition, now: float) -> None:
        try:
            self.validated(row, definition)
            value = await self.actions.poll(definition, row['id'], now)
            self.validated(row, definition)
            error = None if value is not None else 'observation_unavailable'
        except (KnowledgeError, ToolExecutionError, TimeoutError):
            value, error = None, 'observation_failed'
        except Exception:
            value, error = None, 'observation_failed'
            log.error('Automation observation error')
        if not self.permitted_schedule(row,definition):
            raise KnowledgeError('automation_authorization_changed',403)
        current = self.store.get(row['id'])
        if current['revision'] != row['revision'] or not current['enabled']:
            return
        due, end = row['next_due'], self.clock()
        with self.db.transaction() as conn:
            changes = {'next_due': advance(definition, due, end), 'poll_error': error}
            if value is not None:
                previous = json.loads(row['observation']) if row['observation'] is not None else None
                edge = value is True and previous is not True if isinstance(value, bool) else (
                    previous is not None and value != previous)
                changes['observation'] = encoded(value)
                if edge and (row['last_edge'] is None or end-row['last_edge'] >= definition.trigger.cooldown_seconds):
                    run_id = self.enqueue(conn, row, due, 'edge:'+str(due), end)
                    if run_id:
                        changes['last_edge'] = end
            elif not row['poll_error']:
                key = f"poll:{row['id']}:{row['revision']}:{due}"
                self.store.inbox(conn, row, key, 'Automation observation unavailable',
                                 'A condition could not be checked. No workflow was started.', 'warning')
            self.store.update_schedule(conn, row, due, **changes)

    def manual(self, identity: str, revision: int) -> dict:
        self.require_owner()
        row = self.store.get(identity)
        if row['revision'] != revision:
            raise KnowledgeError('automation_revision_changed', 409)
        definition = self.store.definition(row)
        self.validated(row, definition)
        now = self.clock()
        with self.db.transaction() as conn:
            if conn.execute("""SELECT 1 FROM automation_runs WHERE automation_id=? AND slot LIKE 'manual:%'
                AND trigger_time>? LIMIT 1""", (identity, now-5)).fetchone():
                raise KnowledgeError('automation_manual_rate_limited', 429)
            run_id = self.enqueue(conn, row, now, 'manual:'+str(uuid4()), now)
            if run_id is None:
                raise KnowledgeError('automation_busy_or_queue_full', 409)
        self.wake.set()
        return self.store.run_view(self.store.run(run_id), definition.timezone)

    def write_step(self, rid: str, steps: list[dict], *, state: str = 'running', external: bool = False) -> None:
        with self.db.transaction() as conn:
            conn.execute('UPDATE automation_runs SET steps=?,state=?,external_inflight=? WHERE id=?',
                         (encoded(steps), state, int(external), rid))

    def pending_view(self) -> list[dict]:
        return [{'id': value.id, 'run_id': value.run, 'step_id': value.step, 'title': value.title,
                 'automation_id':value.automation_id, 'revision':value.revision,
                 'tool': value.tool, 'arguments':value.arguments, 'expires_in_seconds': max(0, int(value.expires-time.monotonic()))}
                for value in self.pending.values() if value.expires > time.monotonic()]

    def decide(self, identity: str, approved: bool) -> None:
        self.require_owner()
        pending = self.pending.get(identity)
        if pending is None:
            raise KnowledgeError('automation_approval_unavailable', 409)
        task = self.runs.get(pending.run)
        if task is None or task.cancelling():
            raise KnowledgeError('automation_approval_unavailable', 409)
        try:
            row = self.store.get(pending.automation_id)
            if row['revision'] != pending.revision or self.store.run(pending.run)['state'] != 'waiting_for_approval':
                raise KnowledgeError('automation_approval_unavailable', 409)
            self.validated(row, self.store.definition(row))
            self.approvals.decide(identity, approved)
        except (ApprovalError, KnowledgeError) as exc:
            raise KnowledgeError('automation_approval_unavailable', 409) from exc

    async def wait_for_approval(self, row: dict, rid: str, steps: list[dict], approval_id: str,
                                title: str, tool: str | None, arguments: dict | None) -> None:
        step = steps[-1]
        approval = self.approvals.get(approval_id)
        self.pending[approval_id] = Pending(row['id'], row['revision'], approval_id, rid, step['id'],
            self.actions.policy.output(self.actions.policy.context(title), 'Automation approval'),
            tool, approval.expires_at, arguments)
        step['approval'] = 'pending'
        self.write_step(rid, steps, state='waiting_for_approval')
        with self.db.transaction() as conn:
            self.store.inbox(conn, row, f"approval:{rid}:{step['id']}", 'Automation approval required',
                             'Review the pending approval before its timeout.', 'warning', run_id=rid)
        try:
            decision = await self.approvals.wait(approval_id)
            if decision.state != 'approved':
                step['approval'] = 'rejected'
                raise KnowledgeError('automation_approval_rejected', 409)
            step['approval'] = 'approved'
        except ApprovalError as exc:
            step['approval'] = 'expired'
            raise KnowledgeError('automation_approval_expired', 409) from exc
        finally:
            self.pending.pop(approval_id, None)
            if step['approval'] != 'approved':
                self.revoke(approval_id)

    def revoke(self, approval_id: str) -> None:
        self.approvals.revoke(approval_id)

    async def perform(self, step, row, definition, run, steps, outputs) -> dict:
        rid = run['id']
        ctx = ToolContext(f"automation:{rid}:{row['revision']}:{step.id}", self.actions.services)
        if isinstance(step, ReadTool):
            return await self.actions.system(step.tool, ctx)
        if isinstance(step, Query):
            return await self.actions.query(definition, ctx, step.source, step.query, self.clock())
        if isinstance(step, Compute):
            if any(type(outputs[key].get('count')) is not int for key in step.depends_on):
                raise KnowledgeError('automation_missing_numeric_count', 422)
            return {'count': sum(outputs[key]['count'] for key in step.depends_on)}
        if isinstance(step, Notify):
            message = step.message
            for key in step.depends_on:
                output = outputs[key]
                # Fixed scalar metadata only. Never publish third-party or document text.
                fields = [f'{name}={output[name]}' for name in (
                    'count','due','revision','percentage','available_bytes','seconds') if name in output]
                if fields:
                    message += '\n'+key+': '+', '.join(fields)
            self.validated(row, definition)
            with self.db.transaction() as conn:
                self.store.inbox(conn, row, f'run:{rid}:{step.id}', step.title, message, step.severity, run_id=rid)
            return {}
        if isinstance(step, Gate):
            binding = {'run': rid, 'grant': row['grant'], 'step': step.id}
            approval = self.approvals.create(ctx.conversation_id, 'automation_gate', binding)
            try:
                await self.wait_for_approval(row, rid, steps, approval.id, step.title, None, None)
                self.validated(row, definition)
                self.approvals.consume(approval.id, ctx.conversation_id, 'automation_gate', binding)
            finally:
                self.revoke(approval.id)
            return {}
        assert isinstance(step, Plugin)
        executor = self.actions.executor
        invocation = await executor.invoke(step.tool, step.arguments, ctx, require_fresh_approval=True)
        if invocation.state != 'approval_required':
            raise KnowledgeError('automation_fresh_approval_required', 403)
        aid = invocation.approval_id
        try:
            await self.wait_for_approval(row, rid, steps, aid, step.tool, step.tool, invocation.safe_arguments)
            self.validated(row, definition)
            # A process crash after this marker cannot prove whether an external call took effect.
            self.write_step(rid, steps, external=True)
            await executor.invoke(step.tool, step.arguments, ctx, aid,
                                  before_dispatch=lambda: self.dispatch_check(row, definition, rid),
                                  require_fresh_approval=True)
            self.write_step(rid, steps)
        finally:
            self.revoke(aid)
        return {}

    async def execute(self, identity: str) -> None:
        run = self.store.run(identity)
        if run['state'] != 'queued':
            return
        row = self.store.get(run['automation_id'])
        definition = self.store.definition(row)
        steps: list[dict] = []
        outputs: dict[str, dict] = {}
        started = time.monotonic()
        now = self.clock()
        with self.db.transaction() as conn:
            conn.execute("UPDATE automation_runs SET state='running',start=?,steps='[]' WHERE id=?", (now, identity))
        state, error = 'succeeded', None
        retryable = False
        try:
            async with asyncio.timeout(definition.timeout_seconds):
                if run['revision'] != row['revision']:
                    raise KnowledgeError('automation_authorization_changed', 403)
                for step in definition.workflow:
                    self.validated(row, definition)
                    steps.append({'id': step.id, 'state': 'running'})
                    self.write_step(identity, steps)
                    result = await self.perform(step, row, definition, run, steps, outputs)
                    self.validated(row, definition)
                    if len(encoded(result).encode()) > 1024:
                        raise KnowledgeError('automation_output_limit', 409)
                    outputs[step.id] = result
                    steps[-1]['state'] = 'succeeded'
                    self.write_step(identity, steps)
        except asyncio.CancelledError:
            state, error = ('interrupted' if self.closing else 'cancelled'), 'cancelled'
        except TimeoutError:
            state, error, retryable = 'failed', 'timeout', True
        except (KnowledgeError, ToolExecutionError, ApprovalError) as exc:
            error = getattr(exc, 'code', getattr(exc, 'category', 'automation_approval_invalid'))
            state = 'skipped' if error in {'automation_approval_rejected','automation_approval_expired',
                                          'automation_authorization_changed'} else 'failed'
            retryable = error in {'timeout','retrieval_timeout','git_timeout'}
        except Exception:
            log.error('Automation execution error')
            state, error = 'failed', 'execution_error'
        latest = self.store.run(identity)
        if latest['external_inflight'] and state != 'succeeded' and error not in SIDE_EFFECT_FREE_FAILURES:
            state = 'unknown_outcome'
        if steps and steps[-1]['state'] != 'succeeded':
            steps[-1]['state'] = state
            if steps[-1].get('approval') == 'pending':
                steps[-1]['approval'] = 'expired' if error == 'timeout' else 'revoked'
        end, duration = self.clock(), time.monotonic()-started
        retry = retryable and definition.can_retry and run['attempt'] < definition.retries
        with self.db.transaction() as conn:
            if retry:
                conn.execute("""UPDATE automation_runs SET state='queued',ready=?,attempt=attempt+1,
                    steps=?,error=?,duration=? WHERE id=?""",
                    (end+60, encoded(steps), error, duration, identity))
            else:
                conn.execute("""UPDATE automation_runs SET state=?,end=?,duration=?,steps=?,error=?,
                    external_inflight=0 WHERE id=?""", (state, end, duration, encoded(steps), error, identity))
                if state in {'failed','unknown_outcome'}:
                    self.store.inbox(conn, row, 'failure:'+identity, 'Automation run needs attention',
                                     'Review the run history for its outcome.', 'warning', run_id=identity)
            self.store.trim(conn)

    async def cancel(self, identity: str) -> None:
        self.require_owner()
        row = self.store.run(identity)
        if row['state'] not in ACTIVE:
            raise KnowledgeError('automation_run_not_active', 409)
        if task := self.runs.get(identity):
            if not task.cancelling():
                task.cancel()
            await asyncio.gather(task, return_exceptions=True)
        with self.db.transaction() as conn:
            conn.execute("""UPDATE automation_runs SET state='cancelled',error='cancelled',end=?
                WHERE id=? AND state='queued'""", (self.clock(), identity))

    async def stop_definition(self, identity: str) -> None:
        tasks = [task for rid, task in list(self.runs.items())
                 if self.store.run(rid)['automation_id'] == identity]
        if task := self.polls.get(identity):
            tasks.append(task)
        for task in tasks:
            if not task.cancelling():
                task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
        self.wake.set()

    async def close(self) -> None:
        self.closing = True
        tasks = [*self.polls.values(), *self.runs.values()]
        if self.loop_task:
            tasks.append(self.loop_task)
        for task in tasks:
            if not task.cancelling():
                task.cancel()
        await asyncio.gather(*tasks, return_exceptions=True)
        self.owner.close()
