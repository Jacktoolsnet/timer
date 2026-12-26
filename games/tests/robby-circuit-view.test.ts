import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newRobby,stepRobby,robbyGateOpen} from '../src/lib/robby-engine.ts';
import {robbyCircuitInputs} from '../src/lib/robby-circuit-view.ts';

test('individual input lamps acknowledge either pressure plate without opening an incomplete circuit',()=>{
 const g=newRobby(['#########','#R1.1I.E#','#########']);
 assert.deepEqual(robbyCircuitInputs(g,1),{pressed:[false,false],active:0,required:2,powered:false});
 stepRobby(g,'right');assert.deepEqual(robbyCircuitInputs(g,1),{pressed:[true,false],active:1,required:2,powered:false});
 stepRobby(g,'right');stepRobby(g,'right');
 assert.deepEqual(robbyCircuitInputs(g,1),{pressed:[false,true],active:1,required:2,powered:false});
 assert.equal(robbyGateOpen(g,5,1),false);
 g.objects.push({id:0,kind:'crate',x:2,y:1,moving:false});
 assert.deepEqual(robbyCircuitInputs(g,1),{pressed:[true,true],active:2,required:2,powered:true});
 assert.equal(robbyGateOpen(g,5,1),true);
 stepRobby(g,'left');assert.deepEqual(robbyCircuitInputs(g,1),{pressed:[true,false],active:1,required:2,powered:false});
});

test('weight feedback shares engine rules for cargo, balloons and helpers',()=>{
 const g=newRobby(['#########','#R1.1I.E#','#########']);
 g.objects.push({id:0,kind:'balloon',x:2,y:1,moving:false});
 assert.equal(robbyCircuitInputs(g,1).active,0);
 for(const kind of ['crate','rock','bomb'] as const){g.objects[0].kind=kind;assert.equal(robbyCircuitInputs(g,1).active,1);}
 g.mowers=[{id:0,x:4,y:1,direction:'left'}];assert.equal(robbyCircuitInputs(g,1).active,2);
});

test('switch overrides and occupant protection do not claim that empty plates have weight',()=>{
 const g=newRobby(['##########','#R1a1I..E#','##########']);g.circuits![0].latched=true;
 assert.deepEqual(robbyCircuitInputs(g,1),{pressed:[false,false],active:0,required:2,powered:true});
 g.circuits![0].latched=false;g.player={x:5,y:1};
 assert.equal(robbyGateOpen(g,5,1),true);assert.equal(robbyCircuitInputs(g,1).powered,false);assert.equal(robbyCircuitInputs(g,1).active,0);
 assert.deepEqual(robbyCircuitInputs(g,99),{pressed:[],active:0,required:0,powered:false});
});

test('multi-input gate lamps are persistent, independently driven and use the registered material factory',()=>{
 const source=readFileSync(new URL('../src/lib/robby-scene.ts',import.meta.url),'utf8');
 assert.match(source,/const inputs=circuit\.plates\.length>1\?circuit\.plates\.map/);
 assert.match(source,/const lamp=mat\(color/);
 assert.match(source,/box\(g,lamp/); // fixed frame, not the disappearing gate.beams group
 assert.match(source,/robbyCircuitInputs\(state,c\.channel\)/);
 assert.match(source,/const pressed=inputs\?\.pressed\[i\]/);
 assert.match(source,/lamp\.color\.set\(pressed\?/);
 assert.match(source,/lamp\.emissiveIntensity=pressed\?2\.8:\.03/);
});
