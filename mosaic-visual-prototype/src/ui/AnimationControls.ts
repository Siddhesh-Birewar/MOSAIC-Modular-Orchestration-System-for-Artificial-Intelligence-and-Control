import type { ParticleHumanoid } from '../animation/ParticleHumanoid';

/** Small, always-visible preview controls. The component itself remains UI-free. */
export class AnimationControls {
  readonly element=document.createElement('nav');
  private readonly abort=new AbortController();
  private readonly buttons=new Map<string,HTMLButtonElement>();
  constructor(private readonly sculpture:ParticleHumanoid){
    this.element.className='animation-rail';
    this.element.setAttribute('aria-label','Animation controls');
    const title=document.createElement('span');title.className='rail-title';title.textContent='MOTION';this.element.append(title);
    this.add('Pulse','Preview a speaking pulse',()=>{
      if(!sculpture.speaking&&sculpture.controller.state==='PAUSED')sculpture.resume();
      sculpture.setSpeaking(!sculpture.speaking);
    });
    this.add('Scatter','Scatter and rebuild the silver sand',()=>{
      if(sculpture.controller.state==='PAUSED')sculpture.resume();
      sculpture.scatter();
    });
    const intensity=document.createElement('label');intensity.className='rail-intensity';intensity.innerHTML='<span>Pulse intensity</span><output>100%</output><input type="range" min="0" max="2" step="0.05" value="1" aria-label="Pulse intensity">';
    const slider=intensity.querySelector('input')!,value=intensity.querySelector('output')!;
    slider.value=String(sculpture.parameters.pulseIntensity);value.value=`${Math.round(sculpture.parameters.pulseIntensity*100)}%`;
    slider.addEventListener('input',()=>{const level=Number(slider.value);sculpture.setParameters({pulseIntensity:level});value.value=`${Math.round(level*100)}%`;},{signal:this.abort.signal});
    this.element.append(intensity);
    this.add('Rebuild','Return grains to the bust' ,()=>{
      if(sculpture.controller.state==='PAUSED')sculpture.resume();
      sculpture.rebuild();
    });
    this.add('Loop','Toggle the automatic dissolve loop',()=>sculpture.setLoop(!sculpture.controller.loop));
    this.add('Pause','Pause or resume animation',()=>sculpture.controller.state==='PAUSED'?sculpture.resume():sculpture.pause());
    const help=document.createElement('span');help.className='rail-help';help.textContent='Tap to preview';this.element.append(help);
    document.body.append(this.element);
    sculpture.addEventListener('statechange',this.sync,{signal:this.abort.signal});
    sculpture.addEventListener('speakingchange',this.sync,{signal:this.abort.signal});
    sculpture.addEventListener('loopchange',this.sync,{signal:this.abort.signal});
    sculpture.addEventListener('parameterschange',this.sync,{signal:this.abort.signal});
    this.sync();
  }
  private add(label:string,description:string,run:()=>void){
    const button=document.createElement('button');button.type='button';button.className='rail-button';button.dataset.action=label.toLowerCase();
    button.textContent=label;button.title=description;button.setAttribute('aria-label',description);
    button.addEventListener('click',()=>{run();this.sync();},{signal:this.abort.signal});
    this.buttons.set(label,button);this.element.append(button);
  }
  readonly sync=()=>{
    const speaking=this.sculpture.speaking,loop=this.sculpture.controller.loop,paused=this.sculpture.controller.state==='PAUSED';
    this.buttons.get('Pulse')?.setAttribute('aria-pressed',String(speaking));
    this.buttons.get('Loop')?.setAttribute('aria-pressed',String(loop));
    this.buttons.get('Pause')?.setAttribute('aria-pressed',String(paused));
    const slider=this.element.querySelector<HTMLInputElement>('[aria-label="Pulse intensity"]');if(slider){slider.value=String(this.sculpture.parameters.pulseIntensity);this.element.querySelector('output')!.value=`${Math.round(this.sculpture.parameters.pulseIntensity*100)}%`;}
    const help=this.element.querySelector<HTMLElement>('.rail-help');if(help)help.textContent=this.sculpture.controller.state==='SCATTERING'?'Scattering…':this.sculpture.controller.state==='REASSEMBLING'?'Rebuilding…':speaking?'Wave active':'Tap to preview';
    const pause=this.buttons.get('Pause');if(pause){pause.textContent=paused?'Resume':'Pause';pause.setAttribute('aria-label',paused?'Resume animation':'Pause animation');}
  };
  destroy(){this.abort.abort();this.element.remove();}
}
