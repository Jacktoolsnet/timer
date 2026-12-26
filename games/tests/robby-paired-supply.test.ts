import test from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbySnapshot} from '../src/lib/robby-engine.ts';
import {robbyPairedSupplyPossible} from '../src/lib/robby-paired-supply.ts';

const rows=['##########','#........#','#...#....#','#........#','#..CC....#','#..#mm...#','#R.....E.#','##########'];
const requirements=[[[43]],[[46]]];
function workshop(){
 const g=newRobby(rows),anywhere=new Set(g.tiles.flatMap((t,i)=>t==='wall'?[]:[i]));
 return {g,anywhere,check:()=>robbyPairedSupplyPossible(g,g.objects.map(()=>anywhere),requirements)};
}

test('joint supply cannot spend the dropped neighbour again at its original height',()=>{
 const {g,check}=workshop(),before=robbySnapshot(g);
 assert.equal(check(),false);assert.equal(check(),false,'cached answer');
 assert.deepEqual(robbySnapshot(g),before);
});

test('a spare useful load makes the same pair irrelevant; cached failures do not leak',()=>{
 const {g,check}=workshop();assert.equal(check(),false);
 g.objects.push({id:2,kind:'crate',x:8,y:6,moving:false});assert.equal(check(),true);
 g.objects.pop();assert.equal(check(),false);
});

test('a genuine initial lift remains possible, unlike walking underneath an already falling crate',()=>{
 const g=newRobby(rows.map((row,y)=>y===5?'#..#Rm...#':y===6?'#......E.#':row));
 const anywhere=new Set(g.tiles.flatMap((t,i)=>t==='wall'?[]:[i]));
 assert.equal(robbyPairedSupplyPossible(g,g.objects.map(()=>anywhere),requirements),true);
});

test('automatic helpers and transient motion are not classified as a settled two-crate dead end',()=>{
 for(const helper of ['moving','bomb','sphere','balloon','mower','magnet','belt','fragile','laser']){
  const {g,check}=workshop();assert.equal(check(),false);
  if(helper==='moving')g.objects[0].moving=true;
  else if(['bomb','sphere','balloon'].includes(helper))g.objects[0].kind=helper==='sphere'?'rock':helper as 'bomb'|'balloon';
  else if(helper==='mower')g.mowers=[{id:0,x:1,y:2,direction:'right'}];
  else if(helper==='magnet')g.magnets=[{x:1,y:2,channel:1}];
  else g.tiles[21]=helper==='belt'?'belt-right':helper==='laser'?'barrier':'fragile';
  assert.equal(check(),true,helper);
 }
});

test('a large unresolved search returns unknown/possible when its fixed budget is exhausted',()=>{
 const cells:string[][]=Array.from({length:14},(_,y)=>Array.from({length:16},(_,x)=>!x||!y||x===15||y===13?'#':'.'));
 cells[1][1]='R';cells[2][7]='C';cells[2][8]='C';cells[12][14]='E';
 const g=newRobby(cells.map(row=>row.join(''))),anywhere=new Set(g.tiles.flatMap((t,i)=>t==='wall'?[]:[i]));
 assert.equal(robbyPairedSupplyPossible(g,g.objects.map(()=>anywhere),[[[18]],[[19]]]),true);
});
