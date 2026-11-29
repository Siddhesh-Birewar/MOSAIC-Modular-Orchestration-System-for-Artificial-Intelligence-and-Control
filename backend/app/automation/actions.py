"""Fixed action adapters. Only typed scalar projections can reach subsequent steps."""

import asyncio
from datetime import datetime
import hashlib
import math
import operator
import re

from pydantic import ValidationError

from app.automation.contracts import Condition, Definition, Plugin, ReadTool, encoded, zone
from app.automation.schedule import UTC
from app.knowledge.types import KnowledgeError
from app.plugins.manager import NATIVE, native_owner
from app.tools.base import ToolContext
from app.tools.executor import ToolExecutionError

SYSTEM = {'battery': ('system_battery', 'percentage'), 'disk': ('system_disk', 'available_bytes')}
COMPARISONS = {'lt': operator.lt, 'lte': operator.le, 'gt': operator.gt, 'gte': operator.ge}


def digest(value) -> str:
    return hashlib.sha256(encoded(value).encode()).hexdigest()


def definition_data(definition: Definition) -> dict:
    data = definition.model_dump(mode='json')
    data['permissions'] = sorted(definition.permissions)
    if data['trigger']['kind'] == 'weekly':
        data['trigger']['weekdays'] = sorted(definition.trigger.weekdays)
    return data


class Actions:
    def __init__(self, database, policy, executor, services) -> None:
        self.db, self.policy, self.executor, self.services = database, policy, executor, services

    def clean(self, definition: Definition) -> None:
        def check(value):
            if isinstance(value, str):
                return self.policy.contains_secret(value)
            if isinstance(value, dict):
                return any(check(k) or check(v) for k, v in value.items())
            if isinstance(value, list):
                return any(check(v) for v in value)
            return False
        if check(definition_data(definition)):
            raise KnowledgeError('automation_secret_input', 403)

    def project(self, definition: Definition) -> dict:
        project = self.services['projects'].get(str(definition.scope))
        if project['status'] != 'active':
            raise KnowledgeError('project_archived', 409)
        return project

    def capability(self, tool_id: str, arguments: dict, ctx: ToolContext) -> dict:
        manager = self.services['plugins']
        if owner := native_owner(tool_id):
            row = manager.row(owner)
            if not row['enabled']:
                raise KnowledgeError('plugin_disabled', 403)
            tool = self.executor.registry.get(tool_id)
            identity = {'plugin': owner, 'generation': row['generation']}
        else:
            tool = manager.lookup(tool_id)
            if tool is None or tool.cap['metadata']['risk'] not in {'read_only', 'sensitive'}:
                raise KnowledgeError('automation_unreviewed_tool', 403)
            if tool.cap['kind'] == 'tools' and tool.cap['metadata']['risk'] != 'read_only':
                raise KnowledgeError('automation_mcp_read_only_required', 403)
            identity = None
        try:
            validated = tool.input_model.model_validate(arguments)
            if identity is None:
                identity = tool.approval_binding(validated, ctx)
            else:
                from app.security.permissions import Decision
                decision = self.executor.permissions.evaluate(tool_id, tool.required_permissions, validated)
                if not tool.requires_approval and decision != Decision.ALLOW:
                    raise KnowledgeError('permission_denied', 403)
        except (ValidationError, ToolExecutionError) as exc:
            raise KnowledgeError('automation_tool_permission_or_arguments', 403) from exc
        return {'binding': identity, 'manifest': tool.manifest(),
                'native_version': NATIVE[owner].metadata.version if owner else None}

    def authorization(self, identity: str, revision: int, definition: Definition) -> str:
        self.clean(definition)
        ctx = ToolContext(identity, self.services)
        capabilities = {}
        project_scope = None
        collection_scope = None
        if definition.scope:
            project = (self.services['projects'].get(str(definition.scope))
                       if isinstance(definition.trigger, Condition) and definition.trigger.metric == 'project_status'
                       else self.project(definition))
            project_scope = [project[key] for key in ('id', 'root', 'device', 'inode')]
            if isinstance(definition.trigger, Condition):
                metric = definition.trigger.metric
                if metric.startswith('github_'):
                    if not project['github_repo'] or not self.services['projects'].github.enabled:
                        raise KnowledgeError('github_not_configured', 409)
                    project_scope.append(project['github_repo'])
            capabilities['project'] = self.capability('project_read', {
                'path': project['root'], 'project_id': project['id'], 'action': 'authorize',
            }, ctx)
        if definition.collection:
            collection = self.services['knowledge'].collection(str(definition.collection))
            if collection['managed_project_id']:
                raise KnowledgeError('project_collection_managed', 403)
            collection_scope = collection['id']
        if isinstance(definition.trigger, Condition) and definition.trigger.metric in SYSTEM:
            capabilities['condition'] = self.capability(SYSTEM[definition.trigger.metric][0], {}, ctx)
        for step in definition.workflow:
            if isinstance(step, (ReadTool, Plugin)):
                capabilities[step.id] = self.capability(step.tool, getattr(step, 'arguments', {}), ctx)
        return digest([identity, revision, definition_data(definition), project_scope, collection_scope, capabilities])

    async def system(self, tool: str, ctx: ToolContext) -> dict:
        result = await self.executor.invoke(tool, {}, ctx, timeout_cap=5)
        if result.state != 'completed':
            raise KnowledgeError('automation_interactive_tool_required', 403)
        return result.result['result']

    async def project_read(self, definition: Definition, ctx: ToolContext, action: str, options: dict) -> dict:
        project = self.project(definition)
        result = await self.executor.invoke('project_read', {
            'path': project['root'], 'project_id': project['id'], 'action': action, 'options': options,
        }, ctx, timeout_cap=15)
        if result.state != 'completed':
            raise KnowledgeError('automation_interactive_tool_required', 403)
        self.project(definition)
        return result.result['result']

    def learning_due(self, definition: Definition, now: float) -> int:
        today = datetime.fromtimestamp(now, zone(definition.timezone)).date().isoformat()
        with self.db.transaction() as conn:
            return conn.execute('SELECT count(*) FROM topics WHERE revision_date<=?', (today,)).fetchone()[0]

    def project_tasks(self, definition: Definition, now: float) -> dict:
        project = self.project(definition)
        with self.db.transaction() as conn:
            rows = conn.execute("""SELECT deadline FROM project_tasks WHERE project_id=?
                AND status NOT IN ('completed','cancelled') LIMIT 1000""", (project['id'],)).fetchall()
        due = 0
        for (deadline,) in rows:
            if deadline:
                date = datetime.fromisoformat(deadline)
                # Older project records may lack an offset. Treat them as automation-local time.
                if date.tzinfo is None:
                    date = date.replace(tzinfo=zone(definition.timezone))
                due += date.timestamp() <= now+86400
        return {'count': len(rows), 'due': due}

    async def query(self, definition: Definition, ctx: ToolContext, source: str, query: str, now: float) -> dict:
        if source == 'learning':
            return {'count': self.learning_due(definition, now)}
        if source == 'project_tasks':
            return self.project_tasks(definition, now)
        if source == 'project_git':
            result = await self.project_read(definition, ctx, 'git', {'operation': 'revision'})
            revision = result['text'].strip()
            if not re.fullmatch('[a-f0-9]{40,64}', revision):
                raise KnowledgeError('automation_git_unavailable', 409)
            return {'revision': revision}
        result = await self.services['knowledge'].search(
            query, mode='keyword', collections=[str(definition.collection)], top_k=5, neighbors=False)
        return {'count': len(result['results'])}

    async def observe(self, definition: Definition, identity: str, now: float) -> bool | str | None:
        trigger = definition.trigger
        assert isinstance(trigger, Condition)
        ctx = ToolContext('automation-condition:'+identity, self.services)
        metric = trigger.metric
        if metric in SYSTEM:
            tool, key = SYSTEM[metric]
            value = (await self.system(tool, ctx)).get(key)
        elif metric == 'project_deadlines':
            value = self.project_tasks(definition, now)['due']
        elif metric == 'learning_due':
            value = self.learning_due(definition, now)
        elif metric == 'project_status':
            return digest(self.services['projects'].get(str(definition.scope))['status'])
        elif metric == 'git_revision':
            return digest(await self.query(definition, ctx, 'project_git', '', now))
        else:
            resource = 'issues' if metric == 'github_issues' else 'pulls'
            options = {'resource': resource, 'page': 1}
            if trigger.item_number is not None:
                options['item_number'] = trigger.item_number
            result = await self.project_read(definition, ctx, 'github', options)
            data = result.get('data')
            if result.get('stale'):
                return None
            if trigger.item_number is not None:
                if not isinstance(data, dict) or data.get('number') != trigger.item_number:
                    return None
                data = [data]
            if not isinstance(data, list):
                return None
            fields = ('number', 'state', 'updated_at', 'merged_at', 'draft')
            rows = [tuple(str(item.get(key)) for key in fields) for item in data if isinstance(item, dict)]
            return digest(sorted(rows))
        if type(value) not in (int, float) or not math.isfinite(value):
            return None
        return COMPARISONS[trigger.operator](value, trigger.threshold)

    async def poll(self, definition: Definition, identity: str, now: float) -> bool | str | None:
        async with asyncio.timeout(15):
            return await self.observe(definition, identity, now)
