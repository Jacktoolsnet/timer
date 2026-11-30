import {test} from 'node:test';
import assert from 'node:assert/strict';
import {radarSnapshot} from '../src/lib/race-radar.ts';
import {roadAt} from '../src/lib/race-engine.ts';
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
 const run=createCheckpointRun(),original=radarSnapshot(run,'north').player;
 run.race.offset=6;
 assert.ok(radarSnapshot(run,'north').player.x>original.x);
 assert.equal(radarSnapshot(run,'heading').player.x,100);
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


test('heading-up projects world space before stretching: forward traffic stays ahead and right stays right',()=>{
 const run=createCheckpointRun();
 for(const heading of [-.4,0,.4]){
  run.race.heading=heading;run.race.offset=3;
  const distance=run.race.distance+20;
  const offset=roadAt(run.race.distance,run.race.courseSeed).x+run.race.offset+Math.tan(heading)*20-roadAt(distance,run.race.courseSeed).x;
  run.race.traffic[0].distance=distance;run.race.traffic[0].offset=offset;
  run.race.traffic[1].distance=distance;run.race.traffic[1].offset=offset+4;
  const map=radarSnapshot(run,'heading');
  assert.equal(map.player.x,100);assert.equal(map.playerAngle,0);
  assert.ok(Math.abs(map.traffic[0].x-map.player.x)<1e-8);
  assert.ok(map.traffic[0].y<map.player.y);assert.ok(map.traffic[1].x>map.traffic[0].x);
 }
});
test('north-up holds road orientation while vehicle arrow turns; both modes preserve all markers',()=>{
 const run=createCheckpointRun(),north=radarSnapshot(run,'north');
 run.race.heading=-.5;
 const changed=radarSnapshot(run,'north'),heading=radarSnapshot(run,'heading');
 assert.deepEqual(changed.road,north.road);assert.deepEqual(changed.checkpoint,north.checkpoint);
 assert.notEqual(changed.playerAngle,north.playerAngle);assert.equal(heading.playerAngle,0);
 assert.notDeepEqual(heading.road,changed.road);
 assert.deepEqual(heading.traffic.map(p=>p.id),changed.traffic.map(p=>p.id));
 assert.deepEqual(heading.boosts.map(p=>p.id),changed.boosts.map(p=>p.id));
 for(const orientation of ['heading','north'] as const)for(const angle of [-.65,0,.65])for(let distance=0;distance<100000;distance+=4799){
  run.race.heading=angle;run.race.distance=distance;run.nextDistance=distance+1800;
  const map=radarSnapshot(run,orientation);
  for(const p of [...map.road,map.player,map.checkpoint!])assert.ok(p.x>=0&&p.x<=200&&p.y>=0&&p.y<=200);
 }
});
