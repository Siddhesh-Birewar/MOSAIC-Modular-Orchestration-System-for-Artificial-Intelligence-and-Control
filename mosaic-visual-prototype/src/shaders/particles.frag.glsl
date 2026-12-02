uniform float uBrightness;
varying float vSeed;
varying float vLight;
varying float vFade;
varying float vFacing;
void main(){
  if(vSeed>vFade || vFacing<-.15)discard;
  vec2 q=gl_PointCoord-.5;
  float angle=vSeed*6.28318;
  q=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*q;
  q.x*=.82+.38*fract(vSeed*9.7);
  float shape=max(abs(q.x)*.87+abs(q.y)*.52,abs(q.y));
  if(shape>.43)discard;
  float facet=.86+.14*(q.x-q.y+.5);
  vec3 silver=mix(vec3(.27,.282,.298),vec3(.898,.91,.918),clamp(vLight,0.0,1.0));
  // Opaque, depth-writing grains. No bloom, alpha accumulation or additive blend.
  gl_FragColor=vec4(silver*uBrightness*facet,1.0);
}
