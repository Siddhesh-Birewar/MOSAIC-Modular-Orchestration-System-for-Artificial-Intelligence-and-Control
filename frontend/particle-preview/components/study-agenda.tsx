'use client';
import {CalendarEvents} from './calendar-events';
import {WorkspaceHeader} from './workspace-ui';
import {useEffect,useMemo,useState} from 'react';
import {PrivateProductivityClient,type Subject,type Topic,type Note,type Task,type InboxEntry} from '@/lib/productivity/client';
import {useConnection} from './integration/connection';

function TopicEditor({row,save,busy}:{row:Topic;save:(progress:number,date:string)=>void;busy:boolean}){
 const [progress,setProgress]=useState(row.progress??0),[date,setDate]=useState(row.revision_date??'');
 return <article className="feature-list-row"><div className="feature-list-copy">
  <strong>{row.name}</strong><p>{row.description}</p>
  <label>Progress {progress}% <input type="range" min="0" max="100" value={progress} onChange={e=>setProgress(Number(e.target.value))}/></label>
  <label> Review date <input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
  <button className="feature-button" disabled={busy} onClick={()=>save(progress,date)}>Save progress</button>
 </div></article>
}

export function StudyAgenda({section,open}:{section:'calendar'|'learning';open:(target:'notes'|'tasks')=>void}){
 const client=useMemo(()=>new PrivateProductivityClient(),[]),{mode}=useConnection();
 const [subjects,setSubjects]=useState<Subject[]>([]),[subject,setSubject]=useState(''),[topics,setTopics]=useState<Topic[]>([]),[notes,setNotes]=useState<Note[]>([]);
 const [name,setName]=useState(''),[topic,setTopic]=useState(''),[tasks,setTasks]=useState<Task[]>([]),[inbox,setInbox]=useState<InboxEntry[]>([]);
 const [revision,refresh]=useState(0),[pending,setPending]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const agenda=section==='calendar';
 useEffect(()=>()=>{void client.dispose();},[client]);
 useEffect(()=>{
  if(mode==='demo')return;
  let alive=true;
  const load=async()=>{
    try{
      if(agenda){
        const [items,entries]=await Promise.all([client.tasks(),client.notifications()]);
        if(alive){setTasks(items.filter(t=>t.state==='open'&&t.due_at).sort((a,b)=>Date.parse(a.due_at!)-Date.parse(b.due_at!)));setInbox(entries);}
      }else{
        const rows=await client.subjects();
        if(!alive)return;
        setSubjects(rows);
        if(subject&&!rows.some(row=>row.id===subject)){setSubject('');return;}
        if(subject){
          const [list,linked]=await Promise.all([client.topics(subject),client.subjectNotes(subject)]);
          if(alive){setTopics(list);setNotes(linked);}
        }
      }
      if(alive)setError('');
    }catch{if(alive)setError('Could not load your local collection. Refresh to reconnect.');}
    finally{if(alive)setPending(false);}
  };
  setPending(true);void load();
  const changed=()=>refresh(v=>v+1);
  const timer=agenda?setInterval(()=>{if(!document.hidden)changed();},30000):undefined;
  window.addEventListener(agenda?'mosaic-tasks-changed':'mosaic-notes-changed',changed);
  return()=>{alive=false;clearInterval(timer);window.removeEventListener(agenda?'mosaic-tasks-changed':'mosaic-notes-changed',changed);};
 },[agenda,mode,revision,client,subject]);
 async function update(work:()=>Promise<void>){
   setBusy(true);setError('');
   try{await work();refresh(v=>v+1);}catch{setError('Change not confirmed. Refresh before trying again.');}
   finally{setBusy(false);}
 }
 if(mode==='demo')return <p>Connect your private collection to use this workspace.</p>;
 return <div className="screen-content work-content">
 <WorkspaceHeader title={agenda?'Calendar':'Learning'}><button className="feature-button" disabled={busy} onClick={()=>refresh(v=>v+1)}>Refresh</button></WorkspaceHeader>
 {pending&&<p role="status">Loading…</p>}{error&&<p role="alert">{error}</p>}
 {agenda?<><CalendarEvents client={client}/><div className="workspace-card-grid"><section className="workspace-surface agenda-panel">
 <button className="feature-button" onClick={()=>open('tasks')}>Manage tasks and reminders</button>
 <h2>Inbox</h2>{!pending&&!error&&!inbox.length&&<p>No notifications yet.</p>}
 {inbox.map(n=><article className="feature-list-row" key={n.id}><div><strong>{n.title}</strong><p>{n.message}</p><small>{new Date(n.created).toLocaleString()}</small></div>
 {!n.read&&<button className="feature-button" disabled={busy} onClick={()=>void update(()=>client.readNotice(n.id))}>Mark read</button>}</article>)}
 </section><section className="workspace-surface agenda-panel"><h2>Upcoming and overdue</h2>{!pending&&!error&&!tasks.length&&<p>No open tasks with due dates.</p>}
 {tasks.map(t=><article key={t.id} className="feature-list-row"><strong>{t.title}</strong><span>{new Date(t.due_at!).toLocaleString()} · {t.reminder_state.replaceAll('_',' ')}</span></article>)}</section></div></>:<>
 {!subject&&<><div className="feature-actions"><input aria-label="New subject" placeholder="Subject name" maxLength={160} value={name} onChange={e=>setName(e.target.value)}/>
 <button className="feature-button" disabled={busy||!name.trim()} onClick={()=>void update(async()=>{const id=await client.createSubject(name);setNotes([]);setTopics([]);setSubject(id);setName('');})}>Create subject</button></div>
 <div className="workspace-card-grid">{subjects.map(row=><article className="workspace-surface agenda-panel" key={row.id}>
   <h2>{row.name}</h2><button className="feature-button" onClick={()=>{setTopics([]);setNotes([]);setSubject(row.id);}}>Open subject</button>
 </article>)}</div></>}
 {subject&&<section className="workspace-surface agenda-panel">
 <button className="feature-button" onClick={()=>{setSubject('');setTopic('');setNotes([]);setTopics([]);}}>All subjects</button>
 <h2>{subjects.find(row=>row.id===subject)?.name||'Subject'}</h2>
 <div className="feature-actions"><input aria-label="New topic" placeholder="Topic" maxLength={200} value={topic} onChange={e=>setTopic(e.target.value)}/>
 <button className="feature-button" disabled={busy||!topic.trim()} onClick={()=>void update(async()=>{await client.createTopic(subject,topic);setTopic('');})}>Add topic</button></div>
 {topics.map(row=><TopicEditor key={row.id} row={row} busy={busy} save={(progress,date)=>void update(()=>client.topicProgress(row.id,progress,date))}/>)}
 <h2>Subject notebook</h2><button className="feature-button" onClick={()=>open('notes')}>Link a note in Notes</button>
 {!notes.length&&!pending&&!error&&<p>Choose this subject when creating or editing a note.</p>}
 {notes.map(n=><details key={n.id}><summary>{n.title}</summary><p style={{whiteSpace:'pre-wrap'}}>{n.content}</p></details>)}</section>}</>}
 </div>
}
