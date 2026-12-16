"""Persistent capability review and short-lived MCP operations."""
import asyncio
from collections.abc import Awaitable, Callable
from datetime import datetime, timezone
import json
import re
import time

from jsonschema import Draft202012Validator
from jsonschema.exceptions import SchemaError, ValidationError

from app.knowledge.types import KnowledgeError
from app.plugins.contracts import NativePlugin, PluginMetadata, ServerConfig, canonical, fingerprint
from app.plugins.stdio import connect

NATIVE = {plugin.metadata.id:plugin for plugin in (
    NativePlugin(PluginMetadata('system','System','1','Existing local system metrics','native'),
        ('system_cpu_usage','system_memory','system_battery','system_disk','system_macos_version',
         'system_uptime','system_clock','system_ollama_models')),
    NativePlugin(PluginMetadata('filesystem','Authorized files','1','Existing scoped filesystem reads','native'),
        ('filesystem_list_directory','filesystem_search_filenames','filesystem_read_text_file','filesystem_file_metadata')),
    NativePlugin(PluginMetadata('applications','Application launcher','1','Existing approved launches','native'),
        ('applications_launch',)),
    NativePlugin(PluginMetadata('projects','Projects and GitHub','1','Existing explicit project and optional online reads','native',True),
        ('project_read','project_register')),
    NativePlugin(PluginMetadata('music','Apple Music','1','Fixed local playback controls','native'),
        ('music_status','music_play','music_pause','music_play_pause','music_next','music_previous','music_control'),enabled_by_default=False),
)}
NATIVE_TOOL_OWNERS = {tool:identity for identity,plugin in NATIVE.items() for tool in plugin.tool_ids}


def native_owner(tool: str) -> str | None:
    return NATIVE_TOOL_OWNERS.get(tool)


def namespace(plugin: str, tool: str) -> str:
    return 'mcp_'+plugin+'_'+fingerprint([plugin,tool])[:24]


def check_schema(schema: dict, depth: int = 0) -> None:
    # No references, regex, composition or custom keyword execution. Reject rather than downgrade.
    allowed = {'type','properties','required','additionalProperties','items','enum','const',
               'minLength','maxLength','minimum','maximum','minItems','maxItems','title','description','default'}
    if not isinstance(schema,dict) or depth>6 or set(schema)-allowed:
        raise KnowledgeError('mcp_schema_unsupported',422)
    if schema.get('type') not in ('object','string','integer','number','boolean','array','null'):
        raise KnowledgeError('mcp_schema_unsupported',422)
    properties = schema.get('properties',{})
    if not isinstance(properties,dict) or len(properties)>30:
        raise KnowledgeError('mcp_schema_unsupported',422)
    if schema['type']=='object' and schema.get('additionalProperties',False) is not False:
        raise KnowledgeError('mcp_open_object_unsupported',422)
    for child in properties.values():
        check_schema(child,depth+1)
    if 'items' in schema:
        check_schema(schema['items'],depth+1)
    if depth==0:
        try:
            if schema['type']!='object' or len(canonical(schema))>4096:
                raise ValueError
            Draft202012Validator.check_schema(schema)
        except (SchemaError,ValueError) as exc:
            raise KnowledgeError('mcp_schema_invalid',422) from exc


def closed_schema(schema: dict) -> dict:
    result = dict(schema)
    if result.get('type')=='object':
        result['additionalProperties'] = False
        result['properties'] = {name:closed_schema(child) for name,child in result.get('properties',{}).items()}
    if 'items' in result:
        result['items'] = closed_schema(result['items'])
    return result


class PluginManager:
    def __init__(self, database, policy, configs: dict[str,ServerConfig], registry) -> None:
        self.database, self.policy, self.configs, self.registry = database, policy, configs, registry
        self.active: dict[str,asyncio.Task] = {}
        self.last_attempt: dict[str,float] = {}
        self.closing = False
        with database.transaction() as conn:
            for identity,plugin in NATIVE.items():
                conn.execute("INSERT OR IGNORE INTO plugins(id,provider,enabled,health) VALUES(?,'native',?, 'available')",
                             (identity,int(plugin.enabled_by_default)))
            conn.execute("UPDATE plugins SET health='unchecked', error=NULL WHERE provider='mcp'")

    def row(self, identity: str) -> dict:
        with self.database.transaction() as conn:
            row = conn.execute('SELECT * FROM plugins WHERE id=?',(identity,)).fetchone()
        if row is None:
            raise KnowledgeError('plugin_not_registered',404)
        return dict(row)

    def config_key(self, config: ServerConfig) -> str:
        return fingerprint(config.model_dump())

    def register(self, identity: str) -> dict:
        config = self.configs.get(identity)
        if config is None or identity in NATIVE:
            raise KnowledgeError('plugin_requires_local_configuration',403)
        config.validate_launch()
        config_data = config.model_dump()
        if self.policy.contains_secret(canonical(config_data).decode()):
            raise KnowledgeError('plugin_configuration_contains_secret',403)
        previous = self.active.get(identity)
        if previous is not None:
            raise KnowledgeError('plugin_busy',409)
        with self.database.transaction() as conn:
            row = conn.execute('SELECT config_key FROM plugins WHERE id=?',(identity,)).fetchone()
            key = self.config_key(config)
            if row and row['config_key'] != key:
                conn.execute('DELETE FROM plugin_capabilities WHERE plugin_id=?',(identity,))
                conn.execute("UPDATE plugins SET config=?,config_key=?,enabled=0,generation=generation+1,health='unchecked',error=NULL WHERE id=?",
                             (json.dumps(config_data),key,identity))
            elif not row:
                conn.execute("INSERT INTO plugins(id,provider,config,config_key) VALUES(?,'mcp',?,?)",
                             (identity,json.dumps(config_data),key))
        return self.info(identity)

    def config(self, identity: str, *, require_enabled: bool = True) -> ServerConfig:
        row = self.row(identity)
        config = self.configs.get(identity)
        if config is None or self.config_key(config)!=row['config_key']:
            raise KnowledgeError('plugin_configuration_unavailable',409)
        if require_enabled and (self.closing or not row['enabled']):
            raise KnowledgeError('plugin_disabled',403)
        return config

    async def enable(self, identity: str, enabled: bool) -> dict:
        row = self.row(identity)
        if enabled and row['provider']=='mcp':
            self.config(identity,require_enabled=False).validate_launch()
        if bool(row['enabled'])!=enabled:
            with self.database.transaction() as conn:
                conn.execute("UPDATE plugins SET enabled=?,generation=generation+1 WHERE id=?",(int(enabled),identity))
        if not enabled and (task := self.active.get(identity)):
            task.cancel()
            await asyncio.gather(task,return_exceptions=True)
        return self.info(identity)

    def caps(self, identity: str) -> list[dict]:
        with self.database.transaction() as conn:
            rows = conn.execute('SELECT * FROM plugin_capabilities WHERE plugin_id=? ORDER BY name',(identity,)).fetchall()
        return [{**dict(row),'metadata':json.loads(row['metadata'])} for row in rows]

    def info(self, identity: str) -> dict:
        row = self.row(identity)
        config = self.configs.get(identity)
        native = NATIVE.get(identity)
        meta = native.metadata if native else PluginMetadata(identity,config.name if config else identity,row['provider_version'] or 'unknown',
                                        'Reviewed local MCP server','mcp')
        available = bool(native or config and self.config_key(config)==row['config_key'])
        capabilities = self.caps(identity)
        if native:
            capabilities = [t.manifest() for t in self.registry.list() if native_owner(t.tool_id)==identity]
        return {**meta.__dict__,'enabled':bool(row['enabled']),'configured':available,
                'capabilities':capabilities,'health':row['health'],'checked_at':row['checked_at'],
                'error':row['error'],'protocol':row['protocol'],'active':identity in self.active,
                'credential_refs_available':{name:bool(config.environment().get(name)) for name in config.env_refs} if config else {}}

    def list(self) -> list[dict]:
        with self.database.transaction() as conn:
            identities = [row[0] for row in conn.execute('SELECT id FROM plugins ORDER BY id')]
        return [self.info(identity) for identity in identities]

    async def run(self, identity: str, operation: Callable[...,Awaitable[dict]]) -> dict:
        config = self.config(identity)
        now = time.monotonic()
        if now-self.last_attempt.get(identity,-1_000)<.15:
            raise KnowledgeError('plugin_rate_limited',429)
        self.last_attempt[identity] = now

        async def work() -> dict:
            try:
                async with asyncio.timeout(config.timeout):
                    async with connect(config) as session:
                        async with asyncio.timeout(min(3,config.timeout)):
                            info = await session.initialize()
                        result = await operation(config,session,info)
                self.health(identity,'ready',info=info)
                return result
            except TimeoutError as exc:
                self.health(identity,'error','mcp_timeout')
                raise KnowledgeError('mcp_timeout',504) from exc
            except KnowledgeError as exc:
                self.health(identity,'error',exc.code)
                raise
            except asyncio.CancelledError:
                self.health(identity,'idle','cancelled')
                raise

        return await self.track(identity,work)

    async def track(self, identity: str, work: Callable[[],Awaitable[dict]]) -> dict:
        if self.closing or not self.row(identity)['enabled']:
            raise KnowledgeError('plugin_disabled',403)
        if identity in self.active or len(self.active)>=2:
            raise KnowledgeError('plugin_busy',409)
        task = asyncio.create_task(work())
        self.active[identity] = task
        try:
            return await task
        except asyncio.CancelledError as exc:
            if not asyncio.current_task().cancelling():
                raise KnowledgeError('plugin_cancelled',409) from exc
            raise
        finally:
            self.active.pop(identity,None)

    def health(self, identity: str, status: str, error: str | None = None, info: dict | None = None) -> None:
        info = info or {}
        version = info.get('server_version')
        if version is not None:
            version = self.policy.context(version)
        with self.database.transaction() as conn:
            conn.execute('UPDATE plugins SET checked_at=?,health=?,error=?,protocol=coalesce(?,protocol),provider_version=coalesce(?,provider_version) WHERE id=?',
                         (datetime.now(timezone.utc).isoformat(),status,error,info.get('protocol'),version,identity))

    async def discover(self, config, session, info) -> dict:
        found: dict[tuple[str,str],tuple[dict,str]] = {}
        for kind,key,allow in [('tools','name',config.tools),('resources','uri',config.resources)]:
            for raw in await session.list_items(kind):
                name = raw.get(key)
                if not isinstance(name,str) or name not in allow:
                    continue
                if (name,kind) in found:
                    raise KnowledgeError('mcp_duplicate_capability',502)
                if self.policy.contains_secret(canonical(raw).decode()):
                    raise KnowledgeError('mcp_secret_metadata',502)
                if kind=='tools':
                    schema = raw.get('inputSchema')
                    check_schema(schema)
                    if 'outputSchema' in raw:
                        check_schema(raw['outputSchema'])
                    metadata = {'input_schema':closed_schema(schema),'description':self.policy.context(str(raw.get('description',''))[:200]),
                                'risk':config.tools[name],'tool_id':namespace(config.id,name)}
                    if 'outputSchema' in raw:
                        metadata['output_schema'] = closed_schema(raw['outputSchema'])
                else:
                    metadata = {'uri':name,'risk':'sensitive','tool_id':namespace(config.id,'resource:'+name)}
                found[name,kind] = (metadata,fingerprint([raw,info,self.config_key(config)]))
        old = {(r['name'],r['kind']):r for r in self.caps(config.id)}
        changed = {k:v[1] for k,v in found.items()}!={k:v['digest'] for k,v in old.items()}
        if changed:
            with self.database.transaction() as conn:
                conn.execute('UPDATE plugins SET generation=generation+1 WHERE id=?',(config.id,))
                conn.execute('DELETE FROM plugin_capabilities WHERE plugin_id=?',(config.id,))
                for (name,kind),(metadata,digest) in found.items():
                    same = old.get((name,kind),{}).get('digest')==digest
                    conn.execute('INSERT INTO plugin_capabilities VALUES(?,?,?,?,?,?,?)',(config.id,name,kind,
                                 json.dumps(metadata),digest,old[name,kind]['approved'] if same else 0,
                                 old[name,kind]['model_visible'] if same else 0))
        return {'changed':changed,'discovered':len(found),**session.metrics}

    async def refresh(self, identity: str) -> dict:
        try:
            result = await self.run(identity,self.discover)
        except KnowledgeError as exc:
            # An unverifiable discovery cannot leave an old grant actionable.
            if exc.code not in {'plugin_busy','plugin_rate_limited','plugin_disabled'}:
                self.invalidate(identity)
            raise
        return {**result,'plugin':self.info(identity)}

    def invalidate(self, identity: str) -> None:
        with self.database.transaction() as conn:
            conn.execute('UPDATE plugins SET generation=generation+1 WHERE id=?',(identity,))
            conn.execute('UPDATE plugin_capabilities SET approved=0,model_visible=0 WHERE plugin_id=?',(identity,))

    def grant(self,identity: str,name: str,kind: str,digest: str,approved: bool,model_visible: bool) -> dict:
        self.config(identity)
        with self.database.transaction() as conn:
            row = conn.execute('SELECT * FROM plugin_capabilities WHERE plugin_id=? AND name=? AND kind=? AND digest=?',
                               (identity,name,kind,digest)).fetchone()
            if row is None:
                raise KnowledgeError('plugin_capability_changed',409)
            if model_visible and (kind!='tools' or json.loads(row['metadata'])['risk']!='read_only'):
                raise KnowledgeError('plugin_model_exposure_denied',403)
            conn.execute('UPDATE plugin_capabilities SET approved=?,model_visible=? WHERE plugin_id=? AND name=? AND kind=?',
                         (int(approved),int(approved and model_visible),identity,name,kind))
            conn.execute('UPDATE plugins SET generation=generation+1 WHERE id=?',(identity,))
        return self.info(identity)

    def lookup(self, tool_id: str):
        from app.plugins.tools import MCPTool
        if not tool_id.startswith('mcp_'):
            return None
        for identity in self.configs:
            try:
                row = self.row(identity)
            except KnowledgeError:
                continue
            for cap in self.caps(identity):
                if cap['metadata']['tool_id']==tool_id:
                    return MCPTool(self,identity,row['generation'],cap)
        return None

    def model_tools(self, question: str, scope: str | None = None) -> list:
        if scope:
            return []
        words = set(re.findall(r'[a-z0-9]+',question.lower()))
        selected = []
        size = 0
        for item in self.list():
            if not item['configured'] or not item['enabled'] or item['provider']!='mcp':
                continue
            for cap in item['capabilities']:
                if not cap['approved'] or not cap['model_visible']:
                    continue
                if not words.intersection(re.findall(r'[a-z0-9]+', cap['name'].lower())):
                    continue
                tool = self.lookup(cap['metadata']['tool_id'])
                length = len(canonical(tool.ollama_definition()))
                if len(selected)<4 and size+length<=6000:
                    selected.append(tool)
                    size += length
        return selected

    def record(self, event: dict) -> None:
        tool = event['tool_id']
        if not tool.startswith('mcp_') and not native_owner(tool):
            return
        with self.database.transaction() as conn:
            conn.execute('INSERT INTO plugin_audit(timestamp,tool_id,decision,outcome,category,duration) VALUES(?,?,?,?,?,?)',
                         (event['timestamp'],tool,event['decision'],event['execution_result'],event['error_category'],event['duration_seconds']))
            conn.execute('DELETE FROM plugin_audit WHERE id NOT IN (SELECT id FROM plugin_audit ORDER BY id DESC LIMIT 500)')

    async def close(self) -> None:
        self.closing = True
        tasks = list(self.active.values())
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks,return_exceptions=True)
