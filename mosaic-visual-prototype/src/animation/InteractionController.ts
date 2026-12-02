import { Camera, Mesh, Raycaster, Vector2, Vector3 } from 'three';
import type { AnimationController } from './AnimationController';
export class InteractionController {
  readonly point=new Vector3();readonly axis=new Vector3(0,0,1);readonly ndc=new Vector2();
  active=false;vortex=0;enabled=true;inside=false;dragging=false;
  private ray=new Raycaster();private abort=new AbortController();private pointer:number|null=null;
  private downX=0;private downY=0;private downTime=0;private lastX=0;private lastY=0;private lastTime=0;private startedOnBust=false;
  private canvas:HTMLCanvasElement;private camera:Camera;private mesh:Mesh;private controller:AnimationController;
  constructor(canvas:HTMLCanvasElement,camera:Camera,mesh:Mesh,controller:AnimationController){
    this.canvas=canvas;this.camera=camera;this.mesh=mesh;this.controller=controller;
    const options={signal:this.abort.signal};
    canvas.addEventListener('pointermove',this.move,options);canvas.addEventListener('pointerdown',this.down,options);
    canvas.addEventListener('pointerup',this.up,options);canvas.addEventListener('pointercancel',this.cancel,options);
    canvas.addEventListener('lostpointercapture',this.cancel,options);
    canvas.addEventListener('pointerleave',()=>{if(this.pointer===null){this.inside=false;this.active=false;controller.endInteraction();}},options);
  }
  private locate(event:PointerEvent){const r=this.canvas.getBoundingClientRect();this.ndc.set((event.clientX-r.left)/r.width*2-1,1-(event.clientY-r.top)/r.height*2);this.inside=true;}
  update(){
    if(!this.enabled||!this.inside||this.controller.state==='PAUSED'){this.active=false;this.vortex=0;return;}
    this.mesh.updateWorldMatrix(true,false);this.ray.setFromCamera(this.ndc,this.camera);
    const hit=this.ray.intersectObject(this.mesh,false)[0];this.active=!!hit;
    if(hit){this.point.copy(hit.point);this.mesh.worldToLocal(this.point);this.axis.copy(this.ray.ray.direction).negate().transformDirection(this.mesh.matrixWorld.clone().invert());}
  }
  private move=(event:PointerEvent)=>{
    if(!this.enabled||(this.pointer!==null&&event.pointerId!==this.pointer))return;
    this.locate(event);this.update();
    const speed=Math.hypot(event.clientX-this.lastX,event.clientY-this.lastY)/Math.max(8,event.timeStamp-this.lastTime);
    this.lastX=event.clientX;this.lastY=event.clientY;this.lastTime=event.timeStamp;
    if(this.pointer!==null&&this.startedOnBust&&Math.hypot(event.clientX-this.downX,event.clientY-this.downY)>7)this.dragging=true;
    this.vortex=this.dragging?Math.min(2,.45+speed*.8):0;
    if(this.active)this.controller.interact(this.dragging);
  };
  private down=(event:PointerEvent)=>{
    if(!this.enabled||this.pointer!==null||event.button!==0||this.controller.state==='PAUSED')return;
    this.locate(event);this.update();this.pointer=event.pointerId;this.startedOnBust=this.active;
    this.downX=this.lastX=event.clientX;this.downY=this.lastY=event.clientY;this.downTime=this.lastTime=event.timeStamp;
    this.dragging=false;this.canvas.setPointerCapture(event.pointerId);
    if(this.active)this.controller.interact(false);
  };
  private up=(event:PointerEvent)=>{
    if(event.pointerId!==this.pointer)return;
    const clicked=this.startedOnBust&&!this.dragging&&event.timeStamp-this.downTime<500;
    this.clear();if(clicked)this.controller.scatter();else this.controller.endInteraction();
  };
  private cancel=()=>{this.clear();this.controller.endInteraction();};
  clear(){const pointer=this.pointer;this.pointer=null;this.dragging=false;this.vortex=0;this.active=false;this.inside=false;this.startedOnBust=false;if(pointer!==null&&this.canvas.hasPointerCapture(pointer))this.canvas.releasePointerCapture(pointer);}
  setEnabled(enabled:boolean){this.enabled=enabled;if(!enabled)this.cancel();}
  destroy(){this.clear();this.abort.abort();}
}
