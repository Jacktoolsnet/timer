import {createDokuLeaderboardApi,formatDokuTime} from '../lib/doku-leaderboard';
import type {Difficulty} from '../lib/jackdoku-engine';
import {createRobbyLeaderboardApi} from '../lib/robby-leaderboard';
import {createStableResults} from '../lib/stable-results';
import {createInvadersLeaderboardApi} from '../lib/invaders-leaderboard';
import {createLeaderboardApi,type LeaderboardPeriod} from '../lib/racer-leaderboard';
/** Read-only catalogue. Never creates tickets, identifies a player or publishes. */
export function setupCatalogLeaderboard(root:HTMLElement){
 const isDoku=root.dataset.game==='doku';
 const difficultyButtons=[...root.querySelectorAll<HTMLButtonElement>('[data-catalog-difficulty]')];
 const modeButtons=[...root.querySelectorAll<HTMLButtonElement>('[data-catalog-doku-mode]')];
 const isInvaders=root.dataset.game==='invaders',isRobby=root.dataset.game==='robby';
 const levelSelect=root.querySelector<HTMLSelectElement>('[data-catalog-level]');
 const base=root.dataset.apiBase||'';
 const api=isInvaders?createInvadersLeaderboardApi(base):createLeaderboardApi(base);
 const dokuApi=isDoku?createDokuLeaderboardApi(base):null;
 const robbyApi=isRobby?createRobbyLeaderboardApi(base):null;
 const labels=JSON.parse(root.dataset.copy!);
 const status=root.querySelector<HTMLElement>('[data-catalog-status]')!;
 const table=root.querySelector<HTMLElement>('[data-catalog-table]')!;
 const rows=root.querySelector('tbody')!;
 const empty=root.querySelector<HTMLElement>('[data-leaderboard-empty]')!;
 const transition=createStableResults(root.querySelector<HTMLElement>('[data-catalog-results]')!,table,[empty]);
 const buttons=[...root.querySelectorAll<HTMLButtonElement>('[data-catalog-period]')];
 const number=new Intl.NumberFormat(document.documentElement.lang);
 const km=new Intl.NumberFormat(document.documentElement.lang,{minimumFractionDigits:2,maximumFractionDigits:2});
 let period:LeaderboardPeriod='today',difficulty:Difficulty='easy',dokuMode:'daily'|'random'='daily',version=0;
 function syncDokuMode(){
  if(!isDoku)return;
  const daily=dokuMode==='daily';root.dataset.catalogMode=dokuMode;delete root.dataset.catalogDay;
  root.querySelector<HTMLElement>('[data-catalog-periods]')!.hidden=daily;
  root.querySelector<HTMLElement>('[data-catalog-doku-difficulties]')!.hidden=daily;
  root.querySelector<HTMLElement>('.eyebrow')!.textContent=daily?labels.dailyTitle:labels.freeTitle;
  for(const button of modeButtons)button.setAttribute('aria-pressed',String(button.dataset.catalogDokuMode===dokuMode));
  empty.querySelector<HTMLAnchorElement>('a')!.href='/'+document.documentElement.lang+'/jackdoku/'+(daily?'?mode=daily':'');
 }
 async function load(){
  const current=++version;root.setAttribute('aria-busy','true');
  const loading=transition.begin();status.textContent=labels.loading;
  try{
   const selectedMode=dokuMode,selectedDifficulty=difficulty,selectedPeriod=period;
   const task=dokuApi&&selectedMode==='daily'?await dokuApi.daily():null;
   if(current!==version)return;
   if(task)root.dataset.catalogDay=task.day;
   const result=dokuApi?await dokuApi.list(task?.difficulty??selectedDifficulty,task?'all':selectedPeriod,undefined,task?.day):robbyApi?await robbyApi.list(Number(levelSelect!.value),selectedPeriod):await api.list(selectedPeriod);await loading;if(current!==version)return;
   const nextRows:HTMLTableRowElement[]=[];
   let group=-1;
   for(const run of result.entries.slice(0,10)){
    if('tier' in run&&group!==run.tier){group=run.tier;const heading=document.createElement('tr');heading.className='catalog-doku-group';const th=document.createElement('th');th.scope='row';th.colSpan=4;th.textContent=labels.groups[group];heading.append(th);nextRows.push(heading);}
    const row=document.createElement('tr');
    const rank=(run.rank<=3?['🥇','🥈','🥉'][run.rank-1]+' ':'')+number.format(run.rank);
    const values='tier' in run?[rank,formatDokuTime(run.elapsedMs,document.documentElement.lang),number.format(run.checks),number.format(run.hints)]:'steps' in run?[rank,number.format(run.points),number.format(run.steps),km.format(run.elapsedMs/1000)+' s']:'wave' in run?[rank,number.format(run.points),number.format(run.wave),number.format(run.kills)]:[rank,number.format(run.points),km.format(run.distanceMm/1000000)+' km',number.format(run.checkpoints)];
    for(const value of values){
     const cell=document.createElement('td');cell.textContent=value;row.append(cell);
    }
    nextRows.push(row);
   }
   rows.replaceChildren(...nextRows);
   table.hidden=!rows.children.length;status.textContent='';empty.hidden=!!rows.children.length;
  }catch{await loading;if(current===version){rows.replaceChildren();table.hidden=true;empty.hidden=true;status.textContent=labels.error;}}
  finally{if(current===version){root.removeAttribute('aria-busy');transition.finish();}}
 }
 for(const button of buttons)button.addEventListener('click',()=>{
  if(isDoku&&dokuMode==='daily')return;
  if(button.dataset.catalogPeriod===period)return;
  period=button.dataset.catalogPeriod as LeaderboardPeriod;
  for(const other of buttons)other.setAttribute('aria-pressed',String(other===button));void load();
 });
 for(const button of difficultyButtons)button.addEventListener('click',()=>{
  if(dokuMode==='daily')return;
  if(button.dataset.catalogDifficulty===difficulty)return;
  difficulty=button.dataset.catalogDifficulty as Difficulty;
  for(const other of difficultyButtons)other.setAttribute('aria-pressed',String(other===button));void load();
 });
 for(const button of modeButtons)button.addEventListener('click',()=>{
  const next=button.dataset.catalogDokuMode as 'daily'|'random';if(next===dokuMode)return;
  dokuMode=next;syncDokuMode();void load();
 });
 levelSelect?.addEventListener('change',()=>void load());
 syncDokuMode();
 void load();
}
