"""Narrow user-initiated retrieval over the canonical personal library and Capture journal."""
from dataclasses import dataclass
from pathlib import Path
import re
from uuid import UUID

from app.capture import CaptureError
from app.personal.capture_recovery import CaptureRecovery

_FIND = re.compile(
    r'^(find|open|show|summarize|summarise)\s+(?:me\s+)?my\s+(?:saved\s+)?(.{1,160}?)\s+notes?[.!?]*$', re.I,
)
_ABOUT = re.compile(r'^(find|open|show|summarize|summarise)\s+(?:me\s+)?my\s+(?:saved\s+)?notes?\s+about\s+(.{1,160}?)[.!?]*$', re.I)
_LATEST = re.compile(r'^(?:show|open|find)\s+(?:me\s+)?my\s+latest\s+(?:lecture\s+)?recording[.!?]*$', re.I)
_ORGANIZE = re.compile(r'^organize recording ([0-9a-f-]{36})$', re.I)


@dataclass(frozen=True)
class PersonalSource:
    kind: str
    identity: str
    title: str
    text: str = ''

    def link(self) -> str:
        safe_title=' '.join(self.title.replace('[','(').replace(']',')').replace('`',"'").split())
        return f'[{safe_title or "Open source"}](mosaic-source://{self.kind}/{self.identity})'


def capture_service(state) -> CaptureRecovery:
    return CaptureRecovery(Path(state.settings.database_path).absolute().parent/'capture-sessions',state.policy)


def _note_sources(state, query: str, *, include_text: bool = False) -> list[PersonalSource]:
    rows=state.library.candidates(q=query,limit=6)
    if not rows and query.casefold().endswith(' learning'):
        rows=state.library.candidates(q=query[:-9].rstrip(),limit=6)
    return [PersonalSource('notes',note['id'],note['title'],note['content'] if include_text else '') for note in rows]


def lookup(state, text: str) -> str | None:
    message=' '.join(text.split())
    if _LATEST.fullmatch(message):
        rows=capture_service(state).sessions(state.library)
        if not rows:
            return 'I found no recordings in Recent recordings.'
        item=rows[0]
        from datetime import datetime, timezone
        date=datetime.fromtimestamp(item['created_at_unix'],timezone.utc).date().isoformat()
        item_title=item.get('title') or f'Recording {date}'
        return f'Latest recording · {int(item["duration_seconds"])} seconds\n\n'+PersonalSource('capture',item['id'],item_title).link()
    matched=_FIND.fullmatch(message) or _ABOUT.fullmatch(message)
    if not matched or matched[1].lower().startswith('summar'):
        return None
    sources=_note_sources(state,matched[2])
    if not sources:
        return 'I found no saved notes matching that search.'
    return 'Saved notes\n\n'+'\n\n'.join(source.link() for source in sources)


def synthesis_sources(state, text: str) -> list[PersonalSource] | None:
    message=' '.join(text.split())
    matched=_FIND.fullmatch(message) or _ABOUT.fullmatch(message)
    if matched and matched[1].lower().startswith('summar'):
        return _note_sources(state,matched[2],include_text=True)
    matched=_ORGANIZE.fullmatch(message)
    if not matched:
        return None
    try:
        identity=str(UUID(matched[1]))
        review=capture_service(state).review(identity)
    except (OSError, ValueError, CaptureError):
        return []
    recognized='\n'.join(f'[{block["id"]}] {block["text"]}' for block in review['cleaned']['blocks'] if block['text'])
    if not recognized:
        return []
    return [PersonalSource('capture',identity,review.get('title') or 'Lecture recording',recognized)]


def bounded_context(state, sources: list[PersonalSource], limit: int = 2400) -> tuple[list[dict], list[PersonalSource]]:
    excerpt=[];used=[]
    for source in sources[:3]:
        text=state.policy.context(source.text)
        title=state.policy.context(source.title)
        if not text.strip() or limit<=0:
            continue
        size=min(limit,1200 if len(sources)>1 else limit)
        excerpt.append({'title':title[:200],'text':text[:size],'excerpt':len(text)>size})
        used.append(source)
        limit-=size
    return excerpt,used
