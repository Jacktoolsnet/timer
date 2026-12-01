import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {BIOMES,REGION_LENGTH,biomeAt,biomeBlend,roadAt,roadHeading,roadBend,cornerSpeed,endlessSurface} from '../src/lib/race-course.ts';
import {terrainHeight} from '../src/lib/race-landscape.ts';
import {createBiomeScenery,insideTunnel} from '../src/lib/biome-scenery.ts';
import {createRaceRoad} from '../src/lib/race-road.ts';
import {createCheckpointRun,stepCheckpointRun} from '../src/lib/checkpoint-run.ts';
import {createRace,emptyControls,stepRace,FIXED_STEP} from '../src/lib/race-engine.ts';
const itinerary=(seed:number)=>Array.from({length:61},(_,i)=>biomeAt(i*REGION_LENGTH,seed));
test('seeded itinerary visits all ten habitats once per bag, without immediate repeats',()=>{
 for(const seed of [0,1,8417,4294967295]){
  const regions=itinerary(seed);assert.equal(regions[0],'neon');assert.deepEqual(regions,itinerary(seed));
  for(let i=1;i<regions.length;i++)assert.notEqual(regions[i],regions[i-1]);
  for(let i=1;i<regions.length;i+=BIOMES.length)assert.deepEqual([...regions.slice(i,i+BIOMES.length)].sort(),[...BIOMES].sort());
 }
 assert.notDeepEqual(itinerary(1),itinerary(2));
});
test('all habitat joins share continuous position, heading, curvature and palette blend',()=>{
 for(const seed of [1,8417,188163])for(let i=1;i<25;i++){
  const s=i*REGION_LENGTH,a=roadAt(s-.001,seed),b=roadAt(s+.001,seed);
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.002);
  assert.ok(Math.abs(roadHeading(s-.001,seed)-roadHeading(s+.001,seed))<.0001);
  assert.ok(Math.abs(roadBend(s-.001,seed)-roadBend(s+.001,seed))<.0001);
  const left=biomeBlend(s-.001,seed),right=biomeBlend(s+.001,seed);
  assert.deepEqual(left.map(b=>b.biome),right.map(b=>b.biome));
  assert.ok(Math.abs(left[0].weight-right[0].weight)<.0001);
 }
 for(let s=0;s<18000;s+=17){const blend=biomeBlend(s);assert.ok(Math.abs(blend.reduce((sum,b)=>sum+b.weight,0)-1)<1e-10);assert.ok(blend.every(b=>b.weight>=0&&b.weight<=1));}
});
test('mountain bends require slower cornering than the open desert, with finite long-distance samples',()=>{
 const peaks:Record<string,number>={},limits:Record<string,number>={};
 for(let s=0;s<13200;s+=5){const biome=biomeAt(s);peaks[biome]=Math.max(peaks[biome]??0,Math.abs(roadBend(s)));limits[biome]=Math.min(limits[biome]??350,cornerSpeed(s)*3.6);}
 assert.ok(peaks.mountains>peaks.desert*1.7);assert.ok(limits.mountains<220);assert.ok(limits.desert>250);
 for(const seed of [0,8417,492311])for(const s of [1e5,1e8,1e9]){const p=roadAt(s,seed);assert.ok(Number.isFinite(p.x+p.y+roadHeading(s,seed)));assert.ok(Math.abs(roadHeading(s,seed))<.85);}
});
test('scenery has real enclosing tunnels, coastal water and bounded recycled instance pools',()=>{
 const scenery=createBiomeScenery(new THREE.Scene()),counts=new Map<string,number>();
 const tunnel=scenery.group.getObjectByName('tunnel-shell') as THREE.Mesh;
 const sea=scenery.group.getObjectByName('coastal-sea') as THREE.Mesh;
 scenery.group.traverse(object=>{if(object instanceof THREE.InstancedMesh)counts.set(object.name,object.instanceMatrix.count)});
 const seen=new Set<string>();
 for(let r=0;r<25;r++){
  const s=r*1200+600,biome=biomeAt(s);seen.add(biome);scenery.update(s,8417,12);
  assert.equal(scenery.group.userData.biome,biome);
  scenery.group.traverse(object=>{
   if(object instanceof THREE.InstancedMesh){assert.ok(object.count<=counts.get(object.name)!);assert.ok(Array.from(object.instanceMatrix.array).every(Number.isFinite));}
   if(object instanceof THREE.Mesh)assert.ok(Array.from(object.geometry.attributes.position.array).every(Number.isFinite));
  });
  assert.equal(insideTunnel(s),biome==='tunnel');
  if(biome==='tunnel'){assert.ok(tunnel.geometry.drawRange.count>100);for(const side of [-1,1])assert.ok(terrainHeight(s,13,side)<0,'Terrain must not protrude through the tunnel walls');}
  if(biome==='coast')assert.ok(Array.from(sea.geometry.attributes.waterMask.array).some(n=>n>.99));
 }
 assert.equal(seen.size,BIOMES.length);
});
test('seeded road render and simulation use the same road throughout every region',()=>{
 const scene=new THREE.Scene(),road=createRaceRoad(scene,new THREE.MeshBasicMaterial());
 const surface=road.group.getObjectByName('asphalt') as THREE.Mesh;
 for(let region=1;region<=10;region++)for(const seed of [8417,163]){
  const distance=region*1200+605;road.update(distance,seed);
  const s=Math.floor(distance/8)*8-240,positions=surface.geometry.attributes.position;
  const edge=endlessSurface(s,-10,0,seed);assert.ok(Math.abs(positions.getX(0)-edge.x)<.0001);assert.ok(Math.abs(positions.getY(0)-edge.y)<.0001);
  assert.equal(positions.getZ(0)+road.group.position.z,s-distance);
  const race=createRace(seed);race.traffic=[];race.distance=distance;race.heading=roadHeading(distance,seed);race.speed=45;
  for(let i=0;i<30;i++)stepRace(race,emptyControls(),FIXED_STEP);
  assert.ok(Math.abs(race.offset)<2);
 }
});
test('slowing for the pass avoids rails that a full-speed line clips',()=>{
 function pass(kmh:number){
  const race=createRace();race.distance=Array.from({length:11},(_,i)=>i*1200).find(s=>biomeAt(s)==='mountains')!;race.traffic=[];race.heading=roadHeading(race.distance);race.speed=kmh/3.6;race.boostLast=Infinity;let rails=0;
  const end=race.distance+1200;
  while(race.distance<end&&race.elapsed<60){
   const target=roadHeading(race.distance+race.speed*.4)-race.offset*.02,error=target-race.heading;
   stepRace(race,{...emptyControls(),left:error<-.012,right:error>.012,holdSpeed:true},FIXED_STEP);
   if(race.rail)rails++;
  }
  return {race,rails,end};
 }
 const fast=pass(350),controlled=pass(220);
 assert.ok(fast.rails>0);assert.equal(controlled.rails,0);assert.ok(controlled.race.distance>=controlled.end);
});
test('habitat props and water stay world-anchored when their moving window recycles',()=>{
 const scenery=createBiomeScenery(new THREE.Scene());
 const sea=scenery.group.getObjectByName('coastal-sea') as THREE.Mesh;
 const coast=Array.from({length:11},(_,i)=>i*1200+600).find(s=>biomeAt(s)==='coast')!,tunnelAt=Array.from({length:11},(_,i)=>i*1200+600).find(s=>biomeAt(s)==='tunnel')!;
 scenery.update(coast);const positions=sea.geometry.attributes.position;
 const old=[positions.getX(6),positions.getY(6)];
 scenery.update(coast+20);assert.deepEqual([positions.getX(0),positions.getY(0)],old);
 const lamps=scenery.group.getObjectByName('habitat-neon-trim') as THREE.InstancedMesh;
 // Every tunnel rib is anchored to absolute 24 m spacing, not its recycled row number.
 scenery.update(tunnelAt);const before=new Map<string,THREE.Matrix4>();
 for(let i=0;i<lamps.count;i++){const m=new THREE.Matrix4();lamps.getMatrixAt(i,m);m.elements[14]+=tunnelAt+scenery.group.position.z;before.set(m.elements[14]+':'+m.elements[12]+':'+m.elements[13],m);}
 scenery.update(tunnelAt+20);let shared=0;
 for(let i=0;i<lamps.count;i++){
  const m=new THREE.Matrix4();lamps.getMatrixAt(i,m);m.elements[14]+=tunnelAt+20+scenery.group.position.z;
  const previous=before.get(m.elements[14]+':'+m.elements[12]+':'+m.elements[13]);if(previous){for(let j=0;j<16;j++)assert.ok(Math.abs(m.elements[j]-previous.elements[j])<.0001);shared++;}
 }
 assert.ok(shared>100);
});

test('braking for corners leaves enough checkpoint time to experience every habitat',()=>{
 for(const seed of [8417,123]){
  const run=createCheckpointRun(seed),race=run.race,seen=new Set<string>();race.traffic=[];race.boostLast=Infinity;
  // Test-only driver: no teleporting, time grants or player-side automatic steering.
  for(let frame=0;frame<24000&&run.phase!=='finished'&&race.distance<22000;frame++){
   const heading=roadHeading(race.distance+race.speed*.4,seed)-race.offset*.02,error=heading-race.heading;
   const target=cornerSpeed(race.distance+20,seed);
   stepCheckpointRun(run,{...emptyControls(),left:error<-.012,right:error>.012,gas:race.speed<target-1,brake:race.speed>target+1},FIXED_STEP);
   seen.add(biomeAt(race.distance,seed));
  }
  assert.equal(seen.size,BIOMES.length);assert.equal(run.phase,'racing');assert.ok(race.distance>=22000);assert.ok(run.timeLeft>0);
 }
});
