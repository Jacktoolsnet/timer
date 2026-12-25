import {robbyPrototypeRows} from './robby-prototype-fixture.ts';
import {test} from 'node:test';
import {robbyCopy} from '../src/lib/robby-copy.ts';
import assert from 'node:assert/strict';
import {newRobby,stepRobby,robbyLevelRows,robbySnapshot,robbyTile,robbyGateOpen,robbyCircuitPowered,robbyPlatePressed,ROBBY_LEVEL_COUNT,type Direction} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';

test('robot pressure opens the matching gate only while occupied; plate tiles persist',()=>{
 const s=newRobby(['########','#R1.IhE#','########']);assert.equal(robbyGateOpen(s,4,1),false);
 stepRobby(s,'right');assert.equal(robbyPlatePressed(s,2,1),true);assert.equal(robbyGateOpen(s,4,1),true);assert.equal(robbyTile(s,2,1),'plate');
 assert.ok(s.events.some(e=>e.kind==='gate'));stepRobby(s,'right');assert.equal(robbyGateOpen(s,4,1),false);
 stepRobby(s,'right');assert.equal(s.player.x,3);assert.equal(robbyTile(s,4,1),'gate');
});
test('supported crates push onto cleared cells but not through moss, objects, locked gates or the exit',()=>{
 const s=newRobby(['########','#RC....#','######E#','########']);stepRobby(s,'right');assert.equal(s.objects[0].x,3);
 for(let i=0;i<20;i++)stepRobby(s);assert.equal(s.objects[0].x,3);assert.equal(s.objects[0].y,1);
 for(const rows of [['########','#RCm..E#','########'],['########','#RCCE..#','########'],['########','#RCE...#','########'],['########','#RCI1.E#','########']]){
  const s=newRobby(rows);stepRobby(s,'right');assert.equal(s.player.x,1);assert.equal(s.objects[0].x,2);
 }
});
test('a crate keeps a circuit powered after Robby leaves; channels stay independent',()=>{
 const s=newRobby(['##########','#RC1.I2JE#','##########']);stepRobby(s,'right');assert.equal(robbyCircuitPowered(s,1),true);
 assert.equal(robbyGateOpen(s,5,1),true);assert.equal(robbyGateOpen(s,7,1),false);
 s.player={x:6,y:1};assert.equal(robbyGateOpen(s,7,1),true);s.player={x:1,y:1};assert.equal(robbyGateOpen(s,7,1),false);
 const snapshot=robbySnapshot(s);snapshot.circuits![0].plates[0].x=0;assert.equal(s.circuits![0].plates[0].x,3);
});
test('all plates in a circuit need weight; balloons do not press plates',()=>{
 const s=newRobby(['#########','#R1.1I.E#','#########']);s.player={x:2,y:1};assert.equal(robbyCircuitPowered(s,1),false);
 s.objects.push({id:0,kind:'balloon',x:4,y:1,moving:false});assert.equal(robbyCircuitPowered(s,1),false);
 s.objects[0].kind='crate';assert.equal(robbyCircuitPowered(s,1),true);
 s.objects[0].kind='rock';assert.equal(robbyCircuitPowered(s,1),true);
 s.objects[0].kind='bomb';assert.equal(robbyCircuitPowered(s,1),true);
});
test('gates never close onto Robby or cargo, but close again once vacated',()=>{
 const s=newRobby(['#######','#R1IE.#','#######']);stepRobby(s,'right');stepRobby(s,'right');assert.equal(s.player.x,3);assert.equal(robbyGateOpen(s,3,1),true);
 stepRobby(s,'left');stepRobby(s,'left');assert.equal(robbyGateOpen(s,3,1),false);
 s.objects.push({id:0,kind:'crate',x:3,y:1,moving:false});assert.equal(robbyGateOpen(s,3,1),true);
});
test('falling spheres can land on plates and maintain power without losing their gravity rules',()=>{
 const s=newRobby(['########','#R.O...#','#..1I.E#','########']);stepRobby(s);assert.equal(s.objects[0].y,2);assert.equal(robbyGateOpen(s,4,2),true);
 stepRobby(s);assert.equal(s.objects[0].y,2);assert.equal(s.objects[0].moving,false);assert.equal(robbyCircuitPowered(s,1),true);
});
test('explosions destroy cargo but preserve plates and gates, releasing the circuit immediately',()=>{
 const s=newRobby(['#########','#R....hE#','#..1.I..#','#...D...#','#########']);s.objects.push({id:1,kind:'crate',x:3,y:2,moving:false});s.objects[0].fuse=1;
 assert.equal(robbyCircuitPowered(s,1),true);stepRobby(s);assert.equal(s.phase,'playing');assert.equal(s.objects.length,0);
 assert.equal(robbyTile(s,3,2),'plate');assert.equal(robbyTile(s,5,2),'gate');assert.equal(robbyGateOpen(s,5,2),false);
});
test('circuits require matching plates and gates; invalid level indices remain invalid',()=>{
 assert.throws(()=>newRobby(['#####','#R1E#','#####']));assert.throws(()=>newRobby(['#####','#RIE#','#####']));assert.throws(()=>robbyLevelRows(ROBBY_LEVEL_COUNT));
});
test('route analysis allows closed but activatable gates and rejects a plate sealed behind its own gate',()=>{
 assert.equal(robbyHasPossibleRoute(newRobby(['########','#R.1IhE#','########'])),true);
 assert.equal(robbyHasPossibleRoute(newRobby(['########','#RI1.hE#','########'])),false);
});

// Deterministic walkthroughs prepare every push destination first. All idle
// physics ticks are checked too: no unavoidable death or false blocked menu.
function solve(level:number){
 const s=newRobby(robbyPrototypeRows(level)),moves:Direction[]=[];
 const tick=(d?:Direction)=>{stepRobby(s,d);if(d)moves.push(d);assert.notEqual(s.phase,'lost');assert.equal(robbyHasPossibleRoute(s),true);};
 const act=(d:Direction,settle=true)=>{const before=s.moves;tick(d);assert.equal(s.moves,before+1,`blocked ${d} at ${s.player.x},${s.player.y}`);if(settle)for(let i=0;i<12;i++)tick();};
 const go=(x:number,y:number)=>{
  const queue=[{...s.player,path:[] as Direction[]}],seen=new Set<string>();
  for(let i=0;i<queue.length;i++){
   const p=queue[i];if(p.x===x&&p.y===y){for(const d of p.path)act(d);return;}
   for(const [d,dx,dy] of [['up',0,-1],['down',0,1],['left',-1,0],['right',1,0]] as const){
    const nx=p.x+dx,ny=p.y+dy,key=nx+','+ny,tile=robbyTile(s,nx,ny);
    if(s.objects.some(o=>o.kind!=='balloon'&&o.x===nx&&o.y===ny-1)||seen.has(key)||tile==='wall'||tile==='brick'||tile==='gate'&&!robbyGateOpen(s,nx,ny)||tile==='exit'&&s.hearts!==s.total||s.objects.some(o=>o.x===nx&&o.y===ny))continue;
    seen.add(key);queue.push({x:nx,y:ny,path:[...p.path,d]});
   }
  }
  assert.fail(`no walking route to ${x},${y} in level ${level+1}`);
 };
 if(level===2){go(3,5);go(3,4);go(5,4);go(5,5);go(3,5);act('right');act('right');assert.equal(robbyCircuitPowered(s,1),true);}
 if(level===3){
  go(2,5);go(1,4);act('right',false);act('left',false);for(let i=0;i<12;i++)tick();
  go(1,5);act('right');assert.equal(robbyCircuitPowered(s,1),true);
  go(8,6);go(6,6);act('right');assert.equal(robbyCircuitPowered(s,2),true);
 }
 if(level===4){
  go(2,8);go(2,2);go(5,2);go(3,5);go(3,7);act('right',false);act('left',false);for(let i=0;i<12;i++)tick();assert.equal(robbyCircuitPowered(s,1),true);
  go(8,6);go(8,5);go(10,4);go(10,5);act('left');assert.equal(robbyCircuitPowered(s,2),true);
 }
 const hearts=s.tiles.flatMap((tile,i)=>tile==='heart'?[{x:i%s.width,y:Math.floor(i/s.width)}]:[]);
 for(const p of hearts)if(robbyTile(s,p.x,p.y)==='heart')go(p.x,p.y);
 const exit=s.tiles.indexOf('exit');go(exit%s.width,Math.floor(exit/s.width));assert.equal(s.hearts,8);assert.equal(s.phase,'won');return moves;
}
for(const level of [2,3,4])test(`new workshop ${level+1} is fully solvable with all eight hearts and no false dead-end detection`,()=>{
 const s=newRobby(robbyPrototypeRows(level));assert.equal(s.width,16);assert.equal(s.height,11);assert.equal(s.total,8);assert.ok(s.circuits!.length>0);
 assert.ok(s.objects.some(o=>o.kind==='crate'));assert.ok(solve(level).length>20);
});

test('all five level titles and new circuit instructions are localized in all four languages',()=>{
 for(const field of ['level3','level4','level5','level3Body','level4Body','level5Body'] as const){
  const values=Object.values(robbyCopy).map(c=>c[field]);assert.equal(new Set(values).size,4,field+' must not silently fall back to English');
  assert.ok(values.every(value=>value.length>5));
 }
 for(const c of Object.values(robbyCopy)){assert.ok(c.rules.includes('I/II/III'));assert.ok(c.level5Body.includes('II'));}
});
