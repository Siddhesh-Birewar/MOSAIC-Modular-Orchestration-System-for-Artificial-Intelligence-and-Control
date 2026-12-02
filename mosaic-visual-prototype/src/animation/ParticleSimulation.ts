import { DataTexture, FloatType, RGBAFormat, Vector3, WebGLRenderer } from 'three';
import { GPUComputationRenderer } from 'three/addons/misc/GPUComputationRenderer.js';
import type { Variable } from 'three/addons/misc/GPUComputationRenderer.js';
import type { Samples } from './ModelSampler';
import type { Parameters } from '../config/defaults';
import velocityShader from '../shaders/velocity.frag.glsl?raw';
import positionShader from '../shaders/position.frag.glsl?raw';
export class ParticleSimulation {
  readonly size:number;readonly gpu:GPUComputationRenderer;readonly rest:DataTexture;
  readonly position:Variable;readonly velocity:Variable;private accumulator=0;time=0;
  constructor(renderer:WebGLRenderer,samples:Samples){
    this.size=Math.ceil(Math.sqrt(samples.count));this.gpu=new GPUComputationRenderer(this.size,this.size,renderer);
    const data=new Float32Array(this.size*this.size*4);
    for(let i=0;i<this.size*this.size;i++){const j=i*4;if(i<samples.count){data[j]=samples.positions[i*3];data[j+1]=samples.positions[i*3+1];data[j+2]=samples.positions[i*3+2];data[j+3]=samples.seeds[i];}else data[j+3]=-1;}
    this.rest=new DataTexture(data,this.size,this.size,RGBAFormat,FloatType);this.rest.needsUpdate=true;
    const initial=this.gpu.createTexture();(initial.image.data as Float32Array).set(data);
    this.position=this.gpu.addVariable('texturePosition',positionShader,initial);
    this.velocity=this.gpu.addVariable('textureVelocity',velocityShader,this.gpu.createTexture());
    this.gpu.setVariableDependencies(this.position,[this.position,this.velocity]);this.gpu.setVariableDependencies(this.velocity,[this.position,this.velocity]);
    this.position.material.uniforms.uRest={value:this.rest};this.position.material.uniforms.uDelta={value:1/120};
    const uniforms=this.velocity.material.uniforms;
    for(const [key,value] of Object.entries({uRest:this.rest,uDelta:1/120,uTime:0,uStiffness:46,uDamping:12,uDissolve:0,uScatter:1.4,uRadius:.34,uRepulsion:5,uVortex:0,uActive:0,uBoomerang:0,uPointer:new Vector3(),uAxis:new Vector3(0,0,1)}))uniforms[key]={value};
    const error=this.gpu.init();if(error){this.dispose();throw new Error(error);}
  }
  step(dt:number,parameters:Parameters,dissolve:number,pointer:Vector3,axis:Vector3,active:boolean,vortex:number,boomerang=false){
    const u=this.velocity.material.uniforms;
    u.uBoomerang.value=boomerang?1:0;u.uStiffness.value=parameters.stiffness;u.uDamping.value=parameters.damping;u.uDissolve.value=dissolve;u.uScatter.value=parameters.scatterStrength;u.uRadius.value=parameters.repulsionRadius;u.uRepulsion.value=parameters.repulsionStrength;u.uVortex.value=vortex*parameters.vortexStrength;u.uActive.value=active?1:0;u.uPointer.value.copy(pointer);u.uAxis.value.copy(axis);
    this.accumulator=Math.min(this.accumulator+Math.min(dt,.05),.05);
    while(this.accumulator>=1/120){this.time+=1/120;u.uTime.value=this.time;this.gpu.compute();this.accumulator-=1/120;}
  }
  get texture(){return this.gpu.getCurrentRenderTarget(this.position).texture;}
  reset(){for(const target of this.position.renderTargets)this.gpu.renderTexture(this.position.initialValueTexture!,target);for(const target of this.velocity.renderTargets)this.gpu.renderTexture(this.velocity.initialValueTexture!,target);this.accumulator=0;this.time=0;}
  dispose(){this.position?.material.dispose();this.velocity?.material.dispose();this.rest.dispose();this.gpu.dispose();}
}
