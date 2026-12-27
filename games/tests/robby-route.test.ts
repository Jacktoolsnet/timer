import {robbyPrototypeRows} from './robby-prototype-fixture.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRobby,robbyLevelRows,stepRobby,ROBBY_BOMB_FUSE} from '../src/lib/robby-engine.ts';
import {robbyHasPossibleRoute} from '../src/lib/robby-route.ts';

test('both workshops remain potentially solvable, including the initially sealed bomb gate',()=>{
 for(let level=0;level<2;level++)assert.equal(robbyHasPossibleRoute(newRobby(robbyLevelRows(level))),true);
});
test('47: the real early bomb destroys the unrescued crate and immediately makes the terminal supply impossible',()=>{
 const g=newRobby(robbyLevelRows(46));
 for(const d of ['down','right','right','left'] as const){stepRobby(g,d);assert.equal(robbyHasPossibleRoute(g),true);}
 let exploded=false;
 for(let i=0;i<80;i++){
  stepRobby(g);assert.equal(g.phase,'playing','Robby escaped: this is a resource loss, not a death');
  exploded ||= g.events.some(e=>e.kind==='explode');
  const before=structuredClone(g);assert.equal(robbyHasPossibleRoute(g),!exploded);assert.deepEqual(g,before);
 }
 assert.equal(exploded,true);assert.equal(g.objects.length,5);assert.equal(g.objects.some(o=>o.x===5&&o.y===4),false);
});
test('one automatically falling weight may power three successive terminal doors as Robby crosses',()=>{
 const g=newRobby(['#########','#1#######','#2#######','#3#######','#########','#..RIJKE#','#########']);
 g.objects.push({id:0,kind:'crate',x:1,y:1,moving:false});
 for(let i=0;i<4;i++){assert.equal(robbyHasPossibleRoute(g),true);stepRobby(g,'right');}
 assert.equal(g.phase,'won','do not globally require all three plates to stay occupied');
});
test('a reverse-order automatic transfer cannot supply the locks ahead after supplying the locks behind',()=>{
 const g=newRobby(['#########','#W#######','#2#######','#3#######','##..#####','#..RKJIE#','#########']);
 const before=structuredClone(g);assert.equal(robbyHasPossibleRoute(g),false);assert.deepEqual(g,before);
});
test('prototype: a spent bomb that missed the sealed gate makes the portal unreachable',()=>{
 const s=newRobby(robbyPrototypeRows(1));s.objects=s.objects.filter(o=>o.kind!=='bomb');
 assert.equal(robbyHasPossibleRoute(s),false);
 s.tiles[4*s.width+7]='empty';assert.equal(robbyHasPossibleRoute(s),true);
});
test('remaining or armed bombs prevent premature failure before opening a gate',()=>{
 const s=newRobby(['#########','#R.DX.hE#','#########']);assert.equal(robbyHasPossibleRoute(s),true);
 s.objects[0].fuse=ROBBY_BOMB_FUSE;assert.equal(robbyHasPossibleRoute(s),true);
 s.objects=[];assert.equal(robbyHasPossibleRoute(s),false);
});
test('a bomb trapped in another room cannot justify a sealed gate forever',()=>{
 const s=newRobby(['#########','#R.X..hE#','#########','#D......#','#########']);
 assert.equal(robbyHasPossibleRoute(s),false);
});
test('a disconnected required heart blocks completion even when the portal is reachable',()=>{
 const s=newRobby(['#######','#R..E.#','#######','#h....#','#######']);assert.equal(robbyHasPossibleRoute(s),false);
});
test('a permanently wedged stone or ceiling balloon blocks a required passage',()=>{
 for(const rows of [
  ['#######','#R#hE.#','#..O#.#','#######'],
  ['#######','#R.BhE#','#######']
 ])assert.equal(robbyHasPossibleRoute(newRobby(rows)),false);
});
test('pushable stones, diggable supports and moving objects are not mistaken for permanent barriers',()=>{
 for(const rows of [
  ['#######','#R.OhE#','#.....#','#######'],
  ['#######','#R.OhE#','#mmmmm#','#######']
 ])assert.equal(robbyHasPossibleRoute(newRobby(rows)),true);
 const s=newRobby(['#######','#R#hE.#','#..O#.#','#######']);s.objects[0].moving=true;assert.equal(robbyHasPossibleRoute(s),true);
});
test('reachable bombs may remove an otherwise frozen blocker',()=>{
 const s=newRobby(['#######','#R#hE.#','#D.O#.#','#######']);assert.equal(robbyHasPossibleRoute(s),true);
});
test('route analysis never mutates the archived prototype and accepts its complete solution',()=>{
 const s=newRobby(robbyPrototypeRows(0));const before=structuredClone(s);robbyHasPossibleRoute(s);assert.deepEqual(s,before);
 for(const ch of 'UURULLUUURURRRDRRRRRRRRDDDDDLRDDLLLLLLLUURURUUUUURRRRRR'){
  stepRobby(s,({U:'up',D:'down',L:'left',R:'right'} as const)[ch as 'U'|'D'|'L'|'R']);
  assert.equal(robbyHasPossibleRoute(s),true);
  for(let i=0;i<12;i++){stepRobby(s);assert.equal(robbyHasPossibleRoute(s),true);}
 }
 assert.equal(s.phase,'won');
});

test('a falling stone only marks the route impossible after it is permanently wedged',()=>{
 const s=newRobby(['#######','#R#O..#','#.#.E.#','#...#.#','#######']);
 assert.equal(robbyHasPossibleRoute(s),true);
 stepRobby(s);assert.equal(robbyHasPossibleRoute(s),true);
 stepRobby(s);assert.equal(robbyHasPossibleRoute(s),true);
 stepRobby(s);assert.equal(s.phase,'playing');assert.equal(robbyHasPossibleRoute(s),false);
});


test('a reachable remote plate alone cannot keep a gate open after Robby leaves it',()=>{
 const s=newRobby(['##########','#R.1..I.E#','##########']);
 assert.equal(robbyHasPossibleRoute(s),false);
 s.objects.push({id:0,kind:'crate',x:2,y:1,moving:false});
 assert.equal(robbyHasPossibleRoute(s),true,'cargo can maintain remote power');
});
test('a crate dropped below its plate into a floor pit cannot fly back up to power the gate',()=>{
 const s=newRobby(['##########','#R.1..I.E#','#.....#..#','#.....#..#','##########']);
 s.objects.push({id:0,kind:'crate',x:3,y:1,moving:false});
 assert.equal(robbyHasPossibleRoute(s),true);
 stepRobby(s);assert.equal(s.objects[0].y,2);
 assert.equal(robbyHasPossibleRoute(s),false,'a transient lift cannot power this remote gate long enough to reach it');
 stepRobby(s);stepRobby(s);assert.equal(s.objects[0].y,3);
 assert.equal(robbyHasPossibleRoute(s),false,'no standing cell below the crate, no lift to the plate');
});
test('one movable weight cannot supply two remote plates simultaneously',()=>{
 const s=newRobby(['############','#R.1.1..I.E#','############']);
 s.objects.push({id:0,kind:'crate',x:2,y:1,moving:false});
 assert.equal(robbyHasPossibleRoute(s),false);
 s.objects.push({id:1,kind:'crate',x:4,y:1,moving:false});
 assert.equal(robbyHasPossibleRoute(s),true);
});
test('a weight trapped across its own closed gate cannot activate a reachable remote plate',()=>{
 const s=newRobby(['##########','#R.1..ICE#','##########']);
 assert.equal(robbyHasPossibleRoute(s),false);
});
test('an adjacent plate remains usable by Robby without any cargo',()=>{
 const s=newRobby(['#######','#R1IE.#','#######']);
 assert.equal(robbyHasPossibleRoute(s),true);
 stepRobby(s,'right');assert.equal(robbyHasPossibleRoute(s),true);
 stepRobby(s,'right');assert.equal(robbyHasPossibleRoute(s),true);
 stepRobby(s,'right');assert.equal(s.phase,'won');
});


test('a crate cannot climb a cleared shaft through imaginary consecutive upward pushes',()=>{
 const s=newRobby(['##########','#R.1..I.E#','#.....#..#','#.....#..#','#.....#..#','##########']);
 s.objects.push({id:0,kind:'crate',x:3,y:3,moving:false});
 assert.equal(robbyHasPossibleRoute(s),false,'one warning-tick lift cannot recover two lost rows');
});
test('a remote gate cannot be held by the very weight being pushed through it',()=>{
 const s=newRobby(['###########','#R.1#...#.#','#...#...#.#','#...I.2.JE#','###########']);
 s.objects.push({id:0,kind:'crate',x:3,y:1,moving:false});
 assert.equal(robbyHasPossibleRoute(s),false,'the first crate cannot leave its own circuit and power the second behind it');
});
test('a real conveyor may carry cargo through a gate while Robby holds a remote plate',()=>{
 const s=newRobby(['###########','#R1.#...#.#','#...#...#.#','#..>I.2.JE#','###########']);
 s.objects.push({id:0,kind:'crate',x:3,y:3,moving:false});
 assert.equal(robbyHasPossibleRoute(s),true,'automatic transport does not require Robby to push and hold a remote plate at once');
});

test('a temporary upward lift may still open a gate immediately beside Robby',()=>{
 const s=newRobby(['#######','###1###','#..CIE#','#..R###','#######']);
 assert.equal(robbyHasPossibleRoute(s),true);
 stepRobby(s,'up');assert.equal(robbyHasPossibleRoute(s),true);
 stepRobby(s,'right');assert.equal(robbyHasPossibleRoute(s),true);
 stepRobby(s,'right');assert.equal(s.phase,'won');
});


test('cargo may leave its own plate directly into an adjacent gate and power another circuit beyond it',()=>{
 const s=newRobby(['###########','#RC1I.2.JE#','#mmm#mmm#.#','#mmm#mmm#.#','###########']);
 for(let i=0;i<4;i++){assert.equal(robbyHasPossibleRoute(s),true);stepRobby(s,'right');}
 assert.equal(s.objects[0].x,6);assert.equal(robbyHasPossibleRoute(s),true);
 // Walk around the second crate without removing its supporting moss.
 for(const direction of ['down','down','right','right','up','up','right','right'] as const){
  stepRobby(s,direction);assert.equal(robbyHasPossibleRoute(s),true);
 }
 assert.equal(s.phase,'won');
});

test('adjacent cargo that mutually blocks both push directions permanently seals a narrow passage',()=>{
 for(const cargo of ['CC','OO','CO','CCC']){
  const row='#R.'+cargo+'.hE.#',wall='#'.repeat(row.length),g=newRobby([wall,row,wall]);
  assert.equal(robbyHasPossibleRoute(g),false,`stationary ${cargo} cannot be pushed as a train or pulled apart`);
 }
});

test('a jammed pair cannot be treated as freely available weights for remote pressure plates',()=>{
 const g=newRobby(['############','#R......ImE#','#m1mCC1m#mm#','############']);
 assert.equal(robbyHasPossibleRoute(g),false,'the upper walking route does not make the jammed weights usable');
});

test('a neighbouring object that can fall still frees the whole cargo group',()=>{
 // The free end must be an actual cleared shaft, not moss accessible only
 // through the jam itself. Robby can subsequently walk around the fallen crate.
 const g=newRobby(['##########','#R.CC.hE.#','####.mmmm#','##########']);
 assert.equal(robbyHasPossibleRoute(g),true,'grow possible moves from the free end, not from an imaginary simultaneous shove');
});

test('conveyors can separate adjacent cargo, so a temporary queue is not a permanent jam',()=>{
 const g=newRobby(['##########','#R.>>.hE.#','##########']);
 g.objects.push({id:0,kind:'crate',x:3,y:1,moving:false},{id:1,kind:'crate',x:4,y:1,moving:false});
 assert.equal(robbyHasPossibleRoute(g),true);
});

test('bombs and future laser destruction may still release mutually blocked cargo',()=>{
 const bomb=newRobby(['##########','#R.CD.hE.#','##########']);assert.equal(robbyHasPossibleRoute(bomb),true);
 const laser=newRobby(['##########','#R.CZ.hE.#','##########']);laser.objects.push({id:1,kind:'crate',x:4,y:1,moving:false});
 assert.equal(robbyHasPossibleRoute(laser),true,'a crate on a rhythmic barrier can burn away');
});

test('a mutual jam analysis never mutates the game or mistakes moving cargo for a settled blockage',()=>{
 const g=newRobby(['##########','#R.CC.hE.#','##########']);g.objects[1].moving=true;
 const before=structuredClone(g);assert.equal(robbyHasPossibleRoute(g),true);assert.deepEqual(g,before);
 g.objects[1].moving=false;assert.equal(robbyHasPossibleRoute(g),false);
});

test('a cargo portal may remove one neighbour and release a blocked pair',()=>{
 const row='#R.CphE..p.#',wall='#'.repeat(row.length),g=newRobby([wall,row,wall]);
 g.objects.push({id:1,kind:'crate',x:4,y:1,moving:false});
 assert.equal(robbyHasPossibleRoute(g),true,'automatic transport can free the front of the queue');
});

test('the compact jam regression starts solvable: separated crates can supply both plates',()=>{
 const g=newRobby(['############','#R.....hImE#','#m1CmC1m#mm#','############']);
 for(const d of ['right','right','right','down','left','right','right','up','right','right','right','right','right'] as const){
  assert.equal(robbyHasPossibleRoute(g),true);stepRobby(g,d);assert.notEqual(g.phase,'lost');
 }
 assert.equal(g.phase,'won');
});

test('an irrelevant jam does not end a level with an alternative route to its heart and exit',()=>{
 const g=newRobby(['##########','#R.hE....#','#..CC....#','##########']);
 assert.equal(robbyHasPossibleRoute(g),true,'only a jam that prevents completion is a dead end');
});

test('a pair cannot impose joint cargo supply on a terminal gate that Robby can enter from its own plate',()=>{
 const g=newRobby(['#############','#R1I...J..E##','#..##########','#..CC#2######','#############']);
 g.objects.push({id:2,kind:'crate',x:6,y:3,moving:false});
 for(let i=0;i<9;i++){
  assert.equal(robbyHasPossibleRoute(g),true);stepRobby(g,'right');assert.notEqual(g.phase,'lost');
 }
 assert.equal(g.phase,'won');
});

function occupiedArrival(kind:'crate'|'rock'|'balloon'='crate'){
 const g=newRobby(['############','#Rp#pmmmhE.#','#mm#mmmmmmm#','#mm#mmmmmmm#','############']);
 g.objects.push({id:0,kind,x:4,y:1,moving:false,portalLock:{x:4,y:1}});return g;
}

test('a remote occupied arrival cannot grant the access needed to clear itself',()=>{
 for(const kind of ['crate','rock','balloon'] as const){
  const g=occupiedArrival(kind),before=structuredClone(g);
  assert.equal(robbyHasPossibleRoute(g),false,`${kind} blocks the only entry, with inaccessible supports/push positions`);
  assert.deepEqual(g,before,'route analysis must not clear cargo or its arrival lock');
 }
});

test('a blocked arrival remains recoverable through a separate physical entrance',()=>{
 const g=occupiedArrival();g.tiles[3*g.width+3]='empty';
 assert.equal(robbyHasPossibleRoute(g),true,'Robby can reach and dig beneath the received crate without using its pad');
});

test('a cleared drop shaft frees an arrival without any remote player access',()=>{
 const g=occupiedArrival();g.tiles[2*g.width+4]='empty';
 assert.equal(robbyHasPossibleRoute(g),true);
 stepRobby(g);assert.equal(g.objects[0].y,2);assert.equal(robbyHasPossibleRoute(g),true);
});

test('a remote mower or an already cracking support may still free an arrival pad',()=>{
 const mower=occupiedArrival();mower.mowers=[{id:0,x:5,y:2,direction:'left'}];
 assert.equal(robbyHasPossibleRoute(mower),true,'the mower can clear moss below the received crate');
 const cracking=occupiedArrival();cracking.tiles[2*cracking.width+4]='fragile';
 assert.equal(robbyHasPossibleRoute(cracking),false,'unvisited fragile support is still inaccessible');
 cracking.floors=[{x:4,y:2,breakAt:cracking.tick+3}];
 for(let i=0;i<5;i++){assert.equal(robbyHasPossibleRoute(cracking),true);stepRobby(cracking);}
 assert.equal(cracking.objects[0].y,2);
});

test('outgoing cargo can still leave an entry automatically, without an arrival bounce',()=>{
 const g=occupiedArrival();g.objects[0].x=2;delete g.objects[0].portalLock;
 assert.equal(robbyHasPossibleRoute(g),true,'an entry awaiting its first transfer is not a permanent plug');
 stepRobby(g);assert.equal(g.objects[0].x,4);assert.deepEqual(g.objects[0].portalLock,{x:4,y:1});
 assert.equal(robbyHasPossibleRoute(g),false,'the delivered cargo cannot teleport straight back while locked on arrival');
});

test('an occupied arrival can be cleared by a locally accessible push or magnetic motion',()=>{
 const pushed=newRobby(['#############','#Ep#..pRmmmm#','#mm#mm#mmmmm#','#mm#mmmmmmmm#','#############']);
 pushed.objects.push({id:0,kind:'crate',x:6,y:1,moving:false,portalLock:{x:6,y:1}});
 assert.equal(robbyHasPossibleRoute(pushed),true,'Robby can push left and stand on the cleared pad');
 stepRobby(pushed,'left');assert.equal(pushed.objects[0].x,5);assert.deepEqual(pushed.player,{x:2,y:1});
 assert.equal(robbyHasPossibleRoute(pushed),true);stepRobby(pushed,'left');assert.equal(pushed.phase,'won');
 const magnetic=occupiedArrival('rock');magnetic.tiles[magnetic.width+5]='empty';magnetic.tiles[magnetic.width+7]='magnet';
 magnetic.magnets=[{x:7,y:1,channel:1}];assert.equal(robbyHasPossibleRoute(magnetic),true,'an automatic pull can clear the pad');
});

test('a different weight may open a service gate and make an occupied arrival recoverable later',()=>{
 const g=newRobby(['##############','#mmpm#pmmmhE.#','#mmmm#mmmmmmm#','#RC1mImmmmmmm#','##############']);
 g.objects.push({id:1,kind:'crate',x:6,y:1,moving:false,portalLock:{x:6,y:1}});
 // Prepare the local receiver, push its crate onto it, then use the independent
 // service gate. None of these inputs clears the moss below the remote pad.
 for(const d of ['up','right','right','down','up','left','left','down','right','up','right','right','down','right','right'] as const){
  assert.equal(robbyHasPossibleRoute(g),true);stepRobby(g,d);assert.equal(g.phase,'playing');
 }
 assert.deepEqual(g.player,{x:6,y:3});assert.equal(robbyHasPossibleRoute(g),true);
 assert.equal(g.objects[0].x,3);assert.equal(g.objects[1].x,6);assert.equal(g.objects[1].y,1);
});

test('ordinary cargo above inaccessible moss cannot grant access to clear its own support',()=>{
 const g=newRobby(['##########','#R..C#..E#','####mmmmm#','####.#####','##########']);
 const before=structuredClone(g);assert.equal(robbyHasPossibleRoute(g),false);assert.deepEqual(g,before);
 g.tiles[2*g.width+4]='empty';assert.equal(robbyHasPossibleRoute(g),true,'an actually cleared shaft permits automatic falling');
 for(const d of ['right','right','right','down','right','right','right','up','right'] as const){
  stepRobby(g,d);assert.equal(robbyHasPossibleRoute(g),true);
 }
 assert.equal(g.phase,'won','the falling crate genuinely opens the passage');
});

test('a jammed pair cannot be rescued by moss accessible only through the pair itself',()=>{
 const g=newRobby(['##########','#R.CC.hE.#','####mmmmm#','##########']);
 assert.equal(robbyHasPossibleRoute(g),false);
 g.tiles[2*g.width+2]=g.tiles[2*g.width+3]='moss';assert.equal(robbyHasPossibleRoute(g),true,'an independent walking entrance really does allow digging');
});


test('Robby may hold a remote plate while a bomb drops through its gate and frees an inaccessible crate',()=>{
 const g=newRobby(['########','####D###','#R1#I###','#..CmmE#','###mmm##','########']);
 assert.equal(robbyHasPossibleRoute(g),true);
 stepRobby(g,'right');
 for(let i=0;i<30;i++){assert.equal(robbyHasPossibleRoute(g),true);stepRobby(g);assert.equal(g.phase,'playing');}
 assert.equal(g.objects.length,0,'the real remote-held gate releases the bomb and its blast destroys the crate');
 for(const d of ['down','right','right','right','right'] as const){assert.equal(robbyHasPossibleRoute(g),true);stepRobby(g,d);}
 assert.equal(g.phase,'won');
});

test('a sphere may really transfer power into a sealed socket after a fall, belt delivery or already resting on its plate',()=>{
 for(const arrival of ['fall','belt','landed']){
  const rows=['##########','####O#####','####1.####','#####2####','#1########','#2########','#mm#######','#m########','#RI.JE####','##########'];
  if(arrival==='belt'){rows[1]='##########';rows[2]='###>1.####';}
  const g=newRobby(rows);
  if(arrival==='belt')g.objects.push({id:0,kind:'rock',x:3,y:2,moving:false});
  g.objects.push({id:1,kind:'crate',x:1,y:4,moving:false},{id:2,kind:'crate',x:1,y:5,moving:false});
  assert.equal(robbyHasPossibleRoute(g),true,'three loads can power four inputs in sequence, not simultaneously');
  if(arrival==='landed'){stepRobby(g);assert.ok(g.objects.some(o=>o.kind==='rock'&&o.x===4&&o.y===2));}
  for(let i=0;i<10&&g.phase==='playing';i++){
   assert.equal(robbyHasPossibleRoute(g),true);stepRobby(g,'right');
  }
  assert.equal(g.phase,'won','Robby really crosses I before the sphere rolls into II');
 }
});
