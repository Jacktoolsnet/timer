import {fighterRandom} from './calcu-fighter-engine.ts';
import type {DojoId,DojoQuestion} from './calcu-fighter-dojos.ts';
export const DOJO_CURRICULUM='learning-v1';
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
/** Fixed, versioned banks; exhaustive first block for the four individual operations.
 * Larger banks use deterministic, difficulty-stratified samples, never huge enumerations. */
export function dojoCurriculum(id:DojoId,belt:number):readonly DojoTask[]{
 if(!(id in DOJO_COUNTS)||!Number.isInteger(belt)||belt<0||belt>8)throw Error('invalid_dojo');
 const key=`${id}:${belt}`,cached=banks.get(key);if(cached)return cached;
 const used=new Set<string>(),kinds=id==='mixed'?[...ops]:[ops[['plus','minus','multiply','divide'].indexOf(id)]];
 for(let rank=0;rank<9;rank++){
  const count=DOJO_COUNTS[id][rank],limit=limits[rank],previous=rank<3?0:rank<6?20:100;
  const chosen:Fact[]=[];
  for(let k=0;k<kinds.length;k++){
   const op=kinds[k],amount=Math.floor(count/kinds.length)+Number(k<count%kinds.length);
   let pool=facts(op,limit).filter(f=>!used.has(f.taskId)&&maximum(f)>previous);
   if(rank>=3&&rank%3===1)pool=pool.filter(f=>maximum(f)>(rank<6?50:500));
   if(rank>=3&&rank%3===2&&pool.length>amount*2)pool=pool.slice(Math.floor(pool.length*.35));
   chosen.push(...select(pool,amount,rank>=3));
  }
  // Interleave operations in Mixed instead of long runs of a single operation.
  const ordered=id==='mixed'?Array.from({length:Math.ceil(chosen.length/4)},(_,i)=>ops.map(op=>chosen.filter(f=>f.op===op)[i]).filter((f):f is Fact=>!!f)).flat():chosen;
  const tasks=ordered.map((f,i):DojoTask=>{used.add(f.taskId);const position=id==='mixed'?i+Math.floor(i/4):i,missing:DojoQuestion['missing']=[2,5,8].includes(rank)&&position%2===1?(position%4===1?'a':'b'):'result';return {...f,missing,value:missing==='a'?f.a:missing==='b'?f.b:f.result};});
  banks.set(`${id}:${rank}`,Object.freeze(tasks));
 }
 return banks.get(key)!;
}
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
