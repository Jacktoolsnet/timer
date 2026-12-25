import {robbyPrototypeRows} from './robby-prototype-fixture.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,stepRobby,robbySnapshot,robbyTile,robbyObjectCell,robbyMagnetPull,robbyMagnetActive,robbyLevelRows,ROBBY_LEVEL_COUNT,ROBBY_MAGNET_RANGE,ROBBY_MAGNET_TICKS,ROBBY_DELTAS,type Direction,type RobbyGame,type Tile} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robbyCopy} from '../src/lib/robby-copy.ts';
function fixture(){return newRobby(['##############','#R.........hE#','#..O..M......#','##############']);}
const advance=(s:RobbyGame,n:number)=>{for(let i=0;i<n;i++)stepRobby(s);};

test('magnet symbols parse all channels, are solid and deep-clone metadata',()=>{
 const s=newRobby(['########','#RMNUhE#','########']);assert.deepEqual(s.magnets?.map(m=>m.channel),[1,2,3]);
 const copy=robbySnapshot(s);copy.magnets![0].x=0;assert.equal(s.magnets![0].x,2);
 assert.equal(robbyObjectCell(s,2,1),false);stepRobby(s,'right');assert.equal(s.player.x,1);
});
test('supported spheres move one cell every three ticks, stop beside the solid emitter',()=>{
 const s=fixture();assert.equal(ROBBY_MAGNET_RANGE,4);assert.equal(ROBBY_MAGNET_TICKS,3);
 advance(s,2);assert.equal(s.objects[0].x,3);stepRobby(s);assert.equal(s.objects[0].x,4);assert.ok(s.events.some(e=>e.kind==='magnet'));
 advance(s,30);assert.equal(s.objects[0].x,5);assert.equal(s.phase,'playing');
});
test('the four-cell range is inclusive and never reaches a fifth cell',()=>{
 const s=fixture();s.objects[0].x=2;assert.equal(robbyMagnetPull(s,2,2),1);s.objects[0].x=1;assert.equal(robbyMagnetPull(s,1,2),0);
});
test('moss, hearts, walls, brick, fragile floor and closed gates/lasers interrupt magnetic sight',()=>{
 for(const tile of ['moss','heart','wall','brick','fragile','gate','barrier'] as Tile[]){
  const s=fixture();s.tiles[2*s.width+4]=tile;assert.equal(robbyMagnetPull(s,3,2),0,tile);
 }
 const s=fixture();s.tiles[2*s.width+4]='barrier';s.tick=18;assert.equal(robbyMagnetPull(s,3,2),1);
});
test('Robby and other cargo block the field; no sideways contact damage or overlap',()=>{
 const s=fixture();s.player={x:4,y:2};advance(s,15);assert.equal(s.objects[0].x,3);assert.equal(s.phase,'playing');
 s.player={x:1,y:1};s.objects.push({id:9,kind:'crate',x:4,y:2,moving:false});assert.equal(robbyMagnetPull(s,3,2),0);
});
test('nearest emitter wins and equally distant opposing emitters cancel',()=>{
 const s=fixture();s.objects[0].x=4;s.magnets=[{x:2,y:2,channel:1},{x:6,y:2,channel:2}];s.tiles[2*s.width+2]='magnet';
 assert.equal(robbyMagnetPull(s,4,2),0);s.objects[0].x=3;assert.equal(robbyMagnetPull(s,3,2),-1);
 s.circuits=[{channel:1,plates:[],gates:[],latched:true}];assert.equal(robbyMagnetPull(s,3,2),1);
});
test('switches disable and re-enable only their own field, restart restores power',()=>{
 const s=fixture();s.tiles[s.width+2]='switch';s.circuits=[{channel:1,plates:[],gates:[],switches:[{x:2,y:1}]}];
 stepRobby(s,'right');assert.equal(robbyMagnetActive(s,s.magnets![0]),false);advance(s,15);assert.equal(s.objects[0].x,3);
 stepRobby(s,'left');stepRobby(s,'right');assert.equal(robbyMagnetActive(s,s.magnets![0]),true);advance(s,3);assert.ok(s.objects[0].x>=4);
 assert.equal(robbyMagnetActive(fixture(),s.magnets![0]),true);
});
test('gravity takes precedence, a magnetic edge move falls on the following tick',()=>{
 const s=fixture();s.height=5;s.tiles.push(...Array(s.width).fill('wall'));s.tiles[3*s.width+3]='empty';s.tick=2;
 stepRobby(s);assert.deepEqual({x:s.objects[0].x,y:s.objects[0].y},{x:3,y:3});
 const q=fixture();q.height=5;q.tiles.push(...Array(q.width).fill('wall'));q.tiles[3*q.width+4]='empty';q.tick=2;
 stepRobby(q);assert.deepEqual({x:q.objects[0].x,y:q.objects[0].y},{x:4,y:2});assert.equal(q.objects[0].moving,false);
 stepRobby(q);assert.equal(q.objects[0].y,3);
});
test('crates, bombs and capsules are not attracted; bombs keep their running fuse',()=>{
 for(const kind of ['crate','bomb','balloon'] as const){
  const s=fixture();s.objects[0].kind=kind;if(kind==='bomb')s.objects[0].fuse=12;
  advance(s,6);assert.equal(s.objects[0].x,3,kind);if(kind==='bomb')assert.equal(s.objects[0].fuse,6);
 }
});
test('belts and waiting transport pads retain cargo priority',()=>{
 const s=fixture();s.tiles[2*s.width+3]='belt-left';advance(s,3);assert.equal(s.objects[0].x,2);
 const q=fixture();q.tiles[2*q.width+3]='transport';q.portals=[{channel:1,ends:[{x:3,y:2},{x:8,y:2}]}];q.objects.push({id:7,kind:'crate',x:8,y:2,moving:false});advance(q,9);assert.equal(q.objects[0].x,3);
});
test('emitters survive explosions and lost/paused simulation does not move spheres',()=>{
 const s=fixture();s.objects.push({id:9,kind:'bomb',x:7,y:2,moving:false,fuse:1});stepRobby(s);assert.equal(robbyTile(s,6,2),'magnet');
 s.phase='lost';const copy=robbySnapshot(s);advance(s,10);assert.deepEqual(robbySnapshot(s),copy);
});
function solution(level:number){
 const s=newRobby(robbyPrototypeRows(level)),protectedCell=level===15?{x:9,y:5}:{x:9,y:6};
 const tick=(d?:Direction)=>{stepRobby(s,d);assert.notEqual(s.phase,'lost');assert.equal(robbyHasPossibleRoute(s),true,`level ${level+1}, tick ${s.tick}`);};
 const go=(tx:number,ty:number)=>{
  const queue=[{x:s.player.x,y:s.player.y,path:[] as Direction[]}],seen=new Set<string>();let path:Direction[]|undefined;
  for(let i=0;i<queue.length;i++){
   const p=queue[i],key=`${p.x},${p.y}`;if(seen.has(key))continue;seen.add(key);if(p.x===tx&&p.y===ty){path=p.path;break;}
   for(const [d,[dx,dy]] of Object.entries(ROBBY_DELTAS) as [Direction,readonly[number,number]][]){
    const x=p.x+dx,y=p.y+dy,t=robbyTile(s,x,y);
    if(y===5&&x>=6&&x<=8||x===protectedCell.x&&y===protectedCell.y||['wall','brick','magnet','switch'].includes(t)||s.objects.some(o=>o.x===x&&o.y===y)||t==='gate'&&!s.circuits?.some(c=>c.gates.some(g=>g.x===x&&g.y===y)&&c.plates.every(g=>s.objects.some(o=>o.x===g.x&&o.y===g.y)))||t==='exit'&&s.hearts!==s.total)continue;
    queue.push({x,y,path:[...p.path,d]});
   }
  }
  assert.ok(path,`path ${tx},${ty}`);for(const d of path)tick(d);assert.deepEqual(s.player,{x:tx,y:ty});
 };
 // Clear the receiving shaft from the side without removing its support.
 if(level===16){go(2,3);go(9,3);go(9,4);go(9,5);}
 go(9,3);go(9,4);go(8,4);go(7,4);go(7,3);
 for(let i=0;i<18;i++)tick();
 assert.equal(s.objects[0].x,9);assert.equal(s.objects[0].y,level===15?4:5);
 for(let i=0;i<s.tiles.length;i++)if(s.tiles[i]==='heart')go(i%s.width,Math.floor(i/s.width));
 go(14,1);assert.equal(s.phase,'won');return s;
}
test('workshop sixteen has a complete magnetic delivery and eight-heart solution',()=>{solution(15);});
test('workshop seventeen combines magnetic delivery, gravity, plate II and gate II without false deadends',()=>{solution(16);});
test('all one hundred levels and magnet instructions are available in four languages',()=>{
 assert.equal(ROBBY_LEVEL_COUNT,100);
 for(const key of ['level16','level17','level16Body','level17Body'] as const)assert.equal(new Set(Object.values(robbyCopy).map(c=>c[key])).size,4);
 for(const c of Object.values(robbyCopy)){assert.ok(c.rules.length>1000);assert.ok(c.level16.length>0);}
});

test('a sphere lost below the delivery plate remains a real deadend despite the magnet',()=>{
 const s=newRobby(robbyPrototypeRows(16));s.objects[0].x=9;s.objects[0].y=8;s.tiles[8*s.width+9]='empty';
 assert.equal(robbyHasPossibleRoute(s),false);
});
test('a magnetic edge release still gives Robby the normal initial falling escape tick',()=>{
 const s=fixture();s.height=5;s.tiles.push(...Array(s.width).fill('wall'));s.tiles[3*s.width+4]='empty';s.tick=2;
 // Sideways contact is blocked by Robby in the same row, but standing underneath
 // a future edge destination does not block the horizontal field above him.
 s.tiles[3*s.width+5]='empty';s.player={x:4,y:3};stepRobby(s);assert.equal(s.objects[0].x,4);assert.equal(s.phase,'playing');
 stepRobby(s);assert.equal(s.phase,'playing');stepRobby(s,'right');assert.equal(s.phase,'playing');assert.equal(s.objects[0].y,3);
});
