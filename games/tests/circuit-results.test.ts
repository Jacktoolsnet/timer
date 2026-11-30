import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCircuitRun} from '../src/lib/circuit-run.ts';
import {circuitResultRows} from '../src/lib/circuit-results.ts';
test('classification preserves finish order, exact gaps, own position and genuine fastest lap',()=>{
 const run=createCircuitRun();run.cars.forEach((c,i)=>{c.finishTime=i<4?180+i*3.125:null;c.completed=i<4?3:2;c.lapTimes=i<4?[61,60,59+i]:[62,63];c.distance=i<4?10000:9000-i;});
 run.player.finishTime=188;run.player.completed=3;run.player.lapTimes=[64,60,58];
 const rows=circuitResultRows(run);assert.equal(rows.length,8);assert.equal(rows[0].gap,0);assert.equal(rows[1].gap,3.125);
 const own=rows.find(r=>r.isPlayer)!;assert.equal(own.rank,4);assert.equal(own.gap,8);assert.equal(own.best,58);assert.equal(own.fastest,true);
 assert.ok(rows.filter(r=>!r.finished).every(r=>r.time===null&&r.gap===null));
});
test('unfinished races never invent winner times, time gaps or lap records',()=>{
 const rows=circuitResultRows(createCircuitRun());assert.ok(rows.every(r=>!r.finished&&r.time===null&&r.gap===null&&r.best===null&&!r.fastest));assert.equal(rows.find(r=>r.isPlayer)?.rank,6);
});
