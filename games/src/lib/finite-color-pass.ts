import * as THREE from 'three';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';

/** Bounds leave normal neon/HDR lighting intact, but cannot overflow half-float
 * buffers during bloom. Comparison-based validation also works in GLSL ES 1. */
export const safeHDRGLSL=`
bool validHDR(vec3 v){return all(greaterThanEqual(v,vec3(0.0))) && all(lessThan(v,vec3(1.0e20)));}
float safeHDRChannel(float v){if(v>=0.0 && v<1.0e20)return min(v,64.0);return 0.0;}
vec3 safeHDR(vec3 v){return vec3(safeHDRChannel(v.r),safeHDRChannel(v.g),safeHDRChannel(v.b));}
float safeAlpha(float v){if(v>=0.0 && v<=1.0)return v;return 0.0;}
`;

/** A bad close-up/mirror texel must never poison the multi-scale bloom blur.
 * Recover isolated invalid pixels from valid neighbours, with no history buffer,
 * CPU readback or per-frame allocations. This is numerical containment, not a
 * claim that every possible GPU-specific blank frame has the same cause. */
export class FiniteColorPass extends ShaderPass{
 constructor(){
  super({uniforms:{tDiffuse:{value:null},texel:{value:new THREE.Vector2(1,1)}},
   vertexShader:'varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.0,1.0);}',
   fragmentShader:`uniform sampler2D tDiffuse; uniform vec2 texel; varying vec2 vUv;
${safeHDRGLSL}
void main(){
 vec3 color=texture2D(tDiffuse,vUv).rgb;
 if(!validHDR(color)){
  vec3 sum=vec3(0.0);float count=0.0;
  vec3 left=texture2D(tDiffuse,vUv-vec2(texel.x,0.0)).rgb;
  vec3 right=texture2D(tDiffuse,vUv+vec2(texel.x,0.0)).rgb;
  vec3 down=texture2D(tDiffuse,vUv-vec2(0.0,texel.y)).rgb;
  vec3 up=texture2D(tDiffuse,vUv+vec2(0.0,texel.y)).rgb;
  if(validHDR(left)){sum+=safeHDR(left);count+=1.0;}
  if(validHDR(right)){sum+=safeHDR(right);count+=1.0;}
  if(validHDR(down)){sum+=safeHDR(down);count+=1.0;}
  if(validHDR(up)){sum+=safeHDR(up);count+=1.0;}
  color=count>0.0?sum/count:vec3(0.0);
 }
 gl_FragColor=vec4(safeHDR(color),1.0);
}`});
  this.material.depthTest=false;this.material.depthWrite=false;this.material.toneMapped=false;this.material.blending=THREE.NoBlending;
 }
 override setSize(width:number,height:number){this.uniforms.texel.value.set(1/Math.max(1,width),1/Math.max(1,height));}
}
