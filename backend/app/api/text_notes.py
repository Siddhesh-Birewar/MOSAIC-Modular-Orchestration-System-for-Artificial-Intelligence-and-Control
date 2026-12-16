"""Private text-input compatibility; no recorder, provider API, model or command execution."""
from uuid import UUID
from fastapi import APIRouter,Depends,Request
from pydantic import BaseModel,ConfigDict,Field,field_validator
from app.api.tools import require_local_token
from app.api.capture_recovery import ImportRequest
from app.personal.text_notes import TextNotes
router=APIRouter(prefix='/capture/text',dependencies=[Depends(require_local_token)])
class TextRequest(BaseModel):
    model_config=ConfigDict(extra='forbid')
    request_id: UUID
    text: str=Field(min_length=1,max_length=20000)
    @field_validator('text')
    @classmethod
    def usable(cls,value):
        if not value.strip():raise ValueError('Text must not be blank')
        try:value.encode('utf-8')
        except UnicodeError:raise ValueError('Text encoding is invalid') from None
        return value

def service(request: Request) -> TextNotes:
    state=request.app.state
    return TextNotes(state.database,state.library,state.policy)
@router.get('')
async def listing(request: Request):
    with request.app.state.database.transaction() as conn:rows=conn.execute('SELECT id,digest,created_at FROM personal_text_sources ORDER BY created_at DESC LIMIT 100').fetchall()
    return {'sources':[dict(row) for row in rows]}
@router.post('')
async def create(body: TextRequest,request: Request):return service(request).create(str(body.request_id),body.text)
@router.get('/{identity}')
async def review(identity: UUID,request: Request):return service(request).review(str(identity))
@router.post('/{identity}/import')
async def save(identity: UUID,body: ImportRequest,request: Request):return service(request).save(str(identity),body.digest,body.title,body.approved)
