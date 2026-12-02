uniform sampler2D uRest;
uniform float uDelta,uTime,uStiffness,uDamping,uDissolve,uScatter,uRadius,uRepulsion,uVortex,uActive,uBoomerang;
uniform vec3 uPointer,uAxis;
float field(vec3 p,float seed){return clamp(.48+.22*sin(p.y*3.3+p.x*2.1)+.17*sin(p.z*7.0-p.x*4.0)+.12*(seed-.5),.02,.96);}
void main(){
  vec2 uv=gl_FragCoord.xy/resolution.xy;
  vec4 rest=texture2D(uRest,uv),old=texture2D(textureVelocity,uv);
  if(rest.w<0.0){gl_FragColor=vec4(0);return;}
  vec3 p=texture2D(texturePosition,uv).xyz,v=old.xyz;
  float released=smoothstep(field(rest.xyz,rest.w),min(1.0,field(rest.xyz,rest.w)+.04),uDissolve);
  vec3 random=vec3(sin(rest.w*213.0),cos(rest.w*171.0),sin(rest.w*317.0));
  vec3 radial=normalize(rest.xyz*vec3(1.0,.3,1.0)+random*.65+vec3(.001));
  if(released>.5&&old.w<=.5){
    vec3 curl=normalize(vec3(-radial.y,radial.x,.25));
    v+=(radial+curl*.46*uBoomerang)*uScatter*(.9+rest.w*.9);
  }
  vec3 force=(rest.xyz-p)*mix(uStiffness,1.4,released);
  force+=released*(vec3(sin(p.y*3.0+uTime),cos(p.z*3.2+uTime*.8),sin(p.x*3.4-uTime))*.5+radial*.2);
  vec3 offset=p-uPointer;float dist=length(offset);
  float falloff=pow(1.0-smoothstep(0.0,uRadius,dist),1.5)*uActive;
  vec3 direction=offset/max(dist,.015);
  force+=(p-rest.xyz)*uStiffness*.6*falloff;
  force+=direction*uRepulsion*falloff;
  force+=cross(uAxis,direction)*uVortex*falloff;
  // Exact exponential damping with bounded explicit integration, stepped at 120 Hz.
  float damping=mix(uDamping,1.5,released);
  v=(v+force*uDelta)*exp(-damping*uDelta);
  float speed=length(v);v*=min(1.0,3.0/max(speed,.0001));
  if(length(p-rest.xyz)>2.8)v+=(rest.xyz-p)*uDelta*20.0;
  if(any(notEqual(v,v)))v=vec3(0);
  gl_FragColor=vec4(v,released);
}
