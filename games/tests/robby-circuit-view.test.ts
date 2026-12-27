import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newRobby,stepRobby,robbyGateOpen} from '../src/lib/robby-engine.ts';
import {robbyCircuitInputs,robbyPlateColor,ROBBY_CIRCUIT_COLORS} from '../src/lib/robby-circuit-view.ts';

test('Robby lights in each occupied plate colour and resets as soon as he walks off',()=>{
 const g=newRobby(['############','#R1.2.3...E#','#..I.J.K...#','############']);
 assert.equal(robbyPlateColor(g,g.player),undefined);
 for(const color of ROBBY_CIRCUIT_COLORS){
  stepRobby(g,'right');assert.equal(robbyPlateColor(g,g.player),color);
  stepRobby(g,'right');assert.equal(robbyPlateColor(g,g.player),undefined);
 }
});

test('Robby acknowledges an incomplete plate circuit, never an empty plate nearby or a powered gate',()=>{
 const g=newRobby(['#########','#R1.1I.E#','#########']);
 stepRobby(g,'right');assert.equal(robbyCircuitInputs(g,1).powered,false);
 assert.equal(robbyPlateColor(g,g.player),ROBBY_CIRCUIT_COLORS[0]);
 g.circuits![0].latched=true;stepRobby(g,'right');assert.equal(robbyPlateColor(g,g.player),undefined);
 stepRobby(g,'right');assert.equal(robbyPlateColor(g,g.player),ROBBY_CIRCUIT_COLORS[0]);
 stepRobby(g,'right');assert.equal(robbyPlateColor(g,g.player),undefined);
 g.player={x:2,y:1};g.circuits=[];assert.equal(robbyPlateColor(g,g.player),undefined);
});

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

test('cargo inherits only the colour of the plate it actually occupies, independently of gate power',async()=>{
 const {robbyCargoPlateColor:color,ROBBY_CIRCUIT_COLORS:colors}=await import('../src/lib/robby-circuit-view.ts');
 const g=newRobby(['############','#R1.2.3IJK.E','############']);
 for(const kind of ['crate','rock'] as const){
  for(const [x,index] of [[2,0],[4,1],[6,2]]){
   const object={id:0,kind,x,y:1,moving:false};g.objects=[object];
   assert.equal(color(g,object),colors[index]);
   for(const c of g.circuits!)c.latched=true;
   assert.equal(color(g,object),colors[index]);
   object.x=3;assert.equal(color(g,object),undefined,'no lingering glow after leaving the plate');
   object.x=7;assert.equal(color(g,object),undefined,'a matching gate is not a pressure plate');
  }
 }
 const incomplete=newRobby(['#########','#R1.1I.E#','#########']);
 const crate={id:0,kind:'crate' as const,x:2,y:1,moving:false};incomplete.objects=[crate];
 assert.equal(robbyCircuitInputs(incomplete,1).powered,false);assert.equal(color(incomplete,crate),colors[0]);
});

test('stacked cargo, warnings and empty cells cannot borrow the supporting plate colour',async()=>{
 const {robbyCargoPlateColor:color}=await import('../src/lib/robby-circuit-view.ts');
 const g=newRobby(['#########','#R......#','#..1I..E#','#########']);
 for(const kind of ['crate','rock'] as const){
  const upper={id:0,kind,x:3,y:1,moving:false};g.objects=[upper,{id:1,kind:'crate',x:3,y:2,moving:false}];
  assert.equal(color(g,upper),undefined,'only the lower weight actually occupies the plate');
  upper.x=2;upper.y=2;assert.equal(color(g,upper),undefined);
 }
 for(const kind of ['bomb','balloon'] as const)assert.equal(color(g,{id:0,kind,x:3,y:2,moving:false}),undefined);
 const missing=newRobby(['#########','#R1..I.E#','#########']);missing.circuits=[];
 assert.equal(color(missing,{id:0,kind:'rock',x:2,y:1,moving:false}),undefined);
});

test('real pushes light a crate on arrival and clear its light when it leaves for the gate',async()=>{
 const {robbyCargoPlateColor:color,ROBBY_CIRCUIT_COLORS:colors}=await import('../src/lib/robby-circuit-view.ts');
 const g=newRobby(['############','#RC.1I....E#','############']);
 assert.equal(color(g,g.objects[0]),undefined);
 stepRobby(g,'right');stepRobby(g,'right');
 assert.equal(g.objects[0].x,4);assert.equal(color(g,g.objects[0]),colors[0]);
 stepRobby(g,'right');assert.equal(g.objects[0].x,5);assert.equal(color(g,g.objects[0]),undefined);
});
