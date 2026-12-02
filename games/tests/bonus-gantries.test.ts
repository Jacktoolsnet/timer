import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createBonusGantries,bonusSymbol,BONUS_GANTRY_COUNT,BONUS_SIGN_HEIGHT,BONUS_SIGN_TALL} from '../src/lib/bonus-gantries.ts';
import {roadPadsBetween,PAD_COLORS,type PadKind} from '../src/lib/boost-layout.ts';
import {createRace} from '../src/lib/race-engine.ts';
import {roadBank,biomeAt} from '../src/lib/race-course.ts';
import {renderedRoadSurface} from '../src/lib/endless-road-surface.ts';
import {createBoostStrips} from '../src/lib/boost-strips.ts';

test('each bonus cell gets one bridge and only the occupied lanes get a matching glass sign',()=>{
 const race=createRace(),gantries=createBonusGantries(new THREE.Scene());let pairs=0,singles=0;
 for(let s=0;s<40000;s+=300){race.distance=s;gantries.update(race);
  const pads=roadPadsBetween(race.courseSeed,s-240,s+1150),ids=new Set(pads.map(p=>p.id));
  assert.equal(gantries.group.children.filter(b=>b.visible).length,ids.size);
  for(const bridge of gantries.group.children.filter(b=>b.visible)){
   const choices=pads.filter(p=>p.id===bridge.userData.padId),signs=bridge.children.filter(s=>s.name==='bonus-glass-sign'&&s.visible);
   assert.equal(signs.length,choices.length);if(choices.length===2)pairs++;else singles++;
   signs.forEach((sign,i)=>{
    const pad=choices[i];assert.equal(sign.position.x,-pad.offset);assert.equal(sign.position.y,BONUS_SIGN_HEIGHT);assert.equal(sign.userData.pad.kind,pad.kind);
    const pane=sign.getObjectByName('bonus-glass-pane') as THREE.Mesh,material=pane.material as THREE.ShaderMaterial;
    assert.equal(material.transparent,true);assert.equal(material.depthWrite,false);assert.equal(material.uniforms.tint.value.getHexString(),new THREE.Color(PAD_COLORS[pad.kind]).getHexString());
   });
  }
 }
 assert.ok(pairs>0&&singles>0);assert.equal(gantries.group.children.length,BONUS_GANTRY_COUNT);
});
test('signs and their shared support follow road banking and the actual road surface, never player steering',()=>{
 const race=createRace(),gantries=createBonusGantries(new THREE.Scene()),pads=roadPadsBetween(race.courseSeed,0,90000);
 const pad=pads.find(p=>Math.abs(roadBank(p.distance))>.1)!;assert.ok(pad);race.distance=pad.distance-50;gantries.update(race);gantries.group.updateMatrixWorld(true);
 const bridge=gantries.group.children.find(b=>b.visible&&b.userData.padId===pad.id)!;
 assert.equal(bridge.rotation.z,roadBank(pad.distance));
 const surface=renderedRoadSurface(pad.distance,0);assert.ok(Math.abs(bridge.position.x-surface.x)<1e-8);assert.ok(Math.abs(bridge.position.y-surface.y)<1e-8);
 const matrix=bridge.matrixWorld.clone();race.steering=1;gantries.update(race);gantries.group.updateMatrixWorld(true);assert.deepEqual(bridge.matrixWorld.elements,matrix.elements);
 assert.ok(BONUS_SIGN_HEIGHT-BONUS_SIGN_TALL/2>3.5,'all cars can pass underneath');
 const frame=bridge.getObjectByName('bonus-bridge-frame') as THREE.Mesh,positions=frame.geometry.attributes.position;
 for(let i=0;i<positions.count;i++)if(positions.getY(i)<3.5)assert.ok(Math.abs(positions.getX(i))>10.8,'no support inside the guardrails');
});
test('native symbols are distinct, finite, fit inside their glass panes and do not need textures',()=>{
 const signatures=new Set<string>();
 for(const kind of ['boost','time','repair'] as PadKind[]){const g=bonusSymbol(kind),p=g.attributes.position;assert.ok(p.count>30);assert.ok(Array.from(p.array).every(Number.isFinite));g.computeBoundingBox();const b=g.boundingBox!;assert.ok(b.min.x> -2&&b.max.x<2&&b.min.y> -1.32&&b.max.y<1.32);signatures.add(JSON.stringify(Array.from(p.array)));g.dispose();}
 assert.equal(signatures.size,3);
});
test('a consumed pair dims together, and recycling retains a fixed geometry/material budget',()=>{
 const race=createRace(),gantries=createBonusGantries(new THREE.Scene()),pads=roadPadsBetween(race.courseSeed,0,30000),pad=pads.find(p=>p.choice===1)!;
 race.distance=pad.distance-40;gantries.update(race);const bridge=gantries.group.children.find(b=>b.visible&&b.userData.padId===pad.id)!;
 const signs=bridge.children.filter(s=>s.name==='bonus-glass-sign'&&s.visible);assert.equal(signs.length,2);
 const icon=signs[0].getObjectByName('bonus-sign-symbol') as THREE.Mesh,bright=(icon.material as THREE.MeshBasicMaterial).color.clone();
 race.padLast=pad.id;gantries.update(race);assert.ok((icon.material as THREE.MeshBasicMaterial).color.r<bright.r);
 signs.forEach(sign=>{assert.equal(sign.userData.consumed,true);const pane=sign.getObjectByName('bonus-glass-pane') as THREE.Mesh;assert.equal((pane.material as THREE.ShaderMaterial).uniforms.strength.value,.28);});
 const geometries=new Set<THREE.BufferGeometry>();gantries.group.traverse(o=>{if(o instanceof THREE.Mesh)geometries.add(o.geometry);});
 for(const s of [0,10000,1e8,1e9]){race.distance=s;gantries.update(race);assert.equal(gantries.group.children.length,BONUS_GANTRY_COUNT);gantries.group.updateMatrixWorld(true);gantries.group.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));}
 assert.ok(geometries.size<12);
});
test('bonus gantries are integrated into the real strip renderer and fit inside tunnel headroom',()=>{
 const scene=new THREE.Scene(),strips=createBoostStrips(scene),race=createRace();strips.update(race);
 assert.ok(scene.getObjectByName('bonus-gantries'));assert.equal(strips.group.children.length,12);
 const pad=roadPadsBetween(race.courseSeed,0,120000).find(p=>biomeAt(p.distance)==='tunnel')!;assert.ok(pad);
 race.distance=pad.distance-40;strips.update(race);const bridge=strips.gantries.group.children.find(b=>b.visible&&b.userData.padId===pad.id)!;assert.ok(bridge);
 bridge.traverse(o=>{if(o instanceof THREE.Mesh){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)assert.ok(p.getY(i)+o.position.y<7.1);}});
});
