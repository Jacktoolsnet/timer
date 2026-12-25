import {test} from 'node:test';
import assert from 'node:assert/strict';
import {robbyTapCell,robbyCellBox,robbyTapWalk,robbyContinueWalk} from '../src/lib/robby-tap.ts';
import {newRobby,stepRobby,ROBBY_DELTAS} from '../src/lib/robby-engine.ts';
const board={width:16,height:11};
for(const [width,height] of [[320,256],[390,312],[768,480],[1440,900],[1920,996],[844,312],[390,766]]){
 test(`tap picking exactly matches every rendered interior cell at ${width}×${height}`,()=>{
  for(let y=1;y<board.height-1;y++)for(let x=1;x<board.width-1;x++){
   const b=robbyCellBox(width,height,board,{x,y});
   for(const [dx,dy] of [[.5,.5],[.04,.04],[.96,.96]])assert.deepEqual(robbyTapCell(width,height,board,b.left+b.width*dx,b.top+b.height*dy),{x,y});
  }
  for(const [x,y] of [[0,0],[width-1,height-1],[-1,20],[width+1,20]])assert.equal(robbyTapCell(width,height,board,x,y),undefined);
 });
}
test('mapping also works on smaller fixture boards, independent of pixel ratio',()=>{
 const small={width:9,height:6};for(let y=1;y<5;y++)for(let x=1;x<8;x++){
  const b=robbyCellBox(390,312,small,{x,y});assert.deepEqual(robbyTapCell(390,312,small,b.left+b.width/2,b.top+b.height/2),{x,y});
 }
 assert.equal(robbyTapCell(0,0,board,0,0),undefined);
});
test('aligned taps walk to distant targets in all four directions without mutating input',()=>{
 const p={x:4,y:4};for(const [direction,dx,dy] of [['up',0,-3],['down',0,3],['left',-3,0],['right',3,0]] as const){
  const target={x:p.x+dx,y:p.y+dy},w=robbyTapWalk(p,target)!;assert.equal(w.direction,direction);assert.deepEqual(w.target,target);assert.notEqual(w.target,target);
  let walk:typeof w|undefined=w,at={...p};for(let i=0;i<3;i++){const [sx,sy]=ROBBY_DELTAS[direction],next={x:at.x+sx,y:at.y+sy};walk=robbyContinueWalk(walk,at,next);at=next;assert.equal(!!walk,i<2);}
 }
 assert.deepEqual(p,{x:4,y:4});assert.equal(robbyTapWalk(p,p),undefined);
});
test('diagonal taps select exactly one neighbour, with dominant axis and deterministic ties',()=>{
 const p={x:5,y:5};for(const [target,expected] of [[{x:9,y:7},{x:6,y:5}],[{x:1,y:7},{x:4,y:5}],[{x:6,y:1},{x:5,y:4}],[{x:4,y:9},{x:5,y:6}],[{x:7,y:3},{x:6,y:5}],[{x:3,y:7},{x:4,y:5}]]){
  const walk=robbyTapWalk(p,target)!;assert.deepEqual(walk.target,expected);assert.equal(robbyContinueWalk(walk,p,expected),undefined);
 }
});
test('a blocked step, teleport or unexpected belt displacement cancels rather than chasing the old target',()=>{
 const p={x:2,y:2},w=robbyTapWalk(p,{x:7,y:2});
 for(const after of [p,{x:9,y:3},{x:2,y:3},{x:4,y:2}])assert.equal(robbyContinueWalk(w,p,after),undefined);
});
test('straight walking removes moss one tile at a time and stops on arrival',()=>{
 const s=newRobby(['#########','#Rmmmm.E#','#########']);let walk=robbyTapWalk(s.player,{x:5,y:1});
 for(let i=0;i<6;i++){
  const before={...s.player};stepRobby(s,walk?.direction);walk=robbyContinueWalk(walk,before,s.player);
 }
 assert.equal(s.player.x,5);assert.equal(s.moves,4);assert.equal(walk,undefined);assert.equal(s.tiles.filter(t=>t==='moss').length,0);
});
test('ordinary collision and pushing rules still decide automatic steps',()=>{
 for(const rows of [['#########','#Rm#mm.E#','#########'],['#########','#RC#mm.E#','#########']]){
  const s=newRobby(rows);let walk=robbyTapWalk(s.player,{x:6,y:1});for(let i=0;i<8;i++){const before={...s.player};stepRobby(s,walk?.direction);walk=robbyContinueWalk(walk,before,s.player,s);}
  assert.equal(s.player.x,rows[1][2]==='m'?2:1);assert.equal(walk,undefined);
 }
 const s=newRobby(['#########','#RC....E#','#########']);let walk=robbyTapWalk(s.player,{x:4,y:1});
 for(let i=0;i<3;i++){const before={...s.player};stepRobby(s,walk?.direction);walk=robbyContinueWalk(walk,before,s.player,s);}
 assert.equal(s.player.x,2);assert.equal(s.objects[0].x,3);assert.equal(walk,undefined);
});
test('entering a transport pad ends the straight walk at its arrival, without walking across another chamber',()=>{
 const s=newRobby(['##########','#Rp...p.E#','##########']);let walk=robbyTapWalk(s.player,{x:5,y:1});
 const before={...s.player};stepRobby(s,walk?.direction);walk=robbyContinueWalk(walk,before,s.player);assert.equal(s.player.x,6);assert.equal(walk,undefined);
});

for(const kind of ['O','C','D'])for(const direction of ['right','left'] as const){
 test(`${kind}: a distant tap walks up to cargo, pushes once and stops until a fresh tap (${direction})`,()=>{
  const row=direction==='right'?`#R.${kind}....E#`:`#E....${kind}.R#`;
  const s=newRobby(['##########',row,'##########']),target={x:direction==='right'?7:2,y:1};
  let walk=robbyTapWalk(s.player,target);const dx=direction==='right'?1:-1,start=s.objects[0].x;
  const advance=()=>{const before={...s.player};stepRobby(s,walk?.direction);walk=robbyContinueWalk(walk,before,s.player,s);};
  for(let i=0;i<20;i++)advance();
  assert.equal(walk,undefined);assert.equal(s.objects[0].x,start+dx);assert.equal(s.player.x,start);
  walk=robbyTapWalk(s.player,target);advance();
  assert.equal(walk,undefined);assert.equal(s.objects[0].x,start+2*dx);assert.equal(s.player.x,start+dx);
 });
}
