import {test} from 'node:test';
import assert from 'node:assert/strict';
import {INVADERS_BOARD,invadersBoard,invadersResult,invadersRank,invadersSeed} from '../src/invaders-validation.js';
const result={points:80,wave:1,kills:4,elapsedMs:50000,shots:20,ufoKills:0,hits:3,reason:'lives'};
test('Invaders has an explicitly versioned board, separate from Racer and invented modes',()=>{
 assert.deepEqual(invadersBoard(INVADERS_BOARD),INVADERS_BOARD);
 for(const value of [{...INVADERS_BOARD,game:'jacktools-racer'},{...INVADERS_BOARD,ruleset:'classic3d-v1'},{...INVADERS_BOARD,mode:'orbital'},{...INVADERS_BOARD,name:'Alice'},{}])assert.throws(()=>invadersBoard(value));
 assert.equal(invadersSeed(4294967295),4294967295);for(const n of [-1,1.5,NaN,'42',4294967296])assert.throws(()=>invadersSeed(n));
});
test('Invaders accepts real scoring envelopes and distinguishes lives from invasion endings',()=>{
 assert.deepEqual(invadersResult(result),result);
 assert.equal(invadersResult({...result,hits:0,reason:'invasion'}).reason,'invasion');
 assert.equal(invadersResult({...result,points:660,wave:2,kills:32,shots:40,elapsedMs:120000}).wave,2);
 assert.equal(invadersResult({...result,points:230,ufoKills:1}).points,230);
 for(const change of [{name:'Alice'},{points:999999},{points:39},{points:-1},{wave:2},{kills:33},{shots:0},{shots:2000},{ufoKills:10},{elapsedMs:0},{elapsedMs:1},{hits:0},{hits:3,reason:'invasion'},{reason:'quit'},{wave:NaN},{points:80.5}])assert.throws(()=>invadersResult({...result,...change}),JSON.stringify(change));
});
test('rank preview needs only ranking values, never accepts identities or result metadata',()=>{
 assert.deepEqual(invadersRank({points:80,wave:1,kills:4}),{points:80,wave:1,kills:4});
 for(const change of [{ticket:'secret'},{elapsedMs:50000},{wave:0},{kills:-1},{points:Infinity}])assert.throws(()=>invadersRank({points:80,wave:1,kills:4,...change}));
});


test('power-up rules accept bounded double-shot and repaired-life runs without mixing old boards',()=>{
 assert.equal(INVADERS_BOARD.ruleset,'classic3d-v3');
 assert.equal(invadersResult({...result,shots:400}).shots,400);
 assert.equal(invadersResult({...result,points:240,kills:12,hits:4}).hits,4);
 assert.equal(invadersResult({...result,points:240,kills:12,hits:3,reason:'invasion'}).hits,3);
 for(const change of [{shots:2000},{hits:4},{points:240,kills:12,hits:5},{points:240,kills:12,hits:4,reason:'invasion'}])assert.throws(()=>invadersResult({...result,...change}));
});

test('new weapon envelopes allow rapid fire and multi-target pulses but remain bounded',()=>{
 assert.equal(invadersResult({...result,shots:1000}).shots,1000);
 assert.equal(invadersResult({...result,shots:1}).kills,4);
 assert.throws(()=>invadersResult({...result,kills:6,shots:1}));
 assert.throws(()=>invadersBoard({...INVADERS_BOARD,ruleset:'classic3d-v2'}));
});
