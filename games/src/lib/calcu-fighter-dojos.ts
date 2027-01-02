import {DOJO_CURRICULUM,DOJO_LEGACY_CURRICULUM,dojoCurriculum,dojoLegacyCurriculum,sameDojoTask,dojoExamQuestions,dojoLearningQuestion,type LearningQuestion} from './calcu-fighter-curriculum.ts';
import {type FighterQuestion} from './calcu-fighter-engine.ts';
export const DOJO_IDS=['plus','minus','multiply','divide','mixed'] as const;
export type DojoId=typeof DOJO_IDS[number];
export const DOJO_SIGNS=['+','−','×','÷','✦'] as const;
export const BELT_COLORS=['#fff5dc','#ffe052','#ff963c','#54c576','#3c9cf5','#b279ee','#a77449','#ed5765','#262c38'] as const;
export const DOJO_PROGRESS_KEY='jacktools.calcu-fighter.dojos.v1';
export const DOJO_PASS=8;
export type DojoProgress={version:3;curriculum:typeof DOJO_CURRICULUM;belts:Record<DojoId,number>;passed:Record<DojoId,number>;solved:Record<string,string[]>;restarts:Record<string,number>;activity:Record<string,{cursor:number;recent:string[];at:number}>};
export type DojoQuestion=FighterQuestion&{result:number;missing:'result'|'a'|'b'};
const object=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
export const dojoBankKey=(id:DojoId,belt:number)=>`${id}:${belt}`;
export function dojoProgress(raw:unknown):DojoProgress{
 const value=object(raw),current=value.curriculum===DOJO_CURRICULUM,legacy=value.curriculum===undefined||value.curriculum===DOJO_LEGACY_CURRICULUM,source=object(value.version===3||value.version===2?value.passed:value.version===1?value.belts:null);
 const passed=Object.fromEntries(DOJO_IDS.map(id=>{const n=source[id],rank=Number.isInteger(n)&&Number(n)>=-1&&Number(n)<=8?Number(n):-1;return [id,value.version===1&&rank===0?-1:rank];})) as Record<DojoId,number>;
 const solved:DojoProgress['solved']={},restarts:DojoProgress['restarts']={},activity:DojoProgress['activity']={},rawSolved=object(value.version===3?value.solved:null),rawRestarts=object(value.version===3?value.restarts:null),rawActivity=object(value.version===3?value.activity:null);
 for(const id of DOJO_IDS)for(let rank=0;rank<9;rank++){
  const key=dojoBankKey(id,rank),saved=rawSolved[key],restart=rawRestarts[key],pool=dojoCurriculum(id,rank);
  if(Number.isSafeInteger(restart)&&Number(restart)>0)restarts[key]=Number(restart);
  const old=legacy&&(Array.isArray(saved)&&saved.length>0||rawActivity[key]!==undefined)?new Map(dojoLegacyCurriculum(id,rank).map(task=>[task.taskId,task])):null;
  const compatible=new Set(pool.filter(task=>current||old&&sameDojoTask(task,old.get(task.taskId))).map(task=>task.taskId));
  const completed=passed[id]>=rank&&!restarts[key];
  if(completed||restarts[key]||Array.isArray(saved)&&saved.length){solved[key]=completed?pool.map(task=>task.taskId):[...new Set((Array.isArray(saved)?saved:[]).filter((x):x is string=>typeof x==='string'&&compatible.has(x)))];}
  const a=object(rawActivity[key]);if(Number.isInteger(a.cursor)&&Number(a.cursor)>=0&&Number(a.cursor)<pool.length&&Number.isSafeInteger(a.at)&&Number(a.at)>=(restarts[key]??0)){
   const recent=Array.isArray(a.recent)?a.recent.filter((x):x is string=>typeof x==='string'&&compatible.has(x)).slice(-3):[],last=recent.at(-1),cursor=current?Number(a.cursor):last?(pool.findIndex(task=>task.taskId===last)+1)%pool.length:0;
   activity[key]={cursor,at:Number(a.at),recent};
  }
 }
 return {version:3,curriculum:DOJO_CURRICULUM,passed,solved,restarts,activity,belts:Object.fromEntries(DOJO_IDS.map(id=>[id,Math.max(0,passed[id])])) as Record<DojoId,number>};
}
/** Solved tasks merge within one attempt only. A newer explicit restart wins
 * over old tabs/storage without removing any earned belt or another bank. */
export function mergeDojoProgress(a:DojoProgress,b:DojoProgress):DojoProgress{
 const solved:DojoProgress['solved']={},restarts:DojoProgress['restarts']={},activity:DojoProgress['activity']={};
 for(const key of new Set([...Object.keys(a.solved),...Object.keys(b.solved),...Object.keys(a.restarts),...Object.keys(b.restarts),...Object.keys(a.activity),...Object.keys(b.activity)])){
  const ar=a.restarts[key]??0,br=b.restarts[key]??0;if(ar||br)restarts[key]=Math.max(ar,br);
  solved[key]=ar>br?[...(a.solved[key]??[])]:br>ar?[...(b.solved[key]??[])]:[...new Set([...(a.solved[key]??[]),...(b.solved[key]??[])])];
  const aa=ar>=br?a.activity[key]:undefined,ba=br>=ar?b.activity[key]:undefined;
  if(aa||ba)activity[key]=aa&&(!ba||aa.at>ba.at)?aa:ba!;
 }
 return dojoProgress({version:3,curriculum:DOJO_CURRICULUM,passed:Object.fromEntries(DOJO_IDS.map(id=>[id,Math.max(a.passed[id],b.passed[id])])),solved,restarts,activity});
}
/** Restart the selected learning bank, not the earned-belt/unlock history. */
export function dojoRestart(progress:DojoProgress,id:DojoId,belt:number,now:number):DojoProgress{
 if(!dojoCanSelect(progress,id,belt))return progress;const key=dojoBankKey(id,belt);
 const at=Math.min(Number.MAX_SAFE_INTEGER,Math.max(1,Number.isSafeInteger(now)&&now>=0?now:0,(progress.restarts[key]??0)+1,(progress.activity[key]?.at??0)+1));
 return {...progress,solved:{...progress.solved,[key]:[]},restarts:{...progress.restarts,[key]:at},activity:{...progress.activity,[key]:{cursor:0,recent:[],at}}};
}
export function dojoUnlocked(progress:DojoProgress,id:DojoId){return Math.min(8,progress.passed[id]+1);}
export function dojoCanSelect(progress:DojoProgress,id:DojoId,belt:number){return DOJO_IDS.includes(id)&&Number.isInteger(belt)&&belt>=0&&belt<=dojoUnlocked(progress,id);}
export function dojoLearning(progress:DojoProgress,id:DojoId,belt:number){const key=dojoBankKey(id,belt),total=dojoCurriculum(id,belt).length,done=progress.passed[id]>=belt&&!progress.restarts[key]?total:progress.solved[key]?.length??0;return {done,total,percent:Math.floor(done/total*100),ready:done===total};}
export function dojoCanExamine(progress:DojoProgress,id:DojoId,belt:number){return dojoCanSelect(progress,id,belt)&&belt===progress.passed[id]+1&&dojoLearning(progress,id,belt).ready;}
export function dojoLearn(progress:DojoProgress,id:DojoId,belt:number,taskId:string,correct:boolean,now:number){
 if(!dojoCanSelect(progress,id,belt))return progress;const pool=dojoCurriculum(id,belt),index=pool.findIndex(t=>t.taskId===taskId);if(index<0)return progress;
 const key=dojoBankKey(id,belt),solved={...progress.solved},old=progress.activity[key];if(correct)solved[key]=[...new Set([...(solved[key]??[]),taskId])];
 return {...progress,solved,activity:{...progress.activity,[key]:{cursor:(index+1)%pool.length,recent:[...(old?.recent??[]).filter(x=>x!==taskId),taskId].slice(-3),at:Math.min(Number.MAX_SAFE_INTEGER,Math.max(Math.round(now), (old?.at??0)+1))}}};
}
export function dojoTrainingQuestions(seed:number,id:DojoId,belt:number,progress:DojoProgress):LearningQuestion[]{
 const pool=dojoCurriculum(id,belt),key=dojoBankKey(id,belt),solved=new Set(progress.solved[key]??[]),a=progress.activity[key],recent=new Set(a?.recent??[]),rotated=[...pool.slice(a?.cursor??0),...pool.slice(0,a?.cursor??0)];
 const pending=new Set(rotated.filter(t=>!solved.has(t.taskId)).map(t=>t.taskId)),chosen:typeof rotated=[],history=[...(a?.recent??[])];
 if(!pending.size)chosen.push(...rotated.filter(t=>!recent.has(t.taskId)),...rotated.filter(t=>recent.has(t.taskId)));
 else while(chosen.length<10&&pending.size){
  const used=new Set(chosen.map(t=>t.taskId)),last=new Set(history.slice(-3));
  const next=rotated.find(t=>pending.has(t.taskId)&&!used.has(t.taskId)&&!last.has(t.taskId))??rotated.find(t=>solved.has(t.taskId)&&!used.has(t.taskId)&&!last.has(t.taskId));
  if(!next)break;chosen.push(next);history.push(next.taskId);pending.delete(next.taskId);
 }
 return chosen.slice(0,10).map((t,i)=>dojoLearningQuestion(seed,t,i,belt));
}
export function dojoComplete(progress:DojoProgress,id:DojoId,belt:number,exam:boolean,correct:number){
 const passed=Number.isInteger(correct)&&correct>=DOJO_PASS&&correct<=10,promoted=exam&&passed&&dojoCanExamine(progress,id,belt);
 return {passed,promoted,progress:promoted?dojoProgress({...progress,passed:{...progress.passed,[id]:belt}}):progress};
}
export function dojoLimit(belt:number){return belt===0?10:belt<3?20:belt===3?50:belt<6?100:belt===6?500:1000;}
export const dojoQuestions=dojoExamQuestions;
/** Runtime exam entry point: only the current belt's actually solved exercises,
 * in exactly their trained form, can appear. A partial or stale bank is refused. */
export function dojoPreparedExamQuestions(seed:number,id:DojoId,belt:number,progress:DojoProgress):LearningQuestion[]{
 if(!dojoCanExamine(progress,id,belt))return [];
 const solved=new Set(progress.solved[dojoBankKey(id,belt)]??[]),pool=dojoCurriculum(id,belt);
 if(pool.some(task=>!solved.has(task.taskId)))return [];
 const questions=dojoExamQuestions(seed,id,belt);
 return questions.length===10&&questions.every(question=>solved.has(question.taskId)&&pool.some(task=>sameDojoTask(task,question)))?questions:[];
}
export function dojoEquation(q:DojoQuestion,reveal=false){return `${q.missing==='a'&&!reveal?'?':q.a} ${q.op} ${q.missing==='b'&&!reveal?'?':q.b} = ${q.missing==='result'&&!reveal?'?':q.result}`;}
export function dojoImage(id:DojoId){return id==='plus'?'/images/calcu-fighter/dojo.webp':`/images/calcu-fighter/dojos/${id}.webp`;}
export function dojoMusic(id:DojoId){return id==='plus'?'/audio/calcu-fighter/dojo.mp3':`/audio/calcu-fighter/dojos/${id}.mp3`;}
