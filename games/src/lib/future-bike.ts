import * as THREE from 'three';
import {repairInvalidNormals} from './geometry-safety.ts';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {smoothBodySections} from './body-inlay.ts';
import {trafficBrakeBrightness,REAR_LIGHT_COLOR,type TrafficBrake} from './traffic-brakes.ts';

/** Shared showroom and race model. Positive Z is the nose. */
export const BIKE_WHEELS={front:{z:1.28,radius:.49,width:.20},rear:{z:-1.25,radius:.49,width:.25}} as const;
export const BIKE_FRONT_ARCH_GAP=.025;
export const BIKE_REAR_ARCH_GAP=.025;
/** Upper/front nose follows the tyre circle, rather than a straight projecting beak. */
export function bikeFrontNoseHeight(z:number,gap=.030){const wheel=BIKE_WHEELS.front;return .51+Math.sqrt(Math.max(0,(wheel.radius+gap)**2-(z-wheel.z)**2));}
// [z, half-width, shoulder height, underside]. Raked keel between close wheel arches.
export const BIKE_BODY_SECTIONS=[[-1.69,0,1.19,1.19],[-1.45,.21,1.225,1.06],[-1.12,.315,1.18,.99],[-.88,.355,1.105,.89],[-.74,.38,1.035,.575],[-.65,.39,.99,.39],[-.45,.39,.925,.27],[.15,.40,.925,.23],[.60,.36,.97,.24],[.72,.34,.995,.255],[.79,.32,1.015,.54],[1.03,.25,1.035,.88],[1.17,.215,bikeFrontNoseHeight(1.17),bikeFrontNoseHeight(1.17,.022)],[1.28,.18,bikeFrontNoseHeight(1.28),bikeFrontNoseHeight(1.28,.022)],[1.42,.13,bikeFrontNoseHeight(1.42),bikeFrontNoseHeight(1.42,.022)],[1.54,.080,bikeFrontNoseHeight(1.54),bikeFrontNoseHeight(1.54,.022)],[1.65,.035,bikeFrontNoseHeight(1.65),bikeFrontNoseHeight(1.65,.022)],[1.72,0,bikeFrontNoseHeight(1.72),bikeFrontNoseHeight(1.72)]];
// [z, half-width, roof, sill]. Shallow, long jet windscreen, not a bubble dome.
export const BIKE_CANOPY_SECTIONS=[[-1.015,.075,1.155,1.155],[-.88,.235,1.265,1.13],[-.60,.27,1.335,1.00],[-.25,.275,1.355,.95],[.20,.27,1.34,.955],[.65,.245,1.25,1.005],[1.06,.153,1.135,1.075],[1.30,.115,1.082,1.038],[1.50,0,.990,.990]];
type P=[number,number,number];
const bodyRows=smoothBodySections(BIKE_BODY_SECTIONS,6),glassRows=smoothBodySections(BIKE_CANOPY_SECTIONS,8);
/** Inner panels must wrap above the tread, never cap/intersect a rotating tyre. */
export function bikeWheelClearance(point:P):P{
 const p:[number,number,number]=[...point];
 for(const wheel of Object.values(BIKE_WHEELS)){
  const dz=p[2]-wheel.z,clearRadius=wheel.radius+.022;
  if(Math.abs(p[0])<wheel.width/2+.012&&Math.abs(dz)<clearRadius)p[1]=Math.max(p[1],.51+Math.sqrt(clearRadius*clearRadius-dz*dz));
 }
 return p;
}
const noseBlend=(z:number)=>{const t=THREE.MathUtils.clamp((z-1.0)/.30,0,1);return t*t*(3-2*t);};
const bodyLip=(z:number,w:number)=>.018*Math.min(1,w/.05)*(1-.70*noseBlend(z));
const noseCamber=(z:number,w:number)=>.012*Math.min(1,w/.18)*(1-.80*noseBlend(z));
/** Same surface coordinates for panels and inlays: light cannot float off the body. */
export function bikeBodyPoint(row:number[],side:number,u:number,clearance=0):P{
 const [z,w,top,bottom]=row,h=top-bottom;
 const ring=[[.70*w,top+bodyLip(z,w)],[.97*w,top],[1.04*w,bottom+h*.59],[.74*w,bottom+h*.10],[.32*w,bottom]];
 const i=Math.min(3,Math.max(0,Math.floor(u))),t=Math.max(0,Math.min(1,u-i));
 const p:P=[side*(ring[i][0]+(ring[i+1][0]-ring[i][0])*t+clearance),ring[i][1]+(ring[i+1][1]-ring[i][1])*t,z];
 // Side openings are circular too, not only the central tread-clearance channel.
 for(const [which,gap] of [['front',BIKE_FRONT_ARCH_GAP],['rear',BIKE_REAR_ARCH_GAP]] as const){
  const wheel=BIKE_WHEELS[which],nearOpening=which==='front'?z>.65&&z<wheel.z:z<-.60&&z>wheel.z;
  const dz=p[2]-wheel.z,dy=p[1]-.51,r=Math.hypot(dz,dy),limit=wheel.radius+gap;
  if(nearOpening&&r<limit&&r>0){p[2]=wheel.z+dz*limit/r;p[1]=.51+dy*limit/r;}
 }
 return bikeWheelClearance(p);
}
/** Inner edge hugs the tyre; outer edge is stitched onto the main fairing surface.
 * These are body returns on the inboard half of each wheel, not separate guards. */
function stitchedBikeArchPoint(which:'front'|'rear',direction:number,angle:number,side:number,t:number):P{
 const wheel=BIKE_WHEELS[which],gap=which==='front'?BIKE_FRONT_ARCH_GAP:BIKE_REAR_ARCH_GAP;
 const progress=(angle+2.15)/2.15,innerR=wheel.radius+gap,outerR=.75-.19*progress;
 const inner:P=[side*(wheel.width/2+.04-.02*progress),.51+Math.cos(angle)*innerR,wheel.z+direction*Math.sin(angle)*innerR];
 const z=wheel.z+direction*Math.sin(angle)*outerR,targetY=.51+Math.cos(angle)*outerR;
 const index=bodyRows.findIndex(r=>r[0]>=z),b=bodyRows[Math.max(1,index)],a=bodyRows[Math.max(0,index-1)],f=THREE.MathUtils.clamp((z-a[0])/(b[0]-a[0]),0,1),row=a.map((v,i)=>v+(b[i]-v)*f);
 let low=0,high=4;
 for(let i=0;i<18;i++){const u=(low+high)/2;if(bikeBodyPoint(row,side,u)[1]>targetY)low=u;else high=u;}
 const outer=bikeBodyPoint(row,side,(low+high)/2);
 return inner.map((v,i)=>v+(outer[i]-v)*t) as P;
}
export function bikeFrontArchPoint(angle:number,side:number,t:number):P{return stitchedBikeArchPoint('front',1,angle,side,t);}
export function bikeRearArchPoint(angle:number,side:number,t:number):P{return stitchedBikeArchPoint('rear',-1,angle,side,t);}

function skin(rows:number[][],columns:number,point:(row:number[],u:number)=>P){
 const positions:number[]=[],indices:number[]=[];
 for(const row of rows)for(let j=0;j<=columns;j++)positions.push(...point(row,j/columns));
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<columns;j++){
  const a=i*(columns+1)+j,b=a+columns+1;indices.push(a,b,a+1,b,b+1,a+1);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function glassPoint(row:number[],u:number):P{const [z,w,roof,sill]=row,angle=(u-.5)*Math.PI;return [w*Math.sin(angle),sill+(roof-sill)*Math.pow(Math.max(0,Math.cos(angle)),.85),z];}

/** Same signal semantics as the cars: dim tail light, bright braking, hard-brake pulses.
 * The future race integration can pass its simulation clock; the garage is static. */
export function setFutureBikeBrake(bike:THREE.Group,brake:TrafficBrake|undefined,time:number,reducedMotion=false){
 const brightness=trafficBrakeBrightness(brake,time,reducedMotion);
 // The visibility outline IS part of the rear signal, not a steady white/cyan
 // beacon blooming over the lenses. Both surfaces brighten and pulse together.
 for(const name of ['bike-brake-red-batch','bike-rear-visibility-batch']){
  const mesh=bike.getObjectByName(name);
  if(mesh instanceof THREE.Mesh&&mesh.material instanceof THREE.MeshBasicMaterial)mesh.material.color.set(REAR_LIGHT_COLOR).multiplyScalar(brightness);
 }
 bike.userData.brakeBrightness=brightness;bike.userData.brakeLevel=brake?.level??0;
}

export function createFutureBike(options:{cockpit?:boolean;traffic?:boolean}={}){
 const traffic=!!options.traffic&&!options.cockpit;
 const bike=new THREE.Group();bike.name='jacktools-future-bike';bike.userData={vehicleId:'future-bike',previewOnly:false};
 const paint=new THREE.MeshPhysicalMaterial({color:'#91a0b7',metalness:.7,roughness:.29,clearcoat:.65,clearcoatRoughness:.22,side:THREE.DoubleSide});paint.name='bike-titanium';
 const carbon=new THREE.MeshStandardMaterial({color:'#192535',metalness:.34,roughness:.43,side:THREE.DoubleSide});carbon.name='bike-carbon';
 const rubber=new THREE.MeshStandardMaterial({color:'#10131c',roughness:.8});rubber.name='bike-rubber';
 const alloy=new THREE.MeshStandardMaterial({color:'#56667e',metalness:.82,roughness:.3});alloy.name='bike-machined-alloy';
 const brake=new THREE.MeshStandardMaterial({color:'#6e7c91',metalness:.85,roughness:.4});brake.name='bike-brake-steel';
 const leather=new THREE.MeshStandardMaterial({color:'#1b2434',roughness:.82});leather.name='bike-saddle';
 const cyan=new THREE.MeshBasicMaterial({color:'#3beeff',toneMapped:false});cyan.name='bike-cyan';
 const brakeRed=new THREE.MeshBasicMaterial({color:REAR_LIGHT_COLOR,toneMapped:false,fog:false});brakeRed.name='bike-brake-red';
 const magenta=new THREE.MeshBasicMaterial({color:'#ff3bbf',toneMapped:false});magenta.name='bike-magenta';
 // Traffic must read against bright neon asphalt, not just in the showroom.
 // Solid HDR contours feed the existing world bloom; no extra lights, sprites
 // or distance-dependent mesh scaling, and no changes to rider rendering.
 if(traffic){
  paint.emissive.copy(paint.color);paint.emissiveIntensity=.65;
  magenta.color.multiplyScalar(2.8);magenta.fog=false;
 }
 // Keep the approved canopy in both views. Inside, a faint unlit tint avoids
 // screen-wide specular glare; the showroom/traffic retain the exterior coating.
 const glass=options.cockpit
  ?new THREE.MeshBasicMaterial({color:'#35536b',transparent:true,opacity:.065,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,fog:false})
  :new THREE.MeshPhysicalMaterial({color:'#adc5d8',metalness:0,roughness:.09,transmission:0,transparent:true,opacity:.22,depthWrite:false,ior:1.38,thickness:.012,clearcoat:.6,clearcoatRoughness:.12,envMapIntensity:.5,side:THREE.FrontSide});
 glass.name='bike-smoked-canopy';
 const add=(name:string,geometry:THREE.BufferGeometry,material:THREE.Material,parent:THREE.Object3D=bike)=>{const mesh=new THREE.Mesh(geometry,material);mesh.name=name;parent.add(mesh);return mesh;};
 function ball(name:string,position:P,scale:P,material:THREE.Material){const m=add(name,new THREE.SphereGeometry(1,20,12),material);m.position.set(...position);m.scale.set(...scale);return m;}
 function tube(name:string,points:P[],radius:number,material:THREE.Material){return add(name,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),Math.max(12,Math.min(120,Math.ceil(points.length*1.5))),radius,6,false),material);}
 function rod(name:string,a:P,b:P,radius:number,material:THREE.Material){const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b);const m=add(name,new THREE.CylinderGeometry(radius,radius,start.distanceTo(end),10),material);m.position.copy(start).add(end).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),end.sub(start).normalize());return m;}
 function box(name:string,size:P,position:P,material:THREE.Material){const m=add(name,new THREE.BoxGeometry(...size),material);m.position.set(...position);return m;}

 for(const side of [-1,1]){
  add('sculpted-silver-fairing-'+side,skin(bodyRows,8,(r,u)=>bikeBodyPoint(r,side,u*2)),paint);
  add('carbon-lower-keel-'+side,skin(bodyRows,4,(r,u)=>bikeBodyPoint(r,side,2+u*2)),carbon);
  // Deliberately cut into the same sampled face, not an independent luminous spline.
  const accentRows=bodyRows.filter(r=>r[0]<.69&&r[0]>-1.62);
  add('flush-magenta-side-inlay-'+side,skin(accentRows,2,(r,t)=>{const u=.90+1.82*(.5+.5*Math.tanh((r[0]+.22)*3));return bikeBodyPoint(r,side,u+(t-.5)*.10,.006);}),magenta);
  const ventRows=bodyRows.filter(r=>r[0]>-.27&&r[0]<.71);
  add('recessed-side-intake-'+side,skin(ventRows,4,(r,t)=>{const a=(r[0]-ventRows[0][0])/(ventRows.at(-1)![0]-ventRows[0][0]),taper=a<.28?a/.28:(1-a)/.72;return bikeBodyPoint(r,side,1.55-.38*a+(t-.5)*taper*.90,.005);}),carbon);
  const keelRows=bodyRows.filter(r=>r[0]>-.58&&r[0]<.76);
  add('sculpted-lower-aero-blade-'+side,skin(keelRows,2,(r,t)=>bikeBodyPoint(r,side,3.02+t*.22,.006)),alloy);
  tube('canopy-carbon-sill-'+side,glassRows.map(r=>glassPoint(r,side<0?0:1)),.021,carbon);
  tube('canopy-cyan-sill-'+side,glassRows.filter(r=>r[0]>-.79&&r[0]<.96).map(r=>{const p=glassPoint(r,side<0?0:1);return [p[0]+side*.006,p[1]+.014,p[2]];}),.005,cyan);
 }
 // Continuous lower fairing returns follow the back/lower quadrant of the tyre.
 // Both ends are stitched to the hull; the outer wheel faces stay exposed.
 const archRows=Array.from({length:45},(_,i)=>[-2.15+i/44*2.15]);
 for(const side of [-1,1]){
  const lower=archRows.slice(0,34),upper=archRows.slice(33); // one shared edge, no overlapping paint/carbon faces
  add('integrated-lower-front-wheel-return-'+side,skin(lower,4,(r,t)=>bikeFrontArchPoint(r[0],side,t)),carbon);
  add('integrated-upper-front-wheel-return-'+side,skin(upper,4,(r,t)=>bikeFrontArchPoint(r[0],side,t)),paint);
  add('integrated-lower-rear-wheel-return-'+side,skin(lower,4,(r,t)=>bikeRearArchPoint(r[0],side,t)),carbon);
  add('integrated-upper-rear-wheel-return-'+side,skin(upper,4,(r,t)=>bikeRearArchPoint(r[0],side,t)),paint);
 }
 // Closed outer keel, continuous pointed nose and a separate sealed cockpit cell.
 add('closed-carbon-bathtub-floor',skin(bodyRows,4,(r,t)=>{const p=bikeBodyPoint(r,t<.5?-1:1,4);return bikeWheelClearance([(t*2-1)*Math.abs(p[0]),r[3]+.006,r[0]]);}),carbon);
 const noseRows=bodyRows.filter(r=>r[0]>=.60);
 const nosePoint=(r:number[],u:number):P=>[u*r[1]*.70,r[2]+bodyLip(r[0],r[1])+noseCamber(r[0],r[1])*(1-u*u),r[0]];
 add('manta-nose-deck',skin(noseRows,12,(r,t)=>nosePoint(r,t*2-1)),paint);
 const noseSample=(z:number,u:number):P=>{const i=bodyRows.findIndex(r=>r[0]>=z),r=bodyRows[Math.max(0,i)],p=nosePoint(r,u);p[1]+=.003;return p;};
 tube('cyan-nose-stem',[noseSample(1.72,0),noseSample(1.65,0),noseSample(1.54,0),noseSample(1.42,0),noseSample(1.28,0)],.008,cyan);
 for(const side of [-1,1])tube('cyan-nose-branch-'+side,[noseSample(1.28,0),noseSample(1.17,side*.40),noseSample(1.08,side*.72),noseSample(.86,side*.95)],.008,cyan);
 add('closed-jet-glass-canopy',skin(glassRows,28,(r,u)=>glassPoint(r,u)),glass);
 if(options.cockpit){
  // Two fixed highlights on the canopy surface, not moving/specular glare.
  const reflection=new THREE.MeshBasicMaterial({color:'#c3eaff',transparent:true,opacity:.10,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,toneMapped:false,fog:false});reflection.name='bike-canopy-reflection';
  const reflectionRows=glassRows.filter(r=>r[0]>=-.10&&r[0]<=1.12);
  for(const u of [.20,.80])add('canopy-inner-reflection-'+u,skin(reflectionRows,2,(r,t)=>glassPoint(r,u+(t-.5)*.006)),reflection);
 }

 // The rear fairing now closes behind the seat and flows into a tapered tail.
 const rearDeck=bodyRows.filter(r=>r[0]<-.82);
 const tailPoint=(r:number[],u:number):P=>[(u*2-1)*r[1]*.70,r[2]+(.018+.035*Math.sin(u*Math.PI)**2)*Math.min(1,r[1]/.05),r[0]];
 add('integrated-swept-tail-deck',skin(rearDeck,16,tailPoint),paint);
 for(const side of [-1,1]){
  // These upper rear-deck strips are tail lamps, not HDR magenta trim.
  // Use the same bounded red signal as the lower lenses so bloom cannot make them white.
  tube('tail-light-'+side,rearDeck.filter(r=>r[0]>-1.64).map(r=>{const p=bikeBodyPoint(r,side,.75);return [p[0],p[1]+.008,p[2]];}),traffic?.022:.009,brakeRed);
  const insetRows=rearDeck.filter(r=>r[0]>-1.58&&r[0]<-.94);
  add('sculpted-tail-recess-'+side,skin(insetRows,4,(r,t)=>{const a=(r[0]-insetRows[0][0])/(insetRows.at(-1)![0]-insetRows[0][0]),taper=Math.sin(Math.PI*a);const p=tailPoint(r,.5+side*(.21+(t-.5)*taper*.22));p[1]+=.002;return p;}),carbon);
 }
 // A swept, closed carbon V-pod grows out of the aft fairing. The rear-facing
 // recessed red lenses remain readable below the red upper tail lamps, not confused
 // with decorative lighting or floating behind the tail on a bare bracket.
 const lampOutline=[[-1,.70],[-.80,1],[-.28,.45],[0,.28],[.28,.45],[.80,1],[1,.70],[.85,.35],[.25,0],[0,-.12],[-.25,0],[-.85,.35],[-1,.70]];
 const lampRows=[[-1.628,.17,1.169,1.087],[-1.53,.185,1.205,1.095],[-1.34,.215,1.235,1.12]];
 add('integrated-rear-brake-housing',skin(lampRows,12,(r,t)=>{const a=Math.min(11,Math.floor(t*12)),f=t*12-a,p=lampOutline[a],q=lampOutline[a+1];return [(p[0]+(q[0]-p[0])*f)*r[1],r[3]+(p[1]+(q[1]-p[1])*f)*(r[2]-r[3]),r[0]];}),carbon);
 const backing=new THREE.Shape();lampOutline.forEach(([x,y],i)=>{const px=x*.17,py=1.087+y*(1.169-1.087);if(!i)backing.moveTo(px,py);else backing.lineTo(px,py);});backing.closePath();
 const backingMesh=add('sealed-rear-brake-backing',new THREE.ExtrudeGeometry(backing,{depth:.006,bevelEnabled:false,steps:1}),carbon);backingMesh.position.z=-1.613;
 // Recessed V-shaped lens halves, with a narrow carbon divider and LED segments.
 for(const side of [-1,1]){
  const shape=new THREE.Shape();shape.moveTo(side*.012,1.102);shape.lineTo(side*.130,1.151);shape.lineTo(side*.153,1.143);shape.lineTo(side*.130,1.128);shape.lineTo(side*.012,1.079);shape.closePath();
  const lens=add('rear-brake-lens-'+side,new THREE.ExtrudeGeometry(shape,{depth:.006,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:2,steps:1}),brakeRed);lens.position.z=-1.620;
  for(const x of [.052,.09]){const y=1.09+(x-.012)*.415;const separator=box('rear-brake-lens-divider-'+side+'-'+x,[.004,.025,.004],[side*x,y,-1.624],carbon);separator.rotation.z=side*.39;}
 }
 if(traffic){
  const visibility=new THREE.MeshBasicMaterial({color:REAR_LIGHT_COLOR,toneMapped:false,fog:false});visibility.name='bike-rear-visibility';
  // Red rear contour follows the V-pod; synchronized with the brake lenses.
  tube('rear-visibility-outline',[[-.16,1.145,-1.646],[-.136,1.174,-1.646],[-.048,1.130,-1.646],[0,1.116,-1.646],[.048,1.130,-1.646],[.136,1.174,-1.646],[.16,1.145,-1.646]],.03,visibility);
 }
 // Opaque protection tub: contoured floor, solid walls and a sealed aft bulkhead.
 // No exposed suspension or view down into the chassis from beneath the glass.
 const cellRows=glassRows.filter(r=>r[0]>=-.88&&r[0]<=.87);
 const cellPoint=(r:number[],side:number,u:number):P=>{const half=Math.max(.035,r[1]-.018),rim=r[3]-.01,bottom=.55;return bikeWheelClearance([side*half*(.68+.32*u),bottom+(rim-bottom)*u,r[0]]);};
 for(const side of [-1,1])add('closed-cockpit-tub-wall-'+side,skin(cellRows,4,(r,t)=>cellPoint(r,side,t)),carbon);
 add('closed-cockpit-tub-floor',skin(cellRows,8,(r,t)=>{const p=cellPoint(r,1,0);return bikeWheelClearance([(t*2-1)*p[0],p[1],r[0]]);}),carbon);
 for(const [name,r] of [['sealed-seat-rear-bulkhead',cellRows[0]],['sealed-front-instrument-bulkhead',cellRows.at(-1)!]] as const){
  const rows=Array.from({length:9},(_,i)=>[i/8]);
  add(name,skin(rows,12,(v,t)=>{const u=v[0],p=cellPoint(r,1,u);return bikeWheelClearance([(t*2-1)*p[0],p[1],r[0]]);}),carbon);
 }

 // Sculpted saddle and seat-back under the glass; no floating helmet or dummy.
 box('seat-pedestal',[.25,.18,.53],[0,.63,-.16],carbon);
 ball('racing-saddle',[0,.765,-.12],[.19,.065,.40],leather);
 const back=ball('contoured-seat-back',[0,.965,-.59],[.19,.215,.075],leather);back.rotation.x=-.30;
 for(const side of [-1,1]){
  tube('saddle-piping-'+side,[[side*.14,.795,.12],[side*.17,.80,-.20],[side*.17,.87,-.46],[side*.15,1.04,-.61],[side*.10,1.15,-.65]],.004,magenta);
  rod('footrest-stem-'+side,[side*.19,.39,-.23],[side*.34,.40,-.23],.024,alloy);
  rod('footrest-grip-'+side,[side*.30,.40,-.29],[side*.30,.40,-.12],.021,carbon);
 }
 // Fork, steering stem, instrument binnacle and clip-ons are physically joined.
 rod('steering-column',[0,.65,.76],[0,.95,.54],.034,alloy);
 rod('handlebar-yoke',[-.14,.95,.54],[.14,.95,.54],.026,alloy);
 for(const side of [-1,1]){
  rod('clip-on-'+side,[side*.12,.95,.54],[side*.18,.95,.42],.018,alloy);
  rod('handlebar-grip-'+side,[side*.16,.95,.44],[side*.235,.95,.42],.025,rubber);
  tube('brake-lever-'+side,[[side*.17,.97,.47],[side*.21,.97,.48],[side*.24,.955,.46]],.009,brake);
  rod('fork-stanchion-'+side,[side*.12,1.03,.94],[side*.12,.72,1.12],.032,carbon);
  rod('fork-slider-'+side,[side*.12,.78,1.09],[side*.12,.51,1.28],.027,brake);
 }
 if(!options.cockpit){
 const display=box('instrument-binnacle',[.21,.115,.045],[0,.995,.66],carbon);display.rotation.x=-.35;
 const screen=box('instrument-glass',[.17,.075,.006],[0,1.0,.687],cyan);screen.rotation.x=-.35;
 for(let i=0;i<3;i++){const led=box('instrument-glyph-'+i,[.034,.005,.007],[-.048+i*.048,1.0,.694],carbon);led.rotation.x=-.35;}
 }
 // Open triangular swingarms with real pivots on each side of the rear wheel.
 for(const side of [-1,1]){
  const shape=new THREE.Shape();shape.moveTo(.43,.58);shape.lineTo(.64,.79);shape.quadraticCurveTo(.87,.75,1.30,.57);shape.quadraticCurveTo(1.42,.51,1.29,.43);shape.lineTo(.51,.46);shape.closePath();
  const hole=new THREE.Path();hole.moveTo(.67,.59);hole.lineTo(1.14,.51);hole.lineTo(.72,.69);hole.closePath();shape.holes.push(hole);
  const mesh=add('carbon-swingarm-'+side,new THREE.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.008,bevelThickness:.008}),carbon);mesh.rotation.y=Math.PI/2;mesh.position.x=side<0?-.205:.16;
  rod('swingarm-pivot-'+side,[side*.15,.58,-.48],[side*.24,.58,-.48],.06,alloy);
 }

 for(const [which,wheel] of Object.entries(BIKE_WHEELS)){
  const {z,radius,width}=wheel,group=new THREE.Group();group.name=which+'-motorcycle-wheel';group.position.set(0,.51,z);bike.add(group);
  const profile=[[.338,-width*.46],[.40,-width*.51],[.456,-width*.40],[.483,-width*.23],[radius,0],[.483,width*.23],[.456,width*.40],[.40,width*.51],[.338,width*.46]];
  const tyre=add(which+'-rounded-tyre',new THREE.LatheGeometry(profile.map(([r,x])=>new THREE.Vector2(r,x)),64),rubber,group);tyre.rotation.z=Math.PI/2;
  for(const x of [-.045,0,.045]){const groove=add(which+'-tread-groove-'+x,new THREE.TorusGeometry(.489-Math.abs(x)*.10,.0022,4,32),carbon,group);groove.rotation.y=Math.PI/2;groove.position.x=x;}
  for(const side of [-1,1]){
   for(const [name,r,t,material] of [['rim',.34,.023,alloy],['rim-light',.367,.008,cyan],['sidewall',.405,.009,rubber]] as const){const m=add(which+'-'+name+'-'+side,new THREE.TorusGeometry(r,t,6,64),material,group);m.rotation.y=Math.PI/2;m.position.x=side*width*.47;}
   for(let j=0;j<5;j++){
    const angle=j/5*Math.PI*2;
    for(const delta of [-.11,.11]){
     const start:P=[side*width*.24,.09*Math.cos(angle),.09*Math.sin(angle)],end:P=[side*width*.43,.328*Math.cos(angle+delta),.328*Math.sin(angle+delta)];
     const spoke=rod(which+'-split-spoke-'+side+'-'+j+'-'+delta,start,end,.013,alloy);bike.remove(spoke);group.add(spoke);
    }
   }
   // Drilled disc: actual holes, not decals that z-fight the steel.
   const disc=new THREE.Shape();
   const circle=(path:THREE.Shape|THREE.Path,cx:number,cy:number,r:number,steps:number)=>{for(let k=0;k<=steps;k++){const a=k/steps*Math.PI*2,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;if(!k)path.moveTo(x,y);else path.lineTo(x,y);}path.closePath();};
   circle(disc,0,0,.285,64);const centre=new THREE.Path();circle(centre,0,0,.205,48);disc.holes.push(centre);
   for(let j=0;j<24;j++)for(const r of [.235,.267]){const angle=j/24*Math.PI*2+(r>.25?.065:0),hole=new THREE.Path();circle(hole,Math.cos(angle)*r,Math.sin(angle)*r,.008,6);disc.holes.push(hole);}
   const rotor=add(which+'-drilled-brake-disc-'+side,new THREE.ExtrudeGeometry(disc,{depth:.008,bevelEnabled:false,curveSegments:2}),brake,group);rotor.rotation.y=Math.PI/2;rotor.position.x=side*width*.59;
   const caliper=add(which+'-brake-caliper-'+side,new THREE.BoxGeometry(.045,.15,.07),carbon,group);caliper.position.set(side*(width*.60+.02),.08,-.24);caliper.rotation.x=-.25;
  }
  const hub=add(which+'-wheel-hub',new THREE.CylinderGeometry(.065,.065,width*1.36,16),alloy,group);hub.rotation.z=Math.PI/2;
 }
 // Batch static details by material. Keep the main canopy glass separate for sorting.
 // Semantic ranges remain inspectable by geometry tests without hundreds of draw calls.
 bike.updateMatrixWorld(true);
 const buckets=new Map<THREE.Material,{geometry:THREE.BufferGeometry;name:string}[]>(),originals=new Set<THREE.BufferGeometry>();
 bike.traverse(object=>{if(object instanceof THREE.Mesh&&object.material!==glass){const g=object.geometry.clone().applyMatrix4(object.matrixWorld);originals.add(object.geometry);if(g.index){const flat=g.toNonIndexed();g.dispose();buckets.set(object.material,[...(buckets.get(object.material)??[]),{geometry:flat,name:object.name}]);}else buckets.set(object.material,[...(buckets.get(object.material)??[]),{geometry:g,name:object.name}]);}});
 const canopy=bike.getObjectByName('closed-jet-glass-canopy');bike.clear();if(canopy)bike.add(canopy);
 for(const [material,parts] of buckets){
  // All meshes need the same attributes; UVs are deliberately unused here.
  for(const p of parts)for(const attr of Object.keys(p.geometry.attributes))if(!['position','normal'].includes(attr))p.geometry.deleteAttribute(attr);
  const geometry=mergeGeometries(parts.map(p=>p.geometry))!;const mesh=add(material.name+'-batch',geometry,material);if(material.name==='bike-canopy-reflection')mesh.renderOrder=1;let start=0;
  mesh.userData.parts=parts.map(p=>{const count=p.geometry.getAttribute('position').count;const entry={name:p.name,start,count};start+=count;p.geometry.dispose();return entry;});
 }
 bike.traverse(object=>{if(object instanceof THREE.Mesh)repairInvalidNormals(object.geometry);});
 originals.forEach(g=>g.dispose());setFutureBikeBrake(bike,undefined,0);return bike;
}
