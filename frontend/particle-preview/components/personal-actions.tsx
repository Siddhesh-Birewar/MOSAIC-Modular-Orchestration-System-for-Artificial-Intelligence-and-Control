'use client';
import {useEffect,useMemo,useState} from 'react';
import {PrivateProductivityClient,type ApplicationChoice,type ApplicationMode} from '@/lib/productivity/client';

const labels: Record<ApplicationMode,string> = {always:'Always allow',ask:'Ask every time',never:'Never allow'};

export function PersonalActions(){
  const client=useMemo(()=>new PrivateProductivityClient(),[]);
  const [rows,setRows]=useState<ApplicationChoice[]>([]);
  const [ready,setReady]=useState(false),[busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [pending,setPending]=useState<{name:string;mode:ApplicationMode}|null>(null);
  useEffect(()=>{
    let alive=true;
    void client.status().then(async status=>{
      if(!alive||!status.unlocked||status.storage!=='persistent')return;
      const data=await client.applications();
      if(alive){setRows(data);setReady(true);}
    }).catch(()=>{if(alive)setMessage('Could not load local action permissions.');});
    return()=>{alive=false;void client.dispose();};
  },[client]);

  async function save(){
    if(!pending||busy)return;
    setBusy(true);setMessage('');
    try{
      const data=await client.applications(pending);
      if(data.find(row=>row.name===pending.name)?.mode!==pending.mode)throw Error('permission_unconfirmed');
      setRows(data);setPending(null);setMessage('Saved '+labels[pending.mode]+' for '+pending.name+'.');
    }catch{setMessage('Could not confirm this change.');}finally{setBusy(false);}
  }

  return <details className="settings-group"><summary>Local action permissions</summary>
    <p>Choose how MOSAIC handles direct requests on this desktop. Task commands cover creating and completing tasks and scheduling task reminders. You can revoke a choice here at any time.</p>
    {!ready&&<p>Open the persistent personal profile to manage these permissions.</p>}
    {rows.map(row=><label key={row.name} className="feature-list-row">
      <span>{row.name}{row.installed?'':' · Not installed'}</span>
      <select aria-label={'Permission for '+row.name} disabled={busy||!!pending} value={row.mode??(row.allowed?'ask':'never')}
        onChange={event=>setPending({name:row.name,mode:event.target.value as ApplicationMode})}>
        {Object.entries(labels).map(([mode,label])=><option key={mode} value={mode} disabled={!row.installed&&mode!=='never'}>{label}</option>)}
      </select>
    </label>)}
    {pending&&<div className="feature-actions" role="group" aria-label="Confirm permission change">
      <p>Set {pending.name} to {labels[pending.mode]}?</p>
      <button className="feature-button" disabled={busy} onClick={()=>void save()}>Confirm</button>
      <button className="feature-button" disabled={busy} onClick={()=>setPending(null)}>Cancel</button>
    </div>}
    {message&&<p role="status">{message}</p>}
  </details>;
}
