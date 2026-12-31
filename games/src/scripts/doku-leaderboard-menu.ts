import {createDokuLeaderboardApi,formatDokuTime,dokuFinalResult,DOKU_RULESET,LEADERBOARD_PERIODS,LeaderboardError,type DokuEntry,type LeaderboardPeriod} from '../lib/doku-leaderboard';
import {dokuBoardCopy} from '../lib/doku-board-copy';
import {jackdokuCopy} from '../lib/jackdoku-copy';
import {createStableResults} from '../lib/stable-results';
import type {Run,Difficulty} from '../lib/jackdoku-engine';
import type {Language} from '../lib/i18n';
export function createDokuLeaderboardMenu(shell:HTMLElement,lang:Language,options:{run:()=>Run;allowed:()=>boolean;save:()=>void;published:()=>void}){
 const t=dokuBoardCopy(lang),c=jackdokuCopy[lang],api=createDokuLeaderboardApi(shell.dataset.apiBase||'');
 const el=<T extends HTMLElement=HTMLElement>(id:string)=>shell.querySelector<T>('#doku-'+id)!;
 const dialog=el<HTMLDialogElement>('leaderboard'),offer=el<HTMLDialogElement>('publish');
 const stable=createStableResults(el('board-results'),el('board-table'),[el('board-empty')]);
 const number=new Intl.NumberFormat(lang),time=(ms:number)=>formatDokuTime(ms,lang);
 const metrics=(r:{elapsedMs:number;checks:number;hints:number})=>`${time(r.elapsedMs)} · ${r.checks} ${t.checks} · ${r.hints} ${t.hints}`;
 let difficulty:Difficulty='easy',period:LeaderboardPeriod='today',version=0,offerVersion=0,currentOffer:Run|null=null,busy=false;
 const starts=new WeakMap<Run,Promise<void>>();
 function rows(entries:DokuEntry[],grouped=true){
  const rows:HTMLTableRowElement[]=[];let group=-1;
  for(const entry of entries){
   if(grouped&&group!==entry.tier){group=entry.tier;const row=document.createElement('tr');row.className='doku-board-group';const th=document.createElement('th');th.colSpan=4;th.scope='row';th.textContent=t.groups[group];row.append(th);rows.push(row);}
   const row=document.createElement('tr');row.dataset.own=String(entry.isOwn);row.title=t.groups[entry.tier];
   for(const text of [(entry.rank<=3?['🥇','🥈','🥉'][entry.rank-1]+' ':'')+number.format(entry.rank),time(entry.elapsedMs),number.format(entry.checks),number.format(entry.hints)]){const cell=document.createElement('td');cell.textContent=text;row.append(cell);}rows.push(row);
  }return rows;
 }
 function sync(){
  const run=options.run(),ranking=run.ranking;
  el('board-publish').hidden=run.difficulty!==difficulty||!dokuFinalResult(run)||!ranking||!!ranking.runId;
  el('board-saved').hidden=run.difficulty!==difficulty||!ranking?.runId;
  if(ranking?.runId)el('board-saved').textContent=t.saved+' · ID: '+ranking.runId;
 }
 async function load(){
  if(!dialog.open)return;const request=++version,selected=difficulty,selectedPeriod=period;
  const current=options.run(),own=current.difficulty===selected?current.ranking?.runId:undefined;
  const loading=stable.begin();el('board-status').textContent=t.loading;el('board-own').hidden=true;sync();
  try{
   const data=await api.list(selected,selectedPeriod,own);await loading;if(request!==version||!dialog.open)return;
   el('board-rows').replaceChildren(...rows(data.entries));el('board-table').hidden=!data.entries.length;el('board-empty').hidden=!!data.entries.length;el('board-status').textContent='';
   el('board-own').hidden=!data.ownRun;if(data.ownRun)el('board-own').textContent=t.own+' · #'+data.ownRun.rank+' · '+metrics(data.ownRun);
  }catch{await loading;if(request!==version||!dialog.open)return;el('board-table').hidden=true;el('board-empty').hidden=true;el('board-status').textContent=t.error;}
  finally{if(request===version&&dialog.open)stable.finish();}
 }
 function syncFilters(){
  shell.querySelectorAll<HTMLElement>('[data-doku-board-difficulty]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.dokuBoardDifficulty===difficulty)));
  shell.querySelectorAll<HTMLElement>('[data-doku-board-period]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.dokuBoardPeriod===period)));
 }
 shell.querySelectorAll<HTMLButtonElement>('[data-doku-board-difficulty]').forEach(button=>button.addEventListener('click',()=>{difficulty=button.dataset.dokuBoardDifficulty as Difficulty;syncFilters();void load();}));
 shell.querySelectorAll<HTMLButtonElement>('[data-doku-board-period]').forEach(button=>button.addEventListener('click',()=>{period=button.dataset.dokuBoardPeriod as LeaderboardPeriod;syncFilters();void load();}));
 el('board-reload').addEventListener('click',()=>void load());el('board-close').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{if(!dialog.open)version++;});
 function closeOffer(){offerVersion++;currentOffer=null;if(offer.open)offer.close();}
 offer.addEventListener('close',()=>{if(!offer.open){offerVersion++;currentOffer=null;}});
 offer.addEventListener('cancel',event=>{event.preventDefault();if(!busy)closeOffer();});
 el('publish-skip').addEventListener('click',()=>{if(!busy)closeOffer();});
 async function showOffer(run:Run,force=false){
  if(busy||offer.open||(!force&&run.ranking?.offered)||run.ranking?.runId||!options.allowed())return;
  const request=++offerVersion,selectedPeriod=period;await starts.get(run);
  const result=dokuFinalResult(run);
  if(request!==offerVersion||options.run()!==run||!run.ranking||!result||!options.allowed())return;
  try{
   const preview=await api.preview(run.difficulty,selectedPeriod,result);
   if(request!==offerVersion||options.run()!==run||!options.allowed())return;
   // Opening an unrelated native modal must never be interrupted by a late network response.
   if(shell.querySelector('dialog[open]:not(#doku-leaderboard)'))return;
   currentOffer=run;run.ranking.offered=true;options.save();
   el('publish-difficulty').textContent=c[run.difficulty];el('publish-period').textContent=t.periods[LEADERBOARD_PERIODS.indexOf(selectedPeriod)];el('publish-metrics').textContent=metrics(result);
   el('publish-rank').textContent=t.rank+' #'+number.format(preview.rank);el('publish-rows').replaceChildren(...rows(preview.entries));el('publish-status').textContent='';
   el<HTMLButtonElement>('publish-yes').disabled=false;el<HTMLButtonElement>('publish-skip').disabled=false;
   offer.showModal();el('publish-title').focus({preventScroll:true});
  }catch{if(force&&request===offerVersion&&dialog.open)el('board-status').textContent=t.error;}
 }
 el('board-publish').addEventListener('click',()=>void showOffer(options.run(),true));
 el('publish-yes').addEventListener('click',async()=>{
  const run=currentOffer,result=run&&dokuFinalResult(run);
  if(!run?.ranking||!result||busy||run.ranking.runId||!options.allowed())return;
  busy=true;el<HTMLButtonElement>('publish-yes').disabled=true;el<HTMLButtonElement>('publish-skip').disabled=true;el('publish-status').textContent=t.saving;
  try{
   const id=await api.submit(run.ranking.ticket,result);run.ranking.runId=id;
   if(options.run()===run){options.save();options.published();}closeOffer();sync();if(dialog.open)void load();
  }catch(error){
   if(currentOffer!==run)return;
   const rejected=error instanceof LeaderboardError&&/^doku_(ticket|result|board)/.test(error.code);
   el('publish-status').textContent=rejected?t.rejected:t.failed;el<HTMLButtonElement>('publish-yes').disabled=rejected;el<HTMLButtonElement>('publish-skip').disabled=false;
  }finally{busy=false;}
 });
 // Native dialogs trap focus and Escape themselves. Game shortcuts must not see them.
 for(const modal of [dialog,offer])modal.addEventListener('keydown',event=>event.stopPropagation());
 return {
  get open(){return dialog.open||offer.open;},
  start(run:Run){
   if(starts.has(run)||run.ranking)return;
   const pending=api.start(run.difficulty,run.seed).then(ticket=>{if(ticket){run.ranking={ruleset:DOKU_RULESET,ticket};if(options.run()===run)options.save();}});
   starts.set(run,pending);
  },
  show(){difficulty=options.run().difficulty;syncFilters();dialog.showModal();void load();el('board-title').focus({preventScroll:true});},
  offer:(run:Run)=>showOffer(run),
  close(){closeOffer();if(dialog.open)dialog.close();version++;},
 };
}
