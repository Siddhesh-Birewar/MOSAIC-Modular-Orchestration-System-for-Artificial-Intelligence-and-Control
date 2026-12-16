'use client';
import {useEffect,useRef} from 'react';
import {useChat} from '@/components/chat/state';
import {PrivateProductivityClient,type Shortcut} from '@/lib/productivity/client';
import {setShortcutTriggers} from './chat/desktop-action';
import {bindingLabel, keyboardBinding, shortcutFeedback, shortcutMatches} from './shortcut-binding';
/** Focused application bindings; never hijacks external apps or text editing. */
export function useSavedShortcuts(){
 const chat=useChat(),latest=useRef(chat);latest.current=chat;
 useEffect(()=>{
  if(chat.demo||!chat.desktop||!chat.unlocked)return;
  const client=new PrivateProductivityClient();let rows:Shortcut[]=[],alive=true,sequence=0;
  const load=async()=>{const epoch=++sequence;try{const status=await client.status();if(!status.unlocked)return;const value=await client.shortcuts();if(alive&&epoch===sequence){rows=value;setShortcutTriggers(rows.filter(r=>r.enabled).flatMap(r=>r.triggers??[]));}}catch{rows=[];}};
  const pressed=(event:KeyboardEvent)=>{
    const binding=keyboardBinding(event);
    if (!binding || !shortcutMatches(event,binding) || !document.hasFocus() || document.hidden) return;
    const row=rows.find(r=>r.binding===binding);
    if (!row) return;
    event.preventDefault();
    if (!row.enabled) {shortcutFeedback(row.name+' is disabled.');return;}
    shortcutFeedback('Detected '+bindingLabel(binding)+' for '+row.name+'.');
    void latest.current.runShortcut(row.id,row.revision,row.name,'keyboard');
  };
  void load();window.addEventListener('keydown',pressed);window.addEventListener('mosaic-shortcuts-changed',load);
  return()=>{alive=false;sequence++;setShortcutTriggers([]);window.removeEventListener('keydown',pressed);window.removeEventListener('mosaic-shortcuts-changed',load);void client.dispose();};
 },[chat.demo,chat.desktop,chat.unlocked]);
}
