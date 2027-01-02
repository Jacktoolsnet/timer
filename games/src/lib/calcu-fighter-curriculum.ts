import {fighterRandom} from './calcu-fighter-engine.ts';
import type {DojoId,DojoQuestion} from './calcu-fighter-dojos.ts';
export const DOJO_CURRICULUM='learning-v2';
export const DOJO_LEGACY_CURRICULUM='learning-v1';
export const DOJO_COUNTS:Record<DojoId,readonly number[]>={
 plus:[20,35,45,60,80,100,120,150,180],minus:[40,70,100,110,130,150,170,190,210],
 multiply:[10,11,14,20,30,40,50,65,80],divide:[15,21,30,40,55,70,85,100,120],mixed:[20,35,45,60,80,100,120,150,180],
};
export type DojoTask=Omit<DojoQuestion,'choices'>&{taskId:string};
export type LearningQuestion=DojoQuestion&{taskId:string};
type Fact={a:number;b:number;op:DojoQuestion['op'];result:number;taskId:string};
const ops=['+','−','×','÷'] as const,limits=[10,20,20,50,100,100,500,1000,1000],factCache=new Map<string,Fact[]>(),banks=new Map<string,readonly DojoTask[]>();
const maximum=(f:Fact)=>Math.max(f.a,f.b,f.result);
function difficulty(f:Fact){
 let a=f.a,b=f.b,transfers=0,carry=0;
 if(f.op==='+'||f.op==='−')while(a||b){const x=a%10,y=b%10;carry=f.op==='+'?Number(x+y+carry>=10):Number(x-carry<y);transfers+=carry;a=Math.floor(a/10);b=Math.floor(b/10);}
 const trivial=f.op==='×'?(f.a===1||f.b===1):f.op==='÷'?(f.b===1||f.result===1):false;
 return transfers*1000+(String(maximum(f)).length-1)*250+maximum(f)+(trivial?-200:Math.min(f.a,f.b)*3);
}
function facts(op:Fact['op'],limit:number){
 const key=op+limit,cached=factCache.get(key);if(cached)return cached;
 const pool=new Map<string,Fact>();
 const add=(a:number,b:number)=>{if((op==='+'||op==='×')&&a>b)[a,b]=[b,a];const result=op==='+'?a+b:op==='−'?a-b:op==='×'?a*b:a/b;
  if(a<1||b<1||result<0||!Number.isInteger(result)||Math.max(a,b,result)>limit)return;
  const taskId=`${op}:${a}:${b}`;pool.set(taskId,{a,b,result,op,taskId});};
 if(limit<=100){for(let a=1;a<=limit;a++)for(let b=1;b<=limit;b++)add(a,b);}
 else{
  const random=fighterRandom(limit*7919+ops.indexOf(op)*104729),int=(n:number)=>Math.floor(random()*n);
  for(let n=0;n<20000&&pool.size<2200;n++){
   if(op==='+'){const result=2+int(limit-1),a=1+int(result-1);add(a,result-a);}
   else if(op==='−'){const a=1+int(limit);add(a,1+int(a));}
   else if(op==='×'){const a=1+int(Math.floor(Math.sqrt(limit)));add(a,a+int(Math.floor(limit/a)-a+1));}
   else{const b=1+int(n%5===0?limit:Math.min(100,limit));add(b*(1+int(Math.floor(limit/b))),b);}
  }
 }
 const sorted=[...pool.values()].sort((a,b)=>difficulty(a)-difficulty(b)||a.a-b.a||a.b-b.b);factCache.set(key,sorted);return sorted;
}
function select(pool:Fact[],count:number,spread:boolean){
 if(pool.length<count)throw Error('curriculum_pool_too_small');
 return spread?Array.from({length:count},(_,i)=>pool[Math.floor(i*(pool.length-1)/Math.max(1,count-1))]):pool.slice(0,count);
}
/** Trivial identities must not consume almost an entire beginner belt. */
const identity=(f:Fact)=>f.op==='×'?f.a===1||f.b===1:f.op==='÷'?f.b===1||f.result===1:false;
function foundation(pool:Fact[],count:number){
 if(pool.length<count)throw Error('curriculum_pool_too_small');
 const ordinary=pool.filter(f=>!identity(f)),identities=pool.filter(identity);
 const realCount=Math.min(ordinary.length,Math.max(Math.floor(count/2),count-identities.length));
 return [...ordinary.slice(0,realCount),...identities.slice(0,count-realCount)];
}
/** Fair interleaving keeps both identities and genuine calculations throughout
 * each block, rather than a long easy prefix or a tail of only division by one. */
function interleaveGroups(items:Fact[][]){
 const groups=items.filter(group=>group.length).map(group=>({items:group,used:0})),result:Fact[]=[],total=items.reduce((sum,group)=>sum+group.length,0);
 while(result.length<total){const next=groups.filter(group=>group.used<group.items.length).sort((a,b)=>(a.used+.5)/a.items.length-(b.used+.5)/b.items.length)[0];result.push(next.items[next.used++]);}
 return result;
}
function interleaveFamilies(items:Fact[]){
 const groups=new Map<number,Fact[]>();
 for(const item of items){const key=item.op==='+'||item.op==='×'?item.a:item.b;const group=groups.get(key)??[];group.push(item);groups.set(key,group);}
 return interleaveGroups([...groups.values()]);
}
function interleaveFoundations(items:Fact[]){return interleaveGroups([interleaveFamilies(items.filter(identity)),interleaveFamilies(items.filter(f=>!identity(f)))]);}
/** Versioned banks preserve the old definitions solely for safe local-progress
 * migration. All new learning and exams use the same current bank and form. */
function curriculum(id:DojoId,belt:number,revision:typeof DOJO_CURRICULUM|typeof DOJO_LEGACY_CURRICULUM):readonly DojoTask[]{
 if(!(id in DOJO_COUNTS)||!Number.isInteger(belt)||belt<0||belt>8)throw Error('invalid_dojo');
 const key=`${revision}:${id}:${belt}`,cached=banks.get(key);if(cached)return cached;
 const used=new Set<string>(),kinds=id==='mixed'?[...ops]:[ops[['plus','minus','multiply','divide'].indexOf(id)]];
 for(let rank=0;rank<9;rank++){
  const count=DOJO_COUNTS[id][rank],limit=limits[rank],previous=rank<3?0:rank<6?20:100;
  const chosen:Fact[]=[];
  for(let k=0;k<kinds.length;k++){
   const op=kinds[k],amount=Math.floor(count/kinds.length)+Number(k<count%kinds.length);
   let pool=facts(op,limit).filter(f=>!used.has(f.taskId)&&maximum(f)>previous);
   if(rank>=3&&rank%3===1)pool=pool.filter(f=>maximum(f)>(rank<6?50:500));
   if(rank>=3&&rank%3===2&&pool.length>amount*2)pool=pool.slice(Math.floor(pool.length*.35));
   const early=revision===DOJO_CURRICULUM&&rank<3&&(op==='×'||op==='÷');
   const selected=early?foundation(pool,amount):select(pool,amount,rank>=3);
   chosen.push(...(early?interleaveFoundations(selected):selected));
  }
  // Mixed alternates all four operations; individual families are interleaved too.
  const ordered=id==='mixed'?Array.from({length:Math.ceil(chosen.length/4)},(_,i)=>ops.map(op=>chosen.filter(f=>f.op===op)[i]).filter((f):f is Fact=>!!f)).flat():chosen;
  const tasks=ordered.map((f,i):DojoTask=>{used.add(f.taskId);const position=id==='mixed'?i+Math.floor(i/4):i,missing:DojoQuestion['missing']=[2,5,8].includes(rank)&&position%2===1?(position%4===1?'a':'b'):'result';return {...f,missing,value:missing==='a'?f.a:missing==='b'?f.b:f.result};});
  banks.set(`${revision}:${id}:${rank}`,Object.freeze(tasks));
 }
 return banks.get(key)!;
}
export function dojoCurriculum(id:DojoId,belt:number){return curriculum(id,belt,DOJO_CURRICULUM);}
export function dojoLegacyCurriculum(id:DojoId,belt:number){return curriculum(id,belt,DOJO_LEGACY_CURRICULUM);}
/** A fact with a different missing operand is a different exercise, even if its
 * arithmetic identity/task ID is the same. Never silently credit that new form. */
export function sameDojoTask(a:DojoTask|undefined,b:DojoTask|undefined){return !!a&&!!b&&a.taskId===b.taskId&&a.a===b.a&&a.b===b.b&&a.op===b.op&&a.result===b.result&&a.missing===b.missing&&a.value===b.value;}
export function dojoLearningQuestion(seed:number,task:DojoTask,index:number,belt:number):LearningQuestion{
 const random=fighterRandom(seed^(index*0x9e3779b9)),int=(n:number)=>Math.floor(random()*n),values=new Set([task.value]),limit=limits[belt],step=belt>=6?10:1;
 for(let n=0;values.size<4;n++){const v=n<80?task.value+(int(15)-7)*step:int(limit+1);if(v>=0&&v<=limit)values.add(v);}
 const choices=[...values];for(let i=3;i>0;i--){const j=int(i+1);[choices[i],choices[j]]=[choices[j],choices[i]];}
 return {...task,choices};
}
export function dojoExamQuestions(seed:number,id:DojoId,belt:number):LearningQuestion[]{
 const random=fighterRandom(seed),shuffle=(items:DojoTask[])=>{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
 const pool=shuffle([...dojoCurriculum(id,belt)]),selected:DojoTask[]=[],missing=[2,5,8].includes(belt)?5:0;
 if(id==='mixed')for(const [i,op] of ops.entries()){const candidates=pool.filter(t=>t.op===op),task=candidates.find(t=>(t.missing!=='result')===(missing>0&&i%2===1))??candidates[0];selected.push(task);}
 for(const [unknown,count] of [[false,10-missing],[true,missing]] as const)for(const task of pool){if(selected.filter(t=>(t.missing!=='result')===unknown).length>=count)break;if((task.missing!=='result')===unknown&&!selected.includes(task))selected.push(task);}
 return shuffle(selected).map((t,i)=>dojoLearningQuestion(seed,t,i,belt));
}
