import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {PAD_COLORS,roadPadsBetween,type PadKind,type RoadPad} from './boost-layout.ts';
import {roadBank} from './race-course.ts';
import {renderedRoadSurface} from './endless-road-surface.ts';
import type {Race} from './race-engine.ts';
export const BONUS_GANTRY_COUNT=6,BONUS_SIGN_HEIGHT=5,BONUS_SIGN_WIDTH=4.2,BONUS_SIGN_TALL=2.65;
/** Code-native symbols: no texture downloads, canvas fonts or language-dependent labels. */
export function bonusSymbol(kind:PadKind){
 const points:number[]=[];
 const vertex=(x:number,y:number)=>points.push(x,y,0);
 function stroke(x:number,y:number,u:number,v:number,width=.14){
  const length=Math.hypot(u-x,v-y),nx=-(v-y)/length*width/2,ny=(u-x)/length*width/2;
  vertex(x+nx,y+ny);vertex(u+nx,v+ny);vertex(x-nx,y-ny);vertex(x-nx,y-ny);vertex(u+nx,v+ny);vertex(u-nx,v-ny);
 }
 function arc(x:number,y:number,r:number,from=0,to=Math.PI*2){for(let i=0;i<32;i++){const a=from+(to-from)*i/32,b=from+(to-from)*(i+1)/32;stroke(x+Math.cos(a)*r,y+Math.sin(a)*r,x+Math.cos(b)*r,y+Math.sin(b)*r,.13);}}
 if(kind==='boost')for(const y of [-.6,0,.6]){stroke(-.65,y-.18,0,y+.2,.19);stroke(0,y+.2,.65,y-.18,.19);}
 else if(kind==='time'){
  arc(-.12,-.02,.8);stroke(-.12,-.02,-.12,.52);stroke(-.12,-.02,.3,-.24);
  stroke(.77,.74,1.15,.74,.12);stroke(.96,.55,.96,.93,.12);
 }else{
  arc(-.45,.49,.43,Math.PI*.2,Math.PI*1.8);stroke(-.22,.18,.61,-.72,.23);arc(.61,-.72,.23);
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));geometry.computeVertexNormals();return geometry;
}
function mergedBoxes(parts:number[][]){
 const geometries=parts.map(([x,y,z,w,h,d])=>new THREE.BoxGeometry(w,h,d).translate(x,y,z));
 const result=mergeGeometries(geometries)!;geometries.forEach(g=>g.dispose());return result;
}
/** Fixed recycled bridges. Supports remain beyond the rails; all three lanes
 * stay unobstructed. A pair shares one bridge, with no sign above the empty lane. */
export function createBonusGantries(scene:THREE.Scene){
 const group=new THREE.Group();group.name='bonus-gantries';scene.add(group);
 const metal=new THREE.MeshStandardMaterial({color:'#344b63',metalness:.7,roughness:.36});
 const trim=new THREE.MeshBasicMaterial({color:'#729ea9'});
 const parts:number[][]=[],strips:number[][]=[];
 for(const side of [-1,1]){
  parts.push([side*11.4,3.35,0,.4,7.1,.85],[side*11.4,-.14,0,1.05,.28,1.4]);
  strips.push([side*11.4,3.6,-.46,.08,6.35,.04]);
 }
 for(const z of [-.6,.6]){
  parts.push([0,6.9,z,23.2,.25,.3]);strips.push([0,6.76,z-.17,22.9,.045,.04]);
 }
 for(let x=-10;x<=10;x+=2)parts.push([x,6.9,0,.13,.22,1.2]);
 const frameGeometry=mergedBoxes(parts),trimGeometry=mergedBoxes(strips);
 const hangerGeometry=mergedBoxes([[-1.42,1.61,0,.065,.58,.12],[1.42,1.61,0,.065,.58,.12]]);
 const glassGeometry=new THREE.PlaneGeometry(BONUS_SIGN_WIDTH,BONUS_SIGN_TALL);
 const symbols={boost:bonusSymbol('boost'),time:bonusSymbol('time'),repair:bonusSymbol('repair')};
 const symbolMaterials=Object.fromEntries((['boost','time','repair'] as const).map(kind=>[kind,new THREE.MeshBasicMaterial({color:new THREE.Color(PAD_COLORS[kind]).multiplyScalar(1.6),transparent:true,opacity:1,depthWrite:false,side:THREE.DoubleSide})])) as Record<PadKind,THREE.MeshBasicMaterial>;
 const dimSymbols=Object.fromEntries((['boost','time','repair'] as const).map(kind=>{const material=symbolMaterials[kind].clone();material.color.multiplyScalar(.23);return [kind,material];})) as Record<PadKind,THREE.MeshBasicMaterial>;
 const makeGlass=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:true,
  uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),tint:{value:new THREE.Color()},strength:{value:1}},
  vertexShader:`varying vec2 vUv;
   #include <fog_pars_vertex>
   void main(){vUv=uv;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`varying vec2 vUv;uniform vec3 tint;uniform float strength;
   #include <fog_pars_fragment>
   void main(){
    vec2 p=abs(vUv-.5)-vec2(.435);float distance=length(max(p,0.))+min(max(p.x,p.y),0.)-.065;
    if(distance>0.)discard;
    float rim=1.-smoothstep(.004,.012,-distance);
    float sheen=1.-smoothstep(.0,.11,abs(vUv.x*.7+vUv.y-.95));
    float inner=1.-smoothstep(.002,.006,abs(distance+.024));
    vec3 glass=vec3(.025,.07,.12)+tint*.045+vec3(.16,.21,.25)*sheen;
    gl_FragColor=vec4(glass+tint*(rim*1.8+inner*.23)*strength,clamp(.27+vUv.y*.08+sheen*.12+rim*.58,0.,.95));
    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
 });
 const bridges=Array.from({length:BONUS_GANTRY_COUNT},()=>{
  const bridge=new THREE.Group();bridge.name='bonus-bridge';bridge.visible=false;group.add(bridge);
  const frame=new THREE.Mesh(frameGeometry,metal),edge=new THREE.Mesh(trimGeometry,trim);frame.name='bonus-bridge-frame';edge.name='bonus-bridge-trim';bridge.add(frame,edge);
  const signs=Array.from({length:2},()=>{
   const sign=new THREE.Group();sign.name='bonus-glass-sign';bridge.add(sign);
   const glass=makeGlass(),pane=new THREE.Mesh(glassGeometry,glass);pane.name='bonus-glass-pane';pane.renderOrder=1;pane.position.z=-.12;
   const icon=new THREE.Mesh(symbols.boost,symbolMaterials.boost);icon.name='bonus-sign-symbol';icon.rotation.y=Math.PI;icon.position.z=-.14;icon.renderOrder=2;
   sign.add(new THREE.Mesh(hangerGeometry,metal),pane,icon);return {sign,glass,icon};
  });
  return {bridge,signs};
 });
 function update(race:Pick<Race,'distance'|'courseSeed'|'padLast'>,visible:readonly RoadPad[]=roadPadsBetween(race.courseSeed,race.distance-240,race.distance+1150)){
  const cells=new Map<number,RoadPad[]>();for(const pad of visible){const values=cells.get(pad.id);if(values)values.push(pad);else cells.set(pad.id,[pad]);}
  const choices=[...cells.values()];
  bridges.forEach(({bridge,signs},i)=>{
   const pads=choices[i];bridge.visible=!!pads;if(!pads)return;
   const s=pads[0].distance,p=renderedRoadSurface(s,0,0,race.courseSeed),consumed=pads[0].id<=race.padLast;
   bridge.position.set(p.x,p.y,s-race.distance);bridge.rotation.set(0,0,roadBank(s,race.courseSeed));bridge.userData.padId=pads[0].id;
   signs.forEach(({sign,glass,icon},slot)=>{
    const pad=pads[slot];sign.visible=!!pad;if(!pad)return;
    sign.position.set(-pad.offset,BONUS_SIGN_HEIGHT,0);sign.userData.pad={...pad};sign.userData.consumed=consumed;
    glass.uniforms.tint.value.set(PAD_COLORS[pad.kind]);glass.uniforms.strength.value=consumed?.28:1;
    icon.geometry=symbols[pad.kind];icon.material=(consumed?dimSymbols:symbolMaterials)[pad.kind];
   });
  });
 }
 return {group,update};
}
