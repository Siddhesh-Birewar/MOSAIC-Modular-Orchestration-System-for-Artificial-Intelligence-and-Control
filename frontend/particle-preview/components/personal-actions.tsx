'use client';
import {useEffect,useMemo,useState} from 'react';
import {useChat} from '@/components/chat/state';
import {PrivateProductivityClient,type ApplicationChoice,type Shortcut} from '@/lib/productivity/client';
const actions=['system_clock','system_memory','system_battery','system_cpu_usage','system_disk','system_uptime','system_macos_version','applications_launch','display_awake_start','display_awake_stop','display_awake_status'];
export function PersonalActions(){
 const chat=useChat(),client=useMemo(()=>new PrivateProductivityClient(),[]);
 const [ready,setReady]=useState(false),[rows,setRows]=useState<Shortcut[]>([]),[edit,setEdit]=useState<Shortcut|null>(null),[name,setName]=useState(''),[tool,setTool]=useState('system_memory'),[application,setApplication]=useState('Calculator'),[key,setKey]=useState(''),[enabled,setEnabled]=useState(true),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[power,setPower]=useState<{active:boolean;supported:boolean;expires_at?:number}|null>(null),[remove,setRemove]=useState<Shortcut|null>(null);
 const [apps,setApps]=useState<ApplicationChoice[]>([]),[appMessage,setAppMessage]=useState(''),[selected,setSelected]=useState<ApplicationChoice|null>(null);
 const [phrases,setPhrases]=useState(''),[minutes,setMinutes]=useState(''),[powerMinutes,setPowerMinutes]=useState('15');
 const refresh=async()=>{setRows(await client.shortcuts());setPower(await client.powerStatus());};
 useEffect(()=>{let alive=true;void client.status().then(async status=>{if(alive&&status.unlocked){setReady(true);
 if(status.storage==='persistent')void client.applications().then(setApps).catch(()=>setAppMessage('Could not load application permissions.'));await refresh();}}).catch(()=>{});const timer=setInterval(()=>{if(alive&&!document.hidden&&document.querySelector("#mosaic-shortcuts[open]"))void client.powerStatus().then(value=>{if(alive)setPower(value);}).catch(()=>{});},2000);return()=>{alive=false;clearInterval(timer);void client.dispose();};},[client]);
 async function run(work:()=>Promise<void>){setBusy(true);setMessage('');try{await work();await refresh();window.dispatchEvent(new Event('mosaic-shortcuts-changed'));}catch(e){setMessage(e instanceof Error?e.message:'shortcut_unavailable');}finally{setBusy(false);}}
 function reset(){setPhrases('');setMinutes('');setEdit(null);setName('');setKey('');setEnabled(true);}
 return <>
 {ready&&(apps.length>0||appMessage)&&<details className="settings-group"><summary>Applications</summary>
 <p>Allow an installed application here. Each launch still requires your approval.</p>
 {apps.map(app=><div className="feature-list-row" key={app.name}>{app.name} · {app.installed?app.saved?'Allowed':app.allowed?'This session only':'Installed':'Not installed'}
 <button className="feature-button" disabled={busy||(!app.installed&&!app.allowed)} onClick={()=>setSelected(app)}>{app.allowed?'Revoke':'Allow'}</button></div>)}
 {selected&&<p>{selected.allowed?'Revoke access to':'Allow launch requests for'} {selected.name}?
 <button disabled={busy} onClick={async()=>{setBusy(true);try{const rows=await client.applications({name:selected.name,allowed:!selected.allowed});setApps(rows);setSelected(null);setAppMessage('Application permissions updated.');}catch{setAppMessage('Could not confirm this change. Check your permissions again.');}finally{setBusy(false);}}}>Confirm</button>
 <button disabled={busy} onClick={()=>setSelected(null)}>Cancel</button></p>}
 <p role="status">{appMessage}</p></details>}
 <details id="mosaic-shortcuts" className="settings-group"><summary>Shortcuts & display keep-awake</summary>{!ready?<p>Unlock private productivity in this desktop session to manage shortcuts.</p>:<>
 <p>Saved actions retain no approval grants. Custom keys work while MOSAIC is focused and do not run while you type. The existing global Listen shortcut is unchanged.</p>
 {rows.map(row=><div key={row.id}><span>{row.name} · {row.binding||'No keyboard binding'} · {row.enabled?'enabled':'disabled'}</span><button disabled={busy||chat.busy||!chat.unlocked||!row.enabled} onClick={()=>void chat.runShortcut(row.id,row.revision,row.name)}>Run</button><button disabled={busy} onClick={()=>{setEdit(row);setPhrases(row.triggers?.join('\n')??'');setMinutes(String(row.arguments.minutes??''));setName(row.name);setTool(row.tool_id);setApplication(String(row.arguments.application||'Calculator'));setKey(row.binding?.slice(-1)||'');setEnabled(row.enabled);}}>Edit</button><button disabled={busy} onClick={()=>setRemove(row)}>Delete</button></div>)}
 <p>Say a saved trigger or type “Run shortcut NAME” in Chat.</p>
 <label className="feature-field">Name <input value={name} maxLength={80} onChange={e=>setName(e.target.value)}/></label><label>Action <select value={tool} onChange={e=>setTool(e.target.value)}>{actions.map(value=><option key={value} value={value}>{value.replaceAll('_',' ')}</option>)}</select></label>
 {tool==='applications_launch'&&<label>Application <select value={application} onChange={e=>setApplication(e.target.value)}>{['Calculator','Finder','Notes','Safari','Google Chrome','Visual Studio Code'].map(value=><option key={value}>{value}</option>)}</select><small>Must also be authorized for this session; every launch needs fresh approval.</small></label>}
 <label className="feature-field">Voice or text triggers, one per line (up to eight)<textarea value={phrases} onChange={e=>setPhrases(e.target.value)} placeholder="Caffeinate yourself"/></label>
 {tool==='display_awake_start'&&<label>Minutes (blank until stopped)<input type="number" min="1" max="1440" value={minutes} onChange={e=>setMinutes(e.target.value)}/></label>}
 <label>Control + Option + letter <input value={key} maxLength={1} onChange={e=>setKey(e.target.value.toUpperCase().replace(/[^A-Z]/g,''))}/></label><label><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/>Enabled</label>
 <button disabled={busy||!name.trim()} onClick={()=>void run(async()=>{const saved=await client.saveShortcut({name,tool_id:tool,triggers:phrases.split('\n').map(t=>t.trim()).filter(Boolean),arguments:tool==='applications_launch'?{application}:tool==='display_awake_start'&&minutes?{minutes:Number(minutes)}:{},binding:key?`Control+Alt+Key${key}`:null,enabled},edit||undefined);const verified=(await client.shortcuts()).find(row=>row.id===saved.id&&row.revision===saved.revision);
 if(!verified)throw Error('Save could not be confirmed. Refresh shortcuts before retrying.');setRows(previous=>[...previous.filter(row=>row.id!==verified.id),verified]);reset();setMessage('Shortcut saved.');})}>{edit?'Update shortcut':'Create shortcut'}</button><button disabled={busy} onClick={reset}>Cancel editing</button>
 {remove&&<p>Delete {remove.name}? <button disabled={busy} onClick={()=>void run(async()=>{await client.deleteShortcut(remove);setRemove(null);setMessage('Shortcut deleted.');})}>Confirm deletion</button><button onClick={()=>setRemove(null)}>Keep</button></p>}
 <p>Display keep-awake: {power?.active?'MOSAIC process running':'not active'}. This affects display idle sleep, not lid-close or all system sleep conditions.</p>
 <label className="feature-field">Keep display awake for (minutes)<input type="number" min={1} max={1440} value={powerMinutes} onChange={event=>setPowerMinutes(event.target.value)}/></label>
 {power?.active&&power.expires_at&&<p>About {Math.max(0,Math.ceil((power.expires_at-Date.now()/1000)/60))} minutes left.</p>}
 <button disabled={busy||chat.busy||!chat.unlocked||!power?.supported||power.active||!/^\d+$/.test(powerMinutes)||Number(powerMinutes)<1||Number(powerMinutes)>1440} onClick={()=>void chat.send('Keep display awake for '+powerMinutes+' minutes')}>Request timed keep-awake</button><button disabled={busy||!power?.active} onClick={()=>void run(async()=>{const value=await client.powerStop();setPower(value);setMessage(value.active?'Stop not confirmed.':'Owned keep-awake process stopped.');})}>Stop</button><button disabled={busy} onClick={()=>void run(async()=>setPower(await client.powerStatus()))}>Refresh status</button>
 {chat.pendingAction&&<p>{chat.pendingAction.prompt}<button disabled={chat.busy} onClick={()=>void chat.decideAction(true)}>Allow once</button><button disabled={chat.busy} onClick={()=>void chat.decideAction(false)}>Decline</button></p>}
 <p>Execution receipts appear in Chat. </p>
 </>}{message&&<p role="status">{message.replaceAll('_',' ')}</p>}</details></>;
}
