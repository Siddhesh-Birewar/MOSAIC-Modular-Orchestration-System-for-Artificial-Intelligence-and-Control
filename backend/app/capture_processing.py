"""Source-linked Capture derivatives. Never write the source journal or execute its text."""
from collections import Counter
from dataclasses import dataclass
from difflib import SequenceMatcher
import hashlib
import html
import json
import os
from pathlib import Path
import re
import time
import tempfile
from collections.abc import Callable

from app.capture import CaptureError, RATE
from app.capture_session import inspect_session
from app.security.policy import ApplicationPolicy

TOKENS=re.compile(r"[+−-]?\d+(?:[.,]\d+)*(?:%|[A-Za-z]+)?|[^\W\d_]+(?:[-_'’][^\W\d_]+)*(?:\+\+|#)?|[%=<>/+−-]",re.UNICODE)
ANNOTATION=re.compile(r'\s*(?:\[(?:BLANK_AUDIO|silence|music|noise|applause|pause|birds chirping|breaking)\]|\((?:silence|music|noise|applause)\))\s*[.!]?\s*',re.I)
TECH=('Python','Pandas','NumPy','Scikit-learn','CPP','C++','polymorphism','data abstraction','data hiding','classes','objects')
TOPICS=(('Python and data tools',('python','pandas','numpy','scikit-learn')),
        ('Containers and Docker',('docker','containerization','containers','docker compose','images','virtual machines')),
        ('Object-oriented concepts',('polymorphism','abstraction','data hiding','classes','objects','cpp','c++')))
GRAMMAR=frozenset({('is','am'),('is','are'),('are','is'),('am','is'),('was','were'),('were','was'),('has','have'),('have','has'),('a','an'),('an','a')})


def words(text: str) -> list[str]:return TOKENS.findall(text)


def surface(text: str) -> str:
    """Whitespace/paragraph surface only; never infer a missing word or number."""
    value=' '.join(text.split())
    value=re.sub(r'\s+([,.;:!?])',r'\1',value)
    if value and value[-1] not in '.?!:;\"\'”’)]':value+='.'
    return value


def formatting_check(source: str, candidate: str) -> dict:
    """Permit punctuation/case and narrow one-for-one grammar, never content deletion."""
    a,b=words(source),words(candidate)
    errors=[];edits=[]
    for op,i,j,k,l in SequenceMatcher(a=[s.casefold() for s in a],b=[s.casefold() for s in b],autojunk=False).get_opcodes():
        if op=='equal':continue
        left,right=a[i:j],b[k:l]
        if op=='replace' and len(left)==len(right) and all((x.casefold(),y.casefold()) in GRAMMAR for x,y in zip(left,right)):
            edits.extend({'source_word_index':i+n,'from':x,'to':y} for n,(x,y) in enumerate(zip(left,right)))
        else:errors.append('content_word_or_number_changed')
    identifiers={token for token in re.findall(r'[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*(?:\+\+|#)?',source)
        if '_' in token or any(c.isdigit() for c in token) or any(c.isupper() for c in token[1:]) or '.' in token or '+' in token or '#' in token}
    identifiers.update(re.findall(r'`([^`]+)`',source))
    for term in (*TECH,*identifiers):
        if re.search(r'(?<!\w)'+re.escape(term)+r'(?!\w)',source) and len(re.findall(re.escape(term),candidate))<len(re.findall(re.escape(term),source)):
            errors.append('technical_term_changed')
    if not candidate.strip() and source.strip():errors.append('empty_candidate')
    return {'accepted':not errors,'categories':sorted(set(errors)),'grammar_edits':edits,
        'lexical_sequence_exact':[x.casefold() for x in a]==[x.casefold() for x in b],
        'linguistic_completeness':'unverified'}


@dataclass(frozen=True)
class Source:
    path: Path
    digest: str
    session_id: str
    status: str
    units: tuple[dict,...]


def read_source(directory: Path, policy: ApplicationPolicy) -> Source:
    path=(directory/'transcript.jsonl').resolve(strict=True)
    if path.stat().st_size>16*1024*1024:raise CaptureError('capture_journal_limit')
    digest=hashlib.sha256(path.read_bytes()).hexdigest()
    journal=inspect_session(directory)
    if policy.secret_data([r for r in journal['records'] if r.get('kind')=='raw_transcript']):
        raise CaptureError('capture_source_contains_secret')
    units=[]
    for row in journal['records']:
        if row.get('kind')!='raw_transcript':continue
        chunk=row.get('chunk');text=row.get('text')
        if type(chunk) is not int or chunk<1 or not isinstance(text,str) or len(text)>20000:
            raise CaptureError('capture_source_invalid')
        if any(type(row.get(key)) is not int for key in ('start_frame','end_frame')) or not 0<=row['start_frame']<row['end_frame']:
            raise CaptureError('capture_source_invalid')
        source_id=f'C{chunk:04d}'
        if any(u['id']==source_id for u in units):raise CaptureError('capture_source_duplicate_chunk')
        units.append({'id':source_id,'record_sequence':row['record_sequence'],'text':text,
            'display_text':row['display_text'] if row.get('deduplicated_prefix_segments',0) and isinstance(row.get('display_text'),str) else text,
            'epoch':row.get('epoch',0),'start_frame':row['start_frame'],'end_frame':row['end_frame'],
            'wall_start_seconds':row.get('wall_start_seconds'),'wall_end_seconds':row.get('wall_end_seconds'),
            'annotation':bool(ANNOTATION.fullmatch(text)) or not text.strip(),
            'warnings':row.get('warnings',[]), 'segments':row.get('segments',[])})
    if not units:raise CaptureError('capture_no_transcript_checkpoints')
    if hashlib.sha256(path.read_bytes()).hexdigest()!=digest:raise CaptureError('capture_source_changed')
    return Source(path,digest,journal['session_id'],journal['status'],tuple(units))


def verify_source(source: Source) -> None:
    try:unchanged=hashlib.sha256(source.path.read_bytes()).hexdigest()==source.digest
    except OSError:unchanged=False
    if not unchanged:raise CaptureError('capture_source_changed')


def review_flags(unit: dict, previous: dict | None, *, source_type: str='audio') -> list[dict]:
    flags=[{'category':'external_text_provider_unverified' if source_type=='text' else 'stt_accuracy_unverified'}]
    if re.search(r'\b(?:and|or|that|the|a|an|with|used to)\s*[.!?]*$',unit['text'],re.I):
        flags.append({'category':'possible_incomplete_phrase'})
    flags.extend({'category':warning} for warning in unit['warnings'] if warning in {'sparse_transcript','overlap_uncertain'})
    for match in TOKENS.finditer(unit['text']):
        value=match.group()
        number_words={'zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety','hundred','thousand','million'}
        if any(c.isdigit() for c in value) or set(value.casefold().split('-'))<=number_words:flags.append({'category':'number_requires_source_review','start':match.start(),'end':match.end(),'observed':value,'suggestion':None})
        if value.casefold()=='pattern':flags.append({'category':'possible_technical_word_ambiguity','start':match.start(),'end':match.end(),'observed':value,'suggestion':None})
    if previous and unit['epoch']==previous['epoch'] and unit['start_frame']<previous['end_frame']:
        a,b=words(previous['text']),words(unit['text'])
        overlap=min(previous['end_frame'],unit['end_frame'])-unit['start_frame']
        for count in range(min(12,len(a),len(b)),0,-1):
            if [s.casefold() for s in a[-count:]]==[s.casefold() for s in b[:count]]:
                flags.append({'category':'boundary_repetition_uncertain','matching_words':count,
                    'shared_audio_frames':overlap,'action':'retained'});break
    return flags


def topic(text: str) -> str:
    text=text.casefold()
    scores=[(sum(len(re.findall(r'(?<!\w)'+re.escape(word)+r'(?!\w)',text)) for word in terms),heading) for heading,terms in TOPICS]
    score,heading=max(scores)
    return heading if score else 'Main concepts'


def coverage(source: Source, blocks: list[dict], annotations: list[dict]) -> dict:
    all_units={u['id']:u for u in source.units};seen=Counter();changes=[];unknown=[]
    for block in blocks:
        refs=block.get('source_ids',[])
        if len(refs)!=1 or refs[0] not in all_units:unknown.append(block.get('id','unknown'));continue
        ref=refs[0];seen[ref]+=1
        raw=all_units[ref].get('display_text',all_units[ref]['text']);check=formatting_check(raw,block.get('text',''))
        if not check['accepted']:changes.append(ref)
    for entry in annotations:
        ref=entry.get('source_id')
        if ref in all_units and all_units[ref]['annotation']:seen[ref]+=1
        else:unknown.append('annotation')
    missing=[u['id'] for u in source.units if not seen[u['id']]]
    duplicate=[key for key,value in seen.items() if value>1]
    return {'source_ids_complete':not missing and not duplicate and not unknown,'missing_sources':missing,
        'duplicate_sources':duplicate,'unknown_blocks':unknown,'content_changes_requiring_review':changes,
        'content_preservation_check_passed':not missing and not duplicate and not unknown and not changes,
        'linguistic_completeness':'unverified','raw_source_status':source.status,
        'scope':'durable transcript checkpoints only; cannot establish recognition of missing speech'}


def write_new(path: Path, write: Callable) -> None:
    """Publish a fsynced private artifact atomically, with no replace semantics."""
    temporary=None
    try:
        fd,name=tempfile.mkstemp(prefix='.capture-pending-',dir=path.parent)
        temporary=Path(name)
        with os.fdopen(fd,'w',encoding='utf-8') as saved:
            write(saved);saved.flush();os.fsync(saved.fileno())
        os.link(temporary,path,follow_symlinks=False)  # Existing files/symlinks fail, never replace.
    except OSError:raise CaptureError('capture_derivative_write_failed') from None
    finally:
        if temporary is not None:temporary.unlink(missing_ok=True)


class NotesBundle:
    """Revisioned private derivatives beside a raw reference; no second notes database."""
    def __init__(self,directory: Path,source: Source,policy: ApplicationPolicy) -> None:
        self.directory,self.source,self.policy=directory,source,policy

    def _save(self,name: str,value: dict) -> None:
        verify_source(self.source)
        def write(saved):
            json.dump(value,saved,ensure_ascii=False,indent=2);saved.write('\n')
        write_new(self.directory/name,write)

    @classmethod
    def create(cls,session: Path,directory: Path,policy: ApplicationPolicy) -> 'NotesBundle':
        return cls.from_source(read_source(session,policy),directory,policy)

    @classmethod
    def from_source(cls,source: Source,directory: Path,policy: ApplicationPolicy) -> 'NotesBundle':
        try:directory.mkdir(mode=0o700)
        except OSError:raise CaptureError('capture_derivative_directory_unavailable') from None
        bundle=cls(directory,source,policy)
        bundle._save('manifest.json',{'version':1,'source_path':str(source.path),'source_sha256':source.digest,
            'source_session_id':source.session_id,'created_at_unix':time.time(),'policy':'raw_immutable_no_actions'})
        blocks=[];annotations=[];previous=None
        for unit in source.units:
            if unit['annotation']:
                annotations.append({'source_id':unit['id'],'category':'non_speech_annotation','retained_in_raw':True})
            else:
                display=unit.get('display_text',unit['text'])
                if source.status!='provided_text':
                    display=ANNOTATION.sub(' ',display).strip()
                blocks.append({'id':unit['id'],'source_ids':[unit['id']],'heading':topic(display),
                    'text':surface(display),'origin':'deterministic_surface','review_flags':review_flags(unit,previous,source_type='text' if source.status=='provided_text' else 'audio')})
            previous=unit
        cleaned={'version':1,'revision':1,'blocks':blocks,'annotations':annotations,
            'coverage':coverage(source,blocks,annotations),'intelligent_processing':'not_requested'}
        bundle._save('cleaned-0001.json',cleaned)
        organized=[]
        for block in blocks:
            text=block['text']
            heading=block['heading']
            if re.search(r'\b(?:is defined as|refers to|is a|is an)\b',text,re.I):
                heading='Definitions'
            elif re.search(r'\b(?:for example|such as)\b',text,re.I):
                heading='Examples'
            elif re.search(r'`[^ `]+(?: [^`]+)?`|\b(?:docker|git|kubectl) (?:run|build|pull|compose|commit|apply)\b',text,re.I):
                heading='Commands'
            elif text.endswith('?'):
                heading='Questions and uncertainty'
            elif re.search(r'\b(?:next lecture|next session|next class)\b',text,re.I):
                heading='Next lecture topics'
            elif re.search(r'\b(?:important|remember|note that)\b',text,re.I):
                heading='Important observations'
            organized.append({**block,'heading':heading})
        bundle._save('notes-0001.json',{**cleaned,'blocks':organized,'title':'Lecture notes','editor':'deterministic',
            'topics':list(dict.fromkeys(b['heading'] for b in blocks if b['heading']!='Main concepts'))})
        return bundle

    @classmethod
    def open(cls,directory: Path,policy: ApplicationPolicy) -> 'NotesBundle':
        try:
            manifest=json.loads((directory/'manifest.json').read_text())
            source=read_source(Path(manifest['source_path']).parent,policy)
            if source.digest!=manifest['source_sha256']:raise CaptureError('capture_source_changed')
            return cls(directory,source,policy)
        except (OSError,ValueError,KeyError):raise CaptureError('capture_derivative_invalid') from None

    def latest(self,kind: str='notes') -> dict:
        if kind not in {'notes','cleaned'}:raise CaptureError('capture_derivative_kind_invalid')
        paths=sorted(self.directory.glob(kind+'-[0-9][0-9][0-9][0-9].json'))
        if not paths:raise CaptureError('capture_derivative_invalid')
        try:
            data=json.loads(paths[-1].read_text())
            if self.policy.secret_data(data):raise CaptureError('capture_derivative_contains_secret')
            return data
        except (OSError,ValueError):raise CaptureError('capture_derivative_invalid') from None

    def revise(self,document: dict,kind: str) -> dict:
        if kind not in {'notes','cleaned'}:raise CaptureError('capture_derivative_kind_invalid')
        if self.policy.secret_data(document):raise CaptureError('capture_derivative_contains_secret')
        number=self.latest(kind)['revision']+1
        if number>9999:raise CaptureError('capture_revision_limit')
        result={**document,'revision':number,'coverage':coverage(self.source,document['blocks'],document['annotations'])}
        self._save(f'{kind}-{number:04d}.json',result)
        return result

    def edit(self,block_id: str,text: str,heading: str | None = None) -> dict:
        if not text.strip() or len(text)>20000 or heading is not None and (not heading.strip() or len(heading)>200):
            raise CaptureError('capture_edit_invalid')
        document=self.latest();block=next((b for b in document['blocks'] if b['id']==block_id),None)
        if block is None:raise CaptureError('capture_block_unknown')
        block.update(text=text,origin='owner_edit');document['editor']='owner'
        if heading is not None:block['heading']=heading
        block['review_flags'].append({'category':'owner_edit_requires_source_review'})
        return self.revise(document,'notes')

    def apply_formatting(self,proposals: dict[str,str], *, status: str) -> dict:
        document=self.latest('cleaned');units={u['id']:u for u in self.source.units}
        for block in document['blocks']:
            if block['id'] not in proposals:continue
            candidate=proposals[block['id']]
            check=formatting_check(units[block['id']]['text'],candidate)
            if check['accepted'] and not self.policy.contains_secret(candidate):
                block.update(text=candidate,origin='local_validated_formatting',grammar_edits=check['grammar_edits'])
            else:block['review_flags'].append({'category':'local_proposal_rejected_content_changed'})
        document['intelligent_processing']=status
        cleaned=self.revise(document,'cleaned')
        # Never overwrite owner-edited notes; offer the cleaned revision separately.
        if all(b['origin']!='owner_edit' for b in self.latest()['blocks']):
            editor='local_validated_formatting' if any(b['origin']=='local_validated_formatting' for b in cleaned['blocks']) else 'deterministic'
            self.revise({**cleaned,'title':'Capture notes','editor':editor},'notes')
        return cleaned

    def export(self,path: Path) -> dict:
        document=self.latest();report=coverage(self.source,document['blocks'],document['annotations'])
        if not report['source_ids_complete']:raise CaptureError('capture_export_source_gap')
        def escaped(value: str) -> str:
            return re.sub(r'([\\`*_{}\[\]()#+!|])',r'\\\1',html.escape(value,quote=False))
        lines=['# '+escaped(document['title']),'',
            '> Draft: linguistic completeness is unverified. Raw transcript remains unchanged.',
            '> Every saved source is referenced; edits may change content. Review coverage and uncertain words/numbers.','']
        last_heading=None
        for block in document['blocks']:
            if block['heading']!=last_heading:
                lines+=['## '+escaped(block['heading']),''];last_heading=block['heading']
            lines += [escaped(block['text']),'',
                '[Source '+block['id']+'](#source-'+block['id']+') · '+('Owner-edited; compare with raw.' if block['origin']=='owner_edit' else 'Review required.'),'']
            if block['review_flags']:lines+=['Review flags: '+', '.join(sorted({f['category'] for f in block['review_flags']}))+'.','']
        lines+=['## Source coverage','',
            'This map covers saved transcript checkpoints, not missing or misrecognized speech.',
            'Content changes requiring review: '+(', '.join(report['content_changes_requiring_review']) or 'none detected by conservative word checks')+'.','']
        for unit in self.source.units:
            lines += ['<a id="source-'+unit['id']+'"></a>',
                f"- {unit['id']}: raw journal record {unit['record_sequence']}; media {unit['start_frame']/RATE:.3f}–{unit['end_frame']/RATE:.3f} s; "+
                ('non-speech annotation retained in raw.' if unit['annotation'] else 'meaningful source referenced; compare edits with raw.'),'']
        verify_source(self.source)
        try:write_new(path,lambda saved:saved.write('\n'.join(lines)))
        except CaptureError:raise CaptureError('capture_export_unavailable') from None
        return report
