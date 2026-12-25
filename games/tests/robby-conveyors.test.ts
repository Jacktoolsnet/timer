import {robbyPrototypeRows} from './robby-prototype-fixture.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,stepRobby,robbySnapshot,robbyTile,robbyBeltDirection,robbyCircuitPowered,robbyGateOpen,ROBBY_BELT_TICKS,ROBBY_LEVEL_COUNT,ROBBY_BOMB_FUSE,type Direction,type RobbyGame,type RobbyObject} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyCopy} from '../src/lib/robby-copy.ts';
const cargo=(s:RobbyGame,kind:RobbyObject['kind'],x:number,y:number)=>{const o={id:s.objects.length,kind,x,y,moving:false};s.objects.push(o);return o;};
const pulse=(s:RobbyGame)=>{s.tick=ROBBY_BELT_TICKS-1;stepRobby(s);};

test('conveyors parse direction, are cleared object cells and survive snapshots',()=>{
 const s=newRobby(['########','#R.<>.E#','########']);
 assert.equal(robbyBeltDirection(s,3,1),-1);assert.equal(robbyBeltDirection(s,4,1),1);assert.equal(robbyBeltDirection(s,2,1),0);
 const copy=robbySnapshot(s);copy.tiles[11]='empty';assert.equal(robbyTile(s,3,1),'belt-left');
});
test('a belt supports and slowly transports crates, spheres and bombs in either direction',()=>{
 for(const direction of [-1,1])for(const kind of ['crate','rock','bomb'] as const){
  const s=newRobby(['#########','#R..>..E#','#.......#','#########']);s.tiles[1*s.width+4]=direction<0?'belt-left':'belt-right';
  const o=cargo(s,kind,4,1);
  for(let i=1;i<ROBBY_BELT_TICKS;i++){stepRobby(s);assert.deepEqual([o.x,o.y],[4,1]);}
  stepRobby(s);assert.deepEqual([o.x,o.y],[4+direction,1]);assert.equal(o.moving,false);
 }
});
test('gravity resumes after the belt end, one cell per tick',()=>{
 const s=newRobby(['#########','#R..>..E#','#.......#','#mmmmmmm#','#########']),o=cargo(s,'crate',4,1);
 pulse(s);assert.deepEqual([o.x,o.y],[5,1]);stepRobby(s);assert.deepEqual([o.x,o.y],[5,2]);
});
test('moss, hearts, walls, locked exits, closed gates and occupied cells stop cargo without erasing terrain',()=>{
 for(const target of ['m','h','#','E','C','I']){
  const rows=target==='E'?['#########','#R.>E...#','#########']:target==='I'?['#########','#R.>I1.E#','#########']:[ '#########',`#R.>${target}..E#`,'#########'];
  const s=newRobby(rows),o=cargo(s,'crate',3,1),before=robbyTile(s,4,1);pulse(s);
  assert.deepEqual([o.x,o.y],[3,1],target);assert.equal(robbyTile(s,4,1),before);
 }
});
test('front-to-back queues advance one cell without overlap or dependence on object IDs',()=>{
 for(const direction of [-1,1]){
  const s=newRobby(['##########','#R.>>>>.E#','##########']);for(let x=3;x<=6;x++)s.tiles[s.width+x]=direction<0?'belt-left':'belt-right';
  for(const x of [5,3,4])cargo(s,'crate',x,1);pulse(s);
  assert.deepEqual(s.objects.map(o=>o.x),[5+direction,3+direction,4+direction]);
  assert.equal(new Set(s.objects.map(o=>o.x+','+o.y)).size,3);
 }
});
test('opposing belts never swap cargo through one another or overlap',()=>{
 const s=newRobby(['#########','#R.><..E#','#########']);cargo(s,'crate',3,1);cargo(s,'rock',4,1);
 for(let i=0;i<30;i++)stepRobby(s);assert.deepEqual(s.objects.map(o=>o.x),[3,4]);
});
test('a manual crate shove onto a belt is blocked, but falling cargo lands without a second movement',()=>{
 const s=newRobby(['#########','#RC>>..E#','#########']);s.tick=2;stepRobby(s,'right');assert.equal(s.objects[0].x,2);assert.equal(s.player.x,1);assert.equal(s.events.some(e=>e.kind==='push'),false);
 const t=newRobby(['#########','#R.O...E#','#..>>...#','#########']);t.tick=2;stepRobby(t);assert.deepEqual([t.objects[0].x,t.objects[0].y],[3,2]);
});
test('floating capsules ignore belt support and direction',()=>{
 const s=newRobby(['#########','#R.....E#','#..>....#','#########']);const o=cargo(s,'balloon',3,2);pulse(s);assert.deepEqual([o.x,o.y],[3,1]);
});
test('a falling bomb landing on a belt arms once and transport never resets its fuse',()=>{
 const s=newRobby(['############','#R.D......E#','#..>>>>>>..#','############']);stepRobby(s);assert.equal(s.objects[0].y,2);stepRobby(s);
 assert.equal(s.objects[0].fuse,ROBBY_BOMB_FUSE);stepRobby(s);assert.equal(s.objects[0].x,4);assert.equal(s.objects[0].fuse,ROBBY_BOMB_FUSE-1);
 for(let i=0;i<ROBBY_BOMB_FUSE;i++)stepRobby(s);assert.equal(s.objects.length,0);assert.ok(s.tiles.includes('belt-right'));assert.equal(s.phase,'playing');
});
test('Robby rides, collects hearts, keeps belt tiles and can step off or countersteer',()=>{
 const s=newRobby(['#########','#R>>h..E#','#mmmmmmm#','#########']);stepRobby(s,'right');pulse(s);assert.equal(s.player.x,3);pulse(s);
 assert.equal(s.hearts,1);assert.equal(robbyTile(s,3,1),'belt-right');
 s.player={x:3,y:1};s.tick=2;stepRobby(s,'left');assert.equal(s.player.x,2,'manual countersteering has priority');
 s.tick=2;stepRobby(s,'down');assert.deepEqual(s.player,{x:2,y:2});assert.equal(robbyTile(s,2,2),'empty');
});
test('belts do not force Robby into cargo, walls or closed gates',()=>{
 for(const target of ['C','#','I']){
  const rows=target==='I'?['#########','#R>I1..E#','#########']:['#########',`#R>${target}...E#`,'#########'];
  const s=newRobby(rows);stepRobby(s,'right');pulse(s);assert.equal(s.player.x,2);
 }
});
test('belts push Robby off either end into moss and dig exactly the entered cell',()=>{
 for(const dx of [-1,1]){
  const s=newRobby(['#########','#m<R>m.E#','#########']);
  stepRobby(s,dx<0?'left':'right');assert.equal(s.player.x,3+dx);
  pulse(s);assert.equal(s.player.x,3+2*dx);assert.equal(s.moves,2);
  assert.equal(robbyTile(s,3+2*dx,1),'empty');
  assert.equal(robbyTile(s,3-2*dx,1),'moss');
  assert.equal(robbyTile(s,3+dx,1),dx<0?'belt-left':'belt-right');
  assert.ok(s.events.some(e=>e.kind==='dig'&&e.x===3+2*dx));
  assert.ok(s.events.some(e=>e.kind==='convey'&&e.x===3+2*dx));
  for(let i=0;i<6;i++)stepRobby(s);assert.equal(s.player.x,3+2*dx,'no continued auto-digging after leaving the belt');
 }
});
test('a belt can deliver Robby to an unlocked portal but not a locked one',()=>{
 const s=newRobby(['#######','#R>E..#','#######']);stepRobby(s,'right');pulse(s);assert.equal(s.phase,'won');
 const t=newRobby(['#######','#R>Eh.#','#######']);stepRobby(t,'right');pulse(t);assert.equal(t.phase,'playing');assert.equal(t.player.x,2);
});
test('a conveyor crate crushes Robby from either side and freezes the simulation',()=>{
 for(const dx of [-1,1] as const){
  const s=newRobby(['#########','#R..>..E#','#########']);
  s.tiles[s.width+4]=dx<0?'belt-left':'belt-right';
  const o=cargo(s,'crate',4,1);s.player={x:4+dx,y:1};
  stepRobby(s);stepRobby(s);assert.equal(s.phase,'playing','no collision before the pulse');
  stepRobby(s);assert.equal(s.phase,'lost');assert.equal(s.death,'crush');
  assert.deepEqual(s.beltImpact,{objectId:o.id,direction:dx});
  assert.equal(o.x,4,'keep the approach position for the impact animation');
  assert.deepEqual(s.events,[{kind:'lose',x:4+dx,y:1}]);
  const snapshot=robbySnapshot(s);snapshot.beltImpact!.direction=dx===1?-1:1;
  assert.equal(s.beltImpact!.direction,dx,'snapshot impact is independent');
  const before=robbySnapshot(s);stepRobby(s,'right');assert.deepEqual(robbySnapshot(s),before);
 }
});
test('Robby can step away before a conveyor crate arrives',()=>{
 const s=newRobby(['#########','#R.>...E#','#mmmmmmm#','#########']);cargo(s,'crate',3,1);
 s.player={x:4,y:1};s.tick=ROBBY_BELT_TICKS-1;stepRobby(s,'down');
 assert.equal(s.phase,'playing');assert.deepEqual(s.player,{x:4,y:2});assert.equal(s.objects[0].x,4);
 assert.equal(s.beltImpact,undefined);
});
test('a crate just fallen onto a belt cannot also crush Robby during that tick',()=>{
 const s=newRobby(['#########','#R.C...E#','#..>....#','#########']);
 s.player={x:4,y:2};s.tick=ROBBY_BELT_TICKS-1;stepRobby(s);
 assert.equal(s.phase,'playing');assert.deepEqual([s.objects[0].x,s.objects[0].y],[3,2]);
 for(let i=0;i<ROBBY_BELT_TICKS;i++)stepRobby(s);
 assert.equal(s.phase,'lost');
});
test('a lethal delivery stops following cargo and does not activate the plate beyond Robby',()=>{
 const s=newRobby(['#########','#R>>1I.E#','#########']);
 const front=cargo(s,'crate',3,1),back=cargo(s,'crate',2,1);s.player={x:4,y:1};pulse(s);
 assert.equal(s.phase,'lost');assert.equal(front.x,3);assert.equal(back.x,2);
 const t=newRobby(['#########','#R.>1I.E#','#########']);cargo(t,'crate',3,1);pulse(t);
 assert.equal(t.objects[0].x,4);assert.equal(robbyGateOpen(t,5,1),true);
});
test('other conveyor cargo keeps its existing non-crushing horizontal collision rule',()=>{
 for(const kind of ['rock','bomb'] as const){
  const s=newRobby(['#########','#R.>...E#','#########']);cargo(s,kind,3,1);s.player={x:4,y:1};pulse(s);
  assert.equal(s.phase,'playing');assert.equal(s.objects[0].x,3);
 }
});
test('route analysis allows belt-only transport even with no reachable pushing cell behind cargo',()=>{
 const s=newRobby(['###########','#R##>1.I.E#','#.....#...#','###########']);cargo(s,'crate',4,1);
 assert.equal(robbyHasPossibleRoute(s),true);pulse(s);assert.equal(s.objects[0].x,5);assert.equal(robbyCircuitPowered(s,1),true);
});

// Full solutions: preserve supporting moss, prepare the receiving shafts before
// releasing cargo, and never rely on lifting crates or tight reaction timing.
function solveConveyorWorkshop(level:number,missPlate:0|1|2=0){
 const s=newRobby(robbyPrototypeRows(level));let carries=0;
 const tick=(d?:Direction)=>{stepRobby(s,d);carries+=s.events.filter(e=>e.kind==='convey').length;assert.equal(s.phase==='lost',false,`lost at ${s.player.x},${s.player.y}`);assert.equal(robbyHasPossibleRoute(s),true,`false dead end at ${s.player.x},${s.player.y}`);};
 const settle=()=>{for(let i=0;i<24;i++)tick();};
 const act=(d:Direction,idle=true)=>{const before=s.moves;tick(d);assert.ok(s.moves>before,`blocked ${d} at ${s.player.x},${s.player.y}`);if(idle)settle();};
 const go=(x:number,y:number)=>{
  // Replan after each step: crossing a conveyor may carry Robby further.
  for(let attempt=0;attempt<120;attempt++){
   if(s.player.x===x&&s.player.y===y)return;
   const queue=[{...s.player,path:[] as Direction[]}],seen=new Set<string>();let path:Direction[]|undefined;
   for(let i=0;i<queue.length;i++){
    const p=queue[i];if(p.x===x&&p.y===y){path=p.path;break;}
    for(const [d,dx,dy] of [['up',0,-1],['down',0,1],['left',-1,0],['right',1,0]] as const){
     const nx=p.x+dx,ny=p.y+dy,key=nx+','+ny,tile=robbyTile(s,nx,ny);
     if(seen.has(key)||tile==='wall'||tile==='brick'||tile==='gate'&&!robbyGateOpen(s,nx,ny)||tile==='exit'&&s.hearts!==s.total||s.objects.some(o=>o.x===nx&&o.y===ny)||s.objects.some(o=>o.x===nx&&o.y===ny-1))continue;
     seen.add(key);queue.push({x:nx,y:ny,path:[...p.path,d]});
    }
   }
   assert.ok(path?.length,`no route to ${x},${y}`);act(path![0],false);
  }
  assert.fail('walking route did not converge');
 };
 if(level===5){
  go(7,4);go(3,5);go(4,3);act('left',false);act('right',false);settle();
  assert.equal(robbyCircuitPowered(s,1),true);assert.deepEqual([s.objects[0].x,s.objects[0].y],[7,5]);
 }else{
  go(4,4);go(2,5);go(3,3);act('left',false);act('right',false);settle();assert.equal(robbyCircuitPowered(s,1),true);
  go(7,5);go(8,4);act('right',false);act('left',false);settle();assert.equal(robbyCircuitPowered(s,2),true);
 }
 if(missPlate){
  // Reproduce the reported mistake in the actual final workshop, not a toy
  // board: remove both cells below II and let its crate fall past the switch.
  if(missPlate===2)go(7,8);go(6,7);
  stepRobby(s,'right');stepRobby(s,'left');
  for(let i=0;i<5;i++)stepRobby(s);
  assert.equal(s.phase,'playing','Robby escaped and must not need to die');
  assert.deepEqual(s.objects.map(o=>[o.x,o.y]),[[4,5],[7,6+missPlate]]);
  assert.equal(robbyCircuitPowered(s,2),false);
  assert.equal(robbyHasPossibleRoute(s),false,'a crate cannot climb back up, and the other crate cannot abandon its own remote gate to replace it');
  return;
 }
 const hearts=s.tiles.flatMap((tile,i)=>tile==='heart'?[{x:i%s.width,y:Math.floor(i/s.width)}]:[]);
 for(const p of hearts)if(robbyTile(s,p.x,p.y)==='heart')go(p.x,p.y);
 const exit=s.tiles.indexOf('exit');go(exit%s.width,Math.floor(exit/s.width));assert.equal(s.hearts,8);assert.equal(s.phase,'won');assert.ok(carries>=3);
}
for(const level of [5,6])test(`conveyor workshop ${level+1} has a complete solution with no false dead end`,()=>solveConveyorWorkshop(level));
test('all seven workshops and conveyor instructions are localized without English fallbacks',()=>{
 assert.equal(ROBBY_LEVEL_COUNT,100);
 for(const field of ['level6','level7','level6Body','level7Body'] as const)assert.equal(new Set(Object.values(robbyCopy).map(c=>c[field])).size,4);
 for(const c of Object.values(robbyCopy)){assert.ok(c.rules.includes('0.54')||c.rules.includes('0,54'));assert.ok(c.level7Body.includes('II'));}
});

test('the actual final workshop detects a crate fallen past plate II without forcing Robby to die',()=>solveConveyorWorkshop(6,2));

test('the final workshop also detects a crate just one row below plate II',()=>solveConveyorWorkshop(6,1));

for(const belt of ['<','>','(',')'])for(const [direction,dx,dy] of [['left',-1,0],['right',1,0],['up',0,-1],['down',0,1]] as const){
 test(`crate cannot be manually pushed ${direction} onto belt ${belt}`,()=>{
  const rows=Array.from({length:7},()=>Array(9).fill('#'));
  rows[3][4]='C';rows[3-dy][4-dx]='R';rows[3+dy][4+dx]=belt;rows[1][1]='E';
  if(belt==='('||belt===')')rows[1][2]='a';
  const s=newRobby(rows.map(r=>r.join('')));stepRobby(s,direction);
  // A forbidden downward shove cannot suspend independent gravity.
  assert.deepEqual(s.player,{x:4-dx,y:3-dy});assert.deepEqual([s.objects[0].x,s.objects[0].y],[4,dy===1?4:3]);assert.equal(s.events.some(e=>e.kind==='push'),false);
 });
}
test('a crate may fall onto a belt, ride it and be pushed onto ordinary ground',()=>{
 const s=newRobby(['#########','#R.C...E#','#..>>...#','#########']);
 stepRobby(s);assert.deepEqual([s.objects[0].x,s.objects[0].y],[3,2]);
 for(let i=0;i<5;i++)stepRobby(s);assert.equal(s.objects[0].x,5);
 const t=newRobby(['#########','#R>C...E#','#########']);
 stepRobby(t,'right');stepRobby(t,'right');assert.equal(t.player.x,3);assert.equal(t.objects[0].x,4);
});
test('route analysis does not invent a forbidden crate shove to reach a belt-only pressure plate',()=>{
 const s=newRobby(['############','#RC>>>1.IhE#','############']);
 assert.equal(robbyHasPossibleRoute(s),false);
});

for(const kind of ['O','D'])test(`${kind} keeps its existing manual belt-entry rule`,()=>{
 const s=newRobby(['#########',`#R${kind}>>..E#`,'#########']);stepRobby(s,'right');
 assert.equal(s.player.x,2);assert.equal(s.objects[0].x,3);assert.ok(s.events.some(e=>e.kind==='push'));
});
