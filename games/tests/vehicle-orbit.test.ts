import {test} from 'node:test';import assert from 'node:assert/strict';
import {DEFAULT_ORBIT,moveVehicleOrbit,vehicleView} from '../src/lib/vehicle-orbit.ts';
import {VEHICLES,DEFAULT_VEHICLE,vehicleCopy} from '../src/lib/vehicle-catalog.ts';
test('garage catalog has stable unique model IDs and complete translations in all four languages',()=>{
 assert.equal(new Set(VEHICLES.map(v=>v.id)).size,VEHICLES.length);assert.equal(DEFAULT_VEHICLE.model,'jacktools-future-v1');
 for(const t of Object.values(vehicleCopy))for(const text of Object.values(t))assert.ok(text.length>0);
});
test('garage orbit wraps freely, clamps elevation away from inversion and resets without mutating defaults',()=>{
 const original={...DEFAULT_ORBIT};const view=moveVehicleOrbit(original,-100,100);
 assert.ok(view.yaw>=0&&view.yaw<Math.PI*2);assert.ok(view.pitch<Math.PI/2);assert.deepEqual(original,DEFAULT_ORBIT);
 assert.equal(moveVehicleOrbit(view,100,-100).pitch,.06);assert.deepEqual(vehicleView('reset'),DEFAULT_ORBIT);
 assert.equal(vehicleView('front').yaw,0);assert.equal(vehicleView('side').yaw,Math.PI/2);assert.ok(vehicleView('top').pitch>1.5);
});
