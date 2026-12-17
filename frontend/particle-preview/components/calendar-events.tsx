'use client';

import {useEffect,useState,type FormEvent} from 'react';
import {type CalendarEvent,type PrivateProductivityClient} from '@/lib/productivity/client';
import {dueAtUtc,dueDateInput} from '@/lib/productivity/task-date';

const PAGE_SIZE=100;
const displayDay=new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric'});
const displayTime=new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'});

function startOfWeek(date:Date):Date {
  const start=new Date(date);
  start.setHours(0,0,0,0);
  start.setDate(start.getDate()-(start.getDay()+6)%7);
  return start;
}
function addDays(date:Date,days:number):Date {
  const result=new Date(date);
  result.setDate(result.getDate()+days);
  return result;
}

type Draft={row:CalendarEvent|null;title:string;start:string;end:string;requestId:string};
export function CalendarEvents({client}:{client:PrivateProductivityClient}) {
  const [week,setWeek]=useState(()=>startOfWeek(new Date()));
  const [offset,setOffset]=useState(0),[rows,setRows]=useState<CalendarEvent[]>([]);
  const [draft,setDraft]=useState<Draft|null>(null),[removing,setRemoving]=useState<CalendarEvent|null>(null);
  const [reload,setReload]=useState(0),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
  const [error,setError]=useState(''),[notice,setNotice]=useState('');
  const start=week.toISOString(),end=addDays(week,7).toISOString();
  const zone=Intl.DateTimeFormat().resolvedOptions().timeZone;
  useEffect(()=>{
    let active=true;
    setLoading(true);setRows([]);
    void client.calendarEvents(start,end,offset).then(events=>{
      if(active)setRows(events);
    }).catch(()=>{
      if(active)setError('Could not load local events. Refresh to try again.');
    }).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[client,start,end,offset,reload]);

  function navigate(next:Date) {
    setError('');setNotice('');setOffset(0);setWeek(next);
  }

  function edit(row:CalendarEvent|null){
    setError('');setNotice('');
    const now = new Date();
    const defaultStart = new Date(startOfWeek(now).getTime() === week.getTime() ? now : week);
    if(defaultStart.getTime() === week.getTime()) defaultStart.setHours(9);
    else defaultStart.setHours(defaultStart.getHours()+1,0,0,0);
    const defaultEnd = new Date(defaultStart.getTime()+60*60*1000);
    setDraft({row,title:row?.title??'',start:dueDateInput(row?.starts_at??defaultStart.toISOString()),
      end:dueDateInput(row?.ends_at??defaultEnd.toISOString()),requestId:crypto.randomUUID()});
  }

  async function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!draft||busy)return;
    setError('');setNotice('');
    let starts_at:string|null,ends_at:string|null;
    try{
      starts_at=dueAtUtc(draft.start);
      ends_at=dueAtUtc(draft.end);
      if(!draft.title.trim()||!starts_at||!ends_at||Date.parse(ends_at)<=Date.parse(starts_at)||
        Date.parse(ends_at)-Date.parse(starts_at)>31*24*60*60*1000)throw Error('invalid_range');
    }catch{setError('Enter a title and valid local times. End must follow start within 31 days.');return;}
    setBusy(true);
    try{
      const saved=await client.saveCalendarEvent({title:draft.title,starts_at,ends_at},draft.row,draft.requestId);
      navigate(startOfWeek(new Date(saved.starts_at)));
      setDraft(null);setNotice('Event saved.');setReload(value=>value+1);
    }catch(error){
      setError(error instanceof Error&&error.message==='calendar_revision_conflict'?'This event changed. Close the draft and refresh before editing again.':'Save could not be confirmed. Your draft is still here.');
    }finally{setBusy(false);}
  }

  async function remove(){
    if(!removing||busy)return;
    setBusy(true);setError('');setNotice('');
    try{
      await client.deleteCalendarEvent(removing);
      setRemoving(null);setOffset(0);setNotice('Event deleted.');setReload(value=>value+1);
    }catch{setError('Could not confirm deletion. Refresh before trying again.');}
    finally{setBusy(false);}
  }

  return <section className="workspace-surface agenda-panel calendar-events" aria-label="Local calendar events">
    <div className="feature-actions calendar-events-heading"><h2>Calendar events</h2>
      <button className="feature-button primary" type="button" disabled={!!draft||!!removing||busy} onClick={()=>edit(null)}>New event</button>
    </div>
    <div className="feature-actions">
      <button className="feature-button" type="button" disabled={!!draft||!!removing||busy} onClick={()=>navigate(addDays(week,-7))}>Previous week</button>
      <button className="feature-button" type="button" disabled={!!draft||!!removing||busy} onClick={()=>navigate(startOfWeek(new Date()))}>This week</button>
      <button className="feature-button" type="button" disabled={!!draft||!!removing||busy} onClick={()=>navigate(addDays(week,7))}>Next week</button>
      <button className="feature-button" type="button" disabled={busy||loading} onClick={()=>{setError('');setReload(value=>value+1);}}>Refresh events</button>
    </div>
    <p className="feature-muted">{displayDay.format(week)} – {displayDay.format(addDays(week,6))} · {zone}</p>
    {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
    {draft&&<form className="calendar-event-editor" onSubmit={save} aria-label={draft.row?'Edit calendar event':'Create calendar event'}>
      <label className="feature-field">Event title<input required maxLength={200} value={draft.title} readOnly={busy}
        onChange={event=>setDraft({...draft,title:event.target.value})}/></label>
      <label className="feature-field">Start<input required type="datetime-local" value={draft.start} readOnly={busy}
        onChange={event=>setDraft({...draft,start:event.target.value})}/></label>
      <label className="feature-field">End<input required type="datetime-local" value={draft.end} readOnly={busy}
        onChange={event=>setDraft({...draft,end:event.target.value})}/></label>
      <div className="feature-actions"><button className="feature-button primary" disabled={busy} type="submit">Save event</button>
        <button className="feature-button" disabled={busy} type="button" onClick={()=>setDraft(null)}>Cancel edit</button></div>
    </form>}
    {removing&&<div className="calendar-event-editor" role="group" aria-label="Confirm event deletion">
      <p>Delete “{removing.title}” from your local calendar?</p>
      <div className="feature-actions"><button className="feature-button" disabled={busy} type="button" onClick={()=>void remove()}>Confirm delete</button>
        <button className="feature-button" disabled={busy} type="button" onClick={()=>setRemoving(null)}>Keep event</button></div>
    </div>}
    {loading?<p role="status">Loading local events…</p>:!error&&!rows.length&&<p>No events on this page.</p>}
    {rows.map(row=><article key={row.id} className="feature-list-row">
      <div className="feature-list-copy"><strong>{row.title}</strong>
        <small>{displayTime.format(new Date(row.starts_at))} – {displayTime.format(new Date(row.ends_at))}</small></div>
      <div className="feature-actions">
        <button className="feature-button" disabled={!!draft||!!removing||busy} type="button" onClick={()=>edit(row)}>Edit</button>
        <button className="feature-button" disabled={!!draft||!!removing||busy} type="button" onClick={()=>setRemoving(row)}>Delete</button>
      </div>
    </article>)}
    {(offset>0||rows.length===PAGE_SIZE)&&<div className="feature-actions">
      <button className="feature-button" type="button" disabled={!offset||loading||!!draft||!!removing} onClick={()=>setOffset(value=>value-PAGE_SIZE)}>Previous page</button>
      <button className="feature-button" type="button" disabled={rows.length<PAGE_SIZE||loading||!!draft||!!removing} onClick={()=>setOffset(value=>value+PAGE_SIZE)}>Next page</button>
    </div>}
  </section>;
}
