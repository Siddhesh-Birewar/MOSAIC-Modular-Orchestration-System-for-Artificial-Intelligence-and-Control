'use client';
import {WorkspaceHeader,WorkspaceFeedback} from './workspace-ui';
import {PersonalActions} from './personal-actions';
import { nativeControl, useNativeAssistant } from '@/lib/native-assistant';
import {useEffect,useState,type ReactNode} from 'react';
import { useExperience } from './experience';
import { useChat } from './chat/state';
import { BackendWorkspace, ConnectionControls } from './integration/connection';
import { LiveVoicePanel, VoiceDiagnostics } from './voice/live-panel';
import type { LiveVoiceController } from './voice/use-voice-live';
type DisplayPrivacy={available:boolean;allowed:boolean;failed:boolean};
function DisplayPrivacyControl(){
 const [value,setValue]=useState<DisplayPrivacy>();
 const [confirming,setConfirming]=useState(false);
 useEffect(()=>{
   const read=()=>setValue((window as Window & {__mosaicDisplayPrivacy?:DisplayPrivacy}).__mosaicDisplayPrivacy);
   read();window.addEventListener('mosaic-display-privacy',read);
   return()=>window.removeEventListener('mosaic-display-privacy',read);
 },[]);
 if(!value?.available)return null;
 return <><label className="motion-setting"><span>Allow screenshots and screen recording</span>
   <input type="checkbox" checked={value.allowed} onChange={event=>{
    if(event.target.checked){setConfirming(true);return;}
    setConfirming(false);window.location.href='mosaic-assistant://control/screenshots-protect';
   }}/></label>
   {confirming&&<div className="shortcut-actions">
     <p>Private information visible in MOSAIC may appear in a screenshot or recording.</p>
     <button className="feature-button" onClick={()=>{setConfirming(false);window.location.href='mosaic-assistant://control/screenshots-allow';}}>Allow screen capture</button>
     <button className="feature-button" onClick={()=>setConfirming(false)}>Keep protected</button>
   </div>}
   <p>Applies to the dashboard and orb immediately and stays set after restart. macOS still controls screen-recording permissions. Some capture tools may ignore window protection.</p>
   {value.failed&&<WorkspaceFeedback error>Could not apply the screen capture preference to every window.</WorkspaceFeedback>}</>;
}
export function SettingsWorkspace({appearance,voice,liveVoice,onLegacy}:{onLegacy:(section:string)=>void;appearance:ReactNode;voice:LiveVoiceController;liveVoice:boolean}) {
 const native=useNativeAssistant();
 const {developer,setDeveloper}=useExperience();const chat=useChat();
 return <div className="screen-content work-content workspace-controls"><WorkspaceHeader title="Settings"/>
 <p className="feature-muted">Personal launch profiles retain records; explicitly disposable developer profiles are temporary.</p>
 <details className="settings-group" open><summary>Voice · microphone, playback and Hey MOSAIC</summary>{liveVoice?<LiveVoicePanel voice={voice}/>:<p>Live voice is unavailable in this session.</p>}</details>
 {native.available && <details className="settings-group"><summary>Desktop assistant</summary><button className="feature-button" onClick={()=>nativeControl('orb')}>Show floating assistant</button><label className="motion-setting"><span>Keep assistant above other windows for this session</span><input type="checkbox" checked={native.pinned} onChange={e=>nativeControl(e.target.checked?'pin':'unpin')}/></label><p>{native.globalVoiceKey===false?'⌘⇧Space works while MOSAIC is focused. The macOS global shortcut is unavailable.':'Activate voice with ⌘⇧Space.'}</p></details>}
 <details className="settings-group"><summary>Local runtime</summary><ConnectionControls/></details>
 <PersonalActions/><details className="settings-group"><summary>Appearance</summary>{appearance}</details>
 <details className="settings-group"><summary>Privacy &amp; display</summary><DisplayPrivacyControl/><p>Your tools require explicit approval. File and application access are off by default.</p><button className="feature-button" onClick={async()=>{await voice.updateWake('disable_session');voice.cancel('auth_lost');chat.stop();chat.relock();}}>Lock this session</button><p className="feature-muted">Restart the trusted desktop to reconnect. Optional Touch ID application lock remains unavailable.</p></details>
 <details className="settings-group"><summary>Advanced</summary><label className="motion-setting"><span>Developer presentation</span><input type="checkbox" checked={developer} onChange={e=>setDeveloper(e.target.checked)}/></label>
 <details><summary>Diagnostics</summary><ConnectionControls/><VoiceDiagnostics voice={voice}/><BackendWorkspace section="resources" controls={false}/></details>
 {developer && <details><summary>Developer previews</summary><div className="feature-actions">{['voice','capture','calendar','documents','learning','activity','privacy'].map(section=><button className="feature-button" key={section} onClick={()=>onLegacy(section)}>{section}</button>)}</div></details>}
 <details><summary>Local models</summary><BackendWorkspace section="models" controls={false}/></details>
 </details></div>;
}
