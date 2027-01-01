import {DOJO_IDS,DOJO_PASS,dojoCanSelect,dojoLearning,type DojoId,type DojoProgress} from './calcu-fighter-dojos.ts';
import {DOJO_CURRICULUM,dojoCurriculum,dojoLearningQuestion,type LearningQuestion} from './calcu-fighter-curriculum.ts';
import type {FighterAnswer} from './calcu-fighter-engine.ts';
export const DOJO_SESSION_KEY='jacktools.calcu-fighter.dojo-session.v1';
export type DojoTraining={id:DojoId;belt:number;exam:boolean};
export type DojoStage='exam-intro'|'ceremony'|'judging'|'round-gap';
export type DojoSession={stage?:DojoStage;version:1;curriculum:typeof DOJO_CURRICULUM;seed:number;dojo:DojoTraining;taskIds:string[];answers:FighterAnswer[]};
export function dojoSessionData(seed:number,dojo:DojoTraining,questions:readonly LearningQuestion[],answers:readonly FighterAnswer[],stage?:DojoStage):DojoSession{
 return {...(stage?{stage}:{}),version:1,curriculum:DOJO_CURRICULUM,seed,dojo:{...dojo},taskIds:questions.map(q=>q.taskId),answers:answers.map(a=>({...a}))};
}
/** Restore only bounded, known tasks/answers; no audio or automatic start on reload.
 * Completed snapshots remain resumable so leaving during the ceremony never loses an exam. */
export function dojoSession(raw:unknown,progress:DojoProgress):{stage?:DojoStage;seed:number;dojo:DojoTraining;questions:LearningQuestion[];answers:FighterAnswer[]}|null{
 if(!raw||typeof raw!=='object')return null;const v=raw as Partial<DojoSession>,d=v.dojo;
 if(v.version!==1||v.curriculum!==DOJO_CURRICULUM||!Number.isInteger(v.seed)||Number(v.seed)<0||Number(v.seed)>0xffffffff||!d||!DOJO_IDS.includes(d.id)||typeof d.exam!=='boolean'||!dojoCanSelect(progress,d.id,d.belt)||d.exam&&!dojoLearning(progress,d.id,d.belt).ready)return null;
 if(!Array.isArray(v.taskIds)||!v.taskIds.length||v.taskIds.length>10||new Set(v.taskIds).size!==v.taskIds.length||d.exam&&v.taskIds.length!==10||!Array.isArray(v.answers)||v.answers.length>v.taskIds.length)return null;
 const pool=new Map(dojoCurriculum(d.id,d.belt).map(t=>[t.taskId,t])),questions:LearningQuestion[]=[];
 for(const [i,id] of v.taskIds.entries()){const task=pool.get(id);if(!task)return null;questions.push(dojoLearningQuestion(v.seed!,task,i,d.belt));}
 const answers:FighterAnswer[]=[];for(const [i,a] of v.answers.entries()){
  if(!a||!Number.isSafeInteger(a.choice)||!questions[i].choices.includes(a.choice!)||!Number.isSafeInteger(a.ms)||a.ms<1)return null;
  answers.push({choice:a.choice,ms:a.ms});
 }
 if(v.stage!==undefined&&(v.stage!=='exam-intro'&&v.stage!=='ceremony'&&v.stage!=='judging'&&v.stage!=='round-gap'||!d.exam||v.stage==='exam-intro'&&answers.length!==0||(v.stage==='judging'||v.stage==='round-gap')&&answers.length===0||v.stage==='ceremony'&&(answers.length!==10||answers.filter((a,i)=>a.choice===questions[i].value).length<DOJO_PASS)))return null;
 return {...(v.stage?{stage:v.stage}:{}),seed:v.seed!,dojo:{...d},questions,answers};
}
