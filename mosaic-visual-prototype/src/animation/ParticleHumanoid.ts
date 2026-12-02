import { Group, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import type { BufferGeometry } from 'three';
import { defaults, validateParameters } from '../config/defaults';
import type { Parameters } from '../config/defaults';
import { loadModel,sampleModel } from './ModelSampler';
import { AnimationController } from './AnimationController';
import { InteractionController } from './InteractionController';
import { ParticleRenderer } from './ParticleRenderer';
import { ParticleSimulation } from './ParticleSimulation';
import { QualityManager, qualityCounts,frameSummary } from './QualityManager';
import type { Quality } from './QualityManager';

export class ParticleHumanoid extends EventTarget {
  readonly controller=new AnimationController();parameters={...defaults};quality:Quality='high';
  gpuAvailable=false;gpuReason='Not mounted';particleCount=100000;readonly reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  private renderer?:WebGLRenderer;private scene=new Scene();private camera=new PerspectiveCamera(32,1,.1,30);private group=new Group();
  private geometry?:BufferGeometry;private interactionMesh?:Mesh;private particles?:ParticleRenderer;private simulation?:ParticleSimulation;private interaction?:InteractionController;
  private qualityManager=new QualityManager();private container?:HTMLElement;private observer?:ResizeObserver;private listeners?:AbortController;
  private raf=0;private last=0;private time=0;private destroyed=true;private mounting=false;private generation=0;private hiddenPaused=false;
  private frames=new Float32Array(7200);private frameIndex=0;private frameTotal=0;private fallbackScatter=0;private cameraScatter=0;private speechEnvelope=0;private recorder?:MediaRecorder;private recordingTimer=0;
  private benchmarkElapsed=0;private benchmarkFrames:number[]=[];private benchmarkRunning=false;private lastCycle=-1;
  private errors:string[]=[];private forceFallback=false;private modelUrl:string;private target=new Vector3(0,0,0);
  constructor(options:{forceFallback?:boolean;modelUrl?:string}={}){super();this.forceFallback=!!options.forceFallback;this.modelUrl=options.modelUrl??`${import.meta.env.BASE_URL}models/mosaic-bust.glb`;this.controller.onChange=state=>this.dispatchEvent(new CustomEvent('statechange',{detail:{state}}));if(this.reducedMotion){this.controller.loop=false;this.parameters.idleMotion=0;this.parameters.headTracking=0;}}
  async mount(container:HTMLElement){
    if(!this.destroyed||this.mounting)throw new Error('Destroy the component before mounting it again.');
    this.mounting=true;const token=++this.generation;this.container=container;this.destroyed=false;this.listeners=new AbortController();
    try{
      const canvas=document.createElement('canvas');const gl=canvas.getContext('webgl2',{antialias:false,alpha:false});
      if(!gl)throw new Error('WebGL2 is unavailable. This sculpture needs a WebGL2 browser.');
      this.renderer=new WebGLRenderer({canvas,context:gl,antialias:false,alpha:false});this.renderer.setClearColor(0x050607);this.renderer.setPixelRatio(this.qualityManager.ratio);
      this.renderer.debug.onShaderError=()=>{this.errors.push('Shader compilation failed');this.pause();this.dispatchEvent(new CustomEvent('error',{detail:'Shader compilation failed.'}));};
      canvas.tabIndex=0;canvas.setAttribute('aria-label','Silver sand sculpture. Enter to scatter, R to rebuild, Space to pause or resume.');container.append(canvas);
      const geometry=await loadModel(this.modelUrl);if(token!==this.generation||this.destroyed){geometry.dispose();return;}
      this.geometry=geometry;this.scene=new Scene();this.group=new Group();this.scene.add(this.group);
      this.camera.position.set(0,.02,8.3);this.camera.lookAt(this.target);
      const material=new MeshBasicMaterial({visible:false});this.interactionMesh=new Mesh(geometry,material);this.group.add(this.interactionMesh);
      this.gpuAvailable=!this.forceFallback&&!!gl.getExtension('EXT_color_buffer_float')&&gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)>0;
      this.gpuReason=this.gpuAvailable?'RGBA32F render targets supported':'Lower-density analytical fallback: floating-point render targets unavailable';
      this.createParticles();this.interaction=new InteractionController(canvas,this.camera,this.interactionMesh,this.controller);
      this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(container);this.resize();
      const signal=this.listeners.signal;
      document.addEventListener('visibilitychange',()=>{if(document.hidden){this.hiddenPaused=this.controller.state!=='PAUSED';this.pause();}else if(this.hiddenPaused){this.hiddenPaused=false;this.resume();}},{signal});
      canvas.addEventListener('keydown',event=>{if(event.key===' '){event.preventDefault();this.controller.state==='PAUSED'?this.resume():this.pause();}else if(event.key==='Enter')this.scatter();else if(event.key.toLowerCase()==='r')this.rebuild();},{signal});
      canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();this.errors.push('WebGL context lost');this.pause();this.dispatchEvent(new CustomEvent('error',{detail:'Graphics context lost. Use Remount to recover.'}));},{signal});
      this.frameIndex=0;this.frameTotal=0;this.errors=[];this.controller.reset();this.draw();if(this.reducedMotion)this.pause();else this.start();
    }catch(error){this.destroy();throw error;}finally{this.mounting=false;}
  }
  private createParticles(count=qualityCounts[this.quality]){
    if(!this.geometry||!this.renderer)return;
    if(this.particles){this.group.remove(this.particles.points);this.particles.dispose();}this.simulation?.dispose();this.simulation=undefined;
    this.particleCount=this.gpuAvailable?count:Math.min(count,30000);
    const samples=sampleModel(this.geometry,this.particleCount);this.particles=new ParticleRenderer(samples,Math.ceil(Math.sqrt(this.particleCount)));this.group.add(this.particles.points);
    if(this.gpuAvailable){try{this.simulation=new ParticleSimulation(this.renderer,samples);}catch(error){this.gpuAvailable=false;this.gpuReason=String(error);this.createParticles(30000);return;}}
    this.particles.material.uniforms.uGpu.value=!!this.simulation;if(this.simulation)this.particles.material.uniforms.uPositions.value=this.simulation.texture;this.syncParameters();
  }
  private syncParameters(){const u=this.particles?.material.uniforms;if(!u)return;u.uSize.value=this.parameters.particleSize;u.uBrightness.value=this.parameters.brightness;u.uIdle.value=this.parameters.idleMotion;u.uPulseIntensity.value=this.parameters.pulseIntensity;this.controller.dissolveDuration=this.parameters.dissolveDuration;this.controller.reassemblyDuration=this.parameters.reassemblyDuration;}
  private tick=(now:number)=>{
    this.raf=0;if(this.destroyed||this.controller.state==='PAUSED'||document.hidden)return;
    const ms=this.last?now-this.last:1000/60;this.last=now;const dt=Math.min(ms/1000,.05);this.time+=dt;
    if(ms<1000){this.frames[this.frameIndex++%this.frames.length]=ms;this.frameTotal++;}
    if(this.qualityManager.update(ms))this.resize();
    if(this.benchmarkRunning){
      this.benchmarkFrames.push(ms);this.benchmarkElapsed+=ms/1000;const elapsed=this.benchmarkElapsed,cycle=Math.floor(elapsed/8);
      if(cycle!==this.lastCycle){this.lastCycle=cycle;this.scatter();}
      if(elapsed>=60){this.benchmarkRunning=false;this.dispatchEvent(new CustomEvent('benchmark',{detail:this.metrics(this.benchmarkFrames)}));}
    }
    const tracking=this.parameters.headTracking,interp=1-Math.exp(-dt*3.5);
    const x=this.interaction?.inside?this.interaction.ndc.x:0,y=this.interaction?.inside?this.interaction.ndc.y:0;
    this.group.rotation.y+=(x*.1745*tracking-this.group.rotation.y)*interp;this.group.rotation.x+=(-y*.0873*tracking-this.group.rotation.x)*interp;
    this.interaction?.update();this.controller.update(dt);
    const speaking=this.controller.speaking&&this.controller.state==='IDLE';
    this.speechEnvelope+=(Number(speaking)-this.speechEnvelope)*(1-Math.exp(-dt*(speaking?8:6)));
    this.cameraScatter+=(this.controller.dissolve-this.cameraScatter)*(1-Math.exp(-dt*3));
    this.camera.position.z=Math.max(8.3,5.5/this.camera.aspect)+this.cameraScatter*1.7;
    const active=!!this.interaction?.active&&['INTERACTING','VORTEX'].includes(this.controller.state);
    const point=this.interaction?.point??this.target,axis=this.interaction?.axis??this.target;
    this.simulation?.step(dt,this.parameters,this.controller.dissolve,point,axis,active,this.interaction?.vortex??0,this.controller.boomerang);
    if(this.particles){const u=this.particles.material.uniforms;u.uTime.value=this.time;u.uSpeaking.value=this.speechEnvelope;if(this.simulation)u.uPositions.value=this.simulation.texture;
      this.fallbackScatter=this.controller.dissolve;u.uFallbackScatter.value=this.fallbackScatter;u.uBoomerang.value=this.controller.boomerang?1:0;
      u.uScatterStrength.value=this.parameters.scatterStrength;u.uRadius.value=this.parameters.repulsionRadius;u.uRepulsion.value=this.parameters.repulsionStrength;u.uVortex.value=(this.interaction?.vortex??0)*this.parameters.vortexStrength;u.uActive.value=active?1:0;u.uPointer.value.copy(point);u.uAxis.value.copy(axis);
    }
    this.draw();this.raf=requestAnimationFrame(this.tick);
  };
  private draw(){if(this.renderer&&!this.destroyed)this.renderer.render(this.scene,this.camera);}
  start(){this.resume();}
  pause(){this.controller.pause();this.interaction?.clear();cancelAnimationFrame(this.raf);this.raf=0;this.last=0;}
  resume(){if(this.destroyed)return;this.controller.resume();this.last=0;if(!this.raf&&!document.hidden)this.raf=requestAnimationFrame(this.tick);}
  scatter(){if(this.reducedMotion&&this.controller.state==='PAUSED')return;this.controller.scatter();}
  get speaking(){return this.controller.speaking;}
  setSpeaking(enabled:boolean){this.controller.setSpeaking(enabled);this.dispatchEvent(new CustomEvent('speakingchange',{detail:{speaking:enabled}}));if(enabled&&this.controller.state!=='PAUSED')this.resume();}
  rebuild(){this.controller.rebuild();}
  setLoop(enabled:boolean){this.controller.setLoop(enabled);this.dispatchEvent(new CustomEvent('loopchange',{detail:{enabled}}));}
  setInteractionEnabled(enabled:boolean){this.interaction?.setEnabled(enabled);}
  setQuality(level:Quality){if(!(level in qualityCounts))throw new Error('Unknown quality level');this.quality=level;this.createParticles();this.resize();this.draw();}
  setParticleCount(count:number){if(!Number.isFinite(count))throw new Error('Invalid particle count');this.createParticles(Math.round(Math.max(30000,Math.min(100000,count))));this.resize();this.draw();}
  setParameters(parameters:Partial<Parameters>){this.parameters=validateParameters(this.parameters,parameters);this.syncParameters();this.dispatchEvent(new CustomEvent('parameterschange',{detail:{parameters:this.parameters}}));this.draw();}
  resize(){if(!this.renderer||!this.container)return;const {width,height}=this.container.getBoundingClientRect();if(!width||!height)return;this.renderer.setPixelRatio(this.qualityManager.ratio);this.renderer.setSize(width,height);this.camera.aspect=width/height;this.camera.position.z=Math.max(8.3,5.5/this.camera.aspect);this.camera.updateProjectionMatrix();const u=this.particles?.material.uniforms;if(u){u.uPixelRatio.value=this.renderer.getPixelRatio();u.uViewportHeight.value=height*this.renderer.getPixelRatio();}this.draw();}
  reset(){this.parameters={...defaults};if(this.reducedMotion){this.parameters.idleMotion=0;this.parameters.headTracking=0;}this.controller.reset();this.controller.setLoop(!this.reducedMotion);this.simulation?.reset();this.fallbackScatter=0;this.cameraScatter=0;this.speechEnvelope=0;this.camera.position.z=Math.max(8.3,5.5/this.camera.aspect);this.time=0;this.interaction?.clear();this.syncParameters();this.draw();if(this.reducedMotion)this.pause();else this.resume();}
  runBenchmark(){this.benchmarkFrames=[];this.benchmarkElapsed=0;this.benchmarkRunning=true;this.lastCycle=-1;this.resume();}
  metrics(frames?:number[]){
    const size=this.simulation?.size??0;const performanceWithMemory=performance as Performance&{memory?:{usedJSHeapSize:number}};
    return {...frameSummary(frames??Array.from(this.frames.subarray(0,Math.min(this.frameTotal,this.frames.length)))),particleCount:this.particleCount,gpuSimulation:!!this.simulation,gpuReason:this.gpuReason,viewport:[this.container?.clientWidth,this.container?.clientHeight],devicePixelRatio:this.renderer?.getPixelRatio(),browser:navigator.userAgent,estimatedSimulationMiB:size*size*4*4*7/1048576,jsHeapMiB:performanceWithMemory.memory?performanceWithMemory.memory.usedJSHeapSize/1048576:null,renderResources:this.renderer?{...this.renderer.info.memory}:null,errors:[...this.errors],state:this.controller.state,benchmarkRunning:this.benchmarkRunning};
  }
  verifyGpu(){
    if(!this.simulation||!this.renderer)return {supported:false,reason:this.gpuReason};
    this.pause();const sim=this.simulation,point=new Vector3(0,.7,.4),axis=new Vector3(0,0,1);
    sim.reset();const rest=new Float32Array(sim.rest.image.data as Float32Array);
    const read=()=>{const values=new Float32Array(sim.size*sim.size*4);this.renderer!.readRenderTargetPixels(sim.gpu.getCurrentRenderTarget(sim.position),0,0,sim.size,sim.size,values);let maximum=0,finite=true;for(let i=0;i<this.particleCount;i++){let distance=0;for(let k=0;k<3;k++){const v=values[i*4+k];finite&&=Number.isFinite(v);distance+=(v-rest[i*4+k])**2;}maximum=Math.max(maximum,Math.sqrt(distance));}return {maximum,finite};};
    const results=[];
    for(let cycle=0;cycle<3;cycle++){
      for(let i=0;i<108;i++)sim.step(1/60,this.parameters,Math.min(1,i/30),point,axis,false,0);
      const scattered=read();
      for(let i=0;i<180;i++)sim.step(1/60,this.parameters,0,point,axis,false,0);
      const rebuilt=read();results.push({cycle,scattered,rebuilt});
    }
    for(let i=0;i<90;i++)sim.step(1/60,this.parameters,0,point,axis,true,1.5);
    const vortex=read();
    for(let i=0;i<180;i++)sim.step(1/60,this.parameters,0,point,axis,false,0);
    const vortexReturn=read();const immutable=rest.every((v,i)=>v===(sim.rest.image.data as Float32Array)[i]);
    sim.reset();this.controller.reset();this.controller.pause();this.draw();
    return {supported:true,cycles:results,vortex,vortexReturn,restUnchanged:immutable,passed:immutable&&results.every(r=>r.scattered.finite&&r.scattered.maximum>.1&&r.rebuilt.finite&&r.rebuilt.maximum<.02)&&vortex.finite&&vortexReturn.finite&&vortexReturn.maximum<.02};
  }
  freezeStudy(kind:'scatter'|'vortex'){
    if(!this.simulation)return;this.pause();const sim=this.simulation;sim.reset();const point=new Vector3(.12,.75,.40),axis=new Vector3(0,0,1);
    for(let i=0;i<75;i++)sim.step(1/60,this.parameters,kind==='scatter'?Math.min(1,i/25):0,point,axis,kind==='vortex',kind==='vortex'?2:0);
    this.particles!.material.uniforms.uPositions.value=sim.texture;this.camera.position.z=Math.max(8.3,5.5/this.camera.aspect)+(kind==='scatter'?1.7:0);this.draw();
  }
  recordCycle():Promise<Blob>{
    if(!this.renderer||typeof MediaRecorder==='undefined')return Promise.reject(new Error('Canvas recording is unavailable in this browser.'));
    if(this.recorder?.state==='recording')return Promise.reject(new Error('A recording is already in progress.'));
    this.reset();this.setLoop(true);this.resume();const stream=this.renderer.domElement.captureStream(30);
    const type=['video/webm;codecs=vp9','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
    if(!type){stream.getTracks().forEach(t=>t.stop());return Promise.reject(new Error('No supported recording codec.'));}
    return new Promise((resolve,reject)=>{const chunks:Blob[]=[];const recorder=this.recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:5000000});
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      recorder.onstop=()=>{stream.getTracks().forEach(t=>t.stop());resolve(new Blob(chunks,{type}));};
      recorder.onerror=()=>{stream.getTracks().forEach(t=>t.stop());reject(new Error('Recording failed.'));};
      recorder.start();this.recordingTimer=window.setTimeout(()=>{if(recorder.state==='recording')recorder.stop();},12500);
    });
  }
  async capture(){if(!this.renderer)return null;this.draw();return await new Promise<Blob|null>(resolve=>this.renderer!.domElement.toBlob(resolve,'image/png'));}
  destroy(){
    clearTimeout(this.recordingTimer);if(this.recorder?.state==='recording')this.recorder.stop();this.controller.setSpeaking(false);this.generation++;this.destroyed=true;cancelAnimationFrame(this.raf);this.raf=0;this.last=0;this.benchmarkRunning=false;this.listeners?.abort();this.observer?.disconnect();this.interaction?.destroy();this.interaction=undefined;
    this.simulation?.dispose();this.simulation=undefined;this.particles?.dispose();this.particles=undefined;
    this.geometry?.dispose();this.geometry=undefined;if(this.interactionMesh)(this.interactionMesh.material as MeshBasicMaterial).dispose();this.interactionMesh=undefined;
    this.scene.clear();if(this.renderer){this.renderer.dispose();this.renderer.forceContextLoss();this.renderer.domElement.remove();this.renderer=undefined;}this.container=undefined;
  }
}
