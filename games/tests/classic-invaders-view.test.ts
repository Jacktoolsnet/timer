import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,PerspectiveCamera,Vector3} from 'three';
import {orientClassicBattle,positionClassicCockpit,CLASSIC_EYE_Y,classicFlightHeight,classicSpacePoint,classicRockPoint} from '../src/lib/classic-invaders-view.ts';
import {PLAYER_Z} from '../src/lib/classic-invaders-engine.ts';
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
function setup(x=0){const battle=new Group(),board=new Group(),camera=new PerspectiveCamera(72,1.5,.1,350);battle.add(board);board.position.z=-PLAYER_Z;orientClassicBattle(battle);battle.updateMatrixWorld(true);positionClassicCockpit(camera,x);return {camera,board};}
test('reclined gunner looks exactly vertically upwards at every rail position',()=>{
 for(const x of [-14.7,-3.5,0,3.5,14.7]){const {camera}=setup(x),direction=camera.getWorldDirection(new Vector3());near(direction.x,0);near(direction.y,1);near(direction.z,0);near(camera.position.y,CLASSIC_EYE_Y);near(camera.up.dot(direction),0);}
});
test('tactical reference stays horizontal; the cockpit still looks straight up, not at a ramp',()=>{
 const {board,camera}=setup();const normal=new Vector3(0,1,0).transformDirection(board.matrixWorld);near(Math.abs(normal.dot(camera.getWorldDirection(new Vector3()))),1);
 for(const z of [-22,-18,-8.7,8.1,10.25,PLAYER_Z])near(new Vector3(0,0,z).applyMatrix4(board.matrixWorld).y,0);
});
test('logical reference preserves screen right and evenly spaced formation rows',()=>{
 const {camera,board}=setup();const project=(x:number,z:number)=>new Vector3(x,.65,z).applyMatrix4(board.matrixWorld).project(camera);
 assert.ok(project(3,-18).x>project(-3,-18).x);assert.ok(project(0,-18).y>project(0,-8.7).y);
 near(project(0,-18).y-project(0,-14.9).y,project(0,-14.9).y-project(0,-11.8).y);
 for(const x of [-14.7,0,14.7]){positionClassicCockpit(camera,x);near(project(x,-18).x,0);}
});

test('asteroids, fleet rows and shot launch occupy different physical heights above the gunner',()=>{
 const nearRock=classicRockPoint(0,9.17,31.5).y,front=classicFlightHeight(-8.7),back=classicFlightHeight(-18),launch=classicFlightHeight(17);
 assert.ok(launch>nearRock&&nearRock>front&&front>back);assert.ok(nearRock-front>10);assert.ok(front-back>8);
 for(const z of [-25,-18,-8.7,7,8.1,10.25,11,15,17,19]){const p=classicSpacePoint(2,z);assert.ok(Number.isFinite(p.x+p.y+p.z));assert.ok(p.y< -CLASSIC_EYE_Y);}
});
test('near asteroids have stronger true perspective parallax than the distant fleet',()=>{
 const {board,camera}=setup();
 function screenX(point:Vector3,player:number){positionClassicCockpit(camera,player);return point.clone().applyMatrix4(board.matrixWorld).project(camera).x;}
 const rock=classicRockPoint(0,9.17,31.5),fleet=classicSpacePoint(0,-18);
 const nearShift=Math.abs(screenX(rock,2)-screenX(rock,0)),farShift=Math.abs(screenX(fleet,2)-screenX(fleet,0));assert.ok(nearShift>farShift*8);
});
test('depth path is continuous at the rock shelf and muzzle transition',()=>{
 for(const z of [7,11,17]){const a=classicSpacePoint(0,z-1e-6),b=classicSpacePoint(0,z+1e-6);assert.ok(a.distanceTo(b)<1e-4);}
});
