export type Quality='low'|'medium'|'high';
export const qualityCounts:Record<Quality,number>={low:30000,medium:65536,high:100000};
export class QualityManager {
  ratio=Math.min(globalThis.devicePixelRatio||1,1.75);private slow=0;private fast=0;
  update(ms:number):boolean{
    this.slow=ms>24?this.slow+1:Math.max(0,this.slow-1);this.fast=ms<18?this.fast+1:0;
    if(this.slow>90&&this.ratio>1){this.ratio=Math.max(1,this.ratio-.25);this.slow=0;return true;}
    if(this.fast>600&&this.ratio<Math.min(globalThis.devicePixelRatio||1,1.75)){this.ratio=Math.min(this.ratio+.25,globalThis.devicePixelRatio||1,1.75);this.fast=0;return true;}return false;
  }
}
export function frameSummary(values: number[]){
  const sorted=values.filter(v=>Number.isFinite(v)&&v>0).sort((a,b)=>a-b);
  if(!sorted.length)return {frames:0,averageFps:0,medianMs:0,p95Ms:0,maxMs:0,slowFrames:0};
  return {frames:sorted.length,averageFps:1000/(sorted.reduce((a,b)=>a+b,0)/sorted.length),medianMs:sorted[Math.floor(sorted.length/2)],p95Ms:sorted[Math.floor(sorted.length*.95)],maxMs:sorted.at(-1)!,slowFrames:sorted.filter(t=>t>33.34).length};
}
