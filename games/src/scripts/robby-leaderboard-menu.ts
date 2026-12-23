import {robbyRememberPublication,type RobbyPublication} from '../lib/robby-publication';
import {createStableResults} from '../lib/stable-results';
import {createRobbyLeaderboardApi,LeaderboardError,type RobbyResult,type RobbyEntry,type LeaderboardPeriod} from '../lib/robby-leaderboard';
import type {robbyBoardCopy} from '../lib/robby-board-copy';
type Labels=ReturnType<typeof robbyBoardCopy>;
type Attempt={level:number;ticket:Promise<string|null>;result:RobbyResult|null;runId?:string;rejected?:boolean;busy:boolean};
/** Completed snapshots survive automatic level transitions, publish only on explicit approval or a session preference. */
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
 async function save(current:Attempt){
  if(current.runId)return;
  if(!allowed()||!current.result||current.busy||current.rejected||disposed)throw Error('unavailable');
  current.busy=true;
  try{
   const ticket=await current.ticket;if(!ticket||!allowed()||disposed)throw Error('unavailable');
   current.runId=await api.submit(ticket,current.result);badge();
  }catch(error){current.rejected=error instanceof LeaderboardError&&/^robby_(ticket|result|board)/.test(error.code);throw error;}
  finally{current.busy=false;}
 }
 const dialog=shell.querySelector<HTMLDialogElement>('#robby-publish-dialog')!;
 const prompt=<T extends HTMLElement=HTMLElement>(id:string)=>shell.querySelector<T>('#robby-publish-'+id)!;
 const yes=prompt<HTMLButtonElement>('yes'),skip=prompt<HTMLButtonElement>('skip'),remember=prompt<HTMLInputElement>('remember');
 const preferences=[...shell.querySelectorAll<HTMLSelectElement>('[data-robby-publication]')];
 let preference:RobbyPublication='ask',offerAttempt:Attempt|null=null,offerDone:(()=>void)|null=null,offerVersion=0;
 function setPreference(value:RobbyPublication){preference=value;preferences.forEach(select=>select.value=value);}
 preferences.forEach(select=>select.addEventListener('change',()=>{
  if(['ask','always','never'].includes(select.value))setPreference(select.value as RobbyPublication);
 }));
 function closeOffer(){
  offerVersion++;offerAttempt=null;const done=offerDone;offerDone=null;
  if(dialog.open)dialog.close();done?.();
 }
 function decide(publish:boolean,store=true){
  const current=offerAttempt;if(!current||current.busy)return;
  if(!publish){if(store)setPreference(robbyRememberPublication(preference,false,remember.checked));closeOffer();return;}
  yes.disabled=true;skip.disabled=true;remember.disabled=true;prompt('status').textContent=t.leaderboardSubmitting;
  void save(current).then(()=>{
   if(offerAttempt!==current)return;
   setPreference(robbyRememberPublication(preference,true,remember.checked));closeOffer();
  }).catch(()=>{
   if(offerAttempt!==current)return;
   prompt('status').textContent=current.rejected?t.leaderboardRejected:t.leaderboardSubmitError;
   yes.disabled=!!current.rejected;skip.disabled=false;remember.disabled=false;
  });
 }
 yes.addEventListener('click',()=>decide(true));skip.addEventListener('click',()=>decide(false));
 dialog.addEventListener('cancel',event=>{event.preventDefault();decide(false,false);});
 dialog.addEventListener('close',()=>{if(offerDone)closeOffer();});
 function offer(selectedLevel:number,title:string):Promise<void>{
  const current=completed.get(selectedLevel);if(!current?.result||current.runId||disposed)return Promise.resolve();
  if(preference==='never')return Promise.resolve();
  if(preference==='always'){
   void save(current).catch(()=>{
    if(disposed)return;if(preference==='always')setPreference('ask');
    const status=shell.querySelector<HTMLElement>('#robby-auto-publish-status')!;status.hidden=false;status.textContent=t.autoFailed;
   });return Promise.resolve();
  }
  closeOffer();offerAttempt=current;const request=++offerVersion;
  prompt('level').textContent=title;prompt('metrics').textContent=metrics(current.result);
  prompt('rank').textContent=t.leaderboardLoading;prompt('status').textContent='';
  remember.checked=false;remember.disabled=false;yes.disabled=true;skip.disabled=false;
  const promise=new Promise<void>(resolve=>{offerDone=resolve;});dialog.showModal();prompt('title').focus({preventScroll:true});
  void current.ticket.then(ticket=>{
   if(request!==offerVersion||!dialog.open)return;
   yes.disabled=!ticket||!!current.rejected;
   if(!ticket)prompt('status').textContent=t.leaderboardUnavailable;
  });
  void api.preview(selectedLevel,period,current.result).then(preview=>{
   if(request===offerVersion&&dialog.open)prompt('rank').textContent=t.leaderboardRank+' #'+number.format(preview.rank);
  }).catch(()=>{if(request===offerVersion&&dialog.open)prompt('rank').textContent=t.leaderboardError;});
  return promise;
 }
 publish.addEventListener('click',async()=>{
  const current=completed.get(level);if(!allowed()||!current?.result||current.runId||current.rejected||current.busy||disposed)return;
  publish.disabled=true;el('publish-status').textContent=t.leaderboardSubmitting;
  const request=version;let saved=false;
  try{
   await save(current);saved=true;
  }catch(error){
   current.rejected=error instanceof LeaderboardError&&/^robby_(ticket|result|board)/.test(error.code);
   if(visible&&completed.get(level)===current&&request===version){el('publish-status').textContent=current.rejected?t.leaderboardRejected:t.leaderboardSubmitError;publish.disabled=!!current.rejected;}
  }
  finally{current.busy=false;if(visible&&completed.get(level)===current&&(saved||request!==version))void load();}
 });
 return {
  offer,cancelOffer:closeOffer,
  reset(){attempt=null;},
  start(level:number){if(!attempt&&!disposed)attempt={level,ticket:api.start(level),result:null,busy:false};},
  finish(result:RobbyResult){if(!attempt||attempt.result||disposed)return;attempt.result={...result};completed.set(attempt.level,attempt);badge();},
  show(selectedLevel:number){visible=true;panel.hidden=false;level=completed.has(selectedLevel)?selectedLevel:([...completed.values()].filter(a=>!a.runId).at(-1)?.level??selectedLevel);levelSelect.value=String(level);void load();el('title').focus({preventScroll:true});},
  hide(){visible=false;version++;panel.hidden=true;},
  dispose(){disposed=true;closeOffer();visible=false;version++;completed.clear();attempt=null;},
 };
}
