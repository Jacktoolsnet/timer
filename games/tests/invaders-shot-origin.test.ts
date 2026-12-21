import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Matrix4,InstancedMesh} from 'three';
import {newClassic,startClassic,stepClassic,PLAYER_Z} from '../src/lib/classic-invaders-engine.ts';
import {classicHostileMuzzle,classicHostileBoltPoint,classicStackPoint} from '../src/lib/classic-invaders-view.ts';
import {createClassicSpace} from '../src/lib/classic-invaders-space.ts';
const idle={move:0,fire:false};
function solo(row:number,wave=1){const s=newClassic();startClassic(s);s.wave=wave;s.x=-9;s.shields=[];s.march=s.ufoDelay=99;s.enemyFire=0;s.aliens=[{...s.aliens.find(a=>a.row===row)!,x:8}];return s;}
test('every newly emitted beam belongs to a living exposed ship, even with just one upper-row enemy remaining',()=>{
 for(const row of [0,1,2,3]){
  const s=solo(row);stepClassic(s,idle,.001);assert.equal(s.bolts.length,1);const b=s.bolts[0],a=s.aliens[0];assert.equal(b.launch?.alienId,a.id);assert.equal(b.launch?.alienX,a.x);assert.equal(b.launch?.alienZ,a.z);assert.equal(b.launch?.playerX,-9);assert.equal(b.x,a.x);assert.ok(Math.abs(b.launch!.progress)<1e-10);
  const before=JSON.stringify(b.launch);stepClassic(s,{move:1,fire:false},.05);assert.equal(JSON.stringify(b.launch),before);assert.equal(b.x,a.x);
 }
 const dead=solo(1,2),ghost={...dead.aliens[0],hp:0,charge:.001};dead.aliens=[ghost,{...ghost,id:999,row:3,col:7,hp:1,x:-5,charge:undefined}];stepClassic(dead,idle,.05);assert.ok(dead.bolts.length>0);assert.ok(dead.bolts.every(b=>b.launch?.alienId===999));assert.equal(ghost.charge,undefined);
});
test('a destroyed charging gunner cannot emit later while another enemy survives',()=>{
 const s=solo(1,2),gunner=s.aliens[0];gunner.charge=.2;s.enemyFire=99;s.aliens.push({...gunner,id:999,row:3,col:7,x:-8,charge:undefined});s.bolts=[{id:s.id++,x:gunner.x,z:gunner.z+.4,friendly:true}];stepClassic(s,idle,.01);assert.equal(s.aliens.some(a=>a.id===gunner.id),false);
 for(let i=0;i<60;i++)stepClassic(s,idle,1/60);assert.equal(s.bolts.some(b=>!b.friendly),false);assert.equal(s.phase,'playing');
});
test('real launch projection begins on its ship rather than the empty map column, with a fixed straight trajectory to impact',()=>{
 for(const row of [0,1,3]){
  const s=solo(row);stepClassic(s,idle,.001);const b=s.bolts[0],launch=b.launch!,z0=launch.alienZ+1,source=classicHostileMuzzle(launch,false),start=classicHostileBoltPoint({...b,z:z0},s.x,launch.progress),end=classicHostileBoltPoint({...b,z:PLAYER_Z},s.x,launch.progress);
  assert.ok(start.distanceTo(source)<1e-10);assert.ok(Math.abs(start.x-classicStackPoint(8,launch.alienZ,-9,0).x)<1e-10);
  if(row===0)assert.ok(Math.abs(start.x-b.x)>5,'this reproduces the formerly empty-space birth position');
  assert.equal(end.x,b.x);assert.equal(end.y,33);
  for(const t of [0,.2,.5,.9,1,1.05]){
   const shot={...b,z:z0+(PLAYER_Z-z0)*t},expected=start.clone().lerp(end,t),point=classicHostileBoltPoint(shot,-14,0);
   assert.ok(point.distanceTo(expected)<1e-10);assert.ok(point.distanceTo(classicHostileBoltPoint(shot,14,30))<1e-10,'neither moving the pilot nor changing the remaining formation can steer or teleport the beam');
  }
 }
});
test('actual rendered beams start at interpolated muzzles and keep that origin after the shooter moves or dies',()=>{
 for(const heavy of [false,true]){
  const s=solo(heavy?1:0,heavy?2:1),space=createClassicSpace();if(heavy){s.aliens[0].charge=.001;s.enemyFire=99;}space.draw(s);
  s.march=0;stepClassic(s,idle,.001);const snapshot=JSON.stringify(s);space.draw(s);assert.equal(JSON.stringify(s),snapshot);
  const source=space.root.children.find(o=>o.visible&&o.userData.alienId===s.aliens[0].id)!,core=space.root.getObjectByName('plasma-core') as InstancedMesh,matrix=new Matrix4();
  const initial=s.bolts.map((b,index)=>{const muzzle=new Vector3(b.launch!.muzzleX,heavy?1.56:1.18,heavy?.68:.64).applyQuaternion(source.quaternion).add(source.position);core.getMatrixAt(index,matrix);const point=new Vector3().setFromMatrixPosition(matrix),expected=classicHostileBoltPoint(b,s.x,0,new Vector3(),muzzle);assert.ok(point.distanceTo(expected)<1e-5);assert.ok(point.distanceTo(muzzle)<.03,'no detached launch when marching and firing coincide');return matrix.clone();});
  // Already-fired bolts remain valid after the ship disappears; they never respawn.
  s.aliens=[{...s.aliens[0],id:888,row:3,x:-12,z:5,charge:undefined}];s.x=14;space.draw(s);
  for(let i=0;i<s.bolts.length;i++){core.getMatrixAt(i,matrix);assert.deepEqual(matrix.elements,initial[i].elements);}
  s.bolts=[];space.draw(s);assert.equal(core.count,0);
 }
});
