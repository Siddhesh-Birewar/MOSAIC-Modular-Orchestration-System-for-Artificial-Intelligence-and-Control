export type AnimationState='ASSEMBLING'|'IDLE'|'INTERACTING'|'SCATTERING'|'VORTEX'|'DISSOLVING'|'REASSEMBLING'|'PAUSED';
export class AnimationController {
  state:AnimationState='ASSEMBLING';elapsed=0;loop=true;dissolve=0;dissolveDuration=2;reassemblyDuration=2.5;
  private previous:AnimationState='IDLE';private automatic=false;private returnDuration=2.5; speaking=false;
  get boomerang(){return this.state==='SCATTERING'&&!this.automatic;}
  onChange:(state:AnimationState)=>void=()=>{};
  private transition(state:AnimationState){if(state!==this.state){this.state=state;this.elapsed=0;this.onChange(state);}}
  pause(){if(this.state!=='PAUSED'){this.previous=this.state;this.state='PAUSED';this.onChange(this.state);}}
  resume(){if(this.state==='PAUSED'){this.state=this.previous;this.onChange(this.state);}}
  scatter(){if(this.state==='PAUSED'||this.state==='VORTEX')return;this.automatic=false;this.transition('SCATTERING');this.elapsed=0;}
  rebuild(){this.returnDuration=this.automatic?this.reassemblyDuration:1.6;this.dissolve=0;this.automatic=false;if(this.state==='PAUSED'){this.previous='REASSEMBLING';this.elapsed=0;}else this.transition('REASSEMBLING');}
  reset(){this.speaking=false;this.returnDuration=this.reassemblyDuration;this.dissolve=0;this.elapsed=0;this.automatic=false;this.previous='IDLE';this.transition('IDLE');}
  interact(vortex:boolean){if(this.state==='PAUSED')return;this.dissolve=0;this.automatic=false;this.transition(vortex?'VORTEX':'INTERACTING');this.elapsed=0;}
  endInteraction(){if(this.state==='VORTEX'||this.state==='INTERACTING')this.transition('REASSEMBLING');}
  setSpeaking(enabled:boolean){if(this.speaking===enabled)return;this.speaking=enabled;if(enabled&&(this.state==='DISSOLVING'||this.state==='SCATTERING'))this.rebuild();if(this.state==='IDLE')this.elapsed=0;}
  setLoop(enabled:boolean){this.loop=enabled;if(!enabled&&(this.state==='DISSOLVING'||(this.state==='SCATTERING'&&this.automatic)))this.rebuild();}
  update(dt:number){
    if(this.state==='PAUSED')return;this.elapsed+=Math.min(.05,Math.max(0,dt));
    switch(this.state){
      case 'ASSEMBLING':case 'REASSEMBLING':this.dissolve=0;if(this.elapsed>=this.returnDuration)this.transition('IDLE');break;
      case 'IDLE':this.dissolve=0;if(this.speaking){this.elapsed=0;break;}if(this.loop&&this.elapsed>=6){this.automatic=true;this.transition('DISSOLVING');}break;
      case 'DISSOLVING':this.dissolve=Math.min(1,this.elapsed/this.dissolveDuration);if(this.elapsed>=this.dissolveDuration)this.transition('SCATTERING');break;
      case 'SCATTERING':this.dissolve=this.automatic?1:Math.min(1,this.elapsed/.36);if(this.elapsed>= (this.automatic?1.5:1.05))this.rebuild();break;
      case 'INTERACTING':if(this.elapsed>.35)this.endInteraction();break;
    }
  }
}
