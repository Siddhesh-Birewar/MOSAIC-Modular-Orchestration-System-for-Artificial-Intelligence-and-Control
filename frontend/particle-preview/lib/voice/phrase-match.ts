/** Speaker-enrolled acoustic prefilter. Only generated mono 16 kHz PCM WAVs.
 * A match permits a local transcript check, never an action or authentication.
 * Hold two sequences of log-band features in RAM for this session only.
 */
type Frame=Float32Array;
const bins=[180,260,370,500,650,820,1020,1250,1520,1850,2250,2700,3200,3800,4500,5300,6200,7200]
  .map(hz=>2*Math.cos(2*Math.PI*hz/16000));
const windowing=Float32Array.from({length:400},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/399));

function features(wav:Uint8Array):Frame[]{
  if(wav.length<844)return [];
  const pcm=new DataView(wav.buffer,wav.byteOffset,wav.byteLength);
  if(pcm.getUint32(24,true)!==16000||pcm.getUint16(22,true)!==1||pcm.getUint16(34,true)!==16)return [];
  const frames:Frame[]=[];
  const input=new Float32Array(400);
  let last=0;
  for(let offset=44;offset+800<=wav.length&&frames.length<135;offset+=640){
    let energy=0;
    for(let i=0;i<400;i++){
      const value=pcm.getInt16(offset+i*2,true)/32768;
      input[i]=value*windowing[i];energy+=value*value;
    }
    const voiced=energy>400*.007**2;
    if(!frames.length&&!voiced)continue;
    const frame=new Float32Array(bins.length);
    let average=0;
    for(let j=0;j<bins.length;j++){
      let a=0,b=0;
      const k=bins[j];
      for(let i=0;i<400;i++){const next=input[i]+k*a-b;b=a;a=next;}
      frame[j]=Math.log(1e-6+Math.max(0,a*a+b*b-k*a*b));
      average+=frame[j]/bins.length;
    }
    let power=0;
    for(let j=0;j<frame.length;j++){frame[j]-=average;power+=frame[j]**2;}
    const norm=Math.sqrt(power)||1;
    for(let j=0;j<frame.length;j++)frame[j]/=norm;
    frames.push(frame);
    if(voiced)last=frames.length;
  }
  input.fill(0);
  return frames.slice(0,last);
}

// Dynamic time warping over a bounded prefix, permitting a command in the same breath.
function distance(reference:Frame[],sample:Frame[]):number{
  const n=reference.length,m=Math.min(sample.length,Math.ceil(n*1.45));
  if(m<n*.65)return Infinity;
  let previous=new Float32Array(m+1).fill(Infinity),current=new Float32Array(m+1);
  previous[0]=0;
  for(let i=1;i<=n;i++){
    current.fill(Infinity);
    for(let j=Math.max(1,Math.floor(i*.65));j<=Math.min(m,Math.ceil(i*1.45));j++){
      let cost=0;
      for(let k=0;k<bins.length;k++)cost+=(reference[i-1][k]-sample[j-1][k])**2;
      current[j]=cost+Math.min(previous[j-1],previous[j]+.08,current[j-1]+.08);
    }
    [previous,current]=[current,previous];
  }
  let best=Infinity;
  for(let j=Math.ceil(n*.65);j<=m;j++)best=Math.min(best,previous[j]/Math.max(n,j));
  return best;
}

export class PhraseMatcher {
  private examples:Frame[][]=[];
  private threshold=0;
  get count(){return this.examples.length;}
  forget(){for(const sample of this.examples)for(const frame of sample)frame.fill(0);this.examples=[];this.threshold=0;}
  enroll(wav:Uint8Array){
    const sample=features(wav);
    if(sample.length<20||sample.length>115||this.count>=2)throw Error('wake_repeat');
    if(this.count){
      const d=distance(this.examples[0],sample);
      if(d>.58)throw Error('wake_repeat');
      this.threshold=Math.max(.22,Math.min(.63,d*1.32+.07));
    }
    this.examples.push(sample);
  }
  accepts(wav:Uint8Array){
    if(this.count!==2)return false;
    const sample=features(wav);
    try{return this.examples.some(template=>distance(template,sample)<=this.threshold);}
    finally{for(const frame of sample)frame.fill(0);}
  }
}
