export interface Parameters {
  particleSize:number; brightness:number; repulsionRadius:number; repulsionStrength:number;
  scatterStrength:number; vortexStrength:number; stiffness:number; damping:number;
  idleMotion:number; pulseIntensity:number; headTracking:number; dissolveDuration:number; reassemblyDuration:number;
}
export const defaults: Parameters={particleSize:.0055,brightness:.84,repulsionRadius:.52,repulsionStrength:5,scatterStrength:1.4,vortexStrength:12,stiffness:46,damping:12,idleMotion:1,pulseIntensity:1,headTracking:1,dissolveDuration:2,reassemblyDuration:2.5};
export const parameterBounds: Record<keyof Parameters,[number,number,number]>={particleSize:[.003,.014,.0005],brightness:[.3,1.4,.02],repulsionRadius:[.1,.8,.02],repulsionStrength:[0,14,.2],scatterStrength:[.3,2.2,.1],vortexStrength:[0,18,.2],stiffness:[15,80,1],damping:[8,22,.5],idleMotion:[0,2,.1],pulseIntensity:[0,2,.05],headTracking:[0,1,.1],dissolveDuration:[.8,5,.1],reassemblyDuration:[1.5,5,.1]};
export function validateParameters(current:Parameters,input:Partial<Parameters>):Parameters{
  const next={...current};for(const key of Object.keys(input) as (keyof Parameters)[]){
    if(!(key in parameterBounds))throw new Error(`Unknown parameter: ${key}`);
    const value=input[key];if(typeof value!=='number'||!Number.isFinite(value))throw new Error(`Invalid ${key}`);
    const [min,max]=parameterBounds[key];next[key]=Math.max(min,Math.min(max,value));
  }return next;
}
