/** One backend lease before device activation; no timeout-based takeover. */
type Lease={id:string;secret:string;session:string};
type Transport=(operation:'microphoneAcquire'|'microphoneRelease',body:Record<string,unknown>,session:string)=>Promise<unknown>;
let transport:Transport|null=null;
let cleanupIssue:string|null=null;
export function microphoneCleanupIssue():string|null{return cleanupIssue;}
function issue(value:string|null):void{cleanupIssue=value;if(typeof window!=='undefined')window.dispatchEvent(new Event('mosaic-microphone-cleanup'));}
let releasing:Promise<unknown>|undefined;
const pendingReleases=new Map<string,{lease:Lease;send:Transport}>();
export async function retryVerifiedMicrophoneCleanup(reportMissing=true):Promise<boolean>{
 if(releasing)await releasing;
 if(!pendingReleases.size){if(reportMissing)issue('No verified ended-track receipt is available. Active or uncertain recording cannot be released.');return false;}
 let ok=true;for(const [id,owned] of pendingReleases){try{await (transport||owned.send)('microphoneRelease',{...owned.lease,cleanup_verified:true},owned.lease.session);pendingReleases.delete(id);}catch{ok=false;}}
 issue(ok&&pendingReleases.size===0?null:'Microphone release is still unconfirmed. No active lease was overridden.');return ok;
}
let masterOff=false;
let epoch=0;
let opening=0;
export function allowManualMicrophone():void{masterOff=false;}
export function blockOwnedMicrophones():void{
 masterOff=true;
 closeOwnedMicrophones();
}
export function ownedMicrophonesReleased():boolean{
 return !opening && streams.size===0 && pendingReleases.size===0;
}
const streams=new Map<MediaStream,{lease:Lease;send:Transport}>();
export function configureMicrophoneTransport(value:Transport|null):void{transport=value;}
export async function ownedMicrophone(owner:'conversation'|'dictation'|'wake',constraints:MediaStreamConstraints,signal?:AbortSignal):Promise<MediaStream>{
 const current=epoch;
 const stopped=()=>signal?.aborted||masterOff||current!==epoch;
 if(releasing)await releasing;
 if(stopped())throw Error('cancelled');
 opening++;
 try{return await openMicrophone(owner,constraints,stopped);}
 finally{opening--;}
}
async function openMicrophone(owner:'conversation'|'dictation'|'wake',constraints:MediaStreamConstraints,stopped:()=>boolean|undefined):Promise<MediaStream>{
 const send=transport;if(!send)throw Error('microphone_authorization_unavailable');
 const session=crypto.randomUUID();
 const lease=await send('microphoneAcquire',{session,owner},session) as Lease;
 if(!lease||typeof lease.id!=='string'||typeof lease.secret!=='string'||lease.session!==session)throw Error('microphone_cleanup_unverified');
 try{if(stopped())throw Error('cancelled');const stream=await navigator.mediaDevices.getUserMedia(constraints);streams.set(stream,{lease,send});if(stopped()){stopOwnedMicrophone(stream);throw Error('cancelled_after_open');}return stream;}
 catch(error){if(error instanceof Error&&error.message==='cancelled_after_open')throw Error('cancelled');await releaseEndedLease({lease,send});throw error;}
}
export function stopOwnedMicrophone(stream:MediaStream):void{
 const owned=streams.get(stream);const tracks=stream.getTracks();try{tracks.forEach(track=>track.stop());}catch{issue('Microphone cleanup failed. New recording stays blocked.');return;}
 if(!owned)return;
 if(tracks.some(track=>track.readyState!=='ended')){issue('Microphone cleanup is unconfirmed. New recording stays blocked.');return;} // retain ownership on uncertain cleanup
 streams.delete(stream);
 void releaseEndedLease(owned);
}
function releaseEndedLease(owned:{lease:Lease;send:Transport}):Promise<unknown>{
 pendingReleases.set(owned.lease.id,owned);
 const receipt=owned.send('microphoneRelease',{...owned.lease,cleanup_verified:true},owned.lease.session)
  .then(()=>{pendingReleases.delete(owned.lease.id);if(!pendingReleases.size)issue(null);})
  .catch(()=>issue('Microphone release could not be confirmed. New recording stays blocked.'));
 releasing=receipt;
 return receipt;
}
function closeOwnedMicrophones():void{
 epoch++;
 for(const stream of streams.keys())stopOwnedMicrophone(stream);
}

export function watchMicrophoneInterruption(stream:MediaStream,context:AudioContext,onInterrupted:()=>void):()=>void{
 const tracks=stream.getTracks();
 let active=true;
 const interrupted=()=>{
  if(!active)return;
  active=false;
  onInterrupted();
 };
 const contextChanged=()=>{if(String(context.state)==='interrupted')interrupted();};
 for(const track of tracks)track.addEventListener('ended',interrupted);
 context.addEventListener('statechange',contextChanged);
 if(tracks.some(track=>track.readyState==='ended')||String(context.state)==='interrupted')queueMicrotask(interrupted);
 return ()=>{
  active=false;
  for(const track of tracks)track.removeEventListener('ended',interrupted);
  context.removeEventListener('statechange',contextChanged);
 };
}

if(typeof window!=='undefined')window.addEventListener('pagehide',closeOwnedMicrophones);
