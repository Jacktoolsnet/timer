import test from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,robbyTile,robbyGateOpen,type Direction} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';
import {robby51JamInputs} from './robby-51-jam-fixture.ts';

function replay(sealSideEntrance=true){
 const g=newRobby(robbyLevelRows(50)),inputs=robby51JamInputs(sealSideEntrance);
 for(const [i,d] of inputs.entries()){
  stepRobby(g,d);assert.equal(g.phase,'playing');
  assert.equal(robbyHasPossibleRoute(g),!sealSideEntrance||i<inputs.length-1,`tick ${g.tick}: ${g.player.x},${g.player.y}`);
 }
 assert.ok(g.objects.some(o=>o.kind==='crate'&&o.x===11&&o.y===3));
 assert.ok(g.objects.some(o=>o.kind==='crate'&&o.x===9&&o.y===5));
 assert.equal(robbyTile(g,11,4),'moss');assert.equal(robbyGateOpen(g,8,3),false);return g;
}

test('51: photographed off-pad crate jam is detected on the blocking push, without waiting for death',()=>{
 const g=replay();assert.ok(g.objects.some(o=>o.kind==='crate'&&o.x===14&&o.y===4));
 // The remaining bomb cannot be released before II is supplied. Its imagined
 // travel through that closed gate must not justify access to the trapped room.
 assert.ok(g.objects.some(o=>o.kind==='bomb'&&o.x===10&&o.y===6&&o.fuse===undefined));
 for(const d of ['left','down'] as const)stepRobby(g,d);assert.deepEqual(g.player,{x:9,y:4});
 const before=structuredClone(g);assert.equal(robbyHasPossibleRoute(g),false);assert.deepEqual(g,before);
 for(let i=0;i<80;i++){stepRobby(g);assert.equal(g.phase,'playing');assert.equal(robbyHasPossibleRoute(g),false);}
});

test('51: the same staged crate remains recoverable while the side entrance is still free',()=>{
 const g=replay(false);
 const keys:Record<string,Direction>={L:'left',R:'right',U:'up',D:'down'};
 // Reach the moss from the separate right-hand entrance and immediately escape
 // sideways. The crate really falls onto II; this is not just an optimistic fixture.
 for(const d of 'LUURRRRRDDDLLLR'){
  stepRobby(g,keys[d]);assert.equal(g.phase,'playing');assert.equal(robbyHasPossibleRoute(g),true);
 }
 for(let i=0;i<20;i++){stepRobby(g);assert.equal(g.phase,'playing');assert.equal(robbyHasPossibleRoute(g),true);}
 assert.ok(g.objects.some(o=>o.kind==='crate'&&o.x===11&&o.y===5));
});
