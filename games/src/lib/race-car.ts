import {BIKE_COCKPIT_BANKING} from './bike-view.ts';
import {repairInvalidNormals} from './geometry-safety.ts';
import {createFutureBike} from './future-bike.ts';
import {bikeLean,type VehicleId} from './race-vehicle.ts';
import {createFrontWingSkin,createFrontWingLight,createFrontWingMount} from './front-wing-geometry.ts';
import {smoothBodySections,createBodyInlayGeometry} from './body-inlay.ts';
import {speedLabel} from './player-drive.ts';
import {trafficBrakeBrightness,REAR_LIGHT_COLOR,type TrafficBrake} from './traffic-brakes.ts';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createWheelRig,updateWheelRig} from './wheel-rig.ts';
import {MAX_SPEED,steeringGain} from './race-engine.ts';
import {signedGReading,centeredGColor,LATERAL_G_MAX,G_METER_SEGMENTS,type GForces} from './race-g-forces.ts';

/** Code-native models shared by the driver's cockpit and the AI's open-wheel cars. */
export function createCarWorkshop(){
 const paint=new THREE.MeshStandardMaterial({color:'#a9b5c5',metalness:.62,roughness:.29});
 const carbon=new THREE.MeshStandardMaterial({color:'#101725',metalness:.25,roughness:.55});
 const rubber=new THREE.MeshStandardMaterial({color:'#111522',roughness:.62});
 const sidewall=new THREE.MeshStandardMaterial({color:'#0c1020',roughness:.72});
 const alloy=new THREE.MeshStandardMaterial({color:'#667890',metalness:.6,roughness:.35});
 const magenta=new THREE.MeshBasicMaterial({color:new THREE.Color('#ff36be').multiplyScalar(1.35),toneMapped:false});
 const cyan=new THREE.MeshBasicMaterial({color:new THREE.Color('#20dceb').multiplyScalar(1.45),toneMapped:false});cyan.name='future-cyan-signature';
 const mirror=new THREE.MeshBasicMaterial({color:'#546b92'});
 const cube=new THREE.BoxGeometry(1,1,1),sphere=new THREE.SphereGeometry(1,20,14);
 const geometryCache=new Map<string,THREE.BufferGeometry>();
 function cached(key:string,make:()=>THREE.BufferGeometry){let g=geometryCache.get(key);if(!g){g=make();geometryCache.set(key,g);}return g;}
 function box(parent:THREE.Object3D,size:number[],position:number[],material:THREE.Material){const m=new THREE.Mesh(cube,material);m.scale.set(...size as [number,number,number]);m.position.set(...position as [number,number,number]);parent.add(m);return m;}
 function ellipsoid(parent:THREE.Object3D,size:number[],position:number[],material:THREE.Material){const m=new THREE.Mesh(sphere,material);m.scale.set(...size as [number,number,number]);m.position.set(...position as [number,number,number]);parent.add(m);return m;}
 function tube(parent:THREE.Object3D,points:number[][],radius:number,material:THREE.Material){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p as [number,number,number])));
  const mesh=new THREE.Mesh(cached('tube-'+radius+'-'+points.flat().join(','),()=>new THREE.TubeGeometry(curve,Math.max(8,points.length*6),radius,8,false)),material);parent.add(mesh);return mesh;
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
 /** Closed chamfered sections shared by the manta nose, shoulders and floor.
  * Increasing Z; width is a half-width, optional x is the section's centre. */
 function sculpt(parent:THREE.Object3D,key:string,sections:number[][],material:THREE.Material){
  const geometry=cached(key,()=>{
   const vertices:number[]=[],indices:number[]=[],n=8;
   for(const [z,w,top,bottom,x=0] of sections){const h=top-bottom;
    for(const [px,py] of [[-.78*w,top],[.78*w,top],[w,top-h*.22],[w,bottom+h*.2],[.7*w,bottom],[-.7*w,bottom],[-w,bottom+h*.2],[-w,top-h*.22]])vertices.push(x+px,py,z);
   }
   for(let row=0;row<sections.length-1;row++)for(let j=0;j<n;j++){
    const a=row*n+j,b=row*n+(j+1)%n,c=a+n,d=b+n;indices.push(a,c,b,b,c,d);
   }
   for(let j=1;j<n-1;j++){indices.push(0,j,j+1);const end=(sections.length-1)*n;indices.push(end,end+j+1,end+j);}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(vertices.length/3*2),2));g.computeVertexNormals();return g;
  });
  const mesh=new THREE.Mesh(geometry,material);mesh.name=key;parent.add(mesh);return mesh;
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
   const hub=new THREE.Mesh(cached(`hub-${r}`,()=>new THREE.CircleGeometry(r*.17,24)),alloy);hub.rotation.y=side*Math.PI/2;hub.position.x=side*w*.52;rig.rolling.add(hub);
   for(let spoke=0;spoke<6;spoke++){
    const a=spoke/6*Math.PI*2;
    rod(rig.rolling,[side*w*.515,Math.cos(a)*r*.17,Math.sin(a)*r*.17],[side*w*.515,Math.cos(a+.13)*r*.68,Math.sin(a+.13)*r*.68],r*.035,alloy);
   }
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
 /** Split, swept manta aerofoil. Local +Z points forward. The old object
  * name remains a stable internal selector; the geometry is JackTools' design. */
 function frontWing(accent:THREE.Material,body:THREE.Material){
  const wing=new THREE.Group();wing.name='formula-front-wing';wing.userData.design='jacktools-future-v1';
  for(const side of [-1,1]){
   for(const lower of [false,true]){
    const blade=new THREE.Mesh(cached('future-front-blade-'+side+'-'+lower,()=>createFrontWingSkin(side,lower)),lower?carbon:body);
    blade.name='future-front-'+(lower?'underside-':'upper-')+side;wing.add(blade);
   }
   const light=new THREE.Mesh(cached('future-front-leading-light-'+side,()=>createFrontWingLight(side)),accent);light.name='future-front-leading-light-'+side;wing.add(light);
   const mount=new THREE.Mesh(cached('future-front-pylon-'+side,()=>createFrontWingMount(side)),carbon);mount.name='future-front-pylon-'+side;wing.add(mount);
  }
  batchStaticModel(wing);return wing;
 }
 function aeroNose(parent:THREE.Group){
  // The broad shoulder ahead of the cockpit tapers into a short split-looking
  // keel. Viewmodel length preserves the established road/wing sightlines.
  const sections=[[-4.08,.1,-.92,-1.065],[-3.86,.34,-.8,-1.015],[-3.35,.61,-.61,-.88],[-2.75,.57,-.48,-.74],[-2.025,.42,-.43,-.68]];
  const mesh=sculpt(parent,'future-view-nose',sections,paint);mesh.name='formula-aero-nose';
  const seam=new THREE.Group();seam.name='future-y-light';parent.add(seam);
  tube(seam,[[0,-.912,-4.08],[0,-.79,-3.86],[0,-.6,-3.35]],.012,cyan);
  for(const side of [-1,1])tube(seam,[[0,-.6,-3.35],[side*.26,-.53,-3.02],[side*.43,-.463,-2.62],[side*.31,-.42,-2.025]],.012,cyan);
 }
 /** Full world model body used unchanged in endless and all circuit scenes. */
 function futureBody(group:THREE.Group,body:THREE.Material,accent:THREE.Material){
  sculpt(group,'future-undertray',[[-1.85,.35,.19,.09],[-1.15,.62,.22,.08],[.25,.57,.26,.1],[.8,.37,.31,.16]],carbon);
  sculpt(group,'future-manta-nose',[[.36,.38,.68,.26],[.86,.52,.62,.29],[1.44,.64,.5,.32],[1.94,.37,.39,.30],[2.25,.09,.31,.27]],body);
  tube(group,[[0,.32,2.25],[0,.4,1.94],[0,.51,1.44]],.013,cyan);
  for(const side of [-1,1]){
   tube(group,[[0,.51,1.44],[side*.24,.575,1.1],[side*.39,.64,.73],[side*.29,.69,.36]],.013,cyan);
   const rings=smoothBodySections([[-1.72,.085,1.105,1.0,side*.68],[-1.46,.11,1.10,.70,side*.59],[-1.10,.16,1.025,.16,side*.49],[-.65,.24,.85,.14,side*.59],[-.15,.21,.65,.14,side*.63],[.35,.19,.6,.17,side*.56],[.64,.12,.54,.2,side*.48]]);
   sculpt(group,'future-shoulder-'+side,rings,body);
   const inlay=new THREE.Mesh(cached('future-shoulder-inlay-'+side,()=>createBodyInlayGeometry(rings,side)),accent);inlay.name='future-shoulder-inlay-'+side;group.add(inlay);
   tube(group,[[side*.35,.46,.54],[side*.4,.47,.12],[side*.38,.59,-.34],[side*.31,.8,-.72]],.009,cyan);
   // Protective side arches frame the open cockpit, without a central strut.
   tube(group,[[side*.31,.67,.4],[side*.37,.8,.07],[side*.36,1.02,-.44],[side*.28,1.12,-.72],[side*.26,1.145,-.92]],.055,body);
   tube(group,[[side*.31,.715,.4],[side*.37,.85,.07],[side*.36,1.066,-.44]],.009,cyan);
   // The shoulder itself now rises into the rear bridge: no separate support rods.
  }
  sculpt(group,'future-rear-keel',[[-1.87,.12,.92,.3],[-1.6,.24,.93,.2],[-1.05,.3,.84,.16]],carbon);
  // Continuous rear deck below a tapered dorsal fairing, rooted behind the seat.
  sculpt(group,'future-rear-deck',smoothBodySections([[-1.86,.34,.99,.30],[-1.55,.56,1.00,.21],[-1.13,.54,.98,.17],[-.91,.36,.83,.26]]),body);
  sculpt(group,'future-rear-spine',smoothBodySections([[-1.93,.085,1.105,.86],[-1.65,.13,1.15,.54],[-1.33,.17,1.235,.40],[-1.10,.205,1.315,.42],[-.97,.19,1.33,.46],[-.89,.16,1.23,.50]]),body);
  // A real, open roll hoop around the headrest, with a dark inset front face.
  // Its feet enter the rear deck; its back blends into the dorsal fairing.
  for(const inset of [false,true]){
   const geometry=cached('future-roll-hoop-'+inset,()=>{
    const shape=new THREE.Shape(),scale=inset?.94:1;
    const xy=(x:number,y:number):[number,number]=>[x*scale,1+(y-1)*scale];
    shape.moveTo(...xy(-.405,.78));shape.lineTo(...xy(-.325,1.10));shape.lineTo(...xy(-.215,1.34));shape.quadraticCurveTo(...xy(-.205,1.37),...xy(-.17,1.37));shape.lineTo(...xy(.17,1.37));shape.quadraticCurveTo(...xy(.205,1.37),...xy(.215,1.34));shape.lineTo(...xy(.325,1.10));shape.lineTo(...xy(.405,.78));shape.closePath();
    const hole=new THREE.Path(),margin=inset?.006:0;
    hole.moveTo(-.29-margin,.87-margin);hole.lineTo(.29+margin,.87-margin);hole.lineTo(.22+margin,1.09);hole.lineTo(.145+margin,1.255+margin);hole.lineTo(-.145-margin,1.255+margin);hole.lineTo(-.22-margin,1.09);hole.closePath();shape.holes.push(hole);
    const g=new THREE.ExtrudeGeometry(shape,{depth:inset?.008:.14,bevelEnabled:true,bevelSize:inset?.002:.012,bevelThickness:inset?.002:.01,bevelSegments:2,steps:1,curveSegments:8});
    const positions=g.attributes.position;for(let i=0;i<positions.count;i++)positions.setZ(i,positions.getZ(i)-.12*(positions.getY(i)-.78)/.59);positions.needsUpdate=true;g.computeVertexNormals();return g;
   });
   const hoop=new THREE.Mesh(geometry,inset?carbon:body);hoop.name=inset?'future-roll-hoop-inset':'future-roll-hoop';hoop.position.z=inset?-.844:-.99;group.add(hoop);
  }
  box(group,[.21,.014,.006],[0,1.335,-.832-.12*(1.335-.78)/.59],cyan).name='future-roll-hoop-light';

  // Swept tail fairing: a slim, body-coloured lamp surround blending forward
  // into the rear keel. The visibility strip is embedded in its trailing face,
  // not suspended below the separate aero bridge.
  sculpt(group,'future-tail-light-fairing',[[-1.94,.62,.94,.82],[-1.8,.5,.98,.69],[-1.57,.25,.94,.45],[-1.3,.25,.86,.24]],body);
  // Integrated rear bridge: a shallow swept crescent, no rectangular billboard.
  const rear=cached('future-rear-bridge',()=>{
   const shape=new THREE.Shape();shape.moveTo(-.9,-1.52);shape.quadraticCurveTo(-.6,-1.85,0,-1.93);shape.quadraticCurveTo(.6,-1.85,.9,-1.52);shape.lineTo(.77,-1.38);shape.quadraticCurveTo(0,-1.66,-.77,-1.38);shape.closePath();
   const g=new THREE.ExtrudeGeometry(shape,{depth:.055,bevelEnabled:true,bevelSize:.025,bevelThickness:.014,bevelSegments:2,steps:1,curveSegments:12});g.rotateX(Math.PI/2);return g;
  });const bridge=new THREE.Mesh(rear,body);bridge.name='future-rear-bridge';bridge.position.y=1.10;group.add(bridge);
  tube(group,[[-.86,1.11,-1.56],[-.48,1.11,-1.82],[0,1.11,-1.93],[.48,1.11,-1.82],[.86,1.11,-1.56]],.014,accent);
  tube(group,[[0,1.113,-1.9],[0,1.113,-1.68]],.013,cyan);
  sculpt(group,'future-seat-back',[[-.91,.16,1.21,.38],[-.7,.23,1.15,.3],[-.52,.23,.7,.27]],carbon);
  ellipsoid(group,[.22,.065,.37],[0,.36,-.15],carbon);
  for(const side of [-1,1])tube(group,[[side*.12,.91,-.73],[side*.13,1.07,-.76]],.009,cyan);
  // Leave the seat unoccupied until a complete driver figure is implemented;
  // no isolated floating helmet. First-person hands are a separate viewmodel.
  // Closed dashboard/footwell anchored into the nose and both cockpit sides.
  // The yoke now has a real hub and a short sloping shaft into this bulkhead.
  sculpt(group,'future-steering-bulkhead',[[.30,.29,.69,.22],[.47,.34,.72,.24],[.70,.42,.65,.25]],carbon);
  rod(group,[0,.76,.205],[0,.65,.49],.032,alloy);
  ellipsoid(group,[.061,.055,.055],[0,.76,.19],alloy);
  box(group,[.34,.035,.045],[0,.76,.19],carbon);
  box(group,[.20,.105,.034],[0,.76,.165],carbon);
  box(group,[.15,.012,.008],[0,.787,.145],cyan);
  for(const side of [-1,1])box(group,[.045,.12,.045],[side*.16,.76,.19],carbon);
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
  const group=new THREE.Group();group.name='formula-cockpit';group.userData.design='jacktools-future-v1';
  const mirrors:THREE.Mesh[]=[];
  const wheels=[tire(group,-1,-.75,-1.95,.55,.44,cyan),tire(group,1,-.75,-1.95,.55,.44,cyan)];
  // Tapered, descending nose and a closed monocoque behind the steering wheel.
  aeroNose(group);group.add(safetyCell());
  wedge(group,.6,.98,.09,1.2,[0,-.87,-1.35],carbon);
  // Rigid chassis part, just above the slicks' ground plane (-1.3), below the nose.
  const wing=frontWing(cyan,paint);wing.position.set(0,-1.12,-4.15);wing.rotation.y=Math.PI;group.add(wing);
  for(const side of [-1,1]){
   const surround=[[side*1.12,-1.02,-.82],[side*.78,-.79,-1.05],[side*.57,-.58,-1.55],[side*.32,-.54,-1.95],[0,-.54,-2.05]];
   tube(group,surround,.092,paint);
   tube(group,surround.map(p=>[p[0],p[1]+.065,p[2]+.073]),.012,magenta);
   tube(group,surround.map(p=>[p[0]*.96,p[1]-.055,p[2]+.03]),.045,carbon);
   const shoulder=smoothBodySections([[-1.35,.12,-.86,-1.2,side*.62],[-.94,.2,-.91,-1.24,side*.83],[-.35,.29,-1.03,-1.3,side*1.05]]);
   sculpt(group,'future-view-shoulder-'+side,shoulder,paint);
   const inlay=new THREE.Mesh(cached('future-view-inlay-'+side,()=>createBodyInlayGeometry(shoulder,side)),magenta);inlay.name='future-view-inlay-'+side;group.add(inlay);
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
  const carBody=[...group.children];
  // Eye is inside the real canopy, above the saddle (model eye: y=1.23,z=-.28).
  // Previously lowering the whole bike below the camera hid the designed cockpit.
  const bikeBody=createFutureBike({cockpit:true});bikeBody.name='bike-cockpit-body';bikeBody.rotation.y=Math.PI;bikeBody.position.set(0,-1.23,-.28);group.add(bikeBody);
  const bikeTrim=new THREE.Group();bikeTrim.name='bike-integrated-cockpit';group.add(bikeTrim);
  const bikeInstruments=new THREE.Group();bikeInstruments.name='bike-live-instruments';bikeInstruments.position.set(0,-.20,-.83);bikeInstruments.rotation.x=.35;bikeInstruments.scale.setScalar(.46);bikeTrim.add(bikeInstruments);
  const binnacleShape=new THREE.Shape();binnacleShape.moveTo(-.25,-.145);binnacleShape.lineTo(.22,-.145);binnacleShape.lineTo(.26,-.10);binnacleShape.lineTo(.26,.205);binnacleShape.lineTo(.22,.235);binnacleShape.lineTo(-.22,.235);binnacleShape.lineTo(-.26,.19);binnacleShape.lineTo(-.26,-.10);binnacleShape.closePath();
  const binnacle=new THREE.Mesh(new THREE.ExtrudeGeometry(binnacleShape,{depth:.045,bevelEnabled:true,bevelSize:.012,bevelThickness:.008,bevelSegments:3,steps:1}),carbon);binnacle.name='bike-sculpted-instrument-binnacle';binnacle.position.z=.024;bikeInstruments.add(binnacle);
  tube(bikeInstruments,[[-.23,-.145,.077],[.20,-.145,.077],[.25,-.09,.077]],.004,cyan);
  rod(bikeTrim,[0,-.39,-.82],[0,-.29,-.83],.022,alloy).name='bike-instrument-support';
  // Small rear-camera displays sit in the inner fairing, not on a car-wide bar.
  for(const side of [-1,1]){
   const pod=new THREE.Group();pod.name='bike-rearview-pod-'+side;pod.position.set(side*.30,-.20,-.64);pod.rotation.y=-side*.18;bikeTrim.add(pod);
   const shape=new THREE.Shape();shape.moveTo(-.078,-.031);shape.lineTo(.060,-.031);shape.lineTo(.078,-.016);shape.lineTo(.078,.031);shape.lineTo(-.060,.031);shape.lineTo(-.078,.016);shape.closePath();
   const shell=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.025,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2,steps:1}),carbon);shell.position.z=-.033;pod.add(shell);
   tube(pod,[[-.067,.031,0],[.058,.031,0],[.076,.016,0]],.0025,cyan);
   rod(bikeTrim,[side*.28,-.27,-.67],[side*.30,-.23,-.65],.018,carbon);
  }
  let vehicle:VehicleId='future-racer',initialized=false;
  function setVehicle(id:VehicleId){
   if(initialized&&id===vehicle)return;initialized=true;vehicle=id;group.rotation.z=0;const bike=id==='future-bike';carBody.forEach(part=>part.visible=!bike);mirrors.forEach(part=>part.visible=true);
   bikeBody.visible=bike;bikeTrim.visible=bike;group.userData.vehicleId=id;
  }
  setVehicle(vehicle);
  const steering=new THREE.Group();steering.name='formula-steering-wheel';steering.position.set(0,-.58,-1.05);steering.scale.setScalar(.84);group.add(steering);
  tube(steering,[[-.2,-.226,.075],[0,-.245,.075],[.2,-.226,.075]],.009,cyan);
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
  const carControls=[...steering.children].filter(part=>!part.name.endsWith('racing-glove'));
  const gMeter=new THREE.Group();gMeter.name='cockpit-g-meter';steering.add(gMeter);
  const makeGBar=(vertical:boolean)=>Array.from({length:G_METER_SEGMENTS},(_,i)=>{
   const material=new THREE.MeshBasicMaterial({color:centeredGColor(i,0),toneMapped:false});
   const led=box(gMeter,vertical?[.012,.014,.009]:[.02,.012,.009],vertical?[.217,.035+(i-4)*.021,.099]:[(i-4)*.026,.197,.091],material);
   led.name=(vertical?'cockpit-longitudinal-g-led-':'cockpit-g-led-')+i;return material;
  });
  const gLeds=makeGBar(false),longitudinalLeds=makeGBar(true);
  let lastLateral=NaN,lastLongitudinal=NaN;
  const screen=makeScreen(steering),screenMesh=steering.getObjectByName('steering-speed-display')!;
  group.traverse(object=>{if(object instanceof THREE.Mesh)repairInvalidNormals(object.geometry);});
  return {group,steering,mirrors,setVehicle,update(speed:number,distance:number,steer:number,animate:boolean,forces?:GForces,reverse=false){
   const gain=steeringGain(speed);
   const lateral=signedGReading(forces?.lateral??0),longitudinal=signedGReading(forces?.longitudinal??0);
   if(lastLateral!==lateral){gLeds.forEach((led,i)=>led.color.set(centeredGColor(i,lateral,LATERAL_G_MAX)));lastLateral=lateral;}
   if(lastLongitudinal!==longitudinal){longitudinalLeds.forEach((led,i)=>led.color.set(centeredGColor(i,longitudinal)));lastLongitudinal=longitudinal;}
   const bike=vehicle==='future-bike';
   carControls.forEach(part=>part.visible=!bike);
   const instrumentParent=bike?bikeInstruments:steering;
   if(gMeter.parent!==instrumentParent){instrumentParent.add(gMeter,screenMesh);}
   for(let i=0;i<mirrors.length;i++){
    const side=i===0?-1:1,glass=mirrors[i];glass.position.set(side*(bike?.30:.99),bike?-.20:-.55,bike?-.64:-1.055);glass.scale.setScalar(bike?.55:1);glass.rotation.set(0,bike?-side*.18:0,bike?0:side*.06);
   }
   steering.position.set(0,bike?-.28:-.58,bike?-.80:-1.05);steering.scale.setScalar(bike?.62:.84);
   steering.rotation.z=-steer*(bike?.02:.24)*Math.sqrt(gain);screen(speed,lateral,longitudinal,reverse);
   if(bike)group.rotation.z=BIKE_COCKPIT_BANKING?(-bikeLean(speed,forces?.lateral??0)||0):0;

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
   // Preserve semantic ranges for geometry regression tests without extra draws.
   let start=0;const parts=meshes.map((mesh,i)=>{const count=pieces[i].attributes.position.count,part={name:mesh.name,start,count};start+=count;return part;});
   const geometry=mergeGeometries(pieces);pieces.forEach(piece=>piece.dispose());
   if(!geometry)throw new Error('Cannot batch formula car geometry');
   for(const mesh of meshes)mesh.removeFromParent();
   const combined=new THREE.Mesh(geometry,material);combined.name=material.name;combined.userData.parts=parts;group.add(combined);
  }
 }
 const brakeLights=new WeakMap<THREE.Group,THREE.MeshBasicMaterial[]>();
 function traffic(index:number){
  const group=new THREE.Group();group.name='formula-opponent';group.userData.design='jacktools-future-v1';
  const tint=new THREE.Color(['#ff38b9','#24ecff','#ff9e32'][index%3]);
  const accent=new THREE.MeshBasicMaterial({color:tint.clone().multiplyScalar(2.2),toneMapped:false});accent.name='opponent-light-contours';
  const bodyColor=new THREE.Color(['#aab0c7','#97b4c5','#b9ac9f'][index%3]);
  const body=new THREE.MeshStandardMaterial({color:bodyColor,emissive:bodyColor,emissiveIntensity:.28,metalness:.58,roughness:.3});body.name='opponent-body';
  futureBody(group,body,accent);
  for(const side of [-1,1]){
   tire(group,side*.99,.46,1.25,.46,.43,cyan);
   tire(group,side*.99,.5,-1.23,.5,.49,cyan);
   for(const z of [-1.23,1.25])for(const y of [.39,.53])rod(group,[side*.27,y,z*.6],[side*.99,y,z],.023,carbon);
  }
  // Instance-local red tail strip and brake matrix form one synchronized signal.
  const rearBeacon=new THREE.MeshBasicMaterial({color:REAR_LIGHT_COLOR,toneMapped:false,fog:false});rearBeacon.name='opponent-rear-beacon';
  box(group,[1.1,.065,.035],[0,.88,-1.95],rearBeacon).name='opponent-rear-beacon';
  box(group,[.28,.21,.045],[0,.51,-1.88],carbon);
  // Both the upper strip and central matrix brighten/pulse on actual braking.
  const brakeMaterial=new THREE.MeshBasicMaterial({color:REAR_LIGHT_COLOR,toneMapped:false,fog:false});
  brakeMaterial.name='opponent-brake-light';brakeLights.set(group,[brakeMaterial,rearBeacon]);
  for(let x=0;x<4;x++)for(let y=0;y<3;y++)box(group,[.05,.05,.025],[(x-1.5)*.065,.46+y*.065,-1.915],brakeMaterial);
  batchStaticModel(group);
  // Swept blades remain at least 15 cm ahead of the actual front tyres.
  const wing=frontWing(cyan,body);wing.position.set(0,.12,2.2);group.add(wing);
  const glow=new THREE.Mesh(cached('opponent-glow-plane',()=>new THREE.PlaneGeometry(3.1,4.8)),new THREE.MeshBasicMaterial({map:underglowTexture,color:tint,transparent:true,opacity:.36,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));
  glow.name='opponent-underglow';glow.rotation.x=-Math.PI/2;glow.position.set(0,.025,-.1);group.add(glow);
  group.traverse(object=>{if(object instanceof THREE.Mesh)repairInvalidNormals(object.geometry);});
  updateTrafficBrake(group,undefined,0);
  return group;
 }
 function updateTrafficBrake(group:THREE.Group,brake:TrafficBrake|undefined,time:number,reducedMotion=false){
  const materials=brakeLights.get(group);if(!materials)return;
  const brightness=trafficBrakeBrightness(brake,time,reducedMotion);for(const material of materials)material.color.set(REAR_LIGHT_COLOR).multiplyScalar(brightness);
  group.userData.brakeBrightness=brightness;group.userData.brakeLevel=brake?.level??0;
 }
 return {cockpit,traffic,updateTrafficBrake};
}
