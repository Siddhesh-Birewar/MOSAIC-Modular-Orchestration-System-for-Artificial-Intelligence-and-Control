import { Points, ShaderMaterial, Vector3 } from 'three';
import type { Samples } from './ModelSampler';
import { sampleGeometry } from './ModelSampler';
import vertexShader from '../shaders/particles.vert.glsl?raw';
import fragmentShader from '../shaders/particles.frag.glsl?raw';
export class ParticleRenderer {
  readonly material: ShaderMaterial;
  readonly points: Points;
  constructor(samples: Samples,size: number){
    this.material=new ShaderMaterial({vertexShader,fragmentShader,uniforms:{uFallbackScatter:{value:0},uScatterStrength:{value:1.4},uRadius:{value:.34},uRepulsion:{value:5},uVortex:{value:0},uActive:{value:0},uBoomerang:{value:0},uPointer:{value:new Vector3()},uAxis:{value:new Vector3(0,0,1)},uPositions:{value:null},uGpu:{value:false},uTime:{value:0},uSize:{value:.0065},uPixelRatio:{value:1},uViewportHeight:{value:720},uIdle:{value:1},uSpeaking:{value:0},uPulseIntensity:{value:1},uBrightness:{value:1}},depthTest:true,depthWrite:true,transparent:false});
    this.points=new Points(sampleGeometry(samples,size),this.material);this.points.frustumCulled=false;
  }
  dispose(){this.points.geometry.dispose();this.material.dispose();}
}
