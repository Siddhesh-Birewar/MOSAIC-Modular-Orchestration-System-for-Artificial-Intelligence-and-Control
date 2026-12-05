"""Local task records; reminders are existing notification-only automations."""
import asyncio
from datetime import datetime,timezone
from uuid import uuid4

from app.automation.contracts import Definition
from app.automation.schedule import display
from app.knowledge.types import KnowledgeError
from app.database import Database
from app.personal.library import Library
from app.personal.contracts import Task,TaskUpdate
from app.automation.scheduler import Scheduler
from app.security.policy import ApplicationPolicy

class Tasks:
    def __init__(self,database: Database,library: Library,scheduler: Scheduler,policy: ApplicationPolicy) -> None:
        self.db,self.library,self.scheduler,self.policy=database,library,scheduler,policy
        self.lock=asyncio.Lock()

    def clean(self,body: Task) -> None:
        if self.policy.secret_data(body.model_dump(mode='json')):raise KnowledgeError('personal_secret_input',422)

    def get(self,identity: str) -> dict:
        with self.db.transaction() as conn:
            row=conn.execute('SELECT * FROM personal_tasks WHERE id=?',(identity,)).fetchone()
            if row is None:raise KnowledgeError('task_not_found',404)
            task=dict(row)
            automation=conn.execute('SELECT enabled,next_due,revision FROM automations WHERE id=?',(task['automation_id'],)).fetchone()
            notices=conn.execute('SELECT count(*) FROM automation_notifications n JOIN automation_runs r ON r.id=n.run_id WHERE n.automation_id=? AND r.revision=?',(task['automation_id'],automation['revision'])).fetchone()[0] if automation else 0
        for key in ('due_at','remind_at','created_at','updated_at','approved_at'):task[key]=display(task[key])
        task['reminder_enabled']=bool(automation and automation['enabled'])
        task['reminder_next_run']=display(automation['next_due']) if automation else None
        task['reminder_state']=('scheduled' if automation and automation['enabled'] and automation['next_due'] is not None else 'notification_recorded' if notices else
            'needs_approval' if task['remind_at'] and task['state'] in {'proposed','open'} else 'inactive')
        return task

    def row(self,identity: str,revision: int) -> dict:
        row=self.get(identity)
        if row['revision']!=revision:raise KnowledgeError('task_revision_changed',409)
        return row

    def create(self,body: Task) -> dict:
        self.clean(body);note=self.library.get(str(body.note_id)) if body.note_id else None
        identity=str(uuid4());now=self.scheduler.clock()
        with self.db.transaction() as conn:
            if conn.execute('SELECT count(*) FROM personal_tasks').fetchone()[0]>=2000:raise KnowledgeError('task_registry_limit',409)
            conn.execute('''INSERT INTO personal_tasks(id,title,description,note_id,note_revision,origin,state,
                priority,due_at,remind_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)''',
                (identity,body.title,body.description,note['id'] if note else None,note['revision'] if note else None,
                 body.origin,'proposed' if body.origin=='ai_proposal' else 'open',body.priority,
                 body.due_at.timestamp() if body.due_at else None,body.remind_at.timestamp() if body.remind_at else None,now,now))
        return self.get(identity)

    def listing(self,*,state=None,priority=None,note_id=None,due_before=None,limit=50,offset=0) -> list[dict]:
        clauses=[];args=[]
        for field,value in (('state',state),('priority',priority),('note_id',note_id)):
            if value is not None:clauses.append(field+'=?');args.append(value)
        if due_before is not None:clauses.append('due_at<=?');args.append(due_before)
        with self.db.transaction() as conn:
            rows=conn.execute('SELECT id FROM personal_tasks'+(' WHERE '+' AND '.join(clauses) if clauses else '')+
                " ORDER BY CASE priority WHEN 'high' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END,due_at IS NULL,due_at,id LIMIT ? OFFSET ?",
                (*args,limit,offset)).fetchall()
        return [self.get(row[0]) for row in rows]

    async def disarm(self,row: dict) -> None:
        if not row['automation_id']:return
        service=self.scheduler;a=service.store.get(row['automation_id'])
        service.store.enable(a['id'],a['revision'],False)
        await service.stop_definition(a['id'])

    async def update(self,identity: str,body: TaskUpdate) -> dict:
        async with self.lock:
            row=self.row(identity,body.revision);self.clean(body)
            if body.origin!=row['origin']:raise KnowledgeError('task_origin_immutable',409)
            note=self.library.get(str(body.note_id)) if body.note_id else None
            await self.disarm(row)
            # Editing a linked reminder revokes the old grant. A new explicit approval is required.
            with self.db.transaction() as conn:
                conn.execute('''UPDATE personal_tasks SET title=?,description=?,note_id=?,note_revision=?,priority=?,due_at=?,remind_at=?,
                    state=?,approved_at=NULL,revision=revision+1,updated_at=? WHERE id=? AND revision=?''',
                    (body.title,body.description,note['id'] if note else None,note['revision'] if note else None,body.priority,
                     body.due_at.timestamp() if body.due_at else None,body.remind_at.timestamp() if body.remind_at else None,
                     'proposed' if row['origin']=='ai_proposal' else 'open',self.scheduler.clock(),identity,body.revision))
            return self.get(identity)

    def definition(self,row: dict) -> Definition:
        # No arbitrary actions or extracted commands. Title/message are inert local inbox text.
        return Definition.model_validate({'name':'Personal reminder','trigger':{'kind':'once','at':row['remind_at']},
            'permissions':['notify'],'workflow':[{'kind':'notify','id':'remind','title':row['title'][:120],
                'message':'Personal task '+row['id']+' is due. Open the task to review its linked note.'}]})

    async def approve(self,identity: str,revision: int,approved: bool) -> dict:
        async with self.lock:
            row=self.row(identity,revision)
            if row['state'] not in {'proposed','open'}:raise KnowledgeError('task_not_approvable',409)
            if not approved:
                await self.disarm(row)
                with self.db.transaction() as conn:conn.execute("UPDATE personal_tasks SET state='rejected',approved_at=NULL,revision=revision+1,updated_at=? WHERE id=?",(self.scheduler.clock(),identity))
                return self.get(identity)
            service=self.scheduler
            if row['remind_at']:
                service.require_owner()
                if datetime.fromisoformat(row['remind_at']).timestamp()<=service.clock():raise KnowledgeError('reminder_due_in_past',409)
                definition=self.definition(row)
                if row['automation_id']:
                    a=service.store.get(row['automation_id'])
                    await self.disarm(row)
                    a=service.store.get(row['automation_id'])
                    service.store.edit(a['id'],definition,a['revision'])
                else:
                    a=service.store.create(definition)  # Existing create is disabled by default.
                    with self.db.transaction() as conn:
                        conn.execute('UPDATE personal_tasks SET automation_id=? WHERE id=?',(a['id'],identity))
                a=service.store.get(a['id'])
            with self.db.transaction() as conn:
                conn.execute("UPDATE personal_tasks SET state='open',approved_at=?,revision=revision+1,updated_at=? WHERE id=?",
                    (service.clock(),service.clock(),identity))
            if row['remind_at']:
                active=service.store.enable(a['id'],a['revision'],True)
                if active['next_run_utc'] is None:
                    a=service.store.get(a['id']);service.store.enable(a['id'],a['revision'],False)
                    raise KnowledgeError('reminder_due_elapsed',409)
                service.wake.set()
            return self.get(identity)

    async def transition(self,identity: str,revision: int,state: str) -> dict:
        async with self.lock:
            row=self.row(identity,revision)
            if row['origin']=='ai_proposal' and row['approved_at'] is None and state=='completed':raise KnowledgeError('task_approval_required',403)
            await self.disarm(row)
            with self.db.transaction() as conn:
                conn.execute('UPDATE personal_tasks SET state=?,revision=revision+1,updated_at=? WHERE id=?',
                    (state,self.scheduler.clock(),identity))
            return self.get(identity)
