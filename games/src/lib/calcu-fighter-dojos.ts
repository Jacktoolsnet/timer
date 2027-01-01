import {fighterRandom,type FighterQuestion} from './calcu-fighter-engine.ts';
export const DOJO_IDS=['plus','minus','multiply','divide','mixed'] as const;
export type DojoId=typeof DOJO_IDS[number];
export const DOJO_SIGNS=['+','−','×','÷','✦'] as const;
export const BELT_COLORS=['#fff5dc','#ffe052','#ff963c','#54c576','#3c9cf5','#b279ee','#a77449','#ed5765','#262c38'] as const;
export const DOJO_PROGRESS_KEY='jacktools.calcu-fighter.dojos.v1';
export const DOJO_PASS=8;
/** v2 records passed exams separately: White is playable before any exam. */
export type DojoProgress={version:2;belts:Record<DojoId,number>;passed:Record<DojoId,number>};
export type DojoQuestion=FighterQuestion&{result:number;missing:'result'|'a'|'b'};
export function dojoProgress(raw:unknown):DojoProgress{
 const value=raw&&typeof raw==='object'?raw as Record<string,unknown>:null;
 const source=value?.version===2?value.passed:value?.version===1?value.belts:null;
 const passed=Object.fromEntries(DOJO_IDS.map(id=>{
  const n=source&&typeof source==='object'&&id in source?(source as Record<string,unknown>)[id]:-1;
  // Earlier versions gave White on entry, without a completed White exam.
  const rank=Number.isInteger(n)&&Number(n)>=-1&&Number(n)<=8?Number(n):-1;
  return [id,value?.version===1&&rank===0?-1:rank];
 })) as Record<DojoId,number>;
 return {version:2,passed,belts:Object.fromEntries(DOJO_IDS.map(id=>[id,Math.max(0,passed[id])])) as Record<DojoId,number>};
}
export function mergeDojoProgress(a:DojoProgress,b:DojoProgress):DojoProgress{
 return dojoProgress({version:2,passed:Object.fromEntries(DOJO_IDS.map(id=>[id,Math.max(a.passed[id],b.passed[id])]))});
}
export function dojoUnlocked(progress:DojoProgress,id:DojoId){return Math.min(8,progress.passed[id]+1);}
export function dojoCanSelect(progress:DojoProgress,id:DojoId,belt:number){return DOJO_IDS.includes(id)&&Number.isInteger(belt)&&belt>=0&&belt<=dojoUnlocked(progress,id);}
export function dojoComplete(progress:DojoProgress,id:DojoId,belt:number,exam:boolean,correct:number){
 const passed=Number.isInteger(correct)&&correct>=DOJO_PASS&&correct<=10;
 const promoted=exam&&passed&&dojoCanSelect(progress,id,belt)&&belt===progress.passed[id]+1;
 return {passed,promoted,progress:promoted?dojoProgress({version:2,passed:{...progress.passed,[id]:belt}}):progress};
}
export function dojoLimit(belt:number){return belt===0?10:belt<3?20:belt===3?50:belt<6?100:belt===6?500:1000;}
export function dojoQuestions(seed:number,id:DojoId,belt:number):DojoQuestion[]{
 if(!DOJO_IDS.includes(id)||!Number.isInteger(belt)||belt<0||belt>8)throw Error('invalid_dojo');
 const random=fighterRandom(seed),int=(max:number)=>Math.floor(random()*max),limit=dojoLimit(belt),questions:DojoQuestion[]=[],seen=new Set<string>();
 while(questions.length<10){
  const kind=id==='mixed'?(questions.length<4?questions.length:int(4)):DOJO_IDS.indexOf(id);let a=0,b=0,result=0;const op=(['+','−','×','÷'] as const)[kind];
  if(kind===0){a=int(limit+1);b=int(limit-a+1);if(belt===1)b=Math.min(b,9-a%10);if(belt===3||belt===6){a=Math.floor(a/10)*10;b=Math.floor(b/10)*10;}result=a+b;}
  else if(kind===1){a=int(limit+1);b=int(a+1);if(belt===1)b=Math.min(b,a%10);if(belt===3||belt===6){a=Math.floor(a/10)*10;b=Math.floor(b/10)*10;}result=a-b;}
  else if(kind===2){a=1+int(Math.min(belt<3?5:12,limit));b=1+int(Math.min(Math.floor(limit/a),belt<6?10:100));if(belt===6&&b>=10)b=Math.floor(b/10)*10;result=a*b;}
  else{b=2+int(Math.min(11,limit-1));result=1+int(Math.min(Math.floor(limit/b),belt<6?12:100));a=b*result;}
  const missing:DojoQuestion['missing']=[2,5,8].includes(belt)&&questions.length%2===1?(questions.length%4===1?'a':'b'):'result';
  // Unknown factors/divisors must have exactly one solution.
  if(missing!=='result'&&((kind===2&&(a===0||b===0))||(kind===3&&a===0)))continue;
  const value=missing==='a'?a:missing==='b'?b:result,key=`${a}${op}${b}:${missing}`;if(seen.has(key))continue;seen.add(key);
  const values=new Set([value]),step=belt>=6?10:1;
  for(let n=0;values.size<4;n++){const v=n<80?value+(int(15)-7)*step:int(limit+1);if(v>=0&&v<=limit)values.add(v);}
  const choices=[...values];for(let i=3;i>0;i--){const j=int(i+1);[choices[i],choices[j]]=[choices[j],choices[i]];}
  questions.push({a,b,op,result,missing,value,choices});
 }
 return questions;
}
export function dojoEquation(q:DojoQuestion,reveal=false){return `${q.missing==='a'&&!reveal?'x':q.a} ${q.op} ${q.missing==='b'&&!reveal?'x':q.b} = ${q.missing==='result'&&!reveal?'?':q.result}`;}
export function dojoImage(id:DojoId){return id==='plus'?'/images/calcu-fighter/dojo.webp':`/images/calcu-fighter/dojos/${id}.webp`;}
export function dojoMusic(id:DojoId){return id==='plus'?'/audio/calcu-fighter/dojo.mp3':`/audio/calcu-fighter/dojos/${id}.mp3`;}
