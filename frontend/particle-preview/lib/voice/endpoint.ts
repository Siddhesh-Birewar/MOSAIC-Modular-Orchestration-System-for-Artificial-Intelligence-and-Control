/** Bounded local PCM speech endpoint gate. No model, transcript, storage or idle microphone. */
export type EndpointOptions = { silenceMs:number; noSpeechMs:number; maxMs:number; onsetMs:number; minSpeechMs:number; threshold:number };
export const endpointDefaults:EndpointOptions={silenceMs:1100,noSpeechMs:8000,maxMs:30000,onsetMs:180,minSpeechMs:300,threshold:0.012};
export type EndpointDecision='continue'|'speech_end'|'no_speech'|'maximum';
export class SpeechEndpoint {
  private elapsed=0; private candidate=0; private voiced=0; private quiet=0; private speaking=false; private terminal:EndpointDecision='continue';
  readonly options:EndpointOptions;
  constructor(options:Partial<EndpointOptions>={}) {
    this.options={...endpointDefaults,...options};
    const o=this.options;
    if(!Object.values(o).every(Number.isFinite)||o.silenceMs<500||o.silenceMs>2500||o.noSpeechMs<2000||o.noSpeechMs>10000||o.maxMs<o.noSpeechMs||o.maxMs>30000||o.onsetMs<100||o.minSpeechMs<o.onsetMs||o.threshold<0.005||o.threshold>0.1)throw Error('invalid_endpoint_options');
  }
  step(samples:Float32Array,rate:number):EndpointDecision {
    if(this.terminal!=='continue')return this.terminal;
    if(!Number.isFinite(rate)||rate<8000||!samples.length)return 'continue';
    const ms=samples.length*1000/rate;this.elapsed+=ms;
    let power=0;for(const sample of samples)power+=Number.isFinite(sample)?sample*sample:0;
    const speech=Math.sqrt(power/samples.length)>=this.options.threshold;
    if(speech){this.candidate+=ms;this.quiet=0;if(this.candidate>=this.options.onsetMs){this.speaking=true;this.voiced+=ms;}}
    else{this.candidate=0;this.quiet+=ms;}
    if(!this.speaking&&this.elapsed>=this.options.noSpeechMs)this.terminal='no_speech';
    else if(this.speaking&&this.quiet>=this.options.silenceMs)this.terminal=this.voiced>=this.options.minSpeechMs?'speech_end':'no_speech';
    else if(this.elapsed>=this.options.maxMs)this.terminal=this.voiced>=this.options.minSpeechMs?'maximum':'no_speech';
    return this.terminal;
  }
  get endpointDelayMs():number{return this.quiet;}
  get speechDetected():boolean{return this.speaking;}
}
export class NoSpeechError extends Error {constructor(){super('no_speech');}}
