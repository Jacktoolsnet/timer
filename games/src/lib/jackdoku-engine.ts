import {validDokuDay} from './doku-daily.ts';
export type Difficulty='easy'|'medium'|'hard';
export type DisplayMode='numbers'|'symbols'|'colors';
export const ALL=0x1ff;
export const UNITS:number[][]=[
 ...Array.from({length:9},(_,r)=>Array.from({length:9},(_,c)=>r*9+c)),
 ...Array.from({length:9},(_,c)=>Array.from({length:9},(_,r)=>r*9+c)),
 ...Array.from({length:9},(_,b)=>Array.from({length:9},(_,i)=>(Math.floor(b/3)*3+Math.floor(i/3))*9+b%3*3+i%3)),
];
export const PEERS=Array.from({length:81},(_,i)=>[...new Set(UNITS.filter(u=>u.includes(i)).flat())].filter(j=>j!==i));
export const digits=(mask:number)=>Array.from({length:9},(_,i)=>i+1).filter(d=>mask&(1<<(d-1)));
export const validBoard=(b:unknown):b is number[]=>Array.isArray(b)&&b.length===81&&b.every(d=>Number.isInteger(d)&&d>=0&&d<=9);
export function conflicts(board:readonly number[]){return board.flatMap((v,i)=>v&&PEERS[i].some(j=>board[j]===v)?[i]:[]);}
export function candidates(board:readonly number[],i:number){return board[i]?0:PEERS[i].reduce((mask,j)=>board[j]?mask&~(1<<(board[j]-1)):mask,ALL);}
/** Count at most two solutions to author/verify the bank and validate saves. */
export function solutions(input:readonly number[],limit=2){
 const board=[...input],found:number[][]=[];
 if(!validBoard(board)||conflicts(board).length)return found;
 function search(){
  if(found.length>=limit)return;
  let cell=-1,mask=0,best=10;
  for(let i=0;i<81;i++)if(!board[i]){const m=candidates(board,i),n=digits(m).length;if(!n)return;if(n<best){best=n;cell=i;mask=m;if(n===1)break;}}
  if(cell<0){found.push([...board]);return;}
  for(const d of digits(mask)){board[cell]=d;search();if(found.length>=limit)break;}board[cell]=0;
 }search();return found;
}
export type Technique='single'|'hidden'|'locked'|'pair';
export interface LogicStep {kind:Technique;cells:number[];digits:number[];remove?:{cell:number;mask:number}[];cell?:number;value?:number;unit?:number}
export function logicStep(board:readonly number[],masks:number[]):LogicStep|null{
 for(let i=0;i<81;i++)if(!board[i]&&digits(masks[i]).length===1)return {kind:'single',cells:[i],digits:digits(masks[i]),cell:i,value:digits(masks[i])[0]};
 for(let u=0;u<27;u++)for(let d=1;d<=9;d++){
  const cells=UNITS[u].filter(i=>!board[i]&&(masks[i]&(1<<(d-1))));
  if(cells.length===1)return {kind:'hidden',cells:UNITS[u],digits:[d],cell:cells[0],value:d,unit:u};
 }
 for(let b=18;b<27;b++)for(let d=1;d<=9;d++){
  const bit=1<<(d-1),cells=UNITS[b].filter(i=>!board[i]&&(masks[i]&bit));if(cells.length<2)continue;
  for(const u of [Math.floor(cells[0]/9),9+cells[0]%9])if(cells.every(i=>UNITS[u].includes(i))){
   const remove=UNITS[u].filter(i=>!UNITS[b].includes(i)&&!board[i]&&(masks[i]&bit)).map(cell=>({cell,mask:bit}));
   if(remove.length)return {kind:'locked',cells,digits:[d],remove,unit:b};
  }
 }
 for(let u=0;u<27;u++){
  const pairs=new Map<number,number[]>();
  for(const i of UNITS[u])if(!board[i]&&digits(masks[i]).length===2)pairs.set(masks[i],[...(pairs.get(masks[i])??[]),i]);
  for(const [mask,cells] of pairs)if(cells.length===2){
   const remove=UNITS[u].filter(i=>!cells.includes(i)&&!board[i]&&(masks[i]&mask)).map(cell=>({cell,mask:masks[cell]&mask}));
   if(remove.length)return {kind:'pair',cells,digits:digits(mask),remove,unit:u};
  }
 }return null;
}
export function applyLogic(board:number[],masks:number[],step:LogicStep){
 if(step.cell!==undefined&&step.value){board[step.cell]=step.value;masks[step.cell]=0;for(const p of PEERS[step.cell])masks[p]&=~(1<<(step.value-1));}
 for(const r of step.remove??[])masks[r.cell]&=~r.mask;
}
export function logicalSolve(input:readonly number[]){
 const board=[...input],masks=board.map((_,i)=>candidates(board,i)),steps:LogicStep[]=[];
 if(conflicts(board).length)return {board,steps,solved:false};
 for(let n=0;n<1000&&board.includes(0);n++){
  if(board.some((d,i)=>!d&&!masks[i]))break;
  const step=logicStep(board,masks);if(!step)break;steps.push(step);applyLogic(board,masks,step);
 }return {board,steps,solved:!board.includes(0)&&!conflicts(board).length};
}
export function grade(input:readonly number[]):Difficulty|null{
 const result=logicalSolve(input);if(!result.solved)return null;
 return result.steps.some(s=>s.kind==='locked'||s.kind==='pair')?'hard':result.steps.some(s=>s.kind==='hidden')?'medium':'easy';
}
export function nextHint(input:readonly number[]){
 const board=[...input],masks=board.map((_,i)=>candidates(board,i)),steps:LogicStep[]=[];
 if(conflicts(board).length)return null;
 for(let n=0;n<1000;n++){
  const step=logicStep(board,masks);if(!step)return null;steps.push(step);applyLogic(board,masks,step);
  if(step.cell!==undefined)return {cell:step.cell,value:step.value!,steps};
 }return null;
}
// Original puzzles authored with the local uniqueness/logic checker. No imported
// Sudoku service, third-party puzzle pack or guessed difficulty by clue count.
export const PUZZLE_BANK:Record<Difficulty,readonly string[]>={
 "easy": [
  "790620104104003500200408900562080379800900620000006041309500410005000000410300200",
  "700006950060500200045020000800100090601005020059270106278601040300409070090702603",
  "800409010000730000371000009000006000000280096406173208904307082007520000082694370"
 ],
 "medium": [
  "700006900060500200005020000000000000601005020059070106278601040000409070000702603",
  "800400010000730000301000009000006000000280096006003208904307002007520000082694370",
  "009005030003890107000002040600000001057026009800007006070060800000070200326009010"
 ],
 "hard": [
  "003000006000170850000020000005002090090000014400307000000000900000000132001780000",
  "000006540000400870009080000987000000000000001300504900730000090008370100165940002",
  "000050107007006805000000304050901030040000010000003000900304008300580071820007003"
 ]
};
export function random(seed:number){let x=seed>>>0||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
function shuffle<T>(items:readonly T[],rng:()=>number){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function transform(input:readonly number[],seed:number){
 const rng=random(seed),values=[0,...shuffle([1,2,3,4,5,6,7,8,9],rng)],order=()=>shuffle([0,1,2],rng).flatMap(b=>shuffle([0,1,2],rng).map(i=>b*3+i));
 const rows=order(),cols=order(),transpose=rng()<.5;
 return Array.from({length:81},(_,i)=>values[input[transpose?cols[i%9]*9+rows[Math.floor(i/9)]:rows[Math.floor(i/9)]*9+cols[i%9]]]);
}
export function createPuzzle(difficulty:Difficulty,seed:number){
 const bank=PUZZLE_BANK[difficulty],base=bank[(seed>>>0)%bank.length];
 if(!base)throw new Error('Empty puzzle bank');
 const givens=transform([...base].map(Number),seed),solution=solutions(givens,1)[0];
 if(!solution)throw new Error('Invalid puzzle bank');
 return {difficulty,seed:seed>>>0,givens,solution};
}
export interface Snapshot {values:number[];notes:number[]}
export interface Run extends ReturnType<typeof createPuzzle>{values:number[];notes:number[];history:Snapshot[];elapsed:number;hints:number;checks:number;autoNotes:number;counted:boolean;daily?:{day:string;ruleset:'sudoku-v1'};ranking?:{ruleset:'sudoku-v1';ticket:string;offered?:boolean;runId?:string}}
export const createRun=(difficulty:Difficulty,seed:number):Run=>{const p=createPuzzle(difficulty,seed);return {...p,values:[...p.givens],notes:Array(81).fill(0),history:[],elapsed:0,hints:0,checks:0,autoNotes:0,counted:false};};
export const finished=(run:Run)=>run.values.every((v,i)=>v===run.solution[i]);
export const assisted=(run:Run)=>run.hints+run.checks+run.autoNotes>0;
function remember(run:Run){run.history.push({values:[...run.values],notes:[...run.notes]});if(run.history.length>60)run.history.shift();}
export function enter(run:Run,cell:number,value:number,note=false){
 if(!Number.isInteger(cell)||cell<0||cell>80||!Number.isInteger(value)||value<0||value>9||run.givens[cell]||finished(run))return false;
 if(note&&(!value||run.values[cell]))return false;
 if(!note&&run.values[cell]===value&&!run.notes[cell])return false;
 remember(run);
 if(note)run.notes[cell]^=1<<(value-1);
 else {run.values[cell]=value;run.notes[cell]=0;if(value)for(const peer of PEERS[cell])run.notes[peer]&=~(1<<(value-1));}
 return true;
}
/** Clear only the mistakes identified by the completed check, as one undoable edit. */
export function clearIncorrectEntries(run:Run,checked:readonly number[]){
 const cells=[...new Set(checked)].filter(i=>Number.isInteger(i)&&i>=0&&i<81&&!run.givens[i]&&run.values[i]!==0&&run.values[i]!==run.solution[i]);
 if(!cells.length||finished(run))return false;
 remember(run);for(const i of cells){run.values[i]=0;run.notes[i]=0;}
 return true;
}
export function undo(run:Run){const prev=run.history.pop();if(!prev||finished(run))return false;run.values=prev.values;run.notes=prev.notes;return true;}
export function fillNotes(run:Run){if(finished(run))return;remember(run);run.notes=run.values.map((_,i)=>candidates(run.values,i));run.autoNotes++;}
export const RUN_KEY='jacktools.jackdoku.run.v1',STATS_KEY='jacktools.jackdoku.stats.v1',ACK_KEY='jacktools.jackdoku.entry.v1',ACK_VERSION='2026-12-29';
export function serialize(run:Run){return JSON.stringify({version:1,difficulty:run.difficulty,seed:run.seed,values:run.values,notes:run.notes,history:run.history,elapsed:run.elapsed,hints:run.hints,checks:run.checks,autoNotes:run.autoNotes,counted:run.counted,...(run.daily?{daily:run.daily}:{}),...(run.ranking?{ranking:run.ranking}:{})});}
export function restore(raw:string|null):Run|null{
 if(!raw||raw.length>200000)return null;
 try{
  const s=JSON.parse(raw);if(s?.version!==1||!['easy','medium','hard'].includes(s.difficulty)||!Number.isInteger(s.seed)||s.seed<0||s.seed>0xffffffff)return null;
  const run=createRun(s.difficulty,s.seed);
  const snapshot=(v:unknown,n:unknown)=>validBoard(v)&&v.every((d,i)=>!run.givens[i]||d===run.givens[i])&&Array.isArray(n)&&n.length===81&&n.every((m,i)=>Number.isInteger(m)&&m>=0&&m<=ALL&&(!v[i]||m===0));
  if(!snapshot(s.values,s.notes)||!['elapsed','hints','checks','autoNotes'].every(k=>Number.isFinite(s[k])&&s[k]>=0&&s[k]<=1e9))return null;
  run.values=s.values;run.notes=s.notes;run.elapsed=s.elapsed;run.hints=s.hints;run.checks=s.checks;run.autoNotes=s.autoNotes;run.counted=s.counted===true&&finished(run);
  if(s.daily!==undefined){if(s.daily?.ruleset!=='sudoku-v1'||!validDokuDay(s.daily.day))return null;run.daily={day:s.daily.day,ruleset:'sudoku-v1'};}
  const r=s.ranking;if(r?.ruleset==='sudoku-v1'&&typeof r.ticket==='string'&&/^[a-f0-9]{64}$/.test(r.ticket))run.ranking={ruleset:'sudoku-v1',ticket:r.ticket,offered:r.offered===true,...(typeof r.runId==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(r.runId)?{runId:r.runId}:{})};
  if(Array.isArray(s.history))run.history=s.history.slice(-60).filter((h:Snapshot)=>h&&snapshot(h.values,h.notes));return run;
 }catch{return null;}
}
