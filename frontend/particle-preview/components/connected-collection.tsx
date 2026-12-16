'use client';
import { useEffect, useMemo, useState } from 'react';
import { useConnection } from '@/components/integration/connection';
import { PrivateProductivityClient } from '@/lib/productivity/client';
/** Real enumerated read adapters only. No registration, activation, path reads or execution. */
export function ConnectedCollection({section}:{section:'projects'|'plugins'|'automations'}) {
 const {mode}=useConnection();
 const client=useMemo(()=>new PrivateProductivityClient(),[]);
 const [rows,setRows]=useState<Record<string,unknown>[]>([]),[error,setError]=useState(''),[revision,setRevision]=useState(0),[loading,setLoading]=useState(true);
 useEffect(()=>{if(mode==='demo'){setRows([]);setError('Demo mode — no connected records.');setLoading(false);return;}let alive=true;setLoading(true);setRows([]);setError('');void client.collection(section).then(v=>{if(alive)setRows(v);}).catch(()=>{if(alive)setError('Connect your local session, then refresh.');}).finally(()=>{if(alive)setLoading(false);});return()=>{alive=false;void client.dispose();};},[client,section,revision,mode]);
 const title={projects:'Projects',plugins:'Plugins',automations:'Automations'}[section];
 return <div className="screen-content work-content"><div className="work-heading"><h1>{title}<span>.</span></h1><button className="feature-button" onClick={()=>setRevision(v=>v+1)}>Refresh</button></div>
 {loading?<p role="status">Loading…</p>:error?<p role="alert">{error}</p>:rows.length?rows.map((row,i)=><article className="feature-list-row" key={String(row.id||i)}><strong>{String(row.name||row.id||title)}</strong><span>{row.enabled===false?'Off':row.archived?'Archived':String(row.health||'Available')}</span></article>):<p>No {title.toLowerCase()} yet.</p>}
 <p className="feature-muted">{section==='projects'?'Project registration and file access require a separate permission workflow.':section==='plugins'?'Tool permissions and activation require explicit approval.':'Routine creation and execution are not connected in this desktop session.'}</p></div>;
}
