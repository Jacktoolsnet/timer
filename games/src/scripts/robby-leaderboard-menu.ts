import {createStableResults} from '../lib/stable-results';
import {createRobbyLeaderboardApi,LeaderboardError,type RobbyResult,type RobbyEntry,type LeaderboardPeriod} from '../lib/robby-leaderboard';
import type {robbyBoardCopy} from '../lib/robby-board-copy';
type Labels=ReturnType<typeof robbyBoardCopy>;
type Attempt={level:number;ticket:Promise<string|null>;result:RobbyResult|null;runId?:string;rejected?:boolean;busy:boolean};
/** Completed snapshots survive automatic level transitions, never publish automatically. */
export function createRobbyLeaderboardMenu(shell:HTMLElement,t:Labels,allowed:()=>boolean){
 const api=createRobbyLeaderboardApi(shell.dataset.apiBase||'');
 const el=<T extends HTMLElement=HTMLElement>(id:string)=>shell.querySelector<T>('#robby-board-'+id)!;
 const panel=shell.querySelector<HTMLElement>('#robby-board')!,levelSelect=el<HTMLSelectElement>('level'),publish=el<HTMLButtonElement>('publish');
 const table=el('table'),empty=el('empty'),status=el('status'),retry=el<HTMLButtonElement>('retry'),resultPanel=el('result');
 const stable=createStableResults(el('results'),table,[empty]);
 const completed=new Map<number,Attempt>();let attempt:Attempt|null=null,level=0,period:LeaderboardPeriod='today',version=0,visible=false,disposed=false;
 const number=new Intl.NumberFormat(document.documentElement.lang),seconds=new Intl.NumberFormat(document.documentElement.lang,{minimumFractionDigits:2,maximumFractionDigits:2});
 const time=(ms:number)=>seconds.format(ms/1000)+' s';
 const metrics=(r:RobbyResult)=>`${number.format(r.points)} ${t.points} · ${number.format(r.steps)} ${t.steps} · ${time(r.elapsedMs)}`;
 function rows(entries:RobbyEntry[]){return entries.map(run=>{
  const row=document.createElement('tr');row.dataset.own=String(run.isOwn);
  for(const [i,text] of [run.rank<=3?['🥇','🥈','🥉'][run.rank-1]+' '+run.rank:String(run.rank),number.format(run.points),number.format(run.steps),time(run.elapsedMs)].entries()){
   const td=document.createElement('td');td.textContent=text;
   if(i===0&&run.isOwn){const label=document.createElement('small');label.textContent=t.leaderboardOwn;td.append(label);}row.append(td);
  }return row;
 });}
 function badge(){
  const count=[...completed.values()].filter(a=>!a.runId).length;
  shell.querySelectorAll<HTMLElement>('[data-robby-pending]').forEach(el=>{el.textContent=String(count);el.hidden=!count;el.setAttribute('aria-label',`${t.pending}: ${count}`);});
 }
 async function load(){
  if(disposed||!visible)return;
  const request=++version,selectedLevel=level,selectedPeriod=period,current=completed.get(level);
  const loading=stable.begin();retry.hidden=true;status.textContent=t.leaderboardLoading;el('own').hidden=true;
  resultPanel.hidden=!current?.result;publish.disabled=true;el('publish-status').textContent='';el('neighbors').hidden=true;el('preview-rows').replaceChildren();
  if(current?.result){
   el('metrics').textContent=metrics(current.result);el('preview').textContent=current.runId?'':t.leaderboardLoading;publish.querySelector('span')!.textContent=current.runId?t.saved:t.publish;
   // Both requests start immediately, but the result list crossfades independently.
   void (async()=>{
    try{
     if(!current.runId){const preview=await api.preview(selectedLevel,selectedPeriod,current.result!);if(request!==version||!visible)return;el('preview').textContent=t.leaderboardRank+' #'+number.format(preview.rank);el('preview-rows').replaceChildren(...rows(preview.entries));el('neighbors').hidden=false;}
    }catch{if(request===version&&visible)el('preview').textContent=t.leaderboardError;}
    const ticket=await current.ticket;if(request!==version||!visible)return;
    publish.disabled=current.busy||!!current.runId||!!current.rejected||!ticket;el('publish-status').textContent=current.rejected?t.leaderboardRejected:!ticket&&!current.runId?t.leaderboardUnavailable:'';
   })();
  }
  try{
   const data=await api.list(selectedLevel,selectedPeriod,current?.runId);await loading;if(request!==version||!visible||disposed)return;
   el('rows').replaceChildren(...rows(data.entries));table.hidden=!data.entries.length;empty.hidden=!!data.entries.length;status.textContent='';
   el('own').hidden=!data.ownRun;if(data.ownRun)el('own').textContent=t.leaderboardOwn+' · #'+number.format(data.ownRun.rank)+' · '+metrics(data.ownRun);
  }catch{await loading;if(request!==version||!visible||disposed)return;el('rows').replaceChildren();table.hidden=true;empty.hidden=true;status.textContent=t.leaderboardError;retry.hidden=false;}
  finally{if(request===version&&visible&&!disposed)stable.finish();}
 }
 levelSelect.addEventListener('change',()=>{level=Number(levelSelect.value);void load();});
 for(const button of shell.querySelectorAll<HTMLButtonElement>('[data-robby-period]'))button.addEventListener('click',()=>{
  if(period===button.dataset.robbyPeriod)return;period=button.dataset.robbyPeriod as LeaderboardPeriod;
  shell.querySelectorAll('[data-robby-period]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));void load();
 });
 retry.addEventListener('click',()=>void load());
 publish.addEventListener('click',async()=>{
  const current=completed.get(level);if(!allowed()||!current?.result||current.runId||current.rejected||current.busy||disposed)return;
  current.busy=true;publish.disabled=true;el('publish-status').textContent=t.leaderboardSubmitting;
  const request=version;let saved=false;
  try{
   const ticket=await current.ticket;if(!ticket)throw Error('unavailable');
   current.runId=await api.submit(ticket,current.result);saved=true;badge();
  }catch(error){
   current.rejected=error instanceof LeaderboardError&&/^robby_(ticket|result|board)/.test(error.code);
   if(visible&&completed.get(level)===current&&request===version){el('publish-status').textContent=current.rejected?t.leaderboardRejected:t.leaderboardSubmitError;publish.disabled=!!current.rejected;}
  }
  finally{current.busy=false;if(visible&&completed.get(level)===current&&(saved||request!==version))void load();}
 });
 return {
  reset(){attempt=null;},
  start(level:number){if(!attempt&&!disposed)attempt={level,ticket:api.start(level),result:null,busy:false};},
  finish(result:RobbyResult){if(!attempt||attempt.result||disposed)return;attempt.result={...result};completed.set(attempt.level,attempt);badge();},
  show(selectedLevel:number){visible=true;panel.hidden=false;level=completed.has(selectedLevel)?selectedLevel:([...completed.values()].filter(a=>!a.runId).at(-1)?.level??selectedLevel);levelSelect.value=String(level);void load();el('title').focus({preventScroll:true});},
  hide(){visible=false;version++;panel.hidden=true;},
  dispose(){disposed=true;visible=false;version++;completed.clear();attempt=null;},
 };
}
