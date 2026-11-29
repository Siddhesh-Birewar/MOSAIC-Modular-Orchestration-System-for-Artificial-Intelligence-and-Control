"""Disabled-by-default definitions and a deterministic natural-language proposal."""

from datetime import time
import re

from app.automation.contracts import Definition

TEMPLATES = ('learning', 'project', 'battery', 'storage', 'github_issues', 'github_pulls', 'briefing')


def build(name: str, *, project=None, threshold=None) -> dict:
    schedule = {'kind': 'daily', 'at': '20:00'}
    workflow = []
    permissions = {'notify'}
    if name in {'learning', 'briefing'}:
        workflow.append({'kind': 'query', 'source': 'learning', 'id': 'learning'})
        permissions.add('query:learning')
    if name in {'project', 'briefing'}:
        workflow.append({'kind': 'query', 'source': 'project_tasks', 'id': 'tasks'})
        permissions.add('query:project_tasks')
    if name == 'project':
        workflow.append({'kind': 'query', 'source': 'project_git', 'id': 'git'})
        permissions.add('query:project_git')
    if name in {'battery', 'storage', 'github_issues', 'github_pulls'}:
        metric = 'disk' if name == 'storage' else name
        schedule = {'kind': 'condition', 'metric': metric}
        if name.startswith('github_'):
            schedule.update(operator='changed', poll_seconds=900)
        else:
            schedule.update(operator='lt', threshold=threshold)
        permissions.add('condition:'+metric)
    workflow.append({'kind': 'notify', 'id': 'inbox', 'title': name.replace('_', ' ').title(),
                     'message': 'The configured condition was detected.' if schedule['kind'] == 'condition'
                     else 'Daily local record summary. The task due count includes overdue tasks.',
                     'depends_on': [step['id'] for step in workflow]})
    return {'name': name.replace('_', ' ').title(), 'trigger': schedule, 'workflow': workflow,
            'permissions': sorted(permissions), 'scope': project}


REMINDER = re.compile(
    r'remind me to (.{1,200}?) every day at (\d{1,2})(?::(\d{2}))?\s*(am|pm)?[.!]?\Z', re.I)


def propose(text: str, timezone: str, policy) -> dict:
    def error(code: str) -> dict:
        return {'definition': None, 'errors': [code], 'requires_confirmation': True}
    if len(text) > 400 or policy.contains_secret(text):
        return error('input_not_accepted')
    match = REMINDER.fullmatch(text.strip())
    if not match:
        return error('use_remind_me_to_action_every_day_at_time')
    action, hour_text, minute, period = match.groups()
    hour = int(hour_text)
    if period:
        if not 1 <= hour <= 12:
            return error('invalid_time')
        hour = hour % 12 + (12 if period.lower() == 'pm' else 0)
    try:
        at = time(hour, int(minute or 0)).isoformat(timespec='minutes')
    except ValueError:
        return error('invalid_time')
    definition = Definition.model_validate({
        'name': 'Daily reminder', 'timezone': timezone, 'trigger': {'kind': 'daily', 'at': at},
        'permissions': ['notify'], 'workflow': [{
            'kind': 'notify', 'id': 'remind', 'title': 'Daily reminder', 'message': action,
        }],
    })
    return {'definition': definition.model_dump(mode='json'), 'interpreted_action': 'local_reminder',
            'effects': ['Private local inbox notification'], 'errors': [], 'requires_confirmation': True}


def chat_proposal(text: str, timezone: str, policy) -> tuple[str, dict] | None:
    if not re.match(r'^\s*remind me\b', text, re.I):
        return None
    proposal = propose(text, timezone, policy)
    if proposal['errors']:
        answer = 'For a daily reminder, say “Remind me to revise every day at 8 PM.”'
    else:
        definition = proposal['definition']
        answer = f"Proposed a daily reminder at {definition['trigger']['at']} in {timezone}. Review and confirm it in automation management."
    return answer, proposal
