"""Saved typed action definitions; never save authorization grants or executable text."""
import json
import re
import time
from pydantic import ValidationError
from uuid import uuid4
from app.knowledge.types import KnowledgeError

from app.desktop_actions import normalize_command

ALLOWED={'system_clock','system_memory','system_battery','system_cpu_usage','system_disk','system_uptime','system_macos_version',
         'applications_launch','display_awake_start','display_awake_stop','display_awake_status'}

def binding(value: str | None) -> str | None:
    if value is None:return None
    if not re.fullmatch(r'Control\+Alt\+Key[A-Z]',value):raise KnowledgeError('shortcut_binding_invalid',422)
    return value

class Shortcuts:
    def __init__(self,database,registry,policy):self.db,self.registry,self.policy=database,registry,policy
    def listing(self) -> list[dict]:
        with self.db.transaction() as conn:rows=conn.execute('SELECT * FROM personal_shortcuts ORDER BY name').fetchall()
        return [{**dict(row),'triggers':json.loads(row['triggers']),'arguments':json.loads(row['arguments']),'enabled':bool(row['enabled'])} for row in rows]
    def get(self,identity: str,revision: int | None=None) -> dict:
        row=next((r for r in self.listing() if r['id']==identity),None)
        if row is None:raise KnowledgeError('shortcut_not_found',404)
        if revision is not None and row['revision']!=revision:raise KnowledgeError('shortcut_changed',409)
        return row
    def save(self,body,identity: str | None=None) -> dict:
        if body.tool_id not in ALLOWED:raise KnowledgeError('shortcut_tool_denied',422)
        try:args=self.registry.get(body.tool_id).input_model.model_validate(body.arguments).model_dump(mode='json')
        except ValidationError:raise KnowledgeError('shortcut_arguments_invalid',422) from None
        if body.tool_id=='applications_launch':
            from app.tools.builtin.applications import APPLICATION_CANDIDATES
            if args['application'] not in APPLICATION_CANDIDATES:raise KnowledgeError('shortcut_arguments_invalid',422)
        triggers=[normalize_command(t).casefold() for t in body.triggers]
        if len(set(triggers))!=len(triggers) or any(not 3<=len(t)<=100 or t.startswith('run shortcut ') for t in triggers):
            raise KnowledgeError('shortcut_trigger_invalid',422)
        data=[body.name,body.description,args,body.binding,triggers]
        if self.policy.secret_data(data):raise KnowledgeError('shortcut_secret_input',422)
        key=binding(body.binding);identity=identity or str(uuid4())
        with self.db.transaction() as conn:
            if any(row['id']!=identity and row['name'].casefold()==body.name.casefold() for row in conn.execute('SELECT id,name FROM personal_shortcuts')):raise KnowledgeError('shortcut_name_or_key_conflict',409)
            for r in conn.execute('SELECT triggers FROM personal_shortcuts WHERE id!=?',(identity,)):
                if set(triggers).intersection(json.loads(r[0])):
                    raise KnowledgeError('shortcut_trigger_conflict',409)
            if body.revision is None:
                if conn.execute('SELECT count(*) FROM personal_shortcuts').fetchone()[0]>=64:raise KnowledgeError('shortcut_limit',409)
                conn.execute('INSERT INTO personal_shortcuts(id,name,tool_id,arguments,binding,revision,enabled) VALUES(?,?,?,?,?,1,?)',(identity,body.name,body.tool_id,json.dumps(args,sort_keys=True),key,int(body.enabled)))
            else:
                changed=conn.execute('UPDATE personal_shortcuts SET name=?,tool_id=?,arguments=?,binding=?,revision=revision+1,enabled=? WHERE id=? AND revision=?',
                    (body.name,body.tool_id,json.dumps(args,sort_keys=True),key,int(body.enabled),identity,body.revision)).rowcount
                if not changed:raise KnowledgeError('shortcut_changed',409)
            conn.execute('UPDATE personal_shortcuts SET triggers=?,description=? WHERE id=?',(json.dumps(triggers),body.description,identity))
        return self.get(identity)
    def delete(self,identity: str,revision: int) -> None:
        with self.db.transaction() as conn:
            if not conn.execute('DELETE FROM personal_shortcuts WHERE id=? AND revision=?',(identity,revision)).rowcount:raise KnowledgeError('shortcut_changed',409)

    def record(self, row: dict, source: str, status: str, result: str) -> None:
        if self.policy.secret_data(result):
            result = 'Result withheld by local policy.'
        with self.db.transaction() as conn:
            conn.execute(
                'INSERT INTO personal_shortcut_runs(shortcut_id,name,source,tool_id,status,result,created_at) VALUES(?,?,?,?,?,?,?)',
                (row['id'], row['name'], source, row['tool_id'], status, result[:1000], time.time()),
            )
            conn.execute('DELETE FROM personal_shortcut_runs WHERE id NOT IN (SELECT id FROM personal_shortcut_runs ORDER BY id DESC LIMIT 100)')

    def history(self) -> list[dict]:
        with self.db.transaction() as conn:
            return [dict(row) for row in conn.execute('SELECT * FROM personal_shortcut_runs ORDER BY id DESC LIMIT 25')]

    def vocabulary(self) -> tuple[str, ...]:
        """Bounded suggestions for local recognition. These never trigger action matching."""
        terms: list[str] = []
        for row in self.listing():
            if not row['enabled']:
                continue
            for phrase in (row['name'], *row['triggers']):
                for word in re.findall(r"[A-Za-z][A-Za-z0-9]{3,23}", phrase):
                    if word.casefold() not in {term.casefold() for term in terms} and not self.policy.secret_data(word):
                        terms.append(word)
                    if len(terms) == 10:
                        return tuple(terms)
        return tuple(terms)
