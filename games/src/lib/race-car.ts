import {createMirrorWarnings} from './mirror-warning.ts';
import {speedLabel} from './player-drive.ts';
import {trafficBrakeBrightness,type TrafficBrake} from './traffic-brakes.ts';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createWheelRig,updateWheelRig} from './wheel-rig.ts';
import {MAX_SPEED,steeringGain} from './race-engine.ts';
import {signedGReading,centeredGColor,LATERAL_G_MAX,G_METER_SEGMENTS,type GForces} from './race-g-forces.ts';

/** Code-native models shared by the driver's cockpit and the AI's open-wheel cars. */
export function createCarWorkshop(){
 const paint=new THREE.MeshStandardMaterial({color:'#8a97b8',metalness:.4,roughness:.32});
 const carbon=new THREE.MeshStandardMaterial({color:'#101725',metalness:.25,roughness:.55});
 const rubber=new THREE.MeshStandardMaterial({color:'#111522',roughness:.62});
 const sidewall=new THREE.MeshStandardMaterial({color:'#0c1020',roughness:.72});
 const alloy=new THREE.MeshStandardMaterial({color:'#667890',metalness:.6,roughness:.35});
 const magenta=new THREE.MeshBasicMaterial({color:'#e9139b'});
 const cyan=new THREE.MeshBasicMaterial({color:'#09cce4'});
 const rearBeacon=new THREE.MeshBasicMaterial({color:new THREE.Color('#ff5138').multiplyScalar(2.8)});rearBeacon.name='opponent-rear-beacon';
 const mirror=new THREE.MeshBasicMaterial({color:'#546b92'});
 const cube=new THREE.BoxGeometry(1,1,1),sphere=new THREE.SphereGeometry(1,20,14);
 const geometryCache=new Map<string,THREE.BufferGeometry>();
 function cached(key:string,make:()=>THREE.BufferGeometry){let g=geometryCache.get(key);if(!g){g=make();geometryCache.set(key,g);}return g;}
 function box(parent:THREE.Object3D,size:number[],position:number[],material:THREE.Material){const m=new THREE.Mesh(cube,material);m.scale.set(...size as [number,number,number]);m.position.set(...position as [number,number,number]);parent.add(m);return m;}
 function ellipsoid(parent:THREE.Object3D,size:number[],position:number[],material:THREE.Material){const m=new THREE.Mesh(sphere,material);m.scale.set(...size as [number,number,number]);m.position.set(...position as [number,number,number]);parent.add(m);return m;}
 function tube(parent:THREE.Object3D,points:number[][],radius:number,material:THREE.Material){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p as [number,number,number])));
  const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(8,points.length*6),radius,8,false),material);parent.add(mesh);return mesh;
 }
 function rod(parent:THREE.Object3D,a:number[],b:number[],radius:number,material:THREE.Material){
  const start=new THREE.Vector3(...a as [number,number,number]),end=new THREE.Vector3(...b as [number,number,number]);
  const m=new THREE.Mesh(cached(`rod-${radius}`,()=>new THREE.CylinderGeometry(radius,radius,1,8)),material);
  m.position.copy(start).add(end).multiplyScalar(.5);m.scale.y=start.distanceTo(end);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),end.sub(start).normalize());parent.add(m);return m;
 }
 function wedge(parent:THREE.Object3D,front:number,back:number,h:number,d:number,position:number[],material:THREE.Material){
  const g=cached(`wedge-${front}-${back}-${h}-${d}`,()=>{
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-front/2,-h/2,-d/2,-front/2,h/2,-d/2,front/2,h/2,-d/2,front/2,-h/2,-d/2,-back/2,-h/2,d/2,-back/2,h/2,d/2,back/2,h/2,d/2,back/2,-h/2,d/2],3));
   g.setIndex([0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]);g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(16),2));g.computeVertexNormals();return g;
  });const mesh=new THREE.Mesh(g,material);mesh.position.set(...position as [number,number,number]);parent.add(mesh);return mesh;
 }
 // Soft reflected light on a slick tyre, not a spinning stripe or tread marker.
 const shinePixels=new Uint8Array(64*32*4);
 for(let y=0;y<32;y++)for(let x=0;x<64;x++){
  const i=(y*64+x)*4,fade=Math.exp(-(((x/63-.5)/.36)**2+((y/31-.5)/.27)**2));
  shinePixels.set([109,137,194,Math.round(fade*130)],i);
 }
 const shineTexture=new THREE.DataTexture(shinePixels,64,32);shineTexture.colorSpace=THREE.SRGBColorSpace;shineTexture.needsUpdate=true;
 // Shared soft pool of light; no additional real-time lights per opponent.
 const glowPixels=new Uint8Array(64*128*4);
 for(let y=0;y<128;y++)for(let x=0;x<64;x++){
  const radius=((x/63-.5)/.45)**2+((y/127-.5)/.43)**2;
  const alpha=Math.max(0,Math.exp(-radius*2.3)-.025);
  glowPixels.set([255,255,255,Math.round(alpha*220)],(y*64+x)*4);
 }
 const underglowTexture=new THREE.DataTexture(glowPixels,64,128);underglowTexture.colorSpace=THREE.SRGBColorSpace;underglowTexture.needsUpdate=true;
 function tire(parent:THREE.Object3D,x:number,y:number,z:number,r:number,w:number,accent:THREE.Material){
  const rig=createWheelRig(r);rig.steering.name='steerable-slick';rig.steering.position.set(x,y,z);parent.add(rig.steering);
  const body=new THREE.Mesh(cached(`slick-${r}-${w}`,()=>{
   const profile=[new THREE.Vector2(r*.64,-w*.5),new THREE.Vector2(r*.9,-w*.48),new THREE.Vector2(r*.99,-w*.32),new THREE.Vector2(r,0),new THREE.Vector2(r*.99,w*.32),new THREE.Vector2(r*.9,w*.48),new THREE.Vector2(r*.64,w*.5)];
   return new THREE.LatheGeometry(profile,48);
  }),rubber);body.rotation.z=Math.PI/2;rig.rolling.add(body);
  for(const side of [-1,1]){
   const face=new THREE.Mesh(cached(`sidewall-${r}`,()=>new THREE.CircleGeometry(r*.9,48)),sidewall);face.rotation.y=side*Math.PI/2;face.position.x=side*w*.49;rig.rolling.add(face);
   const ring=new THREE.Mesh(cached(`rim-${r}`,()=>new THREE.TorusGeometry(r*.73,r*.025,8,48)),accent);ring.rotation.y=Math.PI/2;ring.position.x=side*w*.505;rig.rolling.add(ring);
   const hub=new THREE.Mesh(cached(`hub-${r}`,()=>new THREE.CircleGeometry(r*.46,24)),alloy);hub.rotation.y=side*Math.PI/2;hub.position.x=side*w*.51;rig.rolling.add(hub);
  }
  for(const side of [-1,1]){
   const groove=new THREE.Mesh(cached(`groove-${r}`,()=>new THREE.TorusGeometry(r*.998,.003,4,48)),sidewall);groove.rotation.y=Math.PI/2;groove.position.x=side*w*.22;rig.rolling.add(groove);
  }
  const highlightMaterial=new THREE.MeshBasicMaterial({map:shineTexture,transparent:true,opacity:.23,depthWrite:false,side:THREE.DoubleSide});
  const highlight=new THREE.Mesh(cached(`shine-${r}-${w}`,()=>{
   const points:number[]=[],uv:number[]=[];
   for(let i=0;i<16;i++){
    const a=-.85+i/16*1.7,b=-.85+(i+1)/16*1.7,rr=r+.003;
    for(const [ax,angle,u,v] of [[-w*.36,a,0,i/16],[-w*.36,b,0,(i+1)/16],[w*.36,a,1,i/16],[w*.36,a,1,i/16],[-w*.36,b,0,(i+1)/16],[w*.36,b,1,(i+1)/16]]){points.push(ax,Math.cos(angle)*rr,Math.sin(angle)*rr);uv.push(u,v);}
   }
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return g;
  }),highlightMaterial);highlight.name='slick-light-reflection';rig.rolling.add(highlight);
  return {rig,highlightMaterial};
 }
 function makeScreen(parent:THREE.Object3D){
  const canvas=typeof document==='undefined'?null:document.createElement('canvas');if(canvas){canvas.width=512;canvas.height=300;}
  const ctx=canvas?.getContext('2d'),texture=canvas?new THREE.CanvasTexture(canvas):null;
  if(texture)texture.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshBasicMaterial({color:'#ffffff',map:texture,toneMapped:false});
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(.37,.217),material);screen.position.set(0,.035,.087);screen.name='steering-speed-display';parent.add(screen);
  let previous=-1,previousLateral=NaN,previousLongitudinal=NaN,previousReverse=false;
  return (speed:number,lateral:number,longitudinal:number,reverse=false)=>{
   const kmh=Math.round(speed*3.6);if(!ctx||!texture||(kmh===previous&&lateral===previousLateral&&longitudinal===previousLongitudinal&&reverse===previousReverse))return;previous=kmh;previousLateral=lateral;previousLongitudinal=longitudinal;previousReverse=reverse;
   ctx.fillStyle='#04111d';ctx.fillRect(0,0,512,300);ctx.strokeStyle='#13d8ed';ctx.lineWidth=5;
   ctx.beginPath();ctx.moveTo(28,10);ctx.lineTo(484,10);ctx.lineTo(502,28);ctx.lineTo(502,272);ctx.lineTo(484,290);ctx.lineTo(28,290);ctx.lineTo(10,272);ctx.lineTo(10,28);ctx.closePath();ctx.stroke();
   ctx.textAlign='center';ctx.fillStyle='#d9f5ff';ctx.font='bold 25px monospace';ctx.fillText('↔ '+lateral.toFixed(1)+' G',140,42);ctx.fillText('↕ '+longitudinal.toFixed(1)+' G',375,42);
   ctx.textAlign='center';ctx.fillStyle='#28eeff';ctx.font='italic bold 145px monospace';ctx.fillText(reverse?speedLabel(speed,true):String(kmh).padStart(3,'0'),256,177);
   ctx.fillStyle='#8cb7c9';ctx.font='18px monospace';ctx.fillText('KM/H',256,211);
   for(let i=0;i<16;i++){ctx.fillStyle=i<Math.round(speed/MAX_SPEED*16)?(i<11?'#0fe1ed':'#f525ba'):'#193044';ctx.fillRect(45+i*27,244,20,22);}
   texture.needsUpdate=true;
  };
 }
 const weave=new Uint8Array(64*64*4);
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){const shade=170+((x+y)%4===0?45:0)+(x%4===0?18:0);weave.set([shade,shade,shade,255],(y*64+x)*4);}
 const cloth=new THREE.DataTexture(weave,64,64);cloth.wrapS=cloth.wrapT=THREE.RepeatWrapping;cloth.repeat.set(3,3);cloth.colorSpace=THREE.SRGBColorSpace;cloth.needsUpdate=true;
 const gloveFabric=new THREE.MeshStandardMaterial({color:'#323950',map:cloth,roughness:.96});
 function glove(parent:THREE.Object3D,side:number){
  const fabric=gloveFabric;
  const pads=new THREE.MeshStandardMaterial({color:'#30364d',roughness:.86});
  const g=new THREE.Group();g.name=side<0?'left-racing-glove':'right-racing-glove';g.position.set(side*.365,.005,.16);g.rotation.z=-side*.22;parent.add(g);
  ellipsoid(g,[.085,.115,.065],[0,-.025,0],fabric);
  const arm=ellipsoid(g,[.085,.23,.072],[side*.09,-.235,.025],fabric);arm.rotation.z=side*.35;
  for(let finger=0;finger<4;finger++){
   const y=.065-finger*.037;
   const knuckle=ellipsoid(g,[.052,.022,.038],[-side*.028,y,.025],pads);knuckle.rotation.z=-side*.25;
   ellipsoid(g,[.025,.025,.039],[-side*.064,y-.012,-.005],fabric);
  }
  const thumb=ellipsoid(g,[.039,.065,.047],[-side*.073,-.045,.017],fabric);thumb.rotation.z=-side*.55;
  tube(g,[[side*.04,-.09,.06],[0,-.065,.069],[-side*.045,-.095,.065]],.008,magenta);
  tube(g,[[side*.025,-.15,.082],[side*.1,-.19,.087],[side*.14,-.32,.079]],.009,magenta);
  for(let seam=0;seam<3;seam++)tube(g,[[side*(.01+seam*.018),-.12,.064],[side*(.05+seam*.018),-.25,.087]],.002,pads);
 }
 /** Shared multi-element front wing. Local +Z is the nose direction. Build at
  * the origin before batching so cockpit/world transforms are applied once.
  */
 function frontWing(accent:THREE.Material,body:THREE.Material){
  const wing=new THREE.Group();wing.name='formula-front-wing';
  const surfaces=new THREE.Group();surfaces.scale.x=1.14;wing.add(surfaces);
  const mainplane=cached('front-wing-mainplane',()=>{
   const shape=new THREE.Shape();
   shape.moveTo(-1.17,-.28);shape.lineTo(-1.17,.15);
   shape.quadraticCurveTo(-.92,.3,-.56,.23);shape.lineTo(-.22,.14);
   shape.quadraticCurveTo(0,.1,.22,.14);shape.lineTo(.56,.23);
   shape.quadraticCurveTo(.92,.3,1.17,.15);shape.lineTo(1.17,-.28);
   shape.lineTo(.42,-.19);shape.lineTo(-.42,-.19);shape.closePath();
   const geometry=new THREE.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:true,bevelSize:.012,bevelThickness:.008,bevelSegments:1,steps:1,curveSegments:8});
   geometry.rotateX(Math.PI/2);return geometry;
  });
  const base=new THREE.Mesh(mainplane,carbon);base.position.y=.055;surfaces.add(base);
  // Closely stacked low flaps, not a tall rear-wing arrangement.
  for(const side of [-1,1]){
   for(let layer=0;layer<2;layer++){
    const flap=wedge(surfaces,.9,.99,.035,.16,[side*.69,.085+layer*.045,-.07-layer*.14],layer?body:carbon);
    flap.rotation.z=side*.035;flap.rotation.x=-.11;
    tube(surfaces,[[side*.23,.11+layer*.045,-.13-layer*.14],[side*.72,.12+layer*.045,-.14-layer*.14],[side*1.16,.13+layer*.045,-.19-layer*.14]],.012,accent);
   }
   // Short endplates stay below the wheel axles; mounts hang from the nose.
   wedge(surfaces,.045,.045,.2,.58,[side*1.17,.12,-.015],body);
   tube(surfaces,[[side*1.17,.04,.28],[side*1.17,.22,.24],[side*1.17,.22,-.28]],.016,accent);
   box(surfaces,[.2,.025,.3],[side*1.08,.075,.02],carbon);
   // Keep the supports under the nose when widening only the aerodynamic surfaces.
   box(wing,[.045,.38,.12],[side*.145,.24,-.22],carbon);
  }
  tube(surfaces,[[-1.15,.072,.16],[-.82,.072,.25],[-.55,.072,.23],[-.2,.072,.14],[0,.072,.12],[.2,.072,.14],[.55,.072,.23],[.82,.072,.25],[1.15,.072,.16]],.014,accent);
  batchStaticModel(wing);
  return wing;
 }
 function aeroNose(parent:THREE.Group){
  // z, half width, top, underside: a rounded tip drops down to the low wing.
  const sections=[[-4.08,.1,-.92,-1.065],[-3.86,.145,-.8,-1.015],[-3.35,.205,-.61,-.88],[-2.75,.285,-.48,-.74],[-2.025,.39,-.43,-.68]];
  const geometry=cached('aero-nose',()=>{
   const vertices:number[]=[],indices:number[]=[],sides=20;
   for(const [z,width,top,bottom] of sections)for(let j=0;j<sides;j++){
    const angle=j/sides*Math.PI*2;
    vertices.push(Math.cos(angle)*width,(top+bottom)/2+Math.sin(angle)*(top-bottom)/2,z);
   }
   for(let row=0;row<sections.length-1;row++)for(let j=0;j<sides;j++){
    const a=row*sides+j,b=row*sides+(j+1)%sides,c=a+sides,d=b+sides;
    indices.push(a,b,c,b,d,c);
   }
   for(let j=1;j<sides-1;j++){indices.push(0,j+1,j);const end=(sections.length-1)*sides;indices.push(end,end+j,end+j+1);}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();return g;
  });
  const mesh=new THREE.Mesh(geometry,paint);mesh.name='formula-aero-nose';parent.add(mesh);
  for(const side of [-1,1])tube(parent,sections.map(([z,width,top,bottom])=>[side*width*.8,(top+bottom)/2+(top-bottom)*.31,z]),.012,magenta);
 }
 function safetyCell(){
  const cell=new THREE.Group();cell.name='formula-safety-cell';
  const interior=carbon.clone();interior.side=THREE.DoubleSide;interior.name='cockpit-carbon-interior';
  const geometry=cached('cockpit-monocoque',()=>{
   // Open at the top, closed underneath, at the footwell and behind the driver.
   const rings=[[-2.05,.12,-.54,-1.15],[-1.95,.31,-.55,-1.17],[-1.55,.52,-.61,-1.2],[-1.05,.72,-.83,-1.25],[-.35,1.14,-1.08,-1.35]];
   const vertices:number[]=[],indices:number[]=[];
   for(const [z,width,top,bottom] of rings)vertices.push(-width,top,z,-width*.62,bottom,z,width*.62,bottom,z,width,top,z);
   for(let row=0;row<rings.length-1;row++)for(let j=0;j<3;j++){
    const a=row*4+j,b=a+1,c=a+4,d=b+4;indices.push(a,c,b,b,c,d);
   }
   indices.push(0,1,2,0,2,3);const last=(rings.length-1)*4;indices.push(last,last+2,last+1,last,last+3,last+2);
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(vertices.length/3*2),2));g.computeVertexNormals();return g;
  });
  cell.add(new THREE.Mesh(geometry,interior));
  wedge(cell,.48,.72,.15,.3,[0,-.69,-1.65],interior);
  rod(cell,[0,-.58,-1.07],[0,-.76,-1.76],.035,alloy);
  for(const side of [-1,1]){
   tube(cell,[[side*.23,-.6,-1.91],[side*.45,-.68,-1.52],[side*.66,-.9,-.98]],.027,interior);
   box(cell,[.08,.1,.04],[side*.3,-.75,-1.48],alloy);
  }
  batchStaticModel(cell);return cell;
 }
 function cockpit(){
  const group=new THREE.Group();group.name='formula-cockpit';
  const mirrors:THREE.Mesh[]=[];
  const wheels=[tire(group,-1,-.75,-1.95,.55,.44,magenta),tire(group,1,-.75,-1.95,.55,.44,magenta)];
  // Tapered, descending nose and a closed monocoque behind the steering wheel.
  aeroNose(group);group.add(safetyCell());
  wedge(group,.6,.98,.09,1.2,[0,-.87,-1.35],carbon);
  rod(group,[0,-.49,-2.9],[0,-.23,-2.94],.009,carbon);
  // Rigid chassis part, just above the slicks' ground plane (-1.3), below the nose.
  const wing=frontWing(magenta,paint);wing.position.set(0,-1.12,-4.15);wing.rotation.y=Math.PI;group.add(wing);
  for(const side of [-1,1]){
   const surround=[[side*1.12,-1.02,-.82],[side*.78,-.79,-1.05],[side*.57,-.58,-1.55],[side*.32,-.54,-1.95],[0,-.54,-2.05]];
   tube(group,surround,.092,paint);
   tube(group,surround.map(p=>[p[0],p[1]+.065,p[2]+.073]),.012,magenta);
   tube(group,surround.map(p=>[p[0]*.96,p[1]-.055,p[2]+.03]),.045,carbon);
   wedge(group,.12,.38,.24,1.2,[side*.72,-.97,-1.18],paint);
   for(const z of [-1.75,-2.16]){
    rod(group,[side*.25,-.64,-1.45],[side*1.06,-.75,z],.022,carbon);
    rod(group,[side*.26,-.81,-1.35],[side*1.06,-.8,z],.018,alloy);
   }
   rod(group,[side*.72,-.73,-.94],[side*.96,-.54,-1.13],.022,carbon);
   const mirrorShell=box(group,[.29,.14,.065],[side*.99,-.55,-1.1],carbon);mirrorShell.rotation.z=side*.06;
   const glass=new THREE.Mesh(new THREE.PlaneGeometry(.25,.105),mirror);glass.position.set(side*.99,-.55,-1.055);glass.rotation.z=side*.06;glass.name=side<0?'left-mirror-glass':'right-mirror-glass';
   // A real mirror reverses left/right, not top/bottom.
   const uv=glass.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));uv.needsUpdate=true;group.add(glass);mirrors.push(glass);
   box(group,[.28,.014,.07],[side*.99,-.475,-1.1],magenta);
  }
  const mirrorWarnings=createMirrorWarnings(mirrors);
  const steering=new THREE.Group();steering.name='formula-steering-wheel';steering.position.set(0,-.58,-1.05);steering.scale.setScalar(.84);group.add(steering);
  const shape=new THREE.Shape();shape.moveTo(-.28,.23);shape.lineTo(.28,.23);shape.quadraticCurveTo(.39,.21,.39,.1);shape.lineTo(.35,-.19);shape.quadraticCurveTo(.31,-.24,.25,-.24);shape.lineTo(-.25,-.24);shape.quadraticCurveTo(-.31,-.24,-.35,-.19);shape.lineTo(-.39,.1);shape.quadraticCurveTo(-.39,.21,-.28,.23);
  const wheel=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.065,bevelEnabled:true,bevelSize:.015,bevelThickness:.014,bevelSegments:2,steps:1,curveSegments:8}),carbon);steering.add(wheel);
  for(const side of [-1,1]){
   tube(steering,[[side*.29,.19,.035],[side*.405,.13,.035],[side*.39,-.16,.035],[side*.27,-.225,.035]],.038,carbon);
   for(let i=0;i<3;i++){
    const button=new THREE.Mesh(cached('steering-button',()=>new THREE.CylinderGeometry(.024,.024,.012,20)),i===1?alloy:(side<0?magenta:cyan));button.rotation.x=Math.PI/2;button.position.set(side*.265,.14-i*.13,.089);steering.add(button);
    const bezel=new THREE.Mesh(cached('button-bezel',()=>new THREE.TorusGeometry(.029,.004,6,20)),alloy);bezel.position.copy(button.position);bezel.position.z+=.008;steering.add(bezel);
   }
   glove(steering,side);
  }
  const gMeter=new THREE.Group();gMeter.name='cockpit-g-meter';steering.add(gMeter);
  const makeGBar=(vertical:boolean)=>Array.from({length:G_METER_SEGMENTS},(_,i)=>{
   const material=new THREE.MeshBasicMaterial({color:centeredGColor(i,0),toneMapped:false});
   const led=box(gMeter,vertical?[.012,.014,.009]:[.02,.012,.009],vertical?[.217,.035+(i-4)*.021,.099]:[(i-4)*.026,.197,.091],material);
   led.name=(vertical?'cockpit-longitudinal-g-led-':'cockpit-g-led-')+i;return material;
  });
  const gLeds=makeGBar(false),longitudinalLeds=makeGBar(true);
  let lastLateral=NaN,lastLongitudinal=NaN;
  const screen=makeScreen(steering);
  return {group,steering,mirrors,updateBlindSpots:mirrorWarnings.update,update(speed:number,distance:number,steer:number,animate:boolean,forces?:GForces,reverse=false){
   const gain=steeringGain(speed);
   const lateral=signedGReading(forces?.lateral??0),longitudinal=signedGReading(forces?.longitudinal??0);
   if(lastLateral!==lateral){gLeds.forEach((led,i)=>led.color.set(centeredGColor(i,lateral,LATERAL_G_MAX)));lastLateral=lateral;}
   if(lastLongitudinal!==longitudinal){longitudinalLeds.forEach((led,i)=>led.color.set(centeredGColor(i,longitudinal)));lastLongitudinal=longitudinal;}
   steering.rotation.z=-steer*.24*Math.sqrt(gain);screen(speed,lateral,longitudinal,reverse);
   for(let i=0;i<wheels.length;i++){
    updateWheelRig(wheels[i].rig,distance,-steer*.14*gain);
    wheels[i].highlightMaterial.opacity=.21+(animate?Math.min(1,speed/12)*(.035+.035*Math.sin(distance*.28+i*.9)):0);
   }
  }};
 }
 // Opponents are rigid models. Merge their static pieces by material to keep
 // the richer wings, suspension and rear-light cells inexpensive to render.
 function batchStaticModel(group:THREE.Group){
  group.updateMatrixWorld(true);const buckets=new Map<THREE.Material,THREE.Mesh[]>();
  group.traverse(object=>{if(object instanceof THREE.Mesh&&!Array.isArray(object.material)){const meshes=buckets.get(object.material)??[];meshes.push(object);buckets.set(object.material,meshes);}});
  for(const [material,meshes] of buckets){
   if(meshes.length<2)continue;
   const pieces=meshes.map(mesh=>{const geometry=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();return geometry.applyMatrix4(mesh.matrixWorld);});
   const geometry=mergeGeometries(pieces);pieces.forEach(piece=>piece.dispose());
   if(!geometry)throw new Error('Cannot batch formula car geometry');
   for(const mesh of meshes)mesh.removeFromParent();
   const combined=new THREE.Mesh(geometry,material);combined.name=material.name;group.add(combined);
  }
 }
 const brakeLights=new WeakMap<THREE.Group,THREE.MeshBasicMaterial>();
 function traffic(index:number){
  const group=new THREE.Group();group.name='formula-opponent';
  const tint=new THREE.Color(['#ff38b9','#24ecff','#ff9e32'][index%3]);
  const accent=new THREE.MeshBasicMaterial({color:tint.clone().multiplyScalar(2.2)});accent.name='opponent-light-contours';
  const bodyColor=new THREE.Color(['#a863ad','#467c9a','#aa7047'][index%3]);
  const body=new THREE.MeshStandardMaterial({color:bodyColor,emissive:bodyColor,emissiveIntensity:.28,metalness:.2,roughness:.42});body.name='opponent-body';
  // World-facing car points along +Z. Extend only the nose, not the rear, to
  // support the wing ahead of the tyres within the existing collision box.
  wedge(group,.67,.25,.23,3.6,[0,.48,.425],body);
  ellipsoid(group,[.37,.35,.9],[0,.65,-.72],body);
  for(const side of [-1,1]){
   wedge(group,.4,.55,.27,1.62,[side*.57,.46,-.13],body);
   box(group,[.055,.045,1.48],[side*.78,.61,-.15],accent);
   box(group,[.045,.29,.045],[side*1.12,1.1,-1.887],accent);
   tire(group,side*.99,.46,1.25,.46,.43,accent);
   tire(group,side*.99,.5,-1.23,.5,.49,accent);
   for(const z of [-1.23,1.25])rod(group,[side*.25,.5,z*.55],[side*.98,.44,z],.025,carbon);
   box(group,[.065,.28,.53],[side*1.08,1.08,-1.6],body);
   rod(group,[side*.29,.54,-.88],[side*.5,1.02,-1.55],.032,carbon);
  }
  box(group,[2.24,.1,.55],[0,1.18,-1.57],body);
  box(group,[2.18,.06,.075],[0,1.245,-1.83],accent);
  box(group,[1.1,.065,.035],[0,.88,-1.86],rearBeacon).name='opponent-rear-beacon';
  box(group,[2.05,.045,.42],[0,1.04,-1.58],carbon);
  ellipsoid(group,[.22,.14,.36],[0,.86,.06],carbon);
  ellipsoid(group,[.14,.17,.17],[0,.9,-.15],alloy);
  tube(group,[[-.29,.84,-.33],[-.29,1.02,.05],[0,1.03,.4],[.29,1.02,.05],[.29,.84,-.33]],.027,carbon);
  rod(group,[0,.86,.42],[0,1.03,.4],.024,carbon);
  rod(group,[0,.98,-.75],[0,1.38,-.75],.018,carbon);
  box(group,[.28,.21,.045],[0,.51,-1.63],carbon);
  tube(group,[[-.3,.78,-.9],[0,1.01,-.8],[.3,.78,-.9]],.025,accent);
  // Independent central brake matrix; the upper visibility bar stays steady.
  const brakeMaterial=new THREE.MeshBasicMaterial({color:new THREE.Color('#ff1c24').multiplyScalar(.55)});
  brakeMaterial.name='opponent-brake-light';brakeLights.set(group,brakeMaterial);
  for(let x=0;x<4;x++)for(let y=0;y<3;y++)box(group,[.05,.05,.025],[(x-1.5)*.065,.46+y*.065,-1.672],brakeMaterial);
  batchStaticModel(group);
  // Tyre front: 1.25 + .46 = 1.71. Wing's rearmost flap: 2.2 - .342 = 1.858.
  // Leave ~15 cm of actual geometry clearance, including flaps and endplates.
  const wing=frontWing(accent,body);wing.position.set(0,.12,2.2);group.add(wing);
  const glow=new THREE.Mesh(cached('opponent-glow-plane',()=>new THREE.PlaneGeometry(3.1,4.8)),new THREE.MeshBasicMaterial({map:underglowTexture,color:tint,transparent:true,opacity:.36,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));
  glow.name='opponent-underglow';glow.rotation.x=-Math.PI/2;glow.position.set(0,.025,-.1);group.add(glow);
  return group;
 }
 return {cockpit,traffic,updateTrafficBrake(group:THREE.Group,brake:TrafficBrake|undefined,time:number,reducedMotion=false){
  brakeLights.get(group)?.color.set('#ff1c24').multiplyScalar(trafficBrakeBrightness(brake,time,reducedMotion));
 }};
}
