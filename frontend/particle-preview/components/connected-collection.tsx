'use client';
import {useEffect,useMemo,useState} from 'react';
import {useConnection} from '@/components/integration/connection';
import {PrivateProductivityClient} from '@/lib/productivity/client';

type Section='projects'|'plugins'|'automations';
type Row=Record<string,unknown>;
function Details({section,data}:{section:Section;data:Row}){
  if(section==='projects'){
    const git=data.git as Row,counts=Object.entries(data.tasks as Row);
    return <><p>{git.revision?'Revision '+String(git.revision).slice(0,10):'Git revision unavailable'}
      {git.indexed_files_dirty===true?' · Indexed files changed':''} · {data.stale?'Index needs refresh':'Index current'}</p>
      <p>{counts.length?counts.map(([name,count])=>name+' '+count).join(' · '):'No tracked task counts'}</p></>;
  }
  if(section==='plugins')return <>
    {data.network===true&&<p>Supports online operations. Network permissions are separate.</p>}
    {(data.capabilities as Row[]).map(row=><p key={String(row.id)}>{String(row.id)} · {String(row.risk)}{row.approval_required?' · Approval required':''}</p>)}
  </>;
  const runs=data.runs as Row[];
  return runs.length?runs.map((run,i)=><p key={i}>{String(run.trigger_at)} · {String(run.state)}</p>):<p>No recorded runs.</p>;
}

function Entry({section,row,client,refresh}:{section:Section;row:Row;client:PrivateProductivityClient;refresh:()=>void}){
  const [detail,setDetail]=useState<Row|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const id=String(row.id),native=section==='plugins'&&row.provider==='native';
  const name=String(row.name||id);
  async function inspect(){
    if(detail){setDetail(null);return;}
    setBusy(true);setError('');
    try{setDetail(await client.details(section,id));}
    catch{setError(section==='projects'?'Check this project’s approved folder and project permissions.':'Details unavailable. Refresh this workspace.');}
    finally{setBusy(false);}
  }
  async function change(){
    if(!detail||busy)return;
    setBusy(true);setError('');
    try{await client.togglePlugin(id,!detail.enabled);refresh();}
    catch{setError('Could not confirm the change. Refresh before trying again.');}
    finally{setBusy(false);}
  }
  const state=section==='projects'?(row.archived?'Archived':'Registered'):row.enabled===false?'Off':
    section==='plugins'?(row.configured?String(row.health||'Enabled'):'Configuration needed'):row.authorized?'Enabled':'Approval needed';
  return <article className="settings-group">
    <div className="feature-list-row"><strong>{name}</strong><span>{state}</span>
    {(section!=='plugins'||native)&&<button className="feature-button" disabled={busy} aria-expanded={!!detail} onClick={()=>void inspect()}>
      {detail?'Close':section==='projects'?'Check local status':native?'Review access':'Run history'}
    </button>}</div>
    {section==='automations'&&row.next_run_at!=null&&<p>Next scheduled time · {String(row.next_run_at)}</p>}
    {detail&&<><Details section={section} data={detail}/>
      {native&&<><p>Changing this setting preserves individual tool approvals and folder restrictions. Disabling cancels active plugin work.</p>
      <button disabled={busy} className="feature-button" onClick={()=>void change()}>Confirm {detail.enabled?'disable':'enable'} {name}</button></>}</>}
    {error&&<p role="alert">{error}</p>}
  </article>;
}

export function ConnectedCollection({section}:{section:Section}){
  const {mode}=useConnection();
  const client=useMemo(()=>new PrivateProductivityClient(),[]);
  const [rows,setRows]=useState<Row[]>([]),[error,setError]=useState(''),[revision,setRevision]=useState(0),[loading,setLoading]=useState(true);
  const [audit,setAudit]=useState<Row[]|null>(null);
  useEffect(()=>{
    setAudit(null);setRows([]);setError('');
    if(mode==='demo'){setError('Demo mode — no connected records.');setLoading(false);return;}
    let alive=true;setLoading(true);
    void client.collection(section).then(v=>{if(alive)setRows(v);}).catch(()=>{if(alive)setError('Connect your local session, then refresh.');}).finally(()=>{if(alive)setLoading(false);});
    return()=>{alive=false;void client.dispose();};
  },[client,section,revision,mode]);
  const title={projects:'Projects',plugins:'Plugins',automations:'Automations'}[section];
  const refresh=()=>setRevision(v=>v+1);
  return <div className="screen-content work-content"><div className="work-heading"><h1>{title}<span>.</span></h1>
    <button className="feature-button" onClick={refresh}>Refresh</button></div>
    {loading?<p role="status">Loading…</p>:error?<p role="alert">{error}</p>:rows.length?<div className="workspace-card-grid">{rows.map(row=>
      <Entry key={section+String(row.id)} row={row} client={client} section={section} refresh={refresh}/>)}</div>:<p>No {title.toLowerCase()} yet.</p>}
    {section==='plugins'&&!loading&&!error&&<>
      <button className="feature-button" onClick={()=>audit?setAudit(null):void client.pluginAudit().then(setAudit).catch(()=>setError('Activity unavailable. Refresh to retry.'))}>{audit?'Hide activity':'Review recent tool activity'}</button>
      {audit&&(audit.length?audit.map((e,i)=><p key={i}>{String(e.timestamp)} · {String(e.tool_id)} · {String(e.decision)} · {String(e.outcome)}</p>):<p>No recorded activity.</p>)}</>}
    <p className="feature-muted">{section==='projects'?'Project access requires an explicitly approved folder.':section==='plugins'?'Only built-in plugins can be changed here.':'The personal scheduler runs approved task reminders while MOSAIC is open.'}</p>
  </div>;
}
