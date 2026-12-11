/** In-memory stage offsets and durations only. Never prompts, audio or credentials. */
export type TimingStage='endpoint_delay'|'transcription'|'routing'|'preflight'|'inference_queue'|'first_token'|'generation'|'notes_save'|'first_audio'|'first_playback'|'response_complete';
export type TimingContext={cold?:boolean;contextTokens?:number};
export type TimingEvent={requestId:string;stage:TimingStage;durationMs:number;offsetMs:number;context?:TimingContext};
export type TimingSink=(stage:TimingStage,durationMs:number,context?:TimingContext)=>void;
export function timeline(requestId:string,emit?:(event:TimingEvent)=>void,now=()=>performance.now()){
  const start=now();
  return (stage:TimingStage,durationMs=now()-start,context?:TimingContext)=>{
    if(!Number.isFinite(durationMs)||durationMs<0)return;
    emit?.({requestId,stage,durationMs:Math.round(durationMs*1000)/1000,offsetMs:Math.round((now()-start)*1000)/1000,...(context?{context}:{})});
  };
}
