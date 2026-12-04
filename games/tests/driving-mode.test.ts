import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultDrivingMode,validDrivingMode,createGamepadActivity} from '../src/lib/driving-mode.ts';
import {keypadControls} from '../src/lib/race-keypad.ts';
import {emptyControls} from '../src/lib/race-engine.ts';
import {mergeDriving} from '../src/lib/race-gamepad.ts';

test('compact screens default to touchpad, large screens to arrow keys, including rotated phones',()=>{
 for(const touch of [false,true]){assert.equal(defaultDrivingMode(390,844,touch),'touchpad');assert.equal(defaultDrivingMode(1440,1000,touch),'keys');assert.equal(defaultDrivingMode(768,1024,touch),'keys');}
 assert.equal(defaultDrivingMode(844,390,true),'touchpad');assert.equal(defaultDrivingMode(1440,450,false),'keys');
 assert.equal(validDrivingMode('keys'),'keys');assert.equal(validDrivingMode('touchpad'),'touchpad');
 for(const invalid of [null,undefined,'',1,'keyboard','<script>'])assert.equal(validDrivingMode(invalid),null);
});
test('screen arrow keys deliver full independent pedals and steering, matching physical arrow inputs',()=>{
 for(const pedal of ['gas','brake'] as const)for(const steer of ['left','right'] as const){
  const input=keypadControls(new Set([pedal,steer]));
  assert.equal(input.throttle,pedal==='gas'?1:0);assert.equal(input.braking,pedal==='brake'?1:0);assert.equal(input.steer,steer==='left'?-1:1);
  assert.deepEqual(mergeDriving(emptyControls(),input),mergeDriving({...emptyControls(),[pedal]:true,[steer]:true},emptyControls()));
 }
 assert.equal(keypadControls(new Set(['left','right'])).steer,0);
 const neutral=keypadControls(new Set());assert.equal(neutral.throttle,0);assert.equal(neutral.braking,0);assert.equal(neutral.steer,0);
});

test('controller activity ignores neutral/held inputs and small jitter, but detects fresh steering or pedals',()=>{
 const active=createGamepadActivity();
 assert.equal(active({}),false);
 assert.equal(active({steer:.02}),false);
 assert.equal(active({throttle:.8}),true);
 for(let i=0;i<20;i++)assert.equal(active({throttle:.8+(i%2)*.01}),false);
 assert.equal(active({}),false); // Releasing does not steal the display from touch.
 assert.equal(active({throttle:.8}),true);
 assert.equal(active({throttle:.8,steer:-.5}),true);
 assert.equal(active({steer:NaN,throttle:Infinity}),false);
});
