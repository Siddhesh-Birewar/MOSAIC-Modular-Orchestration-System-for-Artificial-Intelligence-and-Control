'use client';
import { AudioLines, Cpu, Fingerprint, Link, Monitor, Palette, Settings2, Wrench } from 'lucide-react';
import { DEFAULT_APPEARANCE, type WorkspaceAppearance } from '@/lib/workspace-appearance';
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
const categories=[
 ['general','General',Settings2],['appearance','Appearance',Palette],['voice','Voice',AudioLines],['models','Models & resources',Cpu],
 ['permissions','Applications & permissions',Fingerprint],['privacy','Privacy & display',Monitor],['integrations','Integrations',Link],['advanced','Advanced',Wrench],
] as const;
type Category=(typeof categories)[number][0];
export function SettingsWorkspace({appearance,preferences,onPreferences,voice,liveVoice,onLegacy,textSize,onTextSize,initialCategory='general'}:{
 preferences:WorkspaceAppearance; onPreferences:(value:WorkspaceAppearance)=>void;
 onLegacy:(section:string)=>void; appearance:ReactNode; voice:LiveVoiceController; liveVoice:boolean;
 textSize:'standard'|'large';onTextSize:(size:'standard'|'large')=>void;initialCategory?:Category;
}) {
 const native=useNativeAssistant();
 const {developer,setDeveloper}=useExperience();const chat=useChat();
 const [category,setCategory]=useState<Category>(initialCategory);
 useEffect(()=>setCategory(initialCategory),[initialCategory]);
 return <div className="screen-content work-content workspace-controls"><WorkspaceHeader title="Settings"/>
 <div className="settings-layout">
   <nav aria-label="Settings categories" className="settings-navigation">
     {categories.map(([id,label,Icon])=><button className="feature-button" type="button" key={id} aria-pressed={category===id} onClick={()=>setCategory(id)}><Icon aria-hidden="true"/>{label}</button>)}
   </nav>
   <section className="workspace-surface settings-detail" aria-label={categories.find(row=>row[0]===category)?.[1]}>
     <h2>{categories.find(row=>row[0]===category)?.[1]}</h2>
     {category==='general'&&<>{!native.available&&<p>Floating assistant and system shortcuts are available in the native app.</p>}{native.available&&<><button className="feature-button" onClick={()=>nativeControl('orb')}>Show floating assistant</button>
       <label className="motion-setting"><span>Keep assistant above other windows</span><input type="checkbox" checked={native.pinned} onChange={e=>nativeControl(e.target.checked?'pin':'unpin')}/></label>
       <p>{native.globalVoiceKey===false?'⌘⇧Space works while MOSAIC is focused.':'Activate voice with ⌘⇧Space.'}</p></>}</>}
     {category==='appearance'&&<>
       <div className="appearance-preferences">
         <label className="motion-setting"><span>Show ambient assistant in workspaces</span><input type="checkbox" checked={preferences.ambient} onChange={event=>onPreferences({...preferences,ambient:event.target.checked})}/></label>
         <div className="appearance-ranges">
           <label className="feature-field">Ambient blur<select value={preferences.blur} onChange={event=>{
             const blur=event.target.value;
             if(blur==='subtle'||blur==='soft'||blur==='diffuse')onPreferences({...preferences,blur});
           }}><option value="subtle">Subtle</option><option value="soft">Soft</option><option value="diffuse">Diffuse</option></select></label>
           <label className="feature-field">Glass opacity<select value={preferences.glass} onChange={event=>{
             const glass=event.target.value;
             if(glass==='clear'||glass==='balanced'||glass==='dense')onPreferences({...preferences,glass});
           }}><option value="clear">Clear</option><option value="balanced">Balanced</option><option value="dense">Dense</option></select></label>
           <label className="feature-field">Accent<select value={preferences.accent} onChange={event=>{
             const accent=event.target.value;
             if(accent==='lavender'||accent==='rose'||accent==='silver')onPreferences({...preferences,accent});
           }}><option value="lavender">Lavender</option><option value="rose">Rose</option><option value="silver">Silver</option></select></label>
           <label className="feature-field">Text size<select value={textSize} onChange={e=>onTextSize(e.target.value==='large'?'large':'standard')}><option value="standard">Standard</option><option value="large">Large</option></select></label>
         </div>
         <div><button className="feature-button" type="button" onClick={()=>{onPreferences(DEFAULT_APPEARANCE);onTextSize('standard');}}>Restore workspace defaults</button></div>
       </div>
       {appearance}
     </>}
     {category==='voice'&&(liveVoice?<LiveVoicePanel voice={voice}/>:<p>Live voice is unavailable in this session.</p>)}
     {category==='models'&&<><ConnectionControls/><details><summary>Installed models</summary><BackendWorkspace section="models" controls={false}/></details><details><summary>Host resource details</summary><BackendWorkspace section="resources" controls={false}/></details></>}
     {category==='permissions'&&<PersonalActions/>}
     {category==='privacy'&&<><DisplayPrivacyControl/><button className="feature-button" onClick={async()=>{await voice.updateWake('disable_session');voice.cancel('auth_lost');chat.stop();chat.relock();}}>Lock this session</button></>}
     {category==='integrations'&&<ConnectionControls/>}
     {category==='advanced'&&<><label className="motion-setting"><span>Developer presentation</span><input type="checkbox" checked={developer} onChange={e=>setDeveloper(e.target.checked)}/></label>
       <details><summary>Diagnostics</summary><VoiceDiagnostics voice={voice}/></details>
       {developer&&<div className="feature-actions">{['voice','capture','calendar','documents','learning','activity','privacy'].map(section=><button className="feature-button" key={section} onClick={()=>onLegacy(section)}>{section}</button>)}</div>}</>}
   </section>
 </div></div>;
}
