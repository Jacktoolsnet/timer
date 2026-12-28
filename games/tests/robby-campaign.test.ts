import {robbyPrototypeRows} from './robby-prototype-fixture.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,robbyTile,robbyGateOpen,robbyBarrierOpen,robbyTransportTarget,ROBBY_DELTAS,ROBBY_LEVEL_COUNT,ROBBY_BARRIER_CLOSED_TICKS,ROBBY_BARRIER_OPEN_TICKS,type Direction} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
/** Historical 25–100 keep mechanic coverage; revised chapters have their own real-input suites. */
const campaignRows=(level:number)=>level<100?robbyPrototypeRows(level):robbyLevelRows(level);

/** Replay only real inputs and idle ticks. Never edit the simulation to "solve" a room. */
function solution(level:number,waitForBonuses=false,collectBonus=false,initialDelay=0){
 const game=newRobby(campaignRows(level)),inputs:(Direction|undefined)[]=[];
 const protectedCells=new Set(({40:['5,7','5,8'],43:['4,6','4,7'],44:['6,3'],45:['5,3'],46:['9,6','9,7'],49:['8,7','8,8'],51:['9,5'],53:['10,4'],91:['5,7','5,8']} as Record<number,string[]>)[level]??[]);
 const tick=(direction?:Direction)=>{
  inputs.push(direction);stepRobby(game,direction);
  assert.notEqual(game.phase,'lost',`level ${level+1} tick ${game.tick}: ${game.death} ${JSON.stringify({p:game.player,b:game.blasts,o:game.objects})}`);
  assert.equal(robbyHasPossibleRoute(game),true,`false dead end in ${level+1} at ${game.player.x},${game.player.y}, tick ${game.tick}`);
 };
 const wait=(n:number)=>{for(let i=0;i<n;i++)tick();};
 const go=(tx:number,ty:number)=>{
  for(let tries=0;tries<300;tries++){
   if(game.player.x===tx&&game.player.y===ty)return;
   const queue=[{...game.player,path:[] as Direction[]}],seen=new Set<string>();let path:Direction[]|undefined;
   for(let i=0;i<queue.length;i++){
    const p=queue[i],key=p.x+','+p.y;if(seen.has(key))continue;seen.add(key);
    if(p.x===tx&&p.y===ty){path=p.path;break;}
    for(const [d,[dx,dy]] of Object.entries(ROBBY_DELTAS) as [Direction,readonly[number,number]][]){
     const x=p.x+dx,y=p.y+dy,t=robbyTile(game,x,y),isTarget=x===tx&&y===ty;
     if(!isTarget&&(protectedCells.has(x+','+y)||level>=40&&t==='fragile'))continue;
     if(['wall','brick','magnet'].includes(t)||t==='switch'&&!isTarget||t==='gate'&&!robbyGateOpen(game,x,y)||t==='exit'&&game.hearts!==game.total||game.objects.some(o=>o.x===x&&o.y===y)||game.mowers?.some(m=>m.x===x&&m.y===y)||!isTarget&&game.objects.some(o=>o.x===x&&o.y===y-1))continue;
     const warp=robbyTransportTarget(game,x,y),dest=warp??{x,y};
     if(warp&&(game.objects.some(o=>o.x===warp.x&&o.y===warp.y)||game.mowers?.some(m=>m.x===warp.x&&m.y===warp.y)))continue;
     queue.push({...dest,path:[...p.path,d]});
    }
   }
   if(!path?.length&&level>=70){tick();continue;}
   assert.ok(path?.length,`no route in ${level+1} to ${tx},${ty} from ${game.player.x},${game.player.y}: ${JSON.stringify(game.objects)}`);
   const [dx,dy]=ROBBY_DELTAS[path![0]],x=game.player.x+dx,y=game.player.y+dy;
   if(robbyTile(game,x,y)==='barrier'&&!robbyBarrierOpen(game,x,y)){tick();continue;}
   tick(path![0]);
  }
  assert.fail('navigation did not converge');
 };
 if(initialDelay)wait(initialDelay);
 if(waitForBonuses)wait(1000);
 switch(level){
 case 24:
  go(5,6);go(5,5);go(4,5);go(4,4);go(5,4);tick('left');wait(8);
  assert.equal(robbyGateOpen(game,8,5),true);break;
 case 25:
  go(3,6);go(3,5);go(3,4);tick('left');wait(8);
  assert.equal(robbyGateOpen(game,5,6),true);
  go(8,5);go(8,4);go(8,3);tick('left');wait(8);
  assert.equal(robbyGateOpen(game,10,4),true);break;
 case 26:
  go(5,4);tick('left');go(3,4);wait(20);
  assert.equal(robbyTile(game,6,4),'empty');go(9,7);go(9,6);
  assert.equal(robbyGateOpen(game,11,5),true);break;
 case 27:
  go(11,7);go(12,3);go(13,3);
  assert.equal(robbyGateOpen(game,8,5),true);break;
 case 28:
  go(5,6);go(5,5);go(4,5);go(4,4);go(5,4);tick('left');wait(20);
  assert.equal(robbyGateOpen(game,8,6),true);break;
 case 29:
  go(4,6);go(4,5);go(3,5);go(3,4);go(4,4);tick('left');wait(8);
  assert.equal(robbyGateOpen(game,7,6),true);go(10,3);go(10,2);
  assert.equal(robbyGateOpen(game,12,5),true);break;
 case 30:
  go(3,5);go(3,6);go(3,4);go(9,5);go(9,6);go(9,4);
  go(4,3);tick('right');tick('left');wait(30);
  assert.ok(game.objects.some(o=>o.x===3&&o.y===6));
  go(6,8);go(6,7);go(8,3);tick('left');tick('right');wait(30);
  assert.equal(robbyGateOpen(game,11,6),true);break;
 case 31:
  go(9,8);go(10,6);go(10,5);go(10,4);go(11,4);go(4,8);
  go(3,3);tick('right');wait(25);
  assert.equal(robbyGateOpen(game,12,5),true);break;
 case 32:
  go(9,5);go(9,4);go(9,3);go(8,3);if(robbyTile(game,7,3)==='moss')go(7,3);tick('up');wait(18);
  assert.equal(robbyGateOpen(game,11,6),true);break;
 case 33:
  go(4,4);tick('left');go(2,4);wait(20);
  assert.equal(robbyTile(game,5,4),'empty');
  go(9,7);go(9,6);go(9,5);go(9,4);go(8,4);tick('left');wait(20);
  assert.equal(robbyGateOpen(game,11,6),true);break;

 case 34:
  tick('right');tick('right');tick('right');
  assert.ok(game.objects.some(o=>o.x===5&&o.y===3),'crate parked on the shelf');
  go(4,4);go(6,6);go(6,5);go(6,4);go(6,3);go(4,3);tick('right');tick('left');wait(8);
  assert.equal(robbyGateOpen(game,7,5),true);break;
 case 35:
  go(9,6);go(9,5);go(9,4);go(3,7);go(3,6);
  assert.equal(robbyGateOpen(game,12,5),false,'belt switch must not power the plate circuit');
  go(6,3);tick('left');wait(30);
  assert.equal(robbyGateOpen(game,12,5),true);break;
 case 36:
  go(9,8);go(8,5);go(8,4);go(9,2);go(8,2);go(10,2);go(4,8);
  assert.equal(robbyGateOpen(game,6,7),true);
  go(3,2);tick('right');wait(25);
  assert.equal(robbyGateOpen(game,11,7),true);break;
 case 37:
  go(5,6);go(3,6);tick('right');tick('right');go(5,5);
  assert.equal(robbyGateOpen(game,8,5),true);
  if(collectBonus){wait(28);for(const [x,y] of [[3,3],[5,2],[6,8],[10,3],[12,5],[13,7]])go(x,y);}
  break;
 case 38:
  go(3,6);go(3,5);go(3,4);go(2,3);tick('left');wait(20);
  assert.equal(robbyGateOpen(game,7,8),true);
  go(9,6);go(9,5);go(9,4);go(6,3);go(5,3);tick('right');wait(20);
  assert.equal(robbyGateOpen(game,11,5),true);break;
 case 39:
  go(5,4);tick('left');go(3,4);wait(20);
  assert.equal(robbyTile(game,6,4),'empty');go(9,8);go(9,9);
  go(11,6);go(11,5);go(11,4);go(8,6);go(8,5);go(8,4);go(8,3);tick('right');wait(12);
  assert.equal(robbyGateOpen(game,12,5),false,'chapter gate needs both loaded plates');
  go(10,3);tick('left');wait(20);
  assert.equal(robbyGateOpen(game,12,5),true);break;


 case 40:
  go(5,6);go(5,5);go(5,4);go(5,3);tick('left');wait(20);
  assert.equal(robbyGateOpen(game,8,5),true);break;
 case 41:
  go(7,7);go(7,6);go(7,5);go(7,4);go(6,4);go(5,4);go(4,4);go(5,4);
  go(4,3);tick('left');wait(20);
  assert.ok(game.objects.some(o=>o.x===4&&o.y===4),'lower cracked ledge remains intact');
  go(3,4);tick('right');tick('right');tick('right');tick('left');wait(10);
  assert.equal(robbyGateOpen(game,9,6),true);break;
 case 42:
  go(6,7);go(6,6);go(6,4);go(5,4);go(4,4);go(3,4);
  go(3,3);tick('left');wait(8);go(2,4);tick('right');tick('right');tick('right');
  assert.ok(game.objects.some(o=>o.x===6&&o.y===4),'second landing retains height');
  go(6,5);tick('right');wait(20);
  assert.equal(robbyGateOpen(game,8,5),true);break;
 case 43:
  go(4,5);go(4,4);go(4,3);tick('left');wait(20);
  assert.equal(robbyGateOpen(game,6,4),true);
  go(8,6);go(8,5);go(8,4);go(8,3);tick('right');wait(20);
  assert.equal(robbyGateOpen(game,11,5),true);break;
 case 44:
  go(6,5);go(6,4);go(6,3);tick('up');wait(10);
  assert.equal(robbyGateOpen(game,8,4),true);break;
 case 45:
  go(5,7);go(5,6);go(5,5);go(5,4);go(5,3);tick('up');wait(12);
  assert.equal(robbyGateOpen(game,12,5),false,'one weight is not enough');
  go(9,6);go(9,5);go(9,4);go(9,3);tick('right');wait(20);
  assert.equal(robbyGateOpen(game,12,5),true);break;
 case 46:
  go(3,7);go(3,8);
  go(9,4);go(9,5);go(9,4);go(9,3);wait(16);
  go(7,3);go(8,3);go(8,2);go(3,7);go(3,8);wait(24);
  assert.equal(robbyGateOpen(game,11,4),true);break;
 case 47:
  go(2,7);go(2,8);
  if(collectBonus){
   for(let i=0;i<game.tiles.length;i++)if(game.tiles[i]==='heart')go(i%game.width,Math.floor(i/game.width));
   wait(28);go(4,6);go(4,5);go(3,5);go(4,5);go(4,4);tick('left');wait(20);
   go(4,3);go(4,2);go(3,2);go(5,2);go(3,4);go(5,4);
  }
  assert.equal(robbyGateOpen(game,8,5),true);break;
 case 48:
  go(6,5);go(6,4);go(6,3);tick('right');go(4,6);wait(25);
  assert.ok(game.objects.some(o=>o.x===5&&o.y===6),'cargo occupies the temporarily opened gate');
  go(3,6);assert.equal(robbyGateOpen(game,10,5),false);
  go(6,6);tick('left');go(5,5);
  assert.ok(game.objects.some(o=>o.x===4&&o.y===6),'crate replaces Robby on his plate');
  assert.equal(robbyGateOpen(game,10,5),true);break;
 case 49:
  go(8,6);go(8,5);go(8,4);go(10,7);go(10,6);go(10,5);go(10,4);
  go(2,8);go(2,9);go(5,4);go(4,4);go(3,4);go(3,3);tick('left');wait(20);
  go(2,4);tick('right');tick('right');wait(30);
  assert.equal(robbyGateOpen(game,12,5),false,'finale requires the second delivery too');
  go(10,3);tick('right');wait(20);
  assert.equal(robbyGateOpen(game,12,5),true);break;

 case 50:
  go(8,2);go(8,1);go(13,2);go(13,3);
  assert.equal(robbyGateOpen(game,6,7),true);assert.equal(robbyGateOpen(game,11,7),true);break;
 case 51:
  go(10,8);go(10,4);go(8,4);tick('right');
  assert.ok(game.objects.some(o=>o.kind==='crate'&&o.x===10&&o.y===4),'park the obstruction before clearing the shaft');go(8,3);
  go(9,7);go(9,6);go(9,5);go(9,4);go(8,4);go(4,8);
  go(3,3);tick('left');wait(25);
  assert.equal(robbyGateOpen(game,12,5),true);break;
 case 52:
  go(8,8);go(10,8);go(11,8);go(9,1);go(9,5);go(9,4);go(9,3);go(10,3);
  go(4,8);go(3,4);tick('left');wait(25);
  assert.equal(robbyGateOpen(game,6,7),true);assert.equal(robbyGateOpen(game,12,5),true);break;
 case 53:
  go(9,8);go(10,4);tick('up');tick('left');wait(10);
  assert.ok(game.objects.some(o=>o.kind==='balloon'&&o.x===3&&o.y===3),'capsule occupies the freight return');
  go(11,7);go(11,8);assert.equal(robbyGateOpen(game,12,5),true);break;
 case 54:
  go(8,6);go(8,7);go(13,2);go(13,3);
  if(collectBonus){go(9,4);go(3,6);}
  break;
 case 55:
  go(12,7);go(11,7);go(4,8);go(8,6);go(8,5);go(8,4);
  go(3,3);tick('left');wait(30);
  assert.equal(robbyGateOpen(game,13,5),true);break;
 case 56:
  go(10,6);go(10,5);go(10,4);go(11,4);go(2,8);go(2,9);
  go(6,3);tick('left');wait(35);
  assert.equal(robbyGateOpen(game,12,5),true);break;
 case 57:
  go(3,3);tick('left');wait(25);
  assert.equal(robbyTile(game,9,4),'empty');go(10,7);go(11,7);
  assert.equal(robbyGateOpen(game,12,5),true);break;
 case 58:
  go(7,7);go(8,7);go(12,3);go(12,4);go(11,5);go(11,4);go(11,3);tick('right');wait(18);
  assert.equal(robbyGateOpen(game,13,5),true);break;
 case 59:
  go(10,7);go(10,8);go(9,6);go(9,5);go(8,4);go(7,4);
  go(11,6);go(11,5);go(11,4);go(12,4);go(4,8);
  go(3,3);tick('left');wait(30);
  assert.equal(robbyGateOpen(game,13,5),false,'both weights are required despite the service portal');
  go(11,3);tick('right');wait(18);
  assert.equal(robbyGateOpen(game,13,5),true);break;

 case 60:
  go(7,6);go(9,2);go(9,3);assert.equal(robbyGateOpen(game,11,4),true);break;
 case 61:
  go(4,6);go(4,5);go(3,5);go(4,3);tick('left');wait(65);
  assert.ok(game.objects.some(o=>o.kind==='crate'&&o.x===4&&o.y===6));
  assert.equal(robbyGateOpen(game,9,5),true);break;
 case 62:
  go(6,7);go(9,3);go(11,3);go(12,7);go(12,8);
  assert.equal(robbyGateOpen(game,13,5),true);break;
 case 63:
  go(7,6);go(7,5);go(6,5);go(3,4);
  // Release the fragile support early in a green window, not just before red.
  while(game.tick%(ROBBY_BARRIER_CLOSED_TICKS+ROBBY_BARRIER_OPEN_TICKS)!==ROBBY_BARRIER_CLOSED_TICKS)tick();
  go(3,3);tick('left');wait(70);
  assert.ok(game.objects.some(o=>o.kind==='crate'&&o.x===5&&o.y===5),'cargo waits in the buffer, without a timed push');
  assert.equal(robbyGateOpen(game,10,5),false);
  go(4,5);tick('right');tick('left');wait(65);
  assert.equal(robbyGateOpen(game,10,5),true);break;
 case 64:
  go(10,3);go(11,3);
  if(collectBonus){go(9,7);go(3,6);}
  assert.equal(robbyGateOpen(game,12,5),true);break;
 case 65:
  go(5,6);go(5,5);go(4,5);go(5,3);tick('left');wait(65);
  assert.equal(robbyGateOpen(game,12,5),true);break;
 case 66:
  go(10,8);go(10,5);go(8,5);tick('right');
  assert.ok(game.objects.some(o=>o.kind==='crate'&&o.x===10&&o.y===5),JSON.stringify({p:game.player,o:game.objects}));
  assert.equal(robbyGateOpen(game,12,5),false,'parked crate alone is insufficient');
  go(9,7);go(9,6);go(8,6);wait(18);go(9,5);go(8,5);go(4,8);go(3,3);tick('left');wait(65);
  assert.equal(robbyGateOpen(game,12,5),true);break;
 case 67:
  if(collectBonus){wait(28);for(const [x,y] of [[2,2],[4,7],[7,3],[8,7],[12,3],[13,8],[13,5]])go(x,y);}
  break;
 case 68:
  go(3,6);go(3,5);go(2,5);go(3,3);tick('left');wait(65);
  assert.equal(robbyGateOpen(game,6,5),true);
  go(8,6);go(8,5);go(7,5);go(8,3);tick('left');wait(65);
  assert.equal(robbyGateOpen(game,11,5),true);break;
 case 69:
  go(9,6);go(9,5);go(8,5);go(10,6);go(10,5);go(10,4);go(11,4);
  go(3,4);go(3,3);tick('left');wait(70);
  assert.ok(game.objects.some(o=>o.x===5&&o.y===5),'first load remains safely buffered');
  go(4,5);tick('right');tick('left');wait(65);
  assert.equal(robbyGateOpen(game,12,5),false,'the remote delivery cannot replace the second weight');
  go(10,3);tick('right');wait(65);
  assert.equal(robbyGateOpen(game,12,5),true);break;

 case 70:
  wait(100);assert.ok(game.mowers?.[0].actions,'the garden helper really works');
  go(10,3);go(10,8);go(11,8);assert.equal(robbyGateOpen(game,12,8),true);break;
 case 71:
  go(8,6);go(8,5);go(8,4);go(9,4);
  for(let n=0;robbyTile(game,4,3)==='moss'&&n<200;n++)tick();
  go(8,8);tick('left');wait(40);
  assert.equal(game.mowers?.length,0);assert.equal(robbyGateOpen(game,11,5),true);break;
 case 72:
  for(let n=0;game.mowers?.[0]?.x!==9&&n<400;n++)tick();
  assert.equal(game.mowers?.[0]?.x,9);go(3,7);tick('left');wait(50);
  assert.ok(game.objects.some(o=>o.kind==='crate'&&o.x===8&&o.y===4),'crate holds the helper at its work position');
  assert.equal(game.mowers?.[0]?.x,9);assert.equal(robbyGateOpen(game,12,5),true);break;
 case 73:
  go(3,6);go(3,5);go(3,4);go(3,3);tick('left');wait(20);
  assert.equal(robbyGateOpen(game,12,8),true);break;
 case 74:
  go(6,6);go(3,6);tick('right');tick('right');go(4,5);
  assert.equal(robbyGateOpen(game,8,5),true);break;
 case 75:
  go(5,6);go(5,5);go(3,4);go(3,3);tick('left');wait(30);
  assert.equal(robbyGateOpen(game,12,8),true);break;
 case 76:
  go(9,6);go(9,5);go(9,4);go(10,4);go(2,9);
  for(let n=0;n<400;n++){
   if(game.mowers?.[0]?.x===5&&game.mowers?.[0]?.y===3&&game.tick%7<=3)break;
   tick();
  }
  assert.equal(game.mowers?.[0]?.x,5);tick('up');tick('down');wait(35);
  assert.equal(game.mowers?.length,0);assert.equal(robbyGateOpen(game,12,5),true);break;
 case 77:
  if(collectBonus){
   wait(28);go(2,2);go(5,2);go(4,5);go(5,6);go(2,3);go(2,4);go(3,3);go(4,3);wait(56);go(3,3);
  }
  go(9,5);go(10,5);assert.equal(robbyGateOpen(game,11,5),true);break;
 case 78:
  for(let n=0;(!game.mowers?.some(m=>m.x===5&&m.y===4)||!game.mowers?.some(m=>m.x===10&&m.y===4))&&n<600;n++)tick();
  go(2,8);tick('left');wait(60);
  assert.ok(game.objects.some(o=>o.x===4&&o.y===4));assert.ok(game.objects.some(o=>o.x===9&&o.y===4));
  assert.ok(game.mowers?.some(m=>m.x===5&&m.y===4));assert.ok(game.mowers?.some(m=>m.x===10&&m.y===4));
  assert.equal(robbyGateOpen(game,12,5),true);break;
 case 79:
  go(8,6);go(8,5);go(8,4);go(9,4);go(10,6);go(10,5);go(10,4);go(11,4);
  for(let n=0;robbyTile(game,4,3)==='moss'&&n<200;n++)tick();
  go(2,8);tick('left');wait(40);assert.equal(game.mowers?.length,0);
  assert.equal(robbyGateOpen(game,12,5),false,'the second delivery remains mandatory');
  go(10,3);tick('right');wait(20);assert.equal(robbyGateOpen(game,12,5),true);break;

 case 80:
  go(8,8);go(10,1);go(10,6);go(10,5);go(10,4);go(11,4);go(9,4);go(8,4);go(4,8);
  go(3,5);go(3,4);
  assert.ok(game.objects.some(o=>o.kind==='crate'&&o.x===9&&o.y===2),'first plate has not dispatched the crate during preparation');
  assert.equal(robbyGateOpen(game,12,5),false);go(3,3);tick('left');wait(45);
  assert.equal(robbyGateOpen(game,6,7),true);assert.equal(robbyGateOpen(game,12,5),true);break;
 case 81:
  go(10,7);go(10,6);go(11,6);go(4,3);tick('left');wait(25);
  assert.equal(robbyTile(game,10,5),'empty');assert.ok(game.objects.some(o=>o.kind==='crate'&&o.x===8&&o.y===2),'blast leaves the held crate intact');
  go(8,4);go(8,3);tick('left');wait(30);assert.equal(robbyGateOpen(game,12,5),true);break;
 case 82:
  go(2,8);go(1,8);go(3,5);go(3,4);go(4,4);
  go(9,5);go(9,4);tick('right');wait(18);
  go(7,3);go(8,3);go(9,3);go(8,3);
  assert.ok(game.objects.some(o=>o.kind==='crate'&&o.x===3&&o.y===2),'second delivery remains held until the sphere arrives');
  assert.equal(robbyGateOpen(game,12,5),false);go(2,8);tick('left');wait(55);
  assert.equal(robbyGateOpen(game,12,5),true);break;
 case 83:
  go(9,6);go(8,6);go(6,6);go(5,6);go(4,6);go(2,6);
  tick('right');tick('right');assert.equal(robbyGateOpen(game,7,6),true);
  tick('right');tick('right');assert.ok(game.objects.some(o=>o.x===7&&o.y===6),'same crate holds the first gate');
  tick('right');tick('right');go(8,5);assert.equal(robbyGateOpen(game,12,5),true);break;
 case 84:
  go(5,5);go(4,5);go(4,4);go(4,3);tick('left');wait(20);go(3,5);tick('right');tick('left');wait(15);
  assert.equal(robbyGateOpen(game,10,5),true);break;
 case 85:
  go(9,2);go(9,6);go(9,5);go(9,4);go(10,4);go(8,6);go(8,5);go(8,4);go(8,3);
  go(5,3);tick('left');wait(35);assert.equal(robbyGateOpen(game,12,5),false,'first receiver alone is insufficient');
  go(2,8);tick('left');go(7,3);tick('right');wait(35);assert.equal(robbyGateOpen(game,12,5),true);break;
 case 86:
  go(9,6);go(9,5);go(9,4);go(10,4);go(4,4);go(3,4);
  assert.ok(game.objects.some(o=>o.x===4&&o.y===2),'release only after receiver preparation');
  go(2,8);tick('left');wait(65);assert.ok(game.objects.some(o=>o.x===6&&o.y===5),'cargo waits in a stable buffer');
  go(5,5);tick('right');tick('left');wait(30);assert.equal(robbyGateOpen(game,12,5),true);break;
 case 87:
  go(2,7);go(3,7);
  if(collectBonus){
   wait(28);for(const [x,y] of [[3,3],[5,6],[7,2],[10,3],[12,5],[13,7],[13,5],[4,4],[5,4],[6,4],[10,7],[11,7],[12,2]])go(x,y);
   wait(56);go(4,4);go(10,7);
  }
  break;
 case 88:
  go(3,5);go(3,4);go(4,4);
  go(9,5);go(10,5);go(10,4);go(11,4);go(7,4);go(8,4);
  for(const x of [7,10])assert.ok(game.objects.some(o=>o.kind==='crate'&&o.x===x&&o.y===2),'both automatic loads stay held until the first sphere');
  assert.equal(robbyGateOpen(game,12,5),false);go(3,3);tick('left');wait(55);
  for(const [x,y] of [[3,6],[9,6],[10,6]])assert.ok(game.objects.some(o=>o.x===x&&o.y===y),'all three receptions are loaded');
  assert.equal(robbyGateOpen(game,12,5),true);break;
 case 89:
  go(3,7);go(3,6);go(2,6);go(7,7);go(7,6);go(8,6);go(3,4);go(9,4);go(10,4);
  go(6,4);go(6,3);tick('left');wait(25);assert.equal(robbyTile(game,7,5),'empty');
  assert.equal(robbyGateOpen(game,4,4),false,'sphere chain has not started before the blast');
  go(9,3);tick('right');wait(30);assert.equal(robbyGateOpen(game,4,4),true);
  assert.equal(robbyGateOpen(game,12,5),false,'last handover is still required');
  go(4,3);tick('left');wait(30);assert.equal(robbyGateOpen(game,12,5),true);break;

 case 90:
  go(6,5);go(6,4);go(5,4);go(3,5);go(3,4);go(3,3);tick('left');wait(25);
  assert.equal(robbyGateOpen(game,12,5),false);
  go(11,8);go(8,4);go(8,3);tick('right');wait(35);assert.equal(robbyGateOpen(game,12,5),true);break;
 case 91:
  go(8,8);go(10,5);go(10,4);go(11,4);go(9,4);go(8,4);go(4,9);
  go(5,5);go(3,4);assert.ok(game.objects.some(o=>o.x===9&&o.y===2),'remote crate stays held before the bridge is powered');
  go(3,3);tick('left');wait(45);
  assert.equal(robbyTile(game,5,7),'moss');assert.equal(robbyGateOpen(game,12,5),true);assert.equal(robbyGateOpen(game,13,5),true);break;
 case 92:
  go(2,8);go(1,8);go(3,5);go(3,4);go(4,4);go(11,5);go(11,4);go(10,4);
  go(7,3);go(8,3);go(9,3);go(8,3);
  assert.ok(game.objects.some(o=>o.kind==='crate'&&o.x===11&&o.y===2));
  go(2,8);tick('left');wait(60);assert.equal(robbyGateOpen(game,12,5),true);assert.equal(robbyGateOpen(game,13,5),true);break;
 case 93:
  go(2,5);go(2,4);go(3,4);go(8,4);go(10,5);go(10,4);go(11,4);
  go(4,3);tick('left');wait(20);go(7,3);tick('right');wait(20);
  assert.ok(game.objects.some(o=>o.x===4&&o.y===4));assert.ok(game.objects.some(o=>o.x===7&&o.y===4));
  go(5,4);tick('left');tick('up');wait(25);assert.equal(robbyGateOpen(game,12,5),false);
  go(2,8);tick('left');go(6,4);tick('right');tick('up');wait(25);assert.equal(robbyGateOpen(game,12,5),true);break;
 case 94:
  go(3,7);go(3,8);
  if(collectBonus){
   wait(28);for(const [x,y] of [[2,4],[5,2],[7,7],[10,3],[12,5],[13,8],[14,6],[5,6],[6,6],[3,5],[11,6],[10,6],[13,2]])go(x,y);
   wait(56);go(5,6);go(11,6);
  }
  break;
 case 95:
  go(4,4);go(4,3);tick('left');wait(40);assert.equal(robbyTile(game,9,4),'empty');
  assert.ok(game.objects.some(o=>o.kind==='crate'&&o.x===10&&o.y===2),'sealed receiver stays safe from the blast');
  go(10,5);go(10,4);go(10,3);tick('right');wait(25);assert.equal(robbyGateOpen(game,12,5),true);break;
 case 96:
  go(3,5);go(3,4);go(3,3);tick('left');wait(20);assert.equal(robbyGateOpen(game,6,7),true);
  go(9,5);go(9,4);go(8,3);tick('left');wait(25);assert.equal(robbyGateOpen(game,10,5),true);
  go(12,5);go(12,4);go(12,3);tick('left');wait(20);assert.equal(robbyGateOpen(game,13,5),true);break;
 case 97:
  go(10,8);go(8,1);go(8,5);go(8,4);go(8,3);go(9,3);go(10,5);go(11,5);go(4,8);
  assert.ok(game.objects.some(o=>o.x===10&&o.y===2),'service portals do not prematurely dispatch freight');
  go(3,3);tick('left');wait(65);assert.equal(robbyGateOpen(game,12,5),true);break;
 case 98:
  go(3,5);go(3,4);go(4,4);go(5,5);go(5,4);go(6,4);go(10,5);go(11,5);go(7,4);go(8,4);
  assert.ok(game.objects.some(o=>o.x===7&&o.y===2));go(3,3);tick('left');wait(65);
  assert.equal(robbyGateOpen(game,12,5),false,'the independent second weight is still required');
  go(5,3);tick('right');wait(25);assert.equal(robbyGateOpen(game,12,5),true);break;
 case 99:
  go(2,8);go(1,8);go(3,5);go(3,4);go(4,4);go(11,4);go(10,4);
  go(7,3);go(8,3);go(9,3);go(8,3);
  assert.ok(game.objects.some(o=>o.kind==='crate'&&o.x===11&&o.y===2),'final freight stays held throughout preparation');
  go(2,3);tick('left');wait(40);assert.equal(robbyTile(game,8,5),'empty');
  assert.ok(game.objects.some(o=>o.kind==='crate'&&o.x===11&&o.y===2),'bomb stage does not release or damage the final crate');
  assert.equal(robbyGateOpen(game,12,5),false);go(2,8);tick('left');wait(65);
  assert.equal(robbyGateOpen(game,12,5),true);assert.ok(game.objects.some(o=>o.kind==='crate'&&o.x===8&&o.y===7));break;

 }
 // Mandatory goals only: no bonus is required to unlock the exit.
 for(let i=0;i<game.tiles.length;i++)if(game.tiles[i]==='heart')go(i%game.width,Math.floor(i/game.width));
 go(14,1);assert.equal(game.hearts,8);assert.equal(game.phase,'won');
 // Deterministic independent replay, including the conservative runtime dead-end guard.
 const replay=newRobby(campaignRows(level));for(const input of inputs)stepRobby(replay,input);
 assert.deepEqual(replay,game);return {game,inputs};
}
for(let level=24;level<ROBBY_LEVEL_COUNT;level++){
 test(`${level<100?'archived prototype':'workshop'} ${level+1}: complete reproducible solution with no false dead ends`,()=>{solution(level);});
 test(`${level<100?'archived prototype':'workshop'} ${level+1}: mandatory goals remain solvable after bonus expiry`,()=>{solution(level,true);});
}

test('archived original mechanics fixtures 01–24 retain their exact layouts',async()=>{
 const {readFileSync}=await import('node:fs'),{createHash}=await import('node:crypto');
 const hashes=JSON.parse(readFileSync(new URL('./fixtures/robby-legacy-levels.json',import.meta.url),'utf8'));
 assert.equal(hashes.length,24);
 for(let i=0;i<24;i++)assert.equal(createHash('sha256').update(robbyPrototypeRows(i).join('\n')).digest('hex'),hashes[i]);
});
test('campaign chapters, localized copy and preview assets cover exactly the playable levels',async()=>{
 const {robbyCampaignCopy,robbyPreviewIndex}=await import('../src/lib/robby-campaign-copy.ts');
 const {existsSync}=await import('node:fs');
 for(const lang of ['de','en','es','fr'] as const){
  const copy=robbyCampaignCopy(lang);assert.equal(copy.titles.length,ROBBY_LEVEL_COUNT);assert.equal(copy.bodies.length,ROBBY_LEVEL_COUNT);assert.equal(copy.chapters.length,10);
  assert.equal(new Set(copy.titles).size,ROBBY_LEVEL_COUNT);
  for(let i=0;i<ROBBY_LEVEL_COUNT;i++){
   assert.ok(copy.titles[i]?.length>3);assert.ok(copy.bodies[i]?.length>20);
   assert.ok(existsSync(new URL('../public/images/robby-levels/level-'+String(robbyPreviewIndex(i)+1).padStart(2,'0')+'.webp',import.meta.url)));
  }
 }
 for(let i=24;i<ROBBY_LEVEL_COUNT;i++)assert.equal(new Set((['de','en','es','fr'] as const).map(lang=>robbyCampaignCopy(lang).titles[i])).size,4);
 assert.throws(()=>robbyLevelRows(ROBBY_LEVEL_COUNT));assert.throws(()=>robbyLevelRows(24.5));assert.throws(()=>robbyLevelRows(-1));
});

test('archived workshops 25–34 retain their historical layouts',async()=>{
 const {readFileSync}=await import('node:fs'),{createHash}=await import('node:crypto');
 const hashes=JSON.parse(readFileSync(new URL('./fixtures/robby-expansion-25-34.json',import.meta.url),'utf8'));
 assert.equal(hashes.length,10);
 for(let i=0;i<10;i++)assert.equal(createHash('sha256').update(campaignRows(i+24).join('\n')).digest('hex'),hashes[i]);
});

test('flower break offers a fully collectible optional two-group route without changing the goal',()=>{
 const {game}=solution(37,false,true);
 assert.deepEqual([...game.bonusGroups!].sort(),[1,2]);assert.equal(game.score,1800);assert.equal(game.hearts,8);
});

test('the freight portal in workshop 39 cannot bypass the crate-powered final lock',async()=>{
 const {robbySnapshot}=await import('../src/lib/robby-engine.ts');
 const {game}=solution(38),snapshot=robbySnapshot(game);
 snapshot.player={x:1,y:9};snapshot.phase='playing';
 assert.equal(robbyHasPossibleRoute(snapshot),true);
 snapshot.objects=snapshot.objects.filter(o=>o.kind!=='crate');
 assert.equal(robbyGateOpen(snapshot,13,5),false);
 assert.equal(robbyHasPossibleRoute(snapshot),false);
});

test('archived workshops 35–40 retain their historical layouts',async()=>{
 const {readFileSync}=await import('node:fs'),{createHash}=await import('node:crypto');
 const hashes=JSON.parse(readFileSync(new URL('./fixtures/robby-expansion-35-40.json',import.meta.url),'utf8'));
 assert.equal(hashes.length,6);
 for(let i=0;i<6;i++)assert.equal(createHash('sha256').update(campaignRows(i+34).join('\n')).digest('hex'),hashes[i]);
});
test('the hidden garden has a safe complete optional mushroom and gold route',()=>{
 const {game}=solution(47,false,true);
 assert.equal(game.score,1550);assert.equal(game.hearts,8);
});
test('digging the receiving foundation in workshop 41 is correctly recognized as irrecoverable',()=>{
 const {inputs}=solution(40),game=newRobby(campaignRows(40));
 for(const direction of inputs){
  stepRobby(game,direction);
  if(game.player.x===5&&game.player.y===6&&game.objects.some(o=>o.x===5&&o.y===2))break;
 }
 assert.deepEqual(game.player,{x:5,y:6});
 for(const direction of ['down','up','up','up','up','left'] as const)stepRobby(game,direction);
 for(let i=0;i<24;i++)stepRobby(game);
 assert.equal(game.phase,'playing');assert.ok(game.objects.some(o=>o.x===5&&o.y===7));
 assert.equal(robbyHasPossibleRoute(game),false);
});

test('archived workshops 41–50 preserve their historical layouts',async()=>{
 const {readFileSync}=await import('node:fs'),{createHash}=await import('node:crypto');
 const hashes=JSON.parse(readFileSync(new URL('./fixtures/robby-expansion-41-50.json',import.meta.url),'utf8'));
 assert.equal(hashes.length,10);
 for(let i=0;i<10;i++)assert.equal(createHash('sha256').update(campaignRows(i+40).join('\n')).digest('hex'),hashes[i]);
});
test('the portal garden has a collectible optional golden route',()=>{
 const {game}=solution(54,false,true);assert.equal(game.score,1200);assert.equal(game.hearts,8);
});

test('the final portal network cannot bypass either delivery at the final lock',async()=>{
 const {robbySnapshot}=await import('../src/lib/robby-engine.ts');
 const {game}=solution(59);
 for(const x of [9,11]){
  const snapshot=robbySnapshot(game);snapshot.player={x:1,y:9};snapshot.phase='playing';
  snapshot.objects=snapshot.objects.filter(o=>o.x!==x);
  assert.equal(robbyGateOpen(snapshot,13,5),false);
  assert.equal(robbyHasPossibleRoute(snapshot),false);
 }
});

test('archived workshops 51–60 retain their original mechanic fixtures',async()=>{
 const {readFileSync}=await import('node:fs'),{createHash}=await import('node:crypto');
 const hashes=JSON.parse(readFileSync(new URL('./fixtures/robby-expansion-51-60.json',import.meta.url),'utf8'));
 assert.equal(hashes.length,10);
 for(let i=0;i<10;i++)assert.equal(createHash('sha256').update(campaignRows(i+50).join('\n')).digest('hex'),hashes[i]);
});
test('the rhythm garden offers both complete flower groups and its golden detour',()=>{
 const {game}=solution(67,false,true);assert.deepEqual([...game.bonusGroups!].sort(),[1,2]);assert.equal(game.score,2100);
});

for(const level of [61,63,65,66,68,69]){
 test(`timed workshop ${level+1} is solvable across different starting clock phases`,()=>{
  for(const phase of [0,7,17,18,23,24,39,47])solution(level,false,false,phase);
 });
}

test('the rhythm finale requires both weights even with its freight portal available',async()=>{
 const {robbySnapshot}=await import('../src/lib/robby-engine.ts'),{game}=solution(69);
 for(const x of [9,10]){
  const snapshot=robbySnapshot(game);snapshot.player={x:1,y:9};snapshot.phase='playing';
  snapshot.objects=snapshot.objects.filter(o=>o.x!==x);
  assert.equal(robbyGateOpen(snapshot,12,5),false);assert.equal(robbyHasPossibleRoute(snapshot),false);
 }
});

test('archived workshops 61–70 retain their original mechanic layouts',async()=>{
 const {readFileSync}=await import('node:fs'),{createHash}=await import('node:crypto');
 const hashes=JSON.parse(readFileSync(new URL('./fixtures/robby-expansion-61-70.json',import.meta.url),'utf8'));
 assert.equal(hashes.length,10);
 for(let i=0;i<10;i++)assert.equal(createHash('sha256').update(campaignRows(i+60).join('\n')).digest('hex'),hashes[i]);
});
test('the golden route offers its complete group, gold, mushroom and mature seed',()=>{
 const {game}=solution(77,false,true);assert.equal(game.score,1850);assert.deepEqual(game.bonusGroups,[1]);
});

for(const level of [70,71,72,73,75,76,78,79]){
 test(`garden workshop ${level+1} remains solvable with different helper progress`,()=>{
  for(const delay of [0,7,23,48,143,509])solution(level,false,false,delay);
 });
}
test('the separated garden helper cannot undermine the mandatory fragile delivery after a long wait',()=>{
 const game=newRobby(campaignRows(75));
 for(let i=0;i<2000;i++){
  stepRobby(game);assert.equal(robbyHasPossibleRoute(game),true);
  assert.ok(game.mowers?.every(m=>m.x>=9&&m.x<=10&&m.y>=2&&m.y<=6));
 }
 assert.equal(robbyTile(game,3,3),'fragile');assert.ok(game.objects.some(o=>o.kind==='crate'&&o.x===3&&o.y===2));
});
test('the garden finale portal cannot bypass either of its two mandatory weights',async()=>{
 const {robbySnapshot}=await import('../src/lib/robby-engine.ts'),{game}=solution(79);
 for(const x of [8,10]){
  const snapshot=robbySnapshot(game);snapshot.player={x:1,y:9};snapshot.phase='playing';snapshot.objects=snapshot.objects.filter(o=>o.x!==x);
  assert.equal(robbyGateOpen(snapshot,12,5),false);assert.equal(robbyHasPossibleRoute(snapshot),false);
 }
});

test('archived workshops 71–80 retain their original mechanic layouts',async()=>{
 const {readFileSync}=await import('node:fs'),{createHash}=await import('node:crypto');
 const hashes=JSON.parse(readFileSync(new URL('./fixtures/robby-expansion-71-80.json',import.meta.url),'utf8'));
 assert.equal(hashes.length,10);
 for(let i=0;i<10;i++)assert.equal(createHash('sha256').update(campaignRows(i+70).join('\n')).digest('hex'),hashes[i]);
});
test('the bonus constellation offers both groups, two mature seeds, mushrooms and gold',()=>{
 const {game}=solution(87,false,true);assert.equal(game.score,2600);assert.deepEqual([...game.bonusGroups!].sort(),[1,2]);
});

for(const level of [80,81,82,83,85,86,88,89]){
 test(`chain workshop ${level+1} remains solvable after different preparation delays`,()=>{
  for(const delay of [0,7,23,48,143])solution(level,false,false,delay);
 });
}

test('archived workshops 81–90 retain their original mechanic layouts',async()=>{
 const {readFileSync}=await import('node:fs'),{createHash}=await import('node:crypto');
 const hashes=JSON.parse(readFileSync(new URL('./fixtures/robby-expansion-81-90.json',import.meta.url),'utf8'));
 assert.equal(hashes.length,10);
 for(let i=0;i<10;i++)assert.equal(createHash('sha256').update(campaignRows(i+80).join('\n')).digest('hex'),hashes[i]);
});
test('the bright garden offers both complete groups, mature seeds, mushrooms and gold',()=>{
 const {game}=solution(94,false,true);assert.equal(game.score,2600);assert.deepEqual([...game.bonusGroups!].sort(),[1,2]);
});

for(const level of [90,91,92,93,95,96,97,98,99]){
 test(`archived final workshop ${level+1} remains solvable after different preparation delays`,()=>{
  for(const delay of [0,7,23,48,143])solution(level,false,false,delay);
 });
}
test('the final campaign has exactly 100 workshops and a localized completion message',async()=>{
 const {ROBBY_CAMPAIGN_TARGET}=await import('../src/lib/robby-expansion-levels.ts');
 const {robbyCopy}=await import('../src/lib/robby-copy.ts');
 assert.equal(ROBBY_LEVEL_COUNT,100);assert.equal(ROBBY_LEVEL_COUNT,ROBBY_CAMPAIGN_TARGET);
 for(const c of Object.values(robbyCopy))assert.ok(c.completeBody.includes('100'));
 assert.throws(()=>robbyLevelRows(100));
});
test('the portal bridge needs its first supported weight as well as the final delivery',async()=>{
 const {robbySnapshot}=await import('../src/lib/robby-engine.ts'),{game}=solution(91);
 for(const x of [5,10]){
  const snapshot=robbySnapshot(game);snapshot.player={x:1,y:9};snapshot.phase='playing';snapshot.objects=snapshot.objects.filter(o=>o.x!==x);
  assert.equal(robbyGateOpen(snapshot,x===5?12:13,5),false);assert.equal(robbyHasPossibleRoute(snapshot),false);
 }
});

test('archived workshops 91–100 retain their original mechanic layouts',async()=>{
 const {readFileSync}=await import('node:fs'),{createHash}=await import('node:crypto');
 const hashes=JSON.parse(readFileSync(new URL('./fixtures/robby-expansion-91-100.json',import.meta.url),'utf8'));
 assert.equal(hashes.length,10);
 for(let i=0;i<10;i++)assert.equal(createHash('sha256').update(campaignRows(i+90).join('\n')).digest('hex'),hashes[i]);
});
