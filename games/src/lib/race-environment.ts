import {createBankedScenery} from './banked-scenery.ts';
import {weatherAt} from './race-director.ts';
import {biomeBlend,BIOME_STYLE} from './race-course.ts';
import {createBiomeScenery,insideTunnel} from './biome-scenery.ts';
import * as THREE from 'three';
import {createLandscape} from './race-landscape.ts';
const hash=(n:number)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
/** Shared sky assets: graded neon atmosphere, striped sun, ringed moon and stars. */
export function createRaceSky(scene:THREE.Scene,panoramic=false){
 const sky=new THREE.Mesh(new THREE.SphereGeometry(1450,32,20),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{horizon:{value:new THREE.Color('#241035')},zenith:{value:new THREE.Color('#020617')}},
  vertexShader:'varying vec3 direction; void main(){direction=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 direction;uniform vec3 horizon;uniform vec3 zenith;
  void main(){vec3 d=normalize(direction);float h=clamp(d.y*2.6,0.,1.);
   vec3 color=mix(horizon,zenith,pow(h,.55));
   float glow=exp(-pow(d.y/.11,2.))*max(0.,d.z)*.045;
   color+=vec3(.3,.13,.7)*glow;
   float cloud=sin(d.x*14.+sin(d.z*11.))*sin(d.z*19.+d.y*16.);
   color+=vec3(.02,.006,.036)*max(0.,cloud)*smoothstep(.03,.25,d.y);
   gl_FragColor=vec4(color,1.);}`,
 }));sky.renderOrder=-100;scene.add(sky);
 const sun=new THREE.Mesh(new THREE.CircleGeometry(76,96),new THREE.ShaderMaterial({side:THREE.DoubleSide,fog:false,depthWrite:false,depthTest:true,uniforms:{sunColor:{value:new THREE.Color('#ff249f')}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 vUv;uniform vec3 sunColor;void main(){if(vUv.y<.62 && fract(vUv.y*14.)<.18)discard;vec3 c=mix(sunColor*.4,sunColor*1.4,vUv.y);gl_FragColor=vec4(c,1.);}',
 }));sun.position.set(110,155,1050);sun.renderOrder=-90;scene.add(sun);
 const moon=new THREE.Mesh(new THREE.SphereGeometry(48,24,16),new THREE.MeshBasicMaterial({color:'#192247',fog:false}));moon.position.set(-300,240,1230);scene.add(moon);
 const orbit=new THREE.Mesh(new THREE.TorusGeometry(77,.55,4,96),new THREE.MeshBasicMaterial({color:'#3d8297',transparent:true,opacity:.6,fog:false}));orbit.position.copy(moon.position);orbit.rotation.set(.75,.3,-.3);scene.add(orbit);
 const starCount=panoramic?1800:650,stars=new Float32Array(starCount*3);
 for(let i=0;i<starCount;i++){
  if(panoramic){const angle=hash(i+500)*Math.PI*2,radius=900+hash(i+2500)*400;stars[i*3]=Math.sin(angle)*radius;stars[i*3+2]=Math.cos(angle)*radius;}
  else{stars[i*3]=(hash(i+500)-.5)*2200;stars[i*3+2]=100+hash(i+2500)*1200;}
  stars[i*3+1]=110+hash(i+1500)*650;
 }
 const starGeometry=new THREE.BufferGeometry();starGeometry.setAttribute('position',new THREE.BufferAttribute(stars,3));const starField=new THREE.Points(starGeometry,new THREE.PointsMaterial({color:'#a6bde6',size:1.25,sizeAttenuation:true,fog:false}));scene.add(starField);
 sky.name='neon-atmosphere';sun.name='striped-neon-sun';moon.name='neon-moon';orbit.name='moon-orbit';
 starField.name='neon-stars';
 return {sky,sun,follow(x:number,y:number,z:number){
  sky.position.set(x,y,z);sun.position.set(x+110,y+155,z+1050);sun.lookAt(x,y,z);
  moon.position.set(x-300,y+240,z+1230);orbit.position.copy(moon.position);starField.position.set(x,y,z);
 }};
}

/** Procedural sky and bounded roadside geometry; no external models or textures. */
export function createEnvironment(scene:THREE.Scene){
 const {sky,sun}=createRaceSky(scene);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(2400,2400),new THREE.MeshBasicMaterial({color:'#101328'}));floor.rotation.x=-Math.PI/2;floor.position.y=-100;scene.add(floor);
 const landscape=createLandscape(scene);
 const scenery=createBiomeScenery(scene);
 const banked=createBankedScenery(scene);
 const horizon=new THREE.Color(),zenith=new THREE.Color(),sunColor=new THREE.Color(),fog=new THREE.Color();
 function update(distance:number,seed=8417,elapsed=0){
  landscape.update(distance,seed);scenery.update(distance,seed,elapsed);banked.update(distance,seed,elapsed);
  for(const c of [horizon,zenith,sunColor,fog])c.setRGB(0,0,0);
  for(const part of biomeBlend(distance,seed)){
   const style=BIOME_STYLE[part.biome];
   horizon.add(new THREE.Color(style.horizon).multiplyScalar(part.weight));
   zenith.add(new THREE.Color(style.zenith).multiplyScalar(part.weight));
   sunColor.add(new THREE.Color(style.sun).multiplyScalar(part.weight));
   fog.add(new THREE.Color(style.fog).multiplyScalar(part.weight));
  }
  sky.material.uniforms.horizon.value.copy(horizon);sky.material.uniforms.zenith.value.copy(zenith);sun.material.uniforms.sunColor.value.copy(sunColor);
  if(scene.fog){scene.fog.color.copy(fog);if(scene.fog instanceof THREE.FogExp2)scene.fog.density=insideTunnel(distance,seed)?.002:.0011+weatherAt(distance,seed).mist;}
 }
 return {update};
}
export function asphaltTexture(){
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;const ctx=canvas.getContext('2d');
 if(ctx){const image=ctx.createImageData(256,256);for(let i=0;i<256*256;i++){const n=hash(i)*13;image.data[i*4]=22+n;image.data[i*4+1]=29+n;image.data[i*4+2]=48+n;image.data[i*4+3]=255;}ctx.putImageData(image,0,0);ctx.strokeStyle='#53627b35';ctx.lineWidth=1;for(let i=0;i<8;i++){ctx.beginPath();ctx.moveTo(i*37,0);ctx.lineTo(i*37-10,256);ctx.stroke();}}
 const texture=new THREE.CanvasTexture(canvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.colorSpace=THREE.SRGBColorSpace;return texture;
}
