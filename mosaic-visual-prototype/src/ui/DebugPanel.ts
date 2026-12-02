import type { ParticleHumanoid } from '../animation/ParticleHumanoid';
import type { Quality } from '../animation/QualityManager';
import { parameterBounds } from '../config/defaults';
import type { Parameters } from '../config/defaults';
const labels:Record<keyof Parameters,string>={particleSize:'Grain size',brightness:'Grain brightness',repulsionRadius:'Repulsion radius',repulsionStrength:'Repulsion strength',scatterStrength:'Scatter strength',vortexStrength:'Vortex strength',stiffness:'Spring stiffness',damping:'Damping',idleMotion:'Idle motion',pulseIntensity:'Pulse intensity',headTracking:'Head tracking',dissolveDuration:'Dissolve duration',reassemblyDuration:'Reassembly duration'};
export class DebugPanel {
  private root=document.createElement('aside');private toggle=document.createElement('button');private abort=new AbortController();private timer:number;private app:ParticleHumanoid;
  constructor(app:ParticleHumanoid,remount:()=>Promise<void>){
    this.app=app;this.root.className='debug-panel';this.root.hidden=!new URLSearchParams(location.search).has('dev');
    this.toggle.className='studio-toggle';this.toggle.textContent='Studio';this.toggle.title='Open developer controls (D)';this.toggle.setAttribute('aria-expanded',String(!this.root.hidden));
    this.toggle.onclick=()=>this.show(this.root.hidden);document.body.append(this.toggle,this.root);
    this.root.innerHTML='<header><div><span class="eyebrow">MOSAIC / MATERIAL STUDY</span><h1>Silver sand</h1></div><button aria-label="Hide controls" class="close">×</button></header><p class="hint">Move to disturb · tap to scatter · drag to swirl</p><output class="state" aria-live="polite"></output><div class="actions"></div><label class="select-row">Quality<select aria-label="Quality"><option value="low">Low · 30,000</option><option value="medium">Medium · 65,536</option><option value="high" selected>High · 100,000</option></select></label><label class="select-row">Particle count<input aria-label="Particle count" type="number" min="30000" max="100000" step="1000" value="100000"></label><label class="switch"><input type="checkbox" aria-label="Automatic loop">Automatic dissolve loop</label><details><summary>Material & movement</summary><div class="parameters"></div></details><details><summary>Performance & verification</summary><div class="verification"></div><pre class="metrics"></pre></details><p class="footnote">Original 3D geometry. Local rendering. No backend.</p>';
    this.root.querySelector('.close')!.addEventListener('click',()=>this.show(false));
    const actions=this.root.querySelector('.actions')!;
    for(const [name,fn] of Object.entries({Scatter:()=>app.scatter(),Rebuild:()=>app.rebuild(),Pause:()=>app.pause(),Resume:()=>app.resume(),Reset:()=>{app.reset();this.sync();}})){const button=document.createElement('button');button.textContent=name;button.onclick=fn;actions.append(button);}
    const speaking=document.createElement('button');speaking.textContent='Preview speaking pulse';speaking.setAttribute('aria-pressed','false');speaking.onclick=()=>{app.setSpeaking(!app.speaking);speaking.setAttribute('aria-pressed',String(app.speaking));speaking.textContent=app.speaking?'Stop speaking pulse':'Preview speaking pulse';};actions.append(speaking);
    const loop=this.root.querySelector<HTMLInputElement>('[aria-label="Automatic loop"]')!;loop.checked=app.controller.loop;loop.onchange=()=>app.setLoop(loop.checked);
    this.root.querySelector<HTMLSelectElement>('select')!.onchange=e=>{app.setQuality((e.target as HTMLSelectElement).value as Quality);this.sync();};
    this.root.querySelector<HTMLInputElement>('[aria-label="Particle count"]')!.onchange=e=>{app.setParticleCount(Number((e.target as HTMLInputElement).value));this.sync();};
    for(const key of Object.keys(parameterBounds) as (keyof Parameters)[]){
      const [min,max,step]=parameterBounds[key],label=document.createElement('label');label.className='parameter';label.innerHTML=`<span>${labels[key]}</span><output></output><input type="range" aria-label="${labels[key]}" min="${min}" max="${max}" step="${step}">`;
      const input=label.querySelector('input')!,out=label.querySelector('output')!;input.value=String(app.parameters[key]);out.value=input.value;input.dataset.parameter=key;
      input.oninput=()=>{app.setParameters({[key]:Number(input.value)});out.value=input.value;};this.root.querySelector('.parameters')!.append(label);
    }
    const verification=this.root.querySelector('.verification')!;
    const benchmark=document.createElement('button');benchmark.textContent='Run 60-second benchmark';benchmark.onclick=()=>{delete this.root.dataset.benchmark;app.runBenchmark();benchmark.disabled=true;benchmark.textContent='Measuring repeated scatter cycles…';};verification.append(benchmark);
    const mountButton=document.createElement('button');mountButton.textContent='Destroy & remount';mountButton.onclick=async()=>{mountButton.disabled=true;try{await remount();this.sync();}finally{mountButton.disabled=false;}};verification.append(mountButton);
    const verify=document.createElement('button');verify.textContent='Verify GPU reconstruction';verify.onclick=()=>{const result=app.verifyGpu();this.root.dataset.verification=JSON.stringify(result);this.root.querySelector('.metrics')!.textContent=JSON.stringify(result,null,2);this.root.dataset.benchmark='verification';};verification.append(verify);
    for(const kind of ['scatter','vortex'] as const){const study=document.createElement('button');study.textContent=`Freeze ${kind} study`;study.onclick=()=>app.freezeStudy(kind);verification.append(study);}
    const record=document.createElement('button');record.textContent='Record 12-second cycle';record.onclick=async()=>{record.disabled=true;record.textContent='Recording canvas…';try{const blob=await app.recordCycle();this.download(blob,blob.type.includes('mp4')?'silver-sand-cycle.mp4':'silver-sand-cycle.webm');}catch(error){this.root.querySelector('.metrics')!.textContent=String(error);}finally{record.disabled=false;record.textContent='Record 12-second cycle';}};verification.append(record);
    const screenshot=document.createElement('button');screenshot.textContent='Save PNG';screenshot.onclick=async()=>{const blob=await app.capture();if(blob)this.download(blob,`silver-sand-${app.controller.state.toLowerCase()}.png`);};verification.append(screenshot);
    const data=document.createElement('button');data.textContent='Export metrics';data.onclick=()=>this.download(new Blob([JSON.stringify(app.metrics(),null,2)],{type:'application/json'}),'silver-sand-metrics.json');verification.append(data);
    const signal=this.abort.signal;
    app.addEventListener('benchmark',e=>{benchmark.disabled=false;benchmark.textContent='Run 60-second benchmark';const detail=(e as CustomEvent).detail;this.root.querySelector('.metrics')!.textContent=JSON.stringify(detail,null,2);this.root.dataset.benchmark=JSON.stringify(detail);},{signal});
    app.addEventListener('statechange',()=>this.update(),{signal});
    app.addEventListener('speakingchange',()=>this.sync(),{signal});
    app.addEventListener('loopchange',()=>this.sync(),{signal});
    app.addEventListener('parameterschange',()=>this.sync(),{signal});
    document.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='d'&&!(e.target instanceof HTMLInputElement)&&!(e.target instanceof HTMLSelectElement))this.show(this.root.hidden);if(e.key==='Escape')this.show(false);},{signal});
    this.timer=window.setInterval(()=>this.update(),1000);this.update();
  }
  private download(blob:Blob,name:string){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  private update(){const m=this.app.metrics();this.root.querySelector('.state')!.textContent=`${this.app.controller.state.toLowerCase()} · ${m.averageFps.toFixed(0)} FPS · ${m.gpuSimulation?'GPU':'fallback'}`;if(!this.root.dataset.benchmark)this.root.querySelector('.metrics')!.textContent=JSON.stringify(m,null,2);}
  private sync(){delete this.root.dataset.benchmark;const speaking=this.root.querySelector<HTMLButtonElement>('[aria-pressed]');if(speaking){speaking.setAttribute('aria-pressed',String(this.app.speaking));speaking.textContent=this.app.speaking?'Stop speaking pulse':'Preview speaking pulse';}this.root.querySelector<HTMLInputElement>('[aria-label="Particle count"]')!.value=String(this.app.particleCount);this.root.querySelector<HTMLInputElement>('[aria-label="Automatic loop"]')!.checked=this.app.controller.loop;this.root.querySelectorAll<HTMLInputElement>('[data-parameter]').forEach(input=>{input.value=String(this.app.parameters[input.dataset.parameter as keyof Parameters]);input.parentElement!.querySelector('output')!.value=input.value;});this.update();}
  show(visible:boolean){this.root.hidden=!visible;this.toggle.hidden=visible;this.toggle.setAttribute('aria-expanded',String(visible));if(visible)this.root.querySelector<HTMLElement>('.close')!.focus();else this.toggle.focus();}
  destroy(){clearInterval(this.timer);this.abort.abort();this.root.remove();this.toggle.remove();}
}
