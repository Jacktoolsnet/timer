import {test} from 'node:test';
import assert from 'node:assert/strict';
import {board,RACER_BOARD,CIRCUIT_BOARD,CIRCUIT_DISTANCE_MM,CIRCUIT_TIME_SCORE,racerResult,racerSeed} from '../src/racer-validation.js';
import {loadConfig} from '../src/config.js';
const idle={points:0,distanceMm:0,checkpoints:0,elapsedMs:45000,overtakes:0,nearMisses:0,missions:0,collisions:0,maxSpeedKmh:0};
test('racer boards are explicitly versioned and reject invented modes/fields',()=>{
 assert.deepEqual(board(RACER_BOARD),RACER_BOARD);
 for(const value of [{...RACER_BOARD,mode:'circuit'},{...RACER_BOARD,ruleset:'endless-v2'},{...RACER_BOARD,name:'Alice'},{}])assert.throws(()=>board(value));
 assert.equal(racerSeed(4294967295),4294967295);
 for(const value of [-1,4294967296,1.5,'42',NaN])assert.throws(()=>racerSeed(value));
});
test('racer result schema, checkpoint geometry, score and time envelopes',()=>{
 assert.deepEqual(racerResult(idle),{points:0,distanceMm:0,checkpoints:0,elapsedMs:45000});
 const gate={...idle,points:650,distanceMm:1500000,checkpoints:1,elapsedMs:60000,maxSpeedKmh:200};
 assert.equal(racerResult(gate).checkpoints,1);
 const collision={...idle,elapsedMs:41000,collisions:2};assert.equal(racerResult(collision).elapsedMs,41000);
 for(const value of [
  {...idle,name:'Alice'},{...idle,points:1e9},{...idle,points:-1},{...idle,elapsedMs:1000},
  {...idle,elapsedMs:50000},{...idle,distanceMm:10000},{...idle,nearMisses:1},
  {...idle,missions:2},{...gate,distanceMm:1499000},{...gate,checkpoints:0},
  {...gate,points:649-1},{...idle,points:750,missions:1},{...idle,points:100,overtakes:1},{...idle,points:Infinity},{...idle,elapsedMs:45000.1},
 ])assert.throws(()=>racerResult(value),JSON.stringify(value));
});
test('games config is isolated from admin and requires explicit production activation',()=>{
 const common={ROOT_USERNAME:'root',ROOT_PASSWORD:'test-only-password-123',SESSION_SECRET:'test-only-session-secret-1234567890'};
 const dev=loadConfig(common);assert.equal(dev.games.enabled,true);assert.ok(dev.games.origins.includes('http://127.0.0.1:4438'));
 const prod=loadConfig({...common,NODE_ENV:'production'});assert.equal(prod.games.enabled,false);assert.deepEqual(prod.games.origins,['https://games.jacktools.net']);assert.ok(!prod.origins.includes('https://games.jacktools.net'));
 for(const env of [{GAMES_ENABLED:'yes'},{NODE_ENV:'production',GAMES_ALLOWED_ORIGINS:'http://games.jacktools.net'},{GAMES_ALLOWED_ORIGINS:'https://evil.test/path'}])assert.throws(()=>loadConfig({...common,...env}));
});

test('circuit v1 accepts only three completed laps and ranks faster times with higher internal score',()=>{
 assert.deepEqual(board(CIRCUIT_BOARD),CIRCUIT_BOARD);
 const result={...idle,points:CIRCUIT_TIME_SCORE-180000,distanceMm:CIRCUIT_DISTANCE_MM,checkpoints:3,elapsedMs:180000,maxSpeedKmh:350};
 assert.equal(racerResult(result,CIRCUIT_BOARD).elapsedMs,180000);
 assert.ok(racerResult(result,CIRCUIT_BOARD).points>racerResult({...result,elapsedMs:190000,points:CIRCUIT_TIME_SCORE-190000},CIRCUIT_BOARD).points);
 for(const changed of [{checkpoints:2},{distanceMm:CIRCUIT_DISTANCE_MM-1},{elapsedMs:1000,points:CIRCUIT_TIME_SCORE-1000},{points:0},{missions:1},{maxSpeedKmh:386}])assert.throws(()=>racerResult({...result,...changed},CIRCUIT_BOARD));
 assert.throws(()=>racerResult(result,RACER_BOARD));assert.throws(()=>racerResult(idle,CIRCUIT_BOARD));
});

test('speedway has a separate board and requires six complete laps with its own immutable distance',async()=>{
 const {SPEEDWAY_BOARD,SPEEDWAY_DISTANCE_MM}=await import('../src/racer-validation.js');
 assert.deepEqual(board(SPEEDWAY_BOARD),SPEEDWAY_BOARD);
 const result={...idle,points:CIRCUIT_TIME_SCORE-240000,distanceMm:SPEEDWAY_DISTANCE_MM,checkpoints:6,elapsedMs:240000,maxSpeedKmh:350};
 assert.equal(racerResult(result,SPEEDWAY_BOARD).elapsedMs,240000);
 assert.throws(()=>racerResult(result,CIRCUIT_BOARD));assert.throws(()=>racerResult({...result,checkpoints:3},SPEEDWAY_BOARD));
 assert.throws(()=>racerResult({...result,maxSpeedKmh:386},SPEEDWAY_BOARD));
});


test('both circuit boards accept a slipstream-assisted top speed but reject values over 385 km/h',async()=>{
 const {SPEEDWAY_BOARD,SPEEDWAY_DISTANCE_MM}=await import('../src/racer-validation.js');
 for(const [selected,distance,laps] of [[CIRCUIT_BOARD,CIRCUIT_DISTANCE_MM,3],[SPEEDWAY_BOARD,SPEEDWAY_DISTANCE_MM,6]] as const){
  const elapsedMs=laps===3?180000:240000,result={...idle,points:CIRCUIT_TIME_SCORE-elapsedMs,distanceMm:distance,checkpoints:laps,elapsedMs,maxSpeedKmh:378};
  assert.equal(racerResult(result,selected).elapsedMs,elapsedMs);assert.throws(()=>racerResult({...result,maxSpeedKmh:386},selected));
 }
});

test('endless time-pad allowance accepts earned extra time while keeping a per-cell upper bound',()=>{
 const result={...idle,points:90,distanceMm:900000,elapsedMs:51000,maxSpeedKmh:200};
 assert.equal(racerResult(result).elapsedMs,51000); // At most two +3 s pad choices before 900 m.
 assert.throws(()=>racerResult({...result,elapsedMs:51200}));
 assert.throws(()=>racerResult({...idle,points:27,distanceMm:279000,elapsedMs:48000,maxSpeedKmh:200}));
});
