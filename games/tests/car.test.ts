import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,MeshBasicMaterial,MeshStandardMaterial,Box3,Vector3,Matrix4,PerspectiveCamera,Raycaster} from 'three';
import {createCarWorkshop} from '../src/lib/race-car.ts';
import {CAR_WIDTH,CAR_GAP,PLAYER_LIMIT,ROAD_HALF_WIDTH,roadAt} from '../src/lib/race-engine.ts';

test('cockpit gloves and live instrument screen are mounted to the steering wheel',()=>{
 const driver=createCarWorkshop().cockpit();
 for(const name of ['left-racing-glove','right-racing-glove','steering-speed-display'])assert.equal(driver.group.getObjectByName(name)?.parent,driver.steering);
 for(const steer of [-1,0,1]){
  driver.update(80,100,steer,true);
  assert.equal(driver.steering.rotation.z,-steer*.24);
  const gloves=['left-racing-glove','right-racing-glove'].map(name=>driver.group.getObjectByName(name)!);
  assert.ok(gloves[0].position.x<0&&gloves[1].position.x>0);
 }
});

test('G bars grow independently from the neutral middle in all four directions',()=>{
 const workshop=createCarWorkshop(),driver=workshop.cockpit(),other=workshop.cockpit();
 const colors=(vertical=false)=>Array.from({length:9},(_,i)=>((driver.group.getObjectByName((vertical?'cockpit-longitudinal-g-led-':'cockpit-g-led-')+i) as Mesh).material as MeshBasicMaterial).color.getHexString());
 const neutral=Array.from({length:9},(_,i)=>i===4?'809aaa':'142333');
 driver.update(97,500,0,true);assert.deepEqual(colors(),neutral);assert.deepEqual(colors(true),neutral);
 for(const sign of [-1,1]){
  driver.update(30,500,0,true,{lateral:sign*2,longitudinal:0,total:2});
  assert.deepEqual(colors(true),neutral);
  for(let i=0;i<9;i++)if(i!==4)assert.equal(colors()[i]!=='142333',Math.sign(i-4)===sign);
  driver.update(30,500,0,true,{lateral:0,longitudinal:sign*5,total:5});
  assert.deepEqual(colors(),neutral);
  for(let i=0;i<9;i++)if(i!==4)assert.equal(colors(true)[i]!=='142333',Math.sign(i-4)===sign);
 }
 assert.notEqual((driver.group.getObjectByName('cockpit-g-led-0') as Mesh).material,(other.group.getObjectByName('cockpit-g-led-0') as Mesh).material);
 driver.update(30,500,1,true);assert.deepEqual(colors(),neutral);assert.deepEqual(colors(true),neutral);
});
test('slicks use stationary soft reflections instead of spinning markings',()=>{
 const driver=createCarWorkshop().cockpit();
 for(const distance of [0,10,1000000]){
  driver.update(60,distance,.6,true);let reflections=0,wheels=0;
  driver.group.traverse(object=>{
   if(object.name==='slick-light-reflection'){reflections++;assert.equal(object.rotation.x,0);const mesh=object as Mesh;assert.ok(mesh.material&&!Array.isArray(mesh.material)&&mesh.material.transparent);}
   if(object.name==='steerable-slick'){wheels++;assert.equal(object.rotation.y,-.6*.14);assert.equal(object.children[0].rotation.x,0);}
  });
  assert.equal(wheels,2);assert.equal(reflections,2);
 }
});
test('opponents have four slicks and finite, bounded reusable geometry',()=>{
 const workshop=createCarWorkshop();
 for(let i=0;i<3;i++){
  const car=workshop.traffic(i);let wheels=0,meshes=0;
  car.traverse(object=>{if(object.name==='steerable-slick')wheels++;if(object instanceof Mesh){meshes++;assert.ok(Array.from(object.geometry.attributes.position.array).every(Number.isFinite));}});
  assert.equal(wheels,4);assert.ok(meshes<25);
 }
});

test('batched opponent front wings clear both real tyre meshes and fit the collision hull in overtaking poses',()=>{
 const workshop=createCarWorkshop();
 for(let colour=0;colour<3;colour++)for(const yaw of [0,.6,-.6]){
  const car=workshop.traffic(colour);car.position.set(12,3,-10);car.rotation.set(.08,yaw,-.03);car.updateMatrixWorld(true);
  const inverse=new Matrix4().copy(car.matrixWorld).invert(),wing=car.getObjectByName('formula-front-wing')!;
  const wingBounds=new Box3(),tyres=[new Box3(),new Box3()];let penetrations=0;
  car.traverse(object=>{
   if(!(object instanceof Mesh)||object.name==='opponent-underglow')return;
   const matrix=new Matrix4().multiplyMatrices(inverse,object.matrixWorld),positions=object.geometry.attributes.position;
   for(let i=0;i<positions.count;i++){
    const p=new Vector3().fromBufferAttribute(positions,i).applyMatrix4(matrix);
    if(object.parent===wing){
     wingBounds.expandByPoint(p);
     if(Math.abs(Math.abs(p.x)-.99)<.07&&Math.hypot(p.y-.46,p.z-1.25)<.4)penetrations++;
    }else for(let side=0;side<2;side++){
     // Recover front-tyre vertices from the actual material-batched model,
     // rather than trusting empty wheel groups or a separate metadata box.
     const x=side===0?-.99:.99;
     if(Math.abs(p.x-x)<=.25&&Math.abs(p.y-.46)<=.47&&Math.abs(p.z-1.25)<=.47)tyres[side].expandByPoint(p);
    }
   }
  });
  assert.equal(penetrations,0,'flap vertices must not enter either tyre tread');
  for(const tyre of tyres){
   assert.ok(tyre.getSize(new Vector3()).z>.9,'real tyre geometry was measured');
   assert.ok(wingBounds.min.z-tyre.max.z>.12,'all flaps/endplates remain ahead of the tyres');
  }
  assert.ok(wingBounds.max.z<CAR_GAP/2&&wingBounds.min.x> -CAR_WIDTH/2&&wingBounds.max.x<CAR_WIDTH/2);
 }
});


test('low-speed wheel and glove angles increase without moving the cockpit',()=>{
 const driver=createCarWorkshop().cockpit();driver.update(60,0,1,true);
 const fast=Math.abs(driver.steering.rotation.z);driver.update(0,0,1,true);
 assert.ok(Math.abs(driver.steering.rotation.z)>fast);
 assert.equal(driver.group.position.length(),0);
 driver.group.traverse(object=>{if(object.name==='steerable-slick')assert.ok(Math.abs(object.rotation.y)>.4);});
});


test('opponents have steady HDR contours, larger rear beacons and a soft road glow',()=>{
 const workshop=createCarWorkshop();
 for(let i=0;i<3;i++){
  const car=workshop.traffic(i);
  const contours=car.getObjectByName('opponent-light-contours') as Mesh;
  const beacon=car.getObjectByName('opponent-rear-beacon') as Mesh;
  for(const mesh of [contours,beacon]){
   assert.ok(mesh?.material instanceof MeshBasicMaterial);
   const color=(mesh.material as MeshBasicMaterial).color;
   assert.ok(Math.max(color.r,color.g,color.b)>2,'lighting must exceed the bloom threshold');
  }
  const body=car.getObjectByName('opponent-body') as Mesh;
  assert.ok((body.material as MeshStandardMaterial).emissiveIntensity>=.25);
  const glow=car.getObjectByName('opponent-underglow') as Mesh;
  const material=glow.material as MeshBasicMaterial;
  assert.ok(material.transparent&&!material.depthWrite&&material.map);
  assert.ok(material.opacity>0&&material.opacity<=.4);
  assert.equal(glow.position.y,.025);
 }
});
test('each opponent has an independent red brake matrix; steady visibility lighting never blinks',()=>{
 const workshop=createCarWorkshop(),a=workshop.traffic(0),b=workshop.traffic(1);
 const material=(group:typeof a,name:string)=>(group.getObjectByName(name) as Mesh).material as MeshBasicMaterial;
 const left=material(a,'opponent-brake-light'),right=material(b,'opponent-brake-light');
 const baseline=right.color.r,beacon=material(a,'opponent-rear-beacon').color.clone();
 assert.notEqual(left,right);
 workshop.updateTrafficBrake(a,{level:1,hold:.35},0);
 assert.ok(left.color.r>3);assert.ok(left.color.r>left.color.g*10);assert.equal(right.color.r,baseline);
 workshop.updateTrafficBrake(a,{level:2,hold:.35},.3);assert.ok(left.color.r<1);
 workshop.updateTrafficBrake(a,{level:2,hold:.35},.5);assert.ok(left.color.r>4);
 workshop.updateTrafficBrake(a,{level:2,hold:.35},.3,true);assert.ok(left.color.r>3);
 assert.ok(material(a,'opponent-rear-beacon').color.equals(beacon));
});

test('player and all opponent colours share a rigid multi-element front wing with only three draw calls',()=>{
 const workshop=createCarWorkshop(),driver=workshop.cockpit();
 for(const car of [driver.group,...[0,1,2].map(i=>workshop.traffic(i))]){
  const wing=car.getObjectByName('formula-front-wing');assert.ok(wing);
  const bounds=new Box3().setFromObject(wing),size=bounds.getSize(new Vector3());
  assert.ok(size.x>2.65&&size.x<CAR_WIDTH);
  assert.ok(size.z>.6&&size.z<.7);assert.ok(size.y>.35);
  let meshes=0,lit=false;
  wing.traverse(object=>{if(object instanceof Mesh){meshes++;if(object.material instanceof MeshBasicMaterial)lit=true;}});
  assert.equal(meshes,3);assert.ok(lit);
  if(car===driver.group){assert.ok(bounds.max.z<-3,'wing is ahead of the front tyres');assert.ok(bounds.min.y> -1.3&&bounds.max.y<-.65,'wing is near the tyre ground plane, below the nose');}
  else {assert.ok(bounds.min.y>0&&bounds.min.y<.15,'wing stays just above the road');assert.ok(bounds.max.z<CAR_GAP/2,'wing stays inside the collision footprint');}
 }
 const wing=driver.group.getObjectByName('formula-front-wing')!;
 const before=new Box3().setFromObject(wing);
 for(const steer of [-1,0,1]){driver.update(90,1234,steer,true);assert.deepEqual(new Box3().setFromObject(wing),before);}
});

test('front-wing tips extend slightly beyond straight tyres while fitting inside the solid collision width',()=>{
 const driver=createCarWorkshop().cockpit(),tyres=new Box3();
 driver.group.traverse(object=>{if(object.name==='steerable-slick')tyres.union(new Box3().setFromObject(object));});
 const wing=new Box3().setFromObject(driver.group.getObjectByName('formula-front-wing')!);
 for(const excess of [tyres.min.x-wing.min.x,wing.max.x-tyres.max.x])assert.ok(excess>.08&&excess<.2);
 assert.ok(wing.max.x<CAR_WIDTH/2&&wing.min.x> -CAR_WIDTH/2);
 assert.ok(PLAYER_LIMIT+wing.max.x<=ROAD_HALF_WIDTH);
});

test('aerodynamic nose is closed, narrows and slopes down to the low front wing',()=>{
 const nose=createCarWorkshop().cockpit().group.getObjectByName('formula-aero-nose') as Mesh;
 assert.ok(nose);const positions=nose.geometry.attributes.position,index=nose.geometry.index!;
 const tip=new Box3(),base=new Box3(),edges=new Map<string,number>();
 for(let i=0;i<positions.count;i++){
  const point=new Vector3().fromBufferAttribute(positions,i);assert.ok(point.toArray().every(Number.isFinite));
  if(point.z< -3.8)tip.expandByPoint(point);if(point.z> -2.8)base.expandByPoint(point);
 }
 assert.ok(tip.max.y<base.max.y-.3);assert.ok(tip.getSize(new Vector3()).x<base.getSize(new Vector3()).x*.5);
 assert.ok(tip.min.y> -1.12,'tip joins above the wing, never through its underside');
 for(let i=0;i<index.count;i+=3)for(let j=0;j<3;j++){
  const a=index.getX(i+j),b=index.getX(i+(j+1)%3),key=Math.min(a,b)+':'+Math.max(a,b);edges.set(key,(edges.get(key)??0)+1);
 }
 assert.ok([...edges.values()].every(count=>count===2),'nose has no open ends or missing faces');
});

test('opaque safety cell blocks road sightlines behind and below the wheel in every steering position',()=>{
 const driver=createCarWorkshop().cockpit(),cell=driver.group.getObjectByName('formula-safety-cell')!;
 assert.ok(cell&&cell.parent===driver.group);
 cell.traverse(object=>{if(object instanceof Mesh){
  const material=object.material as MeshStandardMaterial;assert.equal(material.transparent,false);assert.equal(material.opacity,1);
 }});
 for(const steer of [-1,0,1]){
  driver.update(0,123,steer,true);driver.group.updateMatrixWorld(true);let cellHits=0;
  for(let x=-.3;x<=.301;x+=.05)for(let y=-.8;y<=-.349;y+=.05){
   const hit=new Raycaster(new Vector3(),new Vector3(x,y,-1).normalize()).intersectObject(driver.group,true)[0];
   assert.ok(hit,`road must not be visible inside the cockpit (${steer}, ${x}, ${y})`);
   if(hit.object.parent===cell)cellHits++;
  }
  assert.ok(cellHits>=5,'new interior itself closes the gaps, not just the steering wheel');
 }
});

test('low cockpit wing has exposed tips without drawing over the nose or tyres',()=>{
 for(const aspect of [16/9,348/420]){
  const driver=createCarWorkshop().cockpit(),scale=Math.max(1,1.3/aspect);
  const camera=new PerspectiveCamera(2*Math.atan(Math.tan(70*Math.PI/360)*scale)*180/Math.PI,aspect,.08,1600);
  camera.position.set(0,1.45,0);camera.lookAt(0,roadAt(45).y-14,45);camera.add(driver.group);
  driver.group.position.y=-(scale-1)*.22;camera.updateMatrixWorld(true);
  // Cockpit has a separate depth pass; test its internal self-occlusion, not world asphalt.
  const wing=driver.group.getObjectByName('formula-front-wing')!,visible=[0,0],ray=new Raycaster();
  wing.traverse(object=>{
   if(!(object instanceof Mesh))return;
   const positions=object.geometry.attributes.position;
   for(let i=0;i<positions.count;i+=3){
    const point=new Vector3();for(let j=0;j<3;j++)point.add(new Vector3().fromBufferAttribute(positions,i+j));
    point.multiplyScalar(1/3).applyMatrix4(object.matrixWorld);
    const projected=point.clone().project(camera);if(Math.abs(projected.x)>=1||Math.abs(projected.y)>=1)continue;
    ray.set(camera.position,point.clone().sub(camera.position).normalize());
    const hit=ray.intersectObjects([driver.group],true)[0];
    if(hit?.object.parent===wing)visible[projected.x<0?0:1]++;
   }
  });
  assert.ok(visible.every(count=>count>20),`both wing halves must be visible at aspect ${aspect}: ${visible}`);
 }
});
