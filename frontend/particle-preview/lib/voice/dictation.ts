'use client';
import {ownedMicrophone,stopOwnedMicrophone,watchMicrophoneInterruption} from './microphone.ts';

import { encodeWav } from './live-audio.ts';

export type DictationPhase='idle'|'starting'|'recording'|'paused'|'finishing'|'completed'|'cancelled'|'error';
export type DictationSnapshot={phase:DictationPhase;seconds:number;transcript:string;reason:string|null};
const CHUNK_SECONDS=20, MAX_SECONDS=300, MAX_QUEUED=2;
// The existing voice endpoint accepts at most 2,000,000 encoded WAV bytes.
// PCM16 uses two bytes per frame; leave space below the limit for headers.
const MAX_CHUNK_FRAMES=900_000;

/** Bounded five-minute capture. Audio is sent only to the existing local Whisper route. */
export class LongDictation {
  private readonly controller=new AbortController();
  private stream:MediaStream|null=null;
  private context:AudioContext|null=null;
  private source:MediaStreamAudioSourceNode|null=null;
  private processor:ScriptProcessorNode|null=null;
  private sink:GainNode|null=null;
  private chunks:Float32Array[]=[];
  private chunkFrames=0;
  private chunkEnergy=0;
  private totalFrames=0;
  private queued=0;
  private work:Promise<void>=Promise.resolve();
  private stopObserving:(()=>void)|null=null;
  private firstSample:ReturnType<typeof setTimeout>|null=null;
  private snapshot:DictationSnapshot={phase:'idle',seconds:0,transcript:'',reason:null};
  private readonly transcribe:(wav:Uint8Array,signal:AbortSignal)=>Promise<string>;
  private readonly update:(snapshot:DictationSnapshot)=>void;
  private readonly completed:(text:string)=>void;
  constructor(
    transcribe:(wav:Uint8Array,signal:AbortSignal)=>Promise<string>,
    update:(snapshot:DictationSnapshot)=>void,
    completed:(text:string)=>void,
  ){this.transcribe=transcribe;this.update=update;this.completed=completed;}

  get state():DictationSnapshot{return {...this.snapshot};}
  private report(changes:Partial<DictationSnapshot>):void{this.snapshot={...this.snapshot,...changes};this.update(this.state);}
  async start():Promise<void>{
    if(this.snapshot.phase!=='idle')return;
    this.report({phase:'starting'});
    try{
      this.context=new AudioContext();
      if(this.context.state!=='running')await this.context.resume();
      if(this.context.state!=='running')throw Error('dictation_audio_inactive');
      if(this.controller.signal.aborted)return;
      this.stream=await ownedMicrophone('dictation',{audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false},this.controller.signal);
      if(this.controller.signal.aborted){this.closeMicrophone();return;}
      const context=this.context;
      this.stopObserving=watchMicrophoneInterruption(this.stream,context,()=>this.fail('microphone_interrupted'));
      this.source=context.createMediaStreamSource(this.stream);
      this.processor=context.createScriptProcessor(2048,1,1);
      this.sink=context.createGain();this.sink.gain.value=0;
      this.source.connect(this.processor);this.processor.connect(this.sink);this.sink.connect(context.destination);
      this.processor.onaudioprocess=event=>this.consume(event.inputBuffer.getChannelData(0),context.sampleRate);
      this.firstSample=setTimeout(()=>{if(this.totalFrames===0)this.fail('dictation_audio_inactive');},4000);
      this.report({phase:'recording'});
    }catch(error){
      this.fail(error instanceof Error&&error.message.startsWith('microphone_')?error.message:error instanceof Error&&error.name==='NotAllowedError'?'permission_denied':error instanceof Error&&error.message==='dictation_audio_inactive'?'dictation_audio_inactive':'dictation_microphone_unavailable');
    }
  }
  private consume(input:Float32Array,rate:number):void{
    if(this.snapshot.phase!=='recording'||this.controller.signal.aborted)return;
    if(this.firstSample){clearTimeout(this.firstSample);this.firstSample=null;}
    const chunk=new Float32Array(input);this.chunks.push(chunk);
    for(const sample of chunk)this.chunkEnergy+=sample*sample;
    this.chunkFrames+=chunk.length;this.totalFrames+=chunk.length;
    const seconds=Math.min(MAX_SECONDS,Math.floor(this.totalFrames/rate));
    if(seconds!==this.snapshot.seconds)this.report({seconds});
    if(this.chunkFrames>=Math.min(rate*CHUNK_SECONDS,MAX_CHUNK_FRAMES))this.flush(rate);
    if(this.totalFrames>=rate*MAX_SECONDS)void this.finish();
  }
  private flush(rate:number):void{
    if(!this.chunkFrames)return;
    const chunks=this.chunks,frames=this.chunkFrames,energy=this.chunkEnergy;
    this.chunks=[];this.chunkFrames=0;this.chunkEnergy=0;
    if(Math.sqrt(energy/Math.max(1,frames))<0.003){chunks.forEach(chunk=>chunk.fill(0));return;}
    const wav=encodeWav(chunks,rate);chunks.forEach(chunk=>chunk.fill(0));
    if(this.queued>=MAX_QUEUED){wav.fill(0);this.fail('dictation_backpressure');return;}
    this.queued++;
    this.work=this.work.then(async()=>{
      if(this.controller.signal.aborted)return;
      const text=(await this.transcribe(wav,this.controller.signal)).trim();
      if(!this.controller.signal.aborted&&text)this.report({transcript:[this.snapshot.transcript,text].filter(Boolean).join(' ')});
    }).catch(error=>{
      if(!this.controller.signal.aborted)this.fail(error instanceof Error?error.message:'dictation_transcription_failed');
    }).finally(()=>{wav.fill(0);this.queued--;});
  }
  pause():void{if(this.snapshot.phase==='recording'){this.flush(this.context!.sampleRate);if(this.snapshot.phase==='recording')this.report({phase:'paused'});}}
  resume():void{if(this.snapshot.phase==='paused'&&this.context?.state==='running')this.report({phase:'recording'});}
  async finish():Promise<void>{
    if(!['recording','paused'].includes(this.snapshot.phase))return;
    const rate=this.context?.sampleRate||16000;
    this.report({phase:'finishing'});this.closeMicrophone();this.flush(rate);
    await this.work;
    if(this.snapshot.phase==='error'||this.controller.signal.aborted)return;
    if(!this.snapshot.transcript.trim()){this.fail('dictation_no_speech');return;}
    this.report({phase:'completed'});this.completed(this.snapshot.transcript);
  }
  cancel():void{
    if(this.controller.signal.aborted)return;
    this.controller.abort();this.closeMicrophone();this.eraseChunks();this.report({phase:'cancelled'});
  }
  private fail(reason:string):void{
    if(this.controller.signal.aborted)return;
    this.controller.abort();this.closeMicrophone();this.eraseChunks();
    this.report({phase:'error',reason:['microphone_busy','microphone_interrupted','microphone_cleanup_unverified','microphone_authorization_unavailable','resource_deferred','permission_denied','dictation_audio_inactive','dictation_backpressure','dictation_no_speech'].includes(reason)?reason:'dictation_transcription_failed'});
  }
  private eraseChunks():void{this.chunks.forEach(chunk=>chunk.fill(0));this.chunks=[];this.chunkFrames=0;this.chunkEnergy=0;}
  private closeMicrophone():void{
    this.stopObserving?.();this.stopObserving=null;
    if(this.firstSample){clearTimeout(this.firstSample);this.firstSample=null;}
    if(this.processor)this.processor.onaudioprocess=null;
    this.processor?.disconnect();this.source?.disconnect();this.sink?.disconnect();
    if(this.stream)stopOwnedMicrophone(this.stream);
    if(this.context)void this.context.close().catch(()=>{});
    this.processor=null;this.source=null;this.sink=null;this.stream=null;this.context=null;
  }
}
