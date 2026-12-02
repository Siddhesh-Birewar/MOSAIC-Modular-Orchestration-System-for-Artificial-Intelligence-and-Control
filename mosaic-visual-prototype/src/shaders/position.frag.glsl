uniform sampler2D uRest;
uniform float uDelta;
void main(){
  vec2 uv=gl_FragCoord.xy/resolution.xy;
  vec4 r=texture2D(uRest,uv);if(r.w<0.0){gl_FragColor=vec4(0);return;}
  vec3 p=texture2D(texturePosition,uv).xyz+texture2D(textureVelocity,uv).xyz*uDelta;
  // A final finite/bounds guard cannot alter the immutable rest texture.
  if(any(notEqual(p,p))||any(greaterThan(abs(p),vec3(8.0))))p=r.xyz;
  gl_FragColor=vec4(p,1.0);
}
