/** CalcuFighter v1: deterministic, dependency-free questions and server-replayable scoring.
 * Keep the backend copy byte-identical; parity is covered by the engine tests. */
export const FIGHTER_RULESET='dojo-v1';
export const FIGHTER_LEVELS=['easy','medium','hard'] as const;
export type FighterLevel=typeof FIGHTER_LEVELS[number];
export const FIGHTER_ROUNDS=10;
export const FIGHTER_LIMITS={easy:20000,medium:16000,hard:12000} as const;
export type FighterQuestion={a:number;b:number;op:'+'|'−'|'×'|'÷';value:number;choices:number[]};
export type FighterAnswer={choice:number|null;ms:number};
export function fighterRandom(seed:number){let x=seed>>>0||0x9e3779b9;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
export function fighterQuestions(seed:number,level:FighterLevel):FighterQuestion[]{
 const random=fighterRandom(seed),int=(max:number)=>Math.floor(random()*max),seen=new Set<string>(),questions:FighterQuestion[]=[];
 while(questions.length<FIGHTER_ROUNDS){
  let a:number,b:number,value:number,op:FighterQuestion['op'];
  const kind=level==='easy'?int(2):level==='medium'?int(3):int(4);
  if(kind===2){a=2+int(level==='hard'?11:9);b=2+int(level==='hard'?11:9);op='×';value=a*b;}
  else if(kind===3){b=2+int(11);value=1+int(12);a=b*value;op='÷';}
  else {const max=level==='easy'?20:100;a=int(max+1);b=int(max+1);op=kind===0?'+':'−';if(op==='+'){b=int(max-a+1);value=a+b;}else {if(a<b)[a,b]=[b,a];value=a-b;}}
  const id=`${a}${op}${b}`;if(seen.has(id))continue;seen.add(id);
  const values=new Set([value]);
  const offsets=[-10,-5,-3,-2,-1,1,2,3,5,10];
  for(let tries=0;values.size<4;tries++){const v=tries<100?value+offsets[int(offsets.length)]:int(Math.max(21,value+15));if(v>=0&&v!==value)values.add(v);}
  const choices=[...values];for(let i=choices.length-1;i>0;i--){const j=int(i+1);[choices[i],choices[j]]=[choices[j],choices[i]];}
  questions.push({a,b,op,value,choices});
 }
 return questions;
}
export function fighterScore(questions:readonly FighterQuestion[],answers:readonly FighterAnswer[]){
 const correct=answers.reduce((n,a,i)=>n+Number(a.choice===questions[i]?.value),0);
 const responseMs=answers.reduce((n,a)=>n+a.ms,0);
 return {correct,points:correct*100,responseMs,outcome:correct>5?'win':correct<5?'lose':'draw'} as const;
}
/** Throws on partial, malformed, impossible or forged answer logs. This is not
 * a claim to stop a modified client from reading a locally rendered solution. */
export function replayFighter(seed:number,level:FighterLevel,input:unknown){
 if(!Array.isArray(input)||input.length!==FIGHTER_ROUNDS)throw new Error('invalid_answers');
 const questions=fighterQuestions(seed,level),limit=FIGHTER_LIMITS[level];
 const answers:FighterAnswer[]=input.map((raw,i)=>{
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).some(k=>k!=='choice'&&k!=='ms')||!Number.isSafeInteger(raw.ms)||raw.ms<1||raw.ms>limit||
   (raw.choice!==null&&(!Number.isSafeInteger(raw.choice)||!questions[i].choices.includes(raw.choice)))||(raw.choice===null&&raw.ms!==limit))throw new Error('invalid_answers');
  return {choice:raw.choice,ms:raw.ms};
 });
 return {...fighterScore(questions,answers),answers};
}
