import './style.css';
import { ParticleHumanoid } from './animation/ParticleHumanoid';
import { DebugPanel } from './ui/DebugPanel';
import { AnimationControls } from './ui/AnimationControls';
const container=document.querySelector<HTMLElement>('#sculpture')!,status=document.querySelector<HTMLElement>('#status')!;
if(new URLSearchParams(location.search).has('geometry')){await import('./geometry-study');}
else{
  const sculpture=new ParticleHumanoid({forceFallback:new URLSearchParams(location.search).has('fallback')});let panel:DebugPanel|undefined;let controls:AnimationControls|undefined;
  sculpture.addEventListener('error',event=>{status.hidden=false;status.textContent=(event as CustomEvent).detail;});
  try{
    await sculpture.mount(container);status.hidden=true;
    controls=new AnimationControls(sculpture);
    panel=new DebugPanel(sculpture,async()=>{sculpture.destroy();await sculpture.mount(container);controls?.sync();});
    if(sculpture.reducedMotion){status.hidden=false;status.textContent='Reduced motion · still preview. Open Studio to enable motion.';}
  }catch(error){status.textContent=`Unable to start: ${error instanceof Error?error.message:String(error)}`;}
  window.addEventListener('pagehide',()=>{panel?.destroy();controls?.destroy();sculpture.destroy();},{once:true});
  import.meta.hot?.dispose(()=>{panel?.destroy();controls?.destroy();sculpture.destroy();});
}
