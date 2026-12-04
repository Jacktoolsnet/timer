import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Mesh,MeshPhysicalMaterial,MeshBasicMaterial,Vector3,Raycaster,BufferGeometry,Float32BufferAttribute} from 'three';
import {createFutureBike,BIKE_BODY_SECTIONS,BIKE_WHEELS,bikeBodyPoint,bikeFrontNoseHeight,bikeFrontArchPoint,BIKE_FRONT_ARCH_GAP,bikeRearArchPoint,BIKE_REAR_ARCH_GAP,setFutureBikeBrake} from '../src/lib/future-bike.ts';
import {VEHICLES,GARAGE_VEHICLES,bikePreviewCopy} from '../src/lib/vehicle-catalog.ts';
test('Future Bike is drivable and retains its approved garage geometry',()=>{
 assert.equal(GARAGE_VEHICLES.find(v=>v.id==='future-bike')?.previewOnly,false);
 assert.equal(VEHICLES.some(v=>(v.id as string)==='future-bike'),true);
 for(const t of Object.values(bikePreviewCopy))for(const value of Object.values(t))assert.ok(value.length>0);
 const bike=createFutureBike(),bounds=new Box3().setFromObject(bike),size=bounds.getSize(new Vector3());
 assert.equal(bike.userData.previewOnly,false);assert.ok(size.z>3.4&&size.z<3.8);assert.ok(size.x<1);assert.ok(bounds.min.y>=0&&bounds.max.y<1.8);
 const names:string[]=[];let triangles=0,meshes=0;
 bike.traverse(object=>{if(object instanceof Mesh){meshes++;const p=object.geometry.getAttribute('position');for(const value of p.array)assert.ok(Number.isFinite(value));triangles+=(object.geometry.index?.count??p.count)/3;names.push(object.name,...(object.userData.parts??[]).map((part:{name:string})=>part.name));}});
 assert.ok(meshes<=10);assert.ok(triangles<45000);
 for(const name of ['front-rounded-tyre','rear-rounded-tyre','closed-carbon-bathtub-floor','contoured-seat-back','steering-column','closed-cockpit-tub-floor','sealed-seat-rear-bulkhead','carbon-swingarm--1','front-drilled-brake-disc-1'])assert.ok(names.includes(name),name);
 for(const name of ['front-wheel-hugging-fender','rear-suspension-coil','rear-shock-damper'])assert.ok(!names.includes(name),'no exposed '+name);
 const canopy=bike.getObjectByName('closed-jet-glass-canopy') as Mesh;
 assert.ok(canopy.material instanceof MeshPhysicalMaterial);assert.equal(canopy.material.transparent,true);assert.ok(canopy.material.opacity>0&&canopy.material.opacity<.4);assert.equal(canopy.material.depthWrite,false);
 assert.equal(Object.keys(BIKE_WHEELS).length,2);assert.equal(BIKE_WHEELS.front.z>0&&BIKE_WHEELS.rear.z<0,true);
});
test('bike neon inlay follows the fairing surface on both sides rather than a detached spline',()=>{
 for(const row of BIKE_BODY_SECTIONS)for(const side of [-1,1])for(const u of [.8,1.3,2.2,2.7]){
  const panel=bikeBodyPoint(row,side,u),inlay=bikeBodyPoint(row,side,u,.002);
  assert.ok(Math.abs((inlay[0]-panel[0])*side-.002)<1e-10);assert.equal(inlay[1],panel[1]);assert.equal(inlay[2],panel[2]);
 }
});

test('bike has an uncut nose curving down around the front tyre and a low, elongated glass canopy',()=>{
 const nose=BIKE_BODY_SECTIONS.at(-1)!;assert.equal(nose[1],0);assert.ok(nose[0]>BIKE_WHEELS.front.z+.40);assert.ok(nose[2]<.82);assert.equal(nose[2],nose[3]);
 const canopy=createFutureBike().getObjectByName('closed-jet-glass-canopy') as Mesh;
 const bounds=new Box3().setFromObject(canopy);assert.ok(bounds.max.y<1.38);assert.ok(bounds.max.z-bounds.min.z>2.5);
 assert.ok(BIKE_BODY_SECTIONS.filter(r=>r[0]>-.5&&r[0]<.7).every(r=>r[3]<.28),'low raked keel between the wheel arches');
});

test('closed cockpit floor and rear bulkhead block a view into the chassis',()=>{
 const bike=createFutureBike();
 const part=(name:string)=>{
  for(const object of bike.children)if(object instanceof Mesh){
   const range=object.userData.parts?.find((p:{name:string})=>p.name===name);if(!range)continue;
   const positions=object.geometry.getAttribute('position'),geometry=new BufferGeometry();
   geometry.setAttribute('position',new Float32BufferAttribute(Array.from(positions.array.slice(range.start*3,(range.start+range.count)*3)),3));
   const mesh=new Mesh(geometry,object.material);mesh.updateMatrixWorld();return mesh;
  }throw Error('Missing '+name);
 };
 const floor=part('closed-cockpit-tub-floor'),back=part('sealed-seat-rear-bulkhead');
 for(const x of [-.10,0,.10]){
  const down=new Raycaster(new Vector3(x,1.1,0),new Vector3(0,-1,0));assert.ok(down.intersectObject(floor).length>0,'opaque cockpit floor');
  const aft=new Raycaster(new Vector3(x,.98,-.40),new Vector3(0,0,-1));assert.ok(aft.intersectObject(back).length>0,'sealed aft wall');
 }
});

test('nose and integrated lower front fairing follow the tyre radius with a controlled gap',()=>{
 const wheel=BIKE_WHEELS.front;
 for(const row of BIKE_BODY_SECTIONS.filter(r=>r[0]>=1.17)){
  const radius=Math.hypot(row[0]-wheel.z,row[2]-.51);assert.ok(Math.abs(radius-(wheel.radius+.030))<1e-10);
  assert.equal(row[2],bikeFrontNoseHeight(row[0]));
 }
 for(const side of [-1,1])for(let i=0;i<=44;i++){
  const angle=-2.15+i/44*2.15,p=bikeFrontArchPoint(angle,side,0);
  assert.ok(Math.abs(Math.hypot(p[2]-wheel.z,p[1]-.51)-(wheel.radius+BIKE_FRONT_ARCH_GAP))<1e-10);
  assert.ok(Math.abs(p[0])>wheel.width/2+.015);
  for(const t of [0,.25,.5,.75,1]){const q=bikeFrontArchPoint(angle,side,t);for(const value of q)assert.ok(Number.isFinite(value));assert.ok(Math.hypot(q[2]-wheel.z,q[1]-.51)>=wheel.radius+BIKE_FRONT_ARCH_GAP-1e-9);}
 }
});

test('rendered nose skin stays close to the front tyre without cutting into it',()=>{
 const bike=createFutureBike(),wheel=BIKE_WHEELS.front;let checked=0;
 for(const object of bike.children)if(object instanceof Mesh){
  const part=object.userData.parts?.find((p:{name:string})=>p.name==='manta-nose-deck');if(!part)continue;
  const position=object.geometry.getAttribute('position');
  for(let i=part.start;i<part.start+part.count;i++){
   const z=position.getZ(i);if(z<1.17)continue;
   const radius=Math.hypot(z-wheel.z,position.getY(i)-.51);assert.ok(radius>wheel.radius+.020&&radius<wheel.radius+.060);checked++;
  }
 }assert.ok(checked>100);
});

test('rear lower fairing hugs the forward/lower tyre radius and remains integrated in the body',()=>{
 const bike=createFutureBike(),wheel=BIKE_WHEELS.rear;
 const names=bike.children.flatMap(m=>(m.userData.parts??[]).map((part:{name:string})=>part.name));
 for(const side of [-1,1]){
  assert.ok(names.includes('integrated-lower-rear-wheel-return-'+side));
  assert.ok(names.includes('integrated-upper-rear-wheel-return-'+side));
  for(let i=0;i<=44;i++){
   const angle=-2.15+i/44*2.15,p=bikeRearArchPoint(angle,side,0);
   assert.ok(p[2]>=wheel.z,'opening stays on the forward side of the rear tyre');
   assert.ok(Math.abs(Math.hypot(p[2]-wheel.z,p[1]-.51)-(wheel.radius+BIKE_REAR_ARCH_GAP))<1e-10);
   assert.ok(Math.abs(p[0])>wheel.width/2+.015);
   for(const t of [0,.25,.5,.75,1]){const q=bikeRearArchPoint(angle,side,t);for(const v of q)assert.ok(Number.isFinite(v));assert.ok(Math.hypot(q[2]-wheel.z,q[1]-.51)>=wheel.radius+BIKE_REAR_ARCH_GAP-1e-9);}
  }
 }
});

test('rear V brake lamp is separate from trim, supports braking and emergency pulses and is instance-local',()=>{
 const bike=createFutureBike(),other=createFutureBike();
 const lamp=bike.getObjectByName('bike-brake-red-batch') as Mesh;assert.ok(lamp);
 const colour=()=>{const m=lamp.material;assert.ok(!Array.isArray(m)&&'color' in m);return (m as import('three').MeshBasicMaterial).color.clone();};
 const baseline=colour(),trim=bike.getObjectByName('bike-magenta-batch') as Mesh,trimColour=(trim.material as import('three').MeshBasicMaterial).color.clone();
 const names=bike.children.flatMap(m=>(m.userData.parts??[]).map((p:{name:string})=>p.name));
 for(const name of ['integrated-rear-brake-housing','sealed-rear-brake-backing','rear-brake-lens--1','rear-brake-lens-1'])assert.ok(names.includes(name));
 setFutureBikeBrake(bike,{level:1,hold:0},0);assert.equal(bike.userData.brakeBrightness,1.1);assert.ok(colour().r>baseline.r*3);
 setFutureBikeBrake(bike,{level:2,hold:0},0);const bright=colour();setFutureBikeBrake(bike,{level:2,hold:0},.3);assert.ok(bright.r>colour().r*3.5);
 setFutureBikeBrake(bike,{level:2,hold:0},.3,true);assert.equal(bike.userData.brakeBrightness,1.1);
 assert.deepEqual((trim.material as import('three').MeshBasicMaterial).color,trimColour);assert.equal(other.userData.brakeBrightness,.3);
 setFutureBikeBrake(bike,undefined,0);assert.deepEqual(colour(),baseline);
});

test('rider variant keeps the approved fairing and canopy with only a subtle glass overlay',()=>{
 const garage=createFutureBike(),rider=createFutureBike({cockpit:true});
 for(const name of ['bike-titanium-batch','closed-jet-glass-canopy']){
  const original=garage.getObjectByName(name) as Mesh,inside=rider.getObjectByName(name) as Mesh;
  assert.ok(original&&inside,name);assert.deepEqual(inside.geometry.getAttribute('position').array,original.geometry.getAttribute('position').array);
 }
 assert.ok(garage.getObjectByName('closed-jet-glass-canopy'));
 assert.ok(rider.getObjectByName('closed-jet-glass-canopy'));
 const reflection=rider.getObjectByName('bike-canopy-reflection-batch') as Mesh;
 assert.ok(reflection);assert.equal(garage.getObjectByName('bike-canopy-reflection-batch'),undefined);
 assert.deepEqual(reflection.userData.parts.map((p:{name:string})=>p.name),['canopy-inner-reflection-0.2','canopy-inner-reflection-0.8']);
 const material=reflection.material as import('three').MeshBasicMaterial;
 assert.equal(material.depthWrite,false);assert.equal(material.forceSinglePass,true);assert.ok(material.opacity<=.1);assert.equal(reflection.renderOrder,1);
 rider.traverse(object=>{if(object instanceof Mesh)for(const m of Array.isArray(object.material)?object.material:[object.material])assert.equal(m.transparent,['closed-jet-glass-canopy','bike-canopy-reflection-batch'].includes(object.name),'only canopy glass and its two highlights are transparent');});
});

test('traffic bike rear contour is red and synchronized with braking, without changing the rider model',()=>{
 const bike=createFutureBike({traffic:true}),garage=createFutureBike(),rider=createFutureBike({cockpit:true,traffic:true});
 const beacon=bike.getObjectByName('bike-rear-visibility-batch') as Mesh;
 assert.ok(beacon);assert.ok(beacon.material instanceof MeshBasicMaterial);
 const material=beacon.material;assert.equal(material.fog,false);assert.equal(material.toneMapped,false);assert.equal(material.transparent,false);
 assert.ok(material.color.r>.25&&material.color.g<.1&&material.color.b<.1);assert.equal(beacon.userData.parts[0].name,'rear-visibility-outline');
 const bounds=new Box3().setFromObject(beacon);assert.ok(bounds.max.z< -1.61);assert.ok(bounds.min.y>1.08);
 assert.equal(garage.getObjectByName('bike-rear-visibility-batch'),undefined);assert.equal(rider.getObjectByName('bike-rear-visibility-batch'),undefined);
 const paint=(bike.getObjectByName('bike-titanium-batch') as Mesh).material as MeshPhysicalMaterial;
 assert.equal(paint.emissiveIntensity,.65);assert.ok(paint.emissive.getHex()>0);
 const before=material.color.clone();setFutureBikeBrake(bike,{level:2,hold:0},0);assert.ok(material.color.r>before.r*3.5);setFutureBikeBrake(bike,{level:2,hold:0},.3);
 assert.deepEqual(material.color,before,'low pulse returns to the visible red tail level');
});


test('upper rear-deck tail lamps are red like the lower brake lenses, never HDR magenta trim',()=>{
 for(const traffic of [false,true]){
  const bike=createFutureBike({traffic}),red=bike.getObjectByName('bike-brake-red-batch') as Mesh;
  const trim=bike.getObjectByName('bike-magenta-batch') as Mesh;
  const names=(mesh:Mesh)=>(mesh.userData.parts??[]).map((part:{name:string})=>part.name);
  for(const name of ['tail-light--1','tail-light-1']){
   assert.ok(names(red).includes(name),'upper tail lamp belongs to the red signal');
   assert.ok(!names(trim).includes(name),'upper tail lamp is not a white-blooming accent');
  }
  assert.ok(names(red).includes('rear-brake-lens-1'));
  for(const level of [0,1,2] as const){
   setFutureBikeBrake(bike,{level,hold:.35},0);
   const material=red.material as MeshBasicMaterial;
   assert.ok(material.color.r>material.color.g*10&&material.color.r>material.color.b*10);
   assert.ok(material.color.r<=1.1,'upper and lower signals keep bounded red radiance');
  }
 }
});
