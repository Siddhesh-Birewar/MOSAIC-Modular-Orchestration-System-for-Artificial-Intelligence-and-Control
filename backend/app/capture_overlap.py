"""Conservative derived-view deduplication. Raw transcripts are never changed."""
from dataclasses import dataclass

from app.capture import RATE

@dataclass(frozen=True)
class TimedText:
    start: int
    end: int
    text: str


def timed_segments(payload: dict, start: int, end: int) -> tuple[TimedText, ...]:
    rows=payload.get('segments',[])
    if not isinstance(rows,list) or len(rows)>512:return ()
    result=[];last=start
    for row in rows:
        if not isinstance(row,dict) or not isinstance(row.get('text'),str):return ()
        lo,hi=row.get('start'),row.get('end')
        if type(lo) not in (int,float) or type(hi) not in (int,float):return ()
        if not 0<=lo<hi<=(end-start)/RATE+.01:return ()
        lo,hi=start+round(lo*RATE),min(end,start+round(hi*RATE))
        if lo<last or hi<=lo:return ()
        result.append(TimedText(lo,hi,row['text']));last=hi
    return tuple(result)


def overlap_view(raw: str, current: tuple[TimedText,...], previous: tuple[TimedText,...],
                 shared_start: int, shared_end: int, *, verified_audio: bool) -> tuple[str,int]:
    """Only exact whole prefix spans with matching global sample bounds can leave the view."""
    if not verified_audio or shared_end<=shared_start or not current or not previous:return raw,0
    text=raw;removed=0;used=set()
    for span in current:
        if not shared_start<=span.start<span.end<=shared_end:break
        match=next((i for i,old in enumerate(previous) if i not in used
                    and old.start==span.start and old.end==span.end
                    and old.text.strip()==span.text.strip()),None)
        prefix=span.text.strip()
        if match is None or not prefix or not text.lstrip().startswith(prefix):break
        text=text.lstrip()[len(prefix):].lstrip();used.add(match);removed+=1
    return text,removed
