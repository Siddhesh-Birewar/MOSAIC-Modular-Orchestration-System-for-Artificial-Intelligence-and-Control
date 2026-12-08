'use client';
import { useEffect, useState } from 'react';
type NativeWindow=Window & {__mosaicPresentation?:'orb'|'dashboard';__mosaicPinned?:boolean};
export type NativeControl='orb'|'dashboard'|'listen'|'hide'|'pin'|'unpin'|'drag';
export function nativeControl(action:NativeControl):void {
  if(!(window as NativeWindow).__mosaicPresentation)return;
  // Fixed UI-only native controls. No script, executable, file path or credential crosses this bridge.
  window.location.href=`mosaic-assistant://control/${action}`;
}
export function useNativeAssistant(){
 const [mode,setMode]=useState<'orb'|'dashboard'|null>(null);
 const [pinned,setPinned]=useState(false);
 useEffect(()=>{const changed=()=>{setMode((window as NativeWindow).__mosaicPresentation||null);setPinned((window as NativeWindow).__mosaicPinned===true);};changed();window.addEventListener('mosaic-native-presentation',changed);return()=>window.removeEventListener('mosaic-native-presentation',changed);},[]);
 return {available:mode!==null,floating:mode==='orb',pinned};
}
