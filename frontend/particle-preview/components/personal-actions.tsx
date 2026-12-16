'use client';
import {useEffect,useMemo,useState} from 'react';
import {PrivateProductivityClient,type ApplicationChoice} from '@/lib/productivity/client';

export function PersonalActions(){
 const client=useMemo(()=>new PrivateProductivityClient(),[]);
 const [ready,setReady]=useState(false),[busy,setBusy]=useState(false);
 const [apps,setApps]=useState<ApplicationChoice[]>([]),[appMessage,setAppMessage]=useState(''),[selected,setSelected]=useState<ApplicationChoice|null>(null);
 useEffect(()=>{
   let alive=true;
   void client.status().then(async status=>{
     if(!alive||!status.unlocked||status.storage!=='persistent')return;
     setReady(true);
     const rows=await client.applications();
     if(alive)setApps(rows);
   }).catch(()=>{if(alive)setAppMessage('Could not load application permissions.');});
   return()=>{alive=false;void client.dispose();};
 },[client]);
 return <>
 {ready&&(apps.length>0||appMessage)&&<details className="settings-group"><summary>Applications</summary>
 <p>Allow an installed application here. Each launch still requires your approval.</p>
 {apps.map(app=><div className="feature-list-row" key={app.name}>{app.name} · {app.installed?app.saved?'Allowed':app.allowed?'This session only':'Installed':'Not installed'}
 <button className="feature-button" disabled={busy||(!app.installed&&!app.allowed)} onClick={()=>setSelected(app)}>{app.allowed?'Revoke':'Allow'}</button></div>)}
 {selected&&<p>{selected.allowed?'Revoke access to':'Allow launch requests for'} {selected.name}?
 <button disabled={busy} onClick={async()=>{setBusy(true);try{const rows=await client.applications({name:selected.name,allowed:!selected.allowed});setApps(rows);setSelected(null);setAppMessage('Application permissions updated.');}catch{setAppMessage('Could not confirm this change. Check your permissions again.');}finally{setBusy(false);}}}>Confirm</button>
 <button disabled={busy} onClick={()=>setSelected(null)}>Cancel</button></p>}
 <p role="status">{appMessage}</p></details>}
 </>;
}
