import {test} from 'node:test';
import assert from 'node:assert/strict';
import {radarSnapshot} from '../src/lib/race-radar.ts';
import {createCheckpointRun} from '../src/lib/checkpoint-run.ts';

test('radar includes the next checkpoint, bends, player and visible rivals',()=>{
 const run=createCheckpointRun(),map=radarSnapshot(run);
 assert.equal(map.road.length,105);
 assert.equal(map.traffic.length,9);
 assert.ok(map.checkpoint && map.checkpoint.y<map.player.y);
 assert.ok(Math.max(...map.road.map(p=>p.x))-Math.min(...map.road.map(p=>p.x))>50);
 for(const p of [...map.road,...map.traffic,map.player,map.checkpoint!]){
  assert.ok(p.x>0&&p.x<200);assert.ok(p.y>0&&p.y<200);
 }
});
test('radar aligns lateral offsets with the driving view and filters distant traffic',()=>{
 const run=createCheckpointRun(),original=radarSnapshot(run).player;
 run.race.offset=6;
 assert.ok(radarSnapshot(run).player.x>original.x);
 run.race.traffic[0].distance=-81;run.race.traffic[1].distance=2001;
 assert.equal(radarSnapshot(run).traffic.length,7);
});
test('checkpoint and road scroll relative to the player; the next gate replaces the old one',()=>{
 const run=createCheckpointRun(),before=radarSnapshot(run);
 run.race.distance=1400;
 const near=radarSnapshot(run);
 assert.ok(near.checkpoint!.y>before.checkpoint!.y);
 assert.ok(Math.abs(near.player.y-before.player.y)<1e-10);
 run.race.distance=1510;run.nextDistance=3100;
 const next=radarSnapshot(run);
 assert.ok(next.checkpoint!.y<near.checkpoint!.y);
 for(let distance=0;distance<100000;distance+=1379){
  run.race.distance=distance;run.nextDistance=distance+1800;
  const map=radarSnapshot(run);
  for(const p of [...map.road,map.player,map.checkpoint!])assert.ok(Number.isFinite(p.x)&&p.x>=0&&p.x<=200&&p.y>=0&&p.y<=200);
 }
});
