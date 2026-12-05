"""Authenticated local automation and notification contracts."""

from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.routing import APIRoute
from pydantic import Field, ValidationError

from app.api.tools import require_local_token
from app.automation.contracts import Definition, Input
from app.automation.schedule import display, next_due
from app.automation.templates import TEMPLATES, build, propose


class BoundedRoute(APIRoute):
    def get_route_handler(self):
        handler = super().get_route_handler()

        async def bounded(request: Request):
            if request.method in {'POST', 'PUT'}:
                await require_local_token(request, request.headers.get('authorization'))
                body = bytearray()
                async for chunk in request.stream():
                    if len(body)+len(chunk) > 16_384:
                        raise HTTPException(413, 'Automation request too large')
                    body.extend(chunk)

                async def receive():
                    return {'type': 'http.request', 'body': bytes(body), 'more_body': False}

                request = Request(request.scope, receive)
            return await handler(request)

        return bounded


router = APIRouter(dependencies=[Depends(require_local_token)], route_class=BoundedRoute)


class Revision(Input):
    revision: int = Field(ge=1, strict=True)


class Update(Revision):
    definition: Definition


class Decision(Input):
    approved: bool = Field(strict=True)


class Proposal(Input):
    text: str = Field(min_length=1, max_length=400)


class Template(Input):
    name: Literal['learning','project','battery','storage','github_issues','github_pulls','briefing']
    project: UUID | None = None
    threshold: float | None = Field(default=None, ge=0, le=10**16)


def scheduler(request: Request):
    return request.app.state.automation


def unmanaged(request: Request,identity: str) -> None:
    # Task completion/approval cannot be bypassed through generic automation edits.
    with request.app.state.database.transaction() as conn:
        if conn.execute('SELECT 1 FROM personal_tasks WHERE automation_id=?',(identity,)).fetchone():
            raise HTTPException(409,'Use the linked personal task to approve or change this reminder')


@router.get('/automations')
async def listing(request: Request):
    return {'automations': scheduler(request).store.list()}


@router.get('/automations/status')
async def status(request: Request):
    return scheduler(request).status()


@router.post('/automations/preview')
async def preview(body: Definition, request: Request):
    service = scheduler(request)
    definition = service.store.normalize(body)
    instant = service.clock()
    times = []
    for index in range(5):
        instant = next_due(definition, instant, inclusive=index == 0)
        if instant is None:
            break
        times.append({'local': display(instant, definition.timezone), 'utc': display(instant)})
    return {'timezone': definition.timezone, 'occurrences': times, 'conditional': body.trigger.kind == 'condition'}


@router.post('/automations/propose')
async def proposal(body: Proposal, request: Request):
    service = scheduler(request)
    return propose(body.text, service.store.timezone, service.actions.policy)


@router.get('/automations/templates')
async def templates():
    return {'templates': TEMPLATES}


@router.post('/automations/templates/preview')
async def template(body: Template, request: Request):
    service = scheduler(request)
    data = build(body.name, project=body.project, threshold=body.threshold)
    try:
        definition = service.store.normalize(Definition.model_validate(data))
    except ValidationError as exc:
        raise HTTPException(422, 'Template needs valid project or threshold configuration') from exc
    return {'definition': definition.model_dump(mode='json'), 'requires_confirmation': True}


@router.post('/automations', status_code=201)
async def create(body: Definition, request: Request):
    service = scheduler(request)
    service.require_owner()
    return service.store.create(body)


@router.get('/automations/runs')
async def all_runs(request: Request):
    return {'runs': scheduler(request).store.history()}


@router.get('/automations/approvals')
async def approvals(request: Request):
    return {'approvals': scheduler(request).pending_view()}


@router.post('/automations/approvals/{identity}/decision', status_code=204)
async def decide(identity: str, body: Decision, request: Request):
    scheduler(request).decide(identity, body.approved)


@router.post('/automations/runs/{identity}/cancel')
async def cancel(identity: UUID, request: Request):
    service = scheduler(request)
    await service.cancel(str(identity))
    row = service.store.run(str(identity))
    tz = service.store.definition(service.store.get(row['automation_id'])).timezone
    return service.store.run_view(row, tz)


@router.get('/automations/{identity}')
async def info(identity: UUID, request: Request):
    store = scheduler(request).store
    return store.view(store.get(str(identity)))


@router.put('/automations/{identity}')
async def edit(identity: UUID, body: Update, request: Request):
    unmanaged(request,str(identity))
    service = scheduler(request)
    service.require_owner()
    view = service.store.edit(str(identity), body.definition, body.revision)
    await service.stop_definition(str(identity))
    return view


@router.put('/automations/{identity}/enable')
async def enable(identity: UUID, body: Revision, request: Request):
    unmanaged(request,str(identity))
    service = scheduler(request)
    service.require_owner()
    view = service.store.enable(str(identity), body.revision, True)
    service.wake.set()
    return view


@router.put('/automations/{identity}/disable')
async def disable(identity: UUID, body: Revision, request: Request):
    service = scheduler(request)
    service.require_owner()
    view = service.store.enable(str(identity), body.revision, False)
    await service.stop_definition(str(identity))
    return view


@router.delete('/automations/{identity}', status_code=204)
async def remove(identity: UUID, revision: int, request: Request):
    unmanaged(request,str(identity))
    service = scheduler(request)
    service.require_owner()
    view = service.store.enable(str(identity), revision, False)
    await service.stop_definition(str(identity))
    with service.db.transaction() as conn:
        if not conn.execute('DELETE FROM automations WHERE id=? AND revision=? AND enabled=0',
                            (str(identity), view['revision'])).rowcount:
            raise HTTPException(409, 'Automation changed before deletion')


@router.post('/automations/{identity}/run', status_code=202)
async def run(identity: UUID, body: Revision, request: Request):
    unmanaged(request,str(identity))
    return scheduler(request).manual(str(identity), body.revision)


@router.get('/automations/{identity}/runs')
async def history(identity: UUID, request: Request):
    store = scheduler(request).store
    store.get(str(identity))
    return {'runs': store.history(str(identity))}


@router.get('/notifications')
async def inbox(request: Request, unread: bool = Query(False)):
    return {'notifications': scheduler(request).store.notifications(unread)}


@router.put('/notifications/{identity}/read', status_code=204)
async def read(identity: UUID, request: Request):
    scheduler(request).store.notification(str(identity), False)


@router.delete('/notifications/{identity}', status_code=204)
async def delete(identity: UUID, request: Request):
    scheduler(request).store.notification(str(identity), True)
