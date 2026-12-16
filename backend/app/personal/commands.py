"""Deterministic personal requests for the trusted desktop. No model dispatch."""
from datetime import datetime, timedelta
import re

from app.desktop_actions import DesktopIntent
from app.knowledge.types import KnowledgeError
from app.personal.contracts import Task


def task_command(state, text: str) -> DesktopIntent | None:
    def say(message: str) -> DesktopIntent:
        return DesktopIntent(None, {}, message)

    now = datetime.now().astimezone()
    if text.casefold() in {'show my pending tasks','show my tasks','what are my pending tasks',
                          'what do i need to do today','daily briefing',"what's due today"}:
        today = text.casefold().endswith('today')
        tomorrow = datetime.combine(now.date()+timedelta(days=1),datetime.min.time()).astimezone()
        rows = state.tasks.listing(state='open', due_before=tomorrow.timestamp()-0.001 if today else None,limit=6)
        label = 'Due today or overdue' if today else 'Pending tasks'
        result = [label+': '+', '.join(row['title'][:90] for row in rows[:5])+('. More in Tasks.' if len(rows)>5 else '.') if rows else label+': none.']
        if text.casefold()=='daily briefing':
            result.insert(0,now.strftime('%A, %d %B, %I:%M %p.'))
            result.append(f"Unread local notifications: {len(state.automation.store.notifications(True))} (latest 100).")
        return say(' '.join(result))
    find = re.fullmatch(r'(?:show|find) my notes (?:on|about) (.{1,140})',text,re.I)
    if find:
        notes=state.library.candidates(q=find[1],limit=5)
        return say('Matching notes: '+', '.join(row['title'][:100] for row in notes) if notes else 'No matching active notes.')
    complete = re.fullmatch(r'mark (?:my )?(.{1,180}) (?:as )?(?:complete|done)',text,re.I)
    if complete:
        candidates=state.tasks.listing(state='open',limit=101)
        if len(candidates)>100:return say('Please select the exact task in Tasks.')
        rows = [r for r in candidates if r['title'].casefold()==complete[1].casefold()]
        if len(rows)!=1:
            return say('I need one exact open task title. Please check Tasks.')
        return DesktopIntent('task_complete',{'id':rows[0]['id'],'revision':rows[0]['revision']},'Complete '+rows[0]['title'])
    add=re.fullmatch(r'add (.{1,180}) to my tasks',text,re.I)
    if add:
        return DesktopIntent('task_add',{'title':add[1]},'Create task '+add[1])
    reminder=re.fullmatch(r'remind me to (.{1,120}) (today|tomorrow) at (1[0-2]|0?[1-9])(?::([0-5][0-9]))?\s*([ap])\.?m\.?',text,re.I)
    if reminder:
        hour=int(reminder[3])%12+(12 if reminder[5].lower()=='p' else 0)
        day=now.date()+timedelta(days=int(reminder[2].lower()=='tomorrow'))
        local=datetime.combine(day,datetime.min.time()).replace(hour=hour,minute=int(reminder[4] or 0))
        due=local.astimezone()
        if due<=now or due.replace(tzinfo=None)!=local:
            return say('Please choose a valid future time.')
        return DesktopIntent('task_remind',{'title':reminder[1],'due_at':due,'remind_at':due},
            f"Create {reminder[1]} and schedule an in-app reminder on {due:%d %b at %I:%M %p %Z} while MOSAIC is open")
    if text.casefold().startswith(('remind me','mark my ','add a task')):
        return say('Please give a title and time, for example “Remind me to study tomorrow at 9 AM”, or use Tasks.')
    return None


async def apply_task(state, intent: DesktopIntent) -> str:
    tasks=state.tasks
    if intent.tool_id=='task_complete':
        row=tasks.row(intent.arguments['id'],intent.arguments['revision'])
        if row['state']!='open':raise KnowledgeError('task_revision_changed',409)
        result=await tasks.transition(row['id'],row['revision'],'completed')
        return 'Task completed.' if result['state']=='completed' else 'Check the task status.'
    if intent.tool_id=='task_remind':
        state.automation.require_owner()
        if intent.arguments['remind_at'].timestamp()<=state.automation.clock():
            return 'The time has passed. No reminder was scheduled.'
    row=tasks.create(Task(**intent.arguments))
    if intent.tool_id=='task_add':
        return 'Task created.' if row['state']=='open' else 'Check Tasks for the saved status.'
    try:
        result=await tasks.approve(row['id'],row['revision'],True)
        if result['reminder_state']=='scheduled':
            return 'Task saved. Reminder scheduled in the local inbox while MOSAIC is running.'
    except KnowledgeError:
        pass
    return 'Task saved. Scheduling was not confirmed. Check Tasks before trying again.'
