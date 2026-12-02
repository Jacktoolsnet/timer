import * as THREE from 'three';
import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {safeHDRGLSL} from './finite-color-pass.ts';

/** Render near-eye bike geometry into its own transparent layer. In particular,
 * never clear/reuse the world's multisampled depth buffer between bloom and
 * output. The layer is premultiplied once by normal scene blending and copied
 * with ONE / ONE_MINUS_SRC_ALPHA so the glass is not darkened twice. */
export class BikeCockpitPass extends Pass{
 readonly target=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,samples:0,depthBuffer:true,stencilBuffer:false});
 private readonly oldClearColor=new THREE.Color();
 private readonly material=new THREE.ShaderMaterial({
  uniforms:{tDiffuse:{value:this.target.texture}},
  vertexShader:'varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.0,1.0);}',
  fragmentShader:`uniform sampler2D tDiffuse; varying vec2 vUv; ${safeHDRGLSL}
void main(){vec4 layer=texture2D(tDiffuse,vUv);gl_FragColor=vec4(safeHDR(layer.rgb),safeAlpha(layer.a));}`,
  transparent:true,premultipliedAlpha:true,depthTest:false,depthWrite:false,toneMapped:false,
 });
 private readonly quad=new FullScreenQuad(this.material);
 private readonly scene:THREE.Scene;
 private readonly camera:THREE.Camera;
 constructor(scene:THREE.Scene,camera:THREE.Camera){
  super();this.scene=scene;this.camera=camera;this.needsSwap=false;this.target.texture.name='bike-cockpit-layer';this.target.texture.generateMipmaps=false;
 }
 override setSize(width:number,height:number){this.target.setSize(width,height);}
 override render(renderer:THREE.WebGLRenderer,_writeBuffer:THREE.WebGLRenderTarget,readBuffer:THREE.WebGLRenderTarget){
  const previous=renderer.getRenderTarget(),autoClear=renderer.autoClear,alpha=renderer.getClearAlpha();
  renderer.getClearColor(this.oldClearColor);
  try{
   renderer.autoClear=false;
   // Bind first, clear only our own color/depth. World color/depth are untouched.
   renderer.setRenderTarget(this.target);renderer.setClearColor(0,0);renderer.clear();
   renderer.render(this.scene,this.camera);
   renderer.setRenderTarget(this.renderToScreen?null:readBuffer);this.quad.render(renderer);
  }finally{
   renderer.setClearColor(this.oldClearColor,alpha);renderer.autoClear=autoClear;renderer.setRenderTarget(previous);
  }
 }
 override dispose(){this.target.dispose();this.material.dispose();this.quad.dispose();}
}
