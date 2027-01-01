import {createStableResults} from '../lib/stable-results';
import {createGameToast} from '../lib/game-toast';
import {createInvadersLeaderboardApi,LeaderboardError,type LeaderboardPeriod,type InvadersResult,type InvadersEntry,type InvadersRank} from '../lib/invaders-leaderboard';
import type {invadersBoardCopy} from '../lib/invaders-board-copy';
type Labels=ReturnType<typeof invadersBoardCopy>;
/** UI and submission lifecycle stay separate from rendering and the local records store. */
export function createInvadersLeaderboardMenu(shell:HTMLElement,t:Labels){
 const toast=createGameToast(shell);
 const api=createInvadersLeaderboardApi(shell.dataset.apiBase||'');
 const el=<T extends HTMLElement>(selector:string)=>shell.querySelector<T>(selector)!;
 const details=el<HTMLDetailsElement>('#invaders-leaderboard'),rows=el('#invaders-board-rows'),listStatus=el('#invaders-board-status');
 const scroll=el('.race-board-scroll'),own=el('#invaders-board-own'),section=el('#invaders-submit-section');
 const submit=el<HTMLButtonElement>('#invaders-submit-run'),submitStatus=el('#invaders-submit-status');
 const dialog=el<HTMLDialogElement>('#invaders-rank-dialog'),publish=el<HTMLButtonElement>('#invaders-rank-publish'),cancel=el<HTMLButtonElement>('#invaders-rank-cancel');
 const previewRows=el('#invaders-preview-rows'),previewStatus=el('#invaders-preview-status'),previewTable=el('#invaders-preview-table'),previewRank=el('#invaders-preview-rank'),publishStatus=el('#invaders-rank-submit-status');
 const empty=el('[data-leaderboard-empty]');
 const boardTransition=createStableResults(el('#invaders-board-results'),scroll,[empty]);
 const previewTransition=createStableResults(el('#invaders-preview-results'),previewTable);
 const previewPeriods=[...shell.querySelectorAll<HTMLButtonElement>('[data-preview-period]')];
 let previewVersion=0;
 const periods=[...shell.querySelectorAll<HTMLButtonElement>('[data-board-period]')];
 const number=new Intl.NumberFormat(document.documentElement.lang);
 const label=(text:string)=>{submit.querySelector('[data-label]')!.textContent=text;};
 type Session={ticket:Promise<string|null>;result:InvadersResult|null;submitted:boolean;busy:boolean};
 let session:Session|null=null,period:LeaderboardPeriod='today',ownRunId:string|undefined,requestVersion=0;
 function row(run:InvadersEntry|InvadersRank){
  const tr=document.createElement('tr');tr.dataset.own=String(run.isOwn);
  const rank=document.createElement('td');rank.textContent=run.rank<=3?['🥇','🥈','🥉'][run.rank-1]+' '+run.rank:String(run.rank);
  if(run.isOwn){const name=document.createElement('small');name.textContent=t.leaderboardOwn;rank.append(name);}
  tr.append(rank);
  for(const value of [number.format(run.points),number.format(run.wave),number.format(run.kills)]){const td=document.createElement('td');td.textContent=value;tr.append(td);}
  return tr;
 }
 async function load(){
  const version=++requestVersion;const loading=boardTransition.begin();listStatus.textContent=t.leaderboardLoading;
  details.setAttribute('aria-busy','true');
  try{
   const data=await api.list(period,ownRunId);await loading;if(version!==requestVersion)return;
   rows.replaceChildren(...data.entries.map(run=>row(run)));scroll.hidden=!data.entries.length;own.hidden=true;
   listStatus.textContent='';empty.hidden=!!data.entries.length;
   if(data.ownRun){
    const run=data.ownRun;own.textContent=t.leaderboardOwn+' · #'+number.format(run.rank)+' · '+number.format(run.points)+' '+t.score+' · '+t.wave+' '+number.format(run.wave)+' · '+number.format(run.kills)+' '+t.kills;own.hidden=false;
   }
  }catch{await loading;if(version===requestVersion){rows.replaceChildren();scroll.hidden=true;own.hidden=true;empty.hidden=true;listStatus.textContent=t.leaderboardError;}}
  finally{if(version===requestVersion){details.removeAttribute('aria-busy');boardTransition.finish();}}
 }
 let wasOpen=details.open;
 details.addEventListener('toggle',()=>{if(details.open&&!wasOpen)void load();wasOpen=details.open;});
 if(details.open)void load();
 for(const button of periods)button.addEventListener('click',()=>{
  if(button.dataset.boardPeriod===period)return;
  period=button.dataset.boardPeriod as LeaderboardPeriod;
  for(const b of periods)b.setAttribute('aria-pressed',String(b===button));void load();
 });
 function syncPeriods(){
  for(const b of periods)b.setAttribute('aria-pressed',String(b.dataset.boardPeriod===period));
  for(const b of previewPeriods)b.setAttribute('aria-pressed',String(b.dataset.previewPeriod===period));
 }
 async function loadPreview(current:Session){
  if(!current.result)return;
  const version=++previewVersion;const loading=previewTransition.begin();previewStatus.textContent=t.rankPreviewLoading;
  try{
   const data=await api.preview(period,current.result);await loading;
   if(session!==current||version!==previewVersion||!dialog.open)return;
   previewRank.textContent='#'+number.format(data.rank);previewRows.replaceChildren(...data.entries.map(run=>row(run)));
   previewTable.hidden=false;previewStatus.textContent='';
  }catch{await loading;if(session===current&&version===previewVersion&&dialog.open){previewRows.replaceChildren();previewTable.hidden=true;previewRank.textContent='—';previewStatus.textContent=t.rankPreviewError;}}
  finally{if(session===current&&version===previewVersion&&dialog.open)previewTransition.finish();}
 }
 function openPreview(current:Session){
  if(session!==current||!current.result||current.submitted)return;
  previewRows.replaceChildren();previewTable.hidden=true;previewRank.textContent='—';
  syncPeriods();publishStatus.textContent='';publish.disabled=true;cancel.disabled=false;
  publish.querySelector('[data-label]')!.textContent=t.rankPreviewPublish;
  if(!dialog.open)dialog.showModal();
  void loadPreview(current);
  void current.ticket.then(ticket=>{if(session===current&&!current.busy){publish.disabled=!ticket;publishStatus.textContent=ticket?'':t.leaderboardUnavailable;}});
 }
 for(const button of previewPeriods)button.addEventListener('click',()=>{
  if(button.dataset.previewPeriod===period)return;
  period=button.dataset.previewPeriod as LeaderboardPeriod;syncPeriods();if(session)void loadPreview(session);
 });
 cancel.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{previewVersion++;});
 dialog.addEventListener('cancel',event=>{if(session?.busy)event.preventDefault();});
 submit.addEventListener('click',()=>{if(session)openPreview(session);});
 publish.addEventListener('click',async()=>{
  const current=session;if(!current?.result||current.busy||current.submitted)return;
  current.busy=true;submit.disabled=true;publish.disabled=true;cancel.disabled=true;publishStatus.textContent=t.leaderboardSubmitting;
  try{
   const ticket=await current.ticket;if(!ticket)throw new LeaderboardError('invaders_ticket_expired');
   const id=await api.submit(ticket,current.result);current.submitted=true;
   if(session!==current)return;
   ownRunId=id;section.hidden=true;submitStatus.textContent='';dialog.close();toast.show(t.leaderboardSubmitted);
   syncPeriods();if(details.open)await load();else details.open=true;
  }catch(error){
   if(session!==current)return;
   const code=error instanceof LeaderboardError?error.code:'',terminal=/invaders_(result|ticket|board)/.test(code);
   publishStatus.textContent=terminal?t.leaderboardRejected:t.leaderboardSubmitError;
   publish.disabled=terminal;
  }finally{
   current.busy=false;
   if(session===current){cancel.disabled=false;submit.disabled=current.submitted;}
  }
 });
 return {
  isPreviewOpen(){return dialog.open;},
  cancel(){toast.hide();session=null;previewVersion++;if(dialog.open)dialog.close();section.hidden=true;},
  dispose(){toast.dispose();session=null;requestVersion++;previewVersion++;if(dialog.open)dialog.close();},
  start(seed:number){
   toast.hide();
   if(dialog.open)dialog.close();previewVersion++;
   session={ticket:api.start(seed),result:null,submitted:false,busy:false};
   section.hidden=true;submitStatus.textContent='';submit.disabled=true;label(t.rankPreviewOpen);
  },
  finish(result:InvadersResult){
   const current=session;if(!current)return;current.result=result;section.hidden=false;submit.disabled=true;
   void current.ticket.then(ticket=>{
    if(session!==current)return;submit.disabled=false;submitStatus.textContent=ticket?'':t.leaderboardUnavailable;openPreview(current);
   });
  },
 };
}
