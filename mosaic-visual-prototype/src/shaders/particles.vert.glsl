uniform sampler2D uPositions;
uniform bool uGpu;
uniform float uTime;
uniform float uSize;
uniform float uPixelRatio;
uniform float uViewportHeight;
uniform float uIdle;
uniform float uSpeaking;
uniform float uPulseIntensity;
uniform float uFallbackScatter,uScatterStrength,uRadius,uRepulsion,uVortex,uActive,uBoomerang;
uniform vec3 uPointer,uAxis;
attribute float aSeed;
attribute vec2 aLookup;
varying float vSeed;
varying float vLight;
varying float vFade;
varying float vFacing;
void main(){
  vec3 p=uGpu?texture2D(uPositions,aLookup).xyz:position;
  if(!uGpu){
    vec3 drift=vec3(sin(aSeed*213.0),cos(aSeed*171.0),sin(aSeed*317.0));
    vec3 arc=vec3(-drift.y,drift.x,.25);
    p+=(drift+arc*.46*uBoomerang)*uFallbackScatter*uScatterStrength*1.0;
    vec3 delta=p-uPointer;float distance=length(delta);
    float falloff=pow(1.0-smoothstep(0.0,uRadius,distance),2.0)*uActive;
    vec3 direction=delta/max(distance,.015);
    p+=direction*falloff*uRepulsion*.035+cross(uAxis,direction)*falloff*uVortex*.025;
  }
  float chest=1.0-smoothstep(-.3,.3,position.y);
  p.y+=sin(uTime*1.35)*.004*uIdle*chest;
  p.z+=sin(uTime*1.35)*.006*uIdle*chest;
  p+=normal*sin(uTime*.7+aSeed*40.0)*.0015*uIdle;
  // A traveling wave moves over the full bust without editing rest positions.
  float wave=.5+.5*sin(uTime*10.0-position.y*8.0+aSeed*.5);
  float pulse=pow(wave,4.0)*uSpeaking*uPulseIntensity;
  p+=normal*pulse*.025;
  vec4 mv=modelViewMatrix*vec4(p,1.0);
  vec3 n=normalize(normalMatrix*normal);
  vec3 light=normalize(vec3(-.65,.8,1.1));
  float diffuse=max(0.0,dot(n,light));
  float rim=pow(1.0-abs(n.z),3.0)*.13;
  vLight=(.19+diffuse*.72+rim)*(.72+.28*aSeed);
  vLight+=pow(max(0.0,dot(n,normalize(light+vec3(0,0,1)))),26.0)*.12;
  vLight*=.99+.01*sin(uTime+aSeed*24.0);
  vLight+=pulse*.13;
  vFacing=dot(n,normalize(-mv.xyz));
  vFade=smoothstep(-1.61,-.77,position.y);
  vSeed=aSeed;
  gl_Position=projectionMatrix*mv;
  float grain=.65+.65*fract(aSeed*17.13);
  gl_PointSize=clamp(uSize*grain*uViewportHeight*projectionMatrix[1][1]/max(.5,-mv.z),.75,6.0*uPixelRatio);
}
