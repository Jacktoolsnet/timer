import {renderedRoadSurface} from '../src/lib/endless-road-surface.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {BIOMES,biomeAt,REGION_LENGTH,roadBank,roadCurvature,roadHeading,endlessSurface,endlessGripYaw,endlessCornerSpeed} from '../src/lib/race-course.ts';
import {createBankedScenery,roadsideLot} from '../src/lib/banked-scenery.ts';
import {endlessPose} from '../src/lib/endless-pose.ts';
import {createRaceRoad} from '../src/lib/race-road.ts';
import {createBoostStrips} from '../src/lib/boost-strips.ts';
import {createRace,emptyControls,stepRace,FIXED_STEP} from '../src/lib/race-engine.ts';
import {boostPadsBetween} from '../src/lib/boost-layout.ts';
import {terrainHeight} from '../src/lib/race-landscape.ts';
import {createRacingLine} from '../src/lib/racing-line.ts';
import {blindSpots} from '../src/lib/blind-spot.ts';
import {courseCopy} from '../src/lib/course-copy.ts';
const regions=Array.from({length:11},(_,i)=>i*REGION_LENGTH);
const starts=['canyon','energy'].map(b=>regions.find(s=>biomeAt(s)===b)!);
const steep=(start:number)=>Array.from({length:121},(_,i)=>start+i*10).reduce((a,b)=>Math.abs(roadBank(a))>Math.abs(roadBank(b))?a:b);
test('both new regions are localized, substantially banked in both directions and flat at every join',()=>{
 for(const lang of Object.values(courseCopy))for(const b of BIOMES)assert.ok(lang.regionNames[b]);
 for(const start of starts){
  const banks=Array.from({length:241},(_,i)=>roadBank(start+i*5));
  assert.ok(Math.max(...banks)>.13);assert.ok(Math.min(...banks)<-.13);
  for(const s of [start,start+REGION_LENGTH]){assert.ok(Math.abs(roadBank(s))<1e-10);assert.ok(Math.abs(roadBank(s-.01)-roadBank(s+.01))<1e-8);}
  for(let i=1;i<banks.length;i++)assert.ok(Math.abs(banks[i]-banks[i-1])<.09);
 }
 for(const s of regions)if(!starts.includes(s))assert.equal(roadBank(s+600),0);
});
test('surface, guardrails, lane furniture and camera share the same rolled cross-section',()=>{
 const road=createRaceRoad(new THREE.Scene(),new THREE.MeshBasicMaterial());
 for(const start of starts){
  const s=Math.floor(steep(start)/8)*8;road.update(s);
  const surface=road.group.getObjectByName('asphalt') as THREE.Mesh,positions=surface.geometry.attributes.position,index=30*6;
  const expected=endlessSurface(s,-10);assert.ok(Math.abs(positions.getX(index)-expected.x)<1e-4);assert.ok(Math.abs(positions.getY(index)-expected.y)<1e-4);
  const pose=endlessPose(s,4,roadHeading(s)),point=endlessSurface(s,-4);
  assert.ok(pose.position.distanceTo(new THREE.Vector3(point.x,point.y,0))<1e-9);
  assert.ok(pose.up.y>.8);assert.ok(Math.abs(pose.up.dot(pose.forward))<1e-10);assert.ok(Math.abs(pose.right.dot(pose.up))<1e-10);
  assert.ok(Math.abs(pose.up.x)>.1);
  for(const side of [-1,1])assert.ok(terrainHeight(s,10.8,side)<endlessSurface(s,side*10.8).y-endlessSurface(s).y-1);
 }
});
test('banking supports the outside tyre load, not an automatic turn; speed and yaw use the same budget',()=>{
 for(const start of starts){const s=steep(start),bank=roadBank(s),curve=roadCurvature(s),speed=endlessCornerSpeed(curve,bank);
  assert.ok(Math.abs(endlessGripYaw(Math.sign(curve)*100,90,bank))>18/90);
  assert.ok(Math.abs(speed*speed*curve*Math.cos(bank)-9.81*Math.sin(bank))<18);
  assert.equal(endlessGripYaw(0,90,bank),0);
  const race=createRace();race.traffic=[];race.distance=s;race.heading=roadHeading(s);race.speed=0;race.boostLast=Infinity;const offset=race.offset;
  for(let i=0;i<60;i++)stepRace(race,{...emptyControls(),right:true},FIXED_STEP);
  assert.equal(race.offset,offset);assert.equal(race.distance,s);
 }
});
test('close façades and energy pillars stay outside the full road envelope and pools recycle without growth',()=>{
 const scenery=createBankedScenery(new THREE.Scene()),count=scenery.group.children.length;
 for(const seed of [0,1,8417,998181])for(let s=0;s<40000;s+=320){
  scenery.update(s,seed);assert.equal(scenery.group.children.length,count);
  scenery.group.traverse(o=>{if(o instanceof THREE.InstancedMesh){assert.ok(o.count<=o.instanceMatrix.count);assert.ok(Array.from(o.instanceMatrix.array).every(Number.isFinite));}});
 }
 for(const start of starts){scenery.update(steep(start));
  const name=biomeAt(start)==='canyon'?'canyon-glass-towers':'energy-crowns';assert.ok((scenery.group.getObjectByName(name) as THREE.InstancedMesh).count>10);
  for(let s=start;s<start+1200;s+=8)for(const side of [-1,1]){const lot=roadsideLot(s,side,13);for(let d=-13;d<=13;d++)assert.ok(side*(lot.x-endlessSurface(s+d,side*10.8).x)>2);}
 }
});
test('boost pads and continuous racing ribbon lie on the banked surface rather than clipping into it',()=>{
 const scene=new THREE.Scene(),pads=createBoostStrips(scene),line=createRacingLine(scene),race=createRace();
 for(const start of starts){race.distance=steep(start);pads.update(race);line.update(race,true);
  for(const mesh of pads.group.children){if(!(mesh instanceof THREE.Mesh)||!mesh.visible)continue;
   const pos=mesh.geometry.attributes.position;
   for(let i=0;i<mesh.geometry.drawRange.count;i++){
    const s=pos.getZ(i)+race.distance,t=(s-Math.floor(s/8)*8)/8,q=20*(1-t)-10,left=renderedRoadSurface(s,-10),diagonal=renderedRoadSurface(s,q),right=renderedRoadSurface(s,10),x=pos.getX(i);
    const [a,b]=x<=diagonal.x?[left,diagonal]:[diagonal,right];const y=a.y+(b.y-a.y)*(x-a.x)/Math.max(1e-8,b.x-a.x);
    assert.ok(pos.getY(i)-y>.045&&pos.getY(i)-y<.105,'paint must sit just above the actual asphalt triangle');
   }
  }
  const positions=line.mesh.geometry.attributes.position;
  for(let i=0;i<positions.count;i++){const s=positions.getZ(i)+line.mesh.position.z+race.distance,p=endlessSurface(s),bank=roadBank(s);assert.ok(Math.abs((positions.getY(i)-p.y)-(positions.getX(i)-p.x)*Math.tan(bank))<.14);}
 }
 assert.ok(starts.some(s=>boostPadsBetween(8417,s,s+1200).length>0));
});
test('blind-spot warning follows the bank when adjacent cars differ by more than three metres in height',()=>{
 const s=steep(starts[0]),point=(distance:number,offset:number)=>{const p=endlessSurface(distance,-offset);return {x:-p.x,y:p.y,z:distance};};
 const player={distance:s,offset:-5,heading:roadHeading(s)};
 const result=blindSpots(player,[{distance:s-1,offset:2}],point,undefined,-roadBank(s));assert.equal(result.right,true);
});

test('energy light columns animate by uniform only and keep world-anchored phases through recycling',()=>{
 const scenery=createBankedScenery(new THREE.Scene()),s=steep(starts[1]);scenery.update(s,8417,0);
 const columns=scenery.group.getObjectByName('energy-light-columns') as THREE.InstancedMesh;
 const material=columns.material as THREE.ShaderMaterial,version=columns.instanceMatrix.version;
 assert.ok(columns.count>10);assert.ok(material.fragmentShader.includes('elapsed*.85'));
 assert.equal(material.uniforms.elapsed.value,0);
 const before=new Map<string,number>();
 for(let i=0;i<columns.count;i++){const m=new THREE.Matrix4();columns.getMatrixAt(i,m);before.set(m.elements[12]+':'+Math.round(m.elements[14]+s+scenery.group.position.z),columns.geometry.attributes.energyPhase.getX(i));}
 scenery.update(s,8417,6);assert.equal(material.uniforms.elapsed.value,6);assert.equal(columns.instanceMatrix.version,version,'animation must not rebuild geometry');
 scenery.update(s+20,8417,6);let shared=0;
 for(let i=0;i<columns.count;i++){const m=new THREE.Matrix4();columns.getMatrixAt(i,m);const phase=before.get(m.elements[12]+':'+Math.round(m.elements[14]+s+20+scenery.group.position.z));if(phase!==undefined){assert.equal(columns.geometry.attributes.energyPhase.getX(i),phase);shared++;}}
 assert.ok(shared>10);scenery.update(s+20,8417,0);assert.equal(material.uniforms.elapsed.value,0,'reduced motion is static');
 scenery.update(s+20,8417,NaN);assert.equal(material.uniforms.elapsed.value,0);
});
