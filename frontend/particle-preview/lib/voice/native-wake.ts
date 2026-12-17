export type WakePreferences = {
  enabled:boolean;startup:boolean;background:boolean;sound:boolean;continuous:boolean;
  sensitivity:'low'|'normal'|'high';language:'en'|'hi'|'auto';
};
export type NativeWakeStatus = {
  preferences:WakePreferences; examples:number; phase:string; error:string|null;
  activation:number;last_detected:number|null;command_ready:boolean;shutdown_ready?:boolean;microphone_active:boolean;microphone_owner?:string|null;
  command?:string;response?:string;master_off?:boolean;master_off_saved?:boolean;shutdown_id?:string|null;microphone_released?:boolean;
};
export async function wakeControl(grant:string,action:string,fields:object={}):Promise<NativeWakeStatus>{
  const response=await fetch('/api/voice/wake',{
    method:'POST',credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(action==='master_off'?27000:11000),
    headers:{'Content-Type':'application/json','X-Mosaic-Client':'i03','X-Mosaic-Session':grant},
    body:JSON.stringify({action,...fields}),
  });
  const data=await response.json();
  if(!response.ok||!data?.preferences)throw Error(data.error||'wake_unavailable');
  return data;
}
