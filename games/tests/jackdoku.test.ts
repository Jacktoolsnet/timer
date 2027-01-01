import test from 'node:test';
import assert from 'node:assert/strict';
import {PUZZLE_BANK,ALL,PEERS,UNITS,solutions,logicalSolve,grade,createPuzzle,createRun,enter,clearIncorrectEntries,undo,fillNotes,candidates,conflicts,nextHint,finished,assisted,serialize,restore} from '../src/lib/jackdoku-engine.ts';
import {jackdokuCopy} from '../src/lib/jackdoku-copy.ts';
import {token,selectionRing,placedValueCounts,PIECE_STYLES,pieceStylePreference,BOARD_MATERIALS,boardMaterialPreference,TOKEN_COLORS,CELEBRATION_ORDER,CELEBRATION_STEP_MS,CELEBRATION_CELL_MS,CELEBRATION_DURATION_MS} from '../src/lib/jackdoku-view.ts';

test('81 cells have 20 distinct peers and the 27 Sudoku units',()=>{
 assert.equal(UNITS.length,27);for(const unit of UNITS)assert.equal(new Set(unit).size,9);
 assert.equal(PEERS.length,81);for(const [i,p] of PEERS.entries()){assert.equal(p.length,20);assert.ok(!p.includes(i));}
});
for(const difficulty of ['easy','medium','hard'] as const)test(difficulty+': original bank and transformed puzzles have exactly one logically reachable solution at the advertised difficulty',()=>{
 assert.equal(PUZZLE_BANK[difficulty].length,3);
 for(const raw of PUZZLE_BANK[difficulty]){const board=[...raw].map(Number);assert.equal(solutions(board).length,1);assert.equal(grade(board),difficulty);}
 const layouts=new Set<string>();
 for(let seed=1;seed<=30;seed++){
  const p=createPuzzle(difficulty,seed);assert.equal(solutions(p.givens).length,1);assert.equal(grade(p.givens),difficulty);assert.deepEqual(logicalSolve(p.givens).board,p.solution);assert.equal(conflicts(p.solution).length,0);layouts.add(p.givens.join(''));
 }assert.equal(layouts.size,30);
});
test('the seed is reproducible and digits/notes/undo never alter givens',()=>{
 assert.deepEqual(createPuzzle('medium',42),createPuzzle('medium',42));
 const run=createRun('easy',19),cell=run.givens.findIndex(v=>!v),given=run.givens.findIndex(Boolean),start=[...run.givens];
 assert.equal(enter(run,given,1),false);assert.equal(enter(run,-1,1),false);assert.equal(enter(run,81,1),false);assert.equal(enter(run,cell,10),false);
 assert.equal(enter(run,cell,4,true),true);assert.equal(run.notes[cell],1<<3);assert.equal(run.values[cell],0);
 assert.equal(enter(run,cell,4,true),true);assert.equal(run.notes[cell],0);undo(run);assert.equal(run.notes[cell],1<<3);undo(run);assert.equal(run.notes[cell],0);
 enter(run,cell,run.solution[cell]);assert.equal(run.notes[cell],0);undo(run);assert.deepEqual(run.values,start);assert.deepEqual(run.givens,start);
});
test('automatic candidates and peer-note removal are reversible but assistance is not',()=>{
 const run=createRun('medium',9);fillNotes(run);assert.equal(assisted(run),true);
 const cell=run.givens.findIndex(v=>!v),notes=[...run.notes],value=run.solution[cell];
 assert.ok(notes[cell]&(1<<(value-1)));assert.equal(notes[cell],candidates(run.values,cell));enter(run,cell,value);
 for(const peer of PEERS[cell])assert.equal(run.notes[peer]&(1<<(value-1)),0);
 undo(run);assert.deepEqual(run.notes,notes);undo(run);assert.ok(run.notes.every(n=>n===0));assert.equal(assisted(run),true);
});
test('conflicts detect duplicates, not merely a departure from the secret solution',()=>{
 const b=Array(81).fill(0);b[0]=1;b[1]=1;assert.deepEqual(conflicts(b),[0,1]);b[1]=2;assert.deepEqual(conflicts(b),[]);
 assert.equal(solutions(b).length,2);b[1]=1;assert.equal(solutions(b).length,0);
});
test('hints make progress by explained deductions without guessing, through a complete hard puzzle',()=>{
 const run=createRun('hard',17);let count=0;
 while(!finished(run)){
  const h=nextHint(run.values);assert.ok(h);assert.ok(h.steps.length);assert.equal(h.value,run.solution[h.cell]);assert.ok(h.steps.every(s=>['single','hidden','locked','pair'].includes(s.kind)));
  assert.ok(enter(run,h.cell,h.value));assert.ok(++count<82);
 }assert.equal(enter(run,0,0),false);assert.equal(undo(run),false);
});
test('save restoration validates every field and the deterministic givens; blocked/corrupt storage is harmless',()=>{
 for(const raw of [null,'','{','[]','null',JSON.stringify({version:2}),'x'.repeat(200001)])assert.equal(restore(raw),null);
 const run=createRun('hard',66),cell=run.givens.findIndex(v=>!v);enter(run,cell,run.solution[cell]);fillNotes(run);run.elapsed=12345;run.hints=2;
 assert.deepEqual(restore(serialize(run)),run);
 for(const mutate of [(s:any)=>s.values[run.givens.findIndex(Boolean)]=0,(s:any)=>s.notes[cell]=ALL+1,(s:any)=>s.elapsed=-1,(s:any)=>s.difficulty='constructor',(s:any)=>s.seed=-1,(s:any)=>s.values.pop()]){const s=JSON.parse(serialize(run));mutate(s);assert.equal(restore(JSON.stringify(s)),null);}
 const corrupt=JSON.parse(serialize(run));corrupt.history=[null,{values:[],notes:[]}];assert.equal(restore(JSON.stringify(corrupt))!.history.length,0);
});
test('display has nine stable accessible tokens and all four languages are complete',()=>{
 assert.equal(new Set(TOKEN_COLORS).size,9);
 for(const mode of ['numbers','symbols','colors'] as const)for(let v=1;v<=9;v++)assert.ok(token(v,mode).includes('aria-hidden'));
 assert.equal(token(0,'numbers'),'');for(let v=1;v<=9;v++){assert.ok(!token(v,'colors').includes('<svg'));assert.ok(token(v,'colors').includes(TOKEN_COLORS[v-1]));assert.ok(token(v,'colors').endsWith('></span>'));}
 const keys=Object.keys(jackdokuCopy.en).sort();for(const copy of Object.values(jackdokuCopy)){assert.deepEqual(Object.keys(copy).sort(),keys);for(const value of Object.values(copy))assert.ok(typeof value==='string'?value.length>0:value.length===9);}
});

test('victory lights visit all 81 cells once, clockwise from the centre outwards',()=>{
 assert.equal(CELEBRATION_ORDER.length,81);assert.equal(new Set(CELEBRATION_ORDER).size,81);assert.equal(CELEBRATION_ORDER[0],40);
 const ring=(i:number)=>Math.max(Math.abs(i%9-4),Math.abs(Math.floor(i/9)-4));
 for(let n=0;n<81;n++){assert.ok(CELEBRATION_ORDER[n]>=0&&CELEBRATION_ORDER[n]<81);if(n)assert.ok(ring(CELEBRATION_ORDER[n])>=ring(CELEBRATION_ORDER[n-1]));}
 assert.deepEqual(CELEBRATION_ORDER.slice(1,9),[31,32,41,50,49,48,39,30]);
 assert.ok(CELEBRATION_DURATION_MS>=80*CELEBRATION_STEP_MS+CELEBRATION_CELL_MS);assert.ok(CELEBRATION_DURATION_MS<2500);
});

test('all display modes share an empty decorative selection frame without a brush',()=>{
 assert.match(selectionRing,/class="doku-selection-ring"/);assert.match(selectionRing,/aria-hidden="true"/);assert.doesNotMatch(selectionRing,/<svg|brush|cursor|[1-9]/);
 for(let value=1;value<=9;value++){assert.match(token(value,'colors'),/class="doku-color"/);assert.doesNotMatch(token(value,'colors'),/<svg|doku-digit|doku-symbol/);}
});


test('piece styles accept only known preferences and safely migrate older settings',()=>{
 assert.deepEqual(PIECE_STYLES,['flat','ceramic','round']);
 for(const style of PIECE_STYLES)assert.equal(pieceStylePreference(style),style);
 for(const invalid of [null,undefined,'','glass','constructor','__proto__',1,{},['round']])assert.equal(pieceStylePreference(invalid),'round');
 for(const mode of ['numbers','symbols'] as const)assert.match(token(1,mode),/class="doku-piece" aria-hidden="true"/);
});


test('board materials are independent, bounded preferences with a marble fallback',()=>{
 assert.deepEqual(BOARD_MATERIALS,['marble','wood','glass']);
 for(const material of BOARD_MATERIALS)assert.equal(boardMaterialPreference(material),material);
 for(const invalid of [undefined,null,'','flat','constructor','__proto__',1,{},['wood']])assert.equal(boardMaterialPreference(invalid),'marble');
});

test('keypad counts placed values including givens, but not blanks or notes, and follows edits/undo',()=>{
 assert.deepEqual(placedValueCounts(Array(81).fill(0)),Array(10).fill(0));
 assert.deepEqual(placedValueCounts(Array.from({length:81},(_,i)=>i%9+1)),[0,9,9,9,9,9,9,9,9,9]);
 assert.deepEqual(placedValueCounts([0,-1,10,NaN,1.5,1,1,9]),[0,2,0,0,0,0,0,0,0,1]);
 assert.equal(placedValueCounts(Array(10).fill(1))[1],10); // Legacy conflicting saves remain unavailable at >=9.
 const run=createRun('hard',4371),givenCounts=placedValueCounts(run.givens);
 assert.deepEqual(placedValueCounts(run.values),givenCounts);
 const places=run.solution.flatMap((v,i)=>v===1&&!run.givens[i]?[i]:[]),last=places.at(-1)!;
 for(const cell of places.slice(0,-1))enter(run,cell,1);
 assert.equal(placedValueCounts(run.values)[1],8);
 enter(run,last,1,true);assert.ok(run.notes[last]);assert.equal(placedValueCounts(run.values)[1],8);
 enter(run,last,1);assert.equal(placedValueCounts(run.values)[1],9);
 enter(run,last,2);assert.equal(placedValueCounts(run.values)[1],8);
 undo(run);assert.equal(placedValueCounts(run.values)[1],9);
 enter(run,last,0);assert.equal(placedValueCounts(run.values)[1],8);
 undo(run);assert.equal(placedValueCounts(run.values)[1],9);
});


test('bulk clearing checked mistakes preserves correct values, givens and unrelated notes, with one undo step',()=>{
 const run=createRun('hard',19),empty=run.givens.flatMap((v,i)=>v?[]:[i]);
 const [a,b,correct,note,unchecked]=empty;
 for(const cell of [a,b,unchecked])enter(run,cell,run.solution[cell]%9+1);
 enter(run,correct,run.solution[correct]);enter(run,note,3,true);run.checks=1;
 const before=serialize(run),history=run.history.length,notes=[...run.notes],values=[...run.values];
 assert.equal(clearIncorrectEntries(run,[a,b,a,correct,note,run.givens.findIndex(Boolean),-1,81,1.5]),true);
 assert.equal(run.values[a],0);assert.equal(run.values[b],0);assert.equal(run.values[unchecked],values[unchecked]);
 assert.equal(run.values[correct],values[correct]);assert.deepEqual(run.notes,notes);assert.equal(run.history.length,history+1);
 assert.equal(run.checks,1);assert.equal(run.hints,0);assert.equal(run.autoNotes,0);
 assert.ok(restore(serialize(run)));assert.equal(undo(run),true);assert.equal(serialize(run),before);
 const count=run.history.length;assert.equal(clearIncorrectEntries(run,[correct,note,-1,81]),false);assert.equal(run.history.length,count);
});
