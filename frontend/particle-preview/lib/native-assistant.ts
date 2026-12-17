'use client';
import { useEffect, useState } from 'react';
type NativeWindow=Window & {__mosaicPresentation?:'orb'|'dashboard';__mosaicPinned?:boolean;__mosaicGlobalVoiceKey?:boolean};
export type NativeControl='orb'|'dashboard'|'listen'|'hide'|'pin'|'unpin';
export function nativeControl(action:NativeControl):void {
  if(!(window as NativeWindow).__mosaicPresentation)return;
  // Fixed UI-only native controls. No script, executable, file path or credential crosses this bridge.
  window.location.href=`mosaic-assistant://control/${action}`;
}
export function nativeDragControl(action:'start'|'move'|'end', x:number, y:number):void {
  if((window as NativeWindow).__mosaicPresentation!=='orb')return;
  const point=(value:number)=>Number.isFinite(value)&&Math.abs(value)<=16384?Math.round(value):null;
  const px=point(x),py=point(y);
  if(px===null||py===null)return;
  window.location.href=`mosaic-assistant://control/drag/${action}?x=${px}&y=${py}`;
}
export function useNativeAssistant(){
 const [mode,setMode]=useState<'orb'|'dashboard'|null>(null);
 const [pinned,setPinned]=useState(false);
 const [globalVoiceKey,setGlobalVoiceKey]=useState<boolean|null>(null);
 useEffect(()=>{const changed=()=>{setMode((window as NativeWindow).__mosaicPresentation||null);setPinned((window as NativeWindow).__mosaicPinned===true);setGlobalVoiceKey((window as NativeWindow).__mosaicGlobalVoiceKey??null);};changed();window.addEventListener('mosaic-native-presentation',changed);return()=>window.removeEventListener('mosaic-native-presentation',changed);},[]);
 return {available:mode!==null,floating:mode==='orb',pinned,globalVoiceKey};
}
