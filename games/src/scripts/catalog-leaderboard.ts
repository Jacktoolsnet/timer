import {createDokuLeaderboardApi,formatDokuTime} from '../lib/doku-leaderboard';
import {readRecentRuns,type RecentGame} from '../lib/game-recent';
import {recentRows} from './catalog-recent';
import type {Language} from '../lib/i18n';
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
 const recent=root.querySelector<HTMLElement>('[data-catalog-recent-list]')!;
 const transition=createStableResults(root.querySelector<HTMLElement>('[data-catalog-results]')!,table,[empty,recent]);
 let view:'recent'|'leaderboard'='recent';
 const buttons=[...root.querySelectorAll<HTMLButtonElement>('[data-catalog-period]')];
 const number=new Intl.NumberFormat(document.documentElement.lang);
 const km=new Intl.NumberFormat(document.documentElement.lang,{minimumFractionDigits:2,maximumFractionDigits:2});
 let period:LeaderboardPeriod='today',difficulty:Difficulty='easy',dokuMode:'daily'|'random'='daily',version=0;
 function syncDokuMode(){
  if(!isDoku)return;
  const daily=dokuMode==='daily';root.dataset.catalogMode=dokuMode;delete root.dataset.catalogDay;
  root.querySelector<HTMLElement>('[data-catalog-periods]')!.hidden=daily;
  root.querySelector<HTMLElement>('[data-catalog-doku-difficulties]')!.hidden=daily;
  if(view==='leaderboard')root.querySelector<HTMLElement>('.eyebrow')!.textContent=daily?labels.dailyTitle:labels.freeTitle;
  for(const button of modeButtons)button.setAttribute('aria-pressed',String(button.dataset.catalogDokuMode===dokuMode));
  empty.querySelector<HTMLAnchorElement>('a')!.href='/'+document.documentElement.lang+'/jackdoku/'+(daily?'?mode=daily':'');
 }
 async function load(){
  const current=++version;root.setAttribute('aria-busy','true');
  const loading=transition.begin();status.textContent=labels.loading;
  // Keep the reserved height, but remove the other view before the next paint.
  // A fast period change must never animate the previous activity list again.
  if(view==='recent')table.hidden=true;else recent.hidden=true;
  try{
   if(view==='recent'){
    const data=await readRecentRuns(base,root.dataset.game as RecentGame);await loading;if(current!==version)return;
    recent.replaceChildren(...recentRows(data,root.dataset.game as RecentGame,document.documentElement.lang as Language,n=>levelSelect?.options[n]?.textContent?.trim()??String(n+1)));
    table.hidden=true;recent.hidden=!data.length;empty.hidden=!!data.length;status.textContent='';return;
   }
   const selectedMode=dokuMode,selectedDifficulty=difficulty,selectedPeriod=period;
   const task=dokuApi&&selectedMode==='daily'?await dokuApi.daily():null;
   if(current!==version)return;
   if(task)root.dataset.catalogDay=task.day;
   const result=dokuApi?await dokuApi.list(task?.difficulty??selectedDifficulty,task?'all':selectedPeriod,undefined,task?.day):robbyApi?await robbyApi.list(Number(levelSelect!.value),selectedPeriod):await api.list(selectedPeriod);await loading;if(current!==version)return;
   const nextRows:HTMLTableRowElement[]=[];
   for(const run of result.entries.slice(0,10)){
    const row=document.createElement('tr');
    const rank=(run.rank<=3?['🥇','🥈','🥉'][run.rank-1]+' ':'')+number.format(run.rank);
    const values='tier' in run?[rank,formatDokuTime(run.elapsedMs,document.documentElement.lang),number.format(run.checks),number.format(run.hints)]:'steps' in run?[rank,number.format(run.points),number.format(run.steps),km.format(run.elapsedMs/1000)+' s']:'wave' in run?[rank,number.format(run.points),number.format(run.wave),number.format(run.kills)]:[rank,number.format(run.points),km.format(run.distanceMm/1000000)+' km',number.format(run.checkpoints)];
    for(const value of values){
     const cell=document.createElement('td');cell.textContent=value;row.append(cell);
    }
    nextRows.push(row);
   }
   rows.replaceChildren(...nextRows);
   recent.hidden=true;table.hidden=!rows.children.length;status.textContent='';empty.hidden=!!rows.children.length;
  }catch{await loading;if(current===version){rows.replaceChildren();recent.hidden=table.hidden=empty.hidden=true;status.textContent=labels.error;}}
  finally{if(current===version){root.removeAttribute('aria-busy');transition.finish();}}
 }
 for(const button of buttons)button.addEventListener('click',()=>{
  if(view!=='leaderboard')return;
  if(isDoku&&dokuMode==='daily')return;
  if(button.dataset.catalogPeriod===period)return;
  period=button.dataset.catalogPeriod as LeaderboardPeriod;
  for(const other of buttons)other.setAttribute('aria-pressed',String(other===button));void load();
 });
 for(const button of difficultyButtons)button.addEventListener('click',()=>{
  if(view!=='leaderboard')return;
  if(dokuMode==='daily')return;
  if(button.dataset.catalogDifficulty===difficulty)return;
  difficulty=button.dataset.catalogDifficulty as Difficulty;
  for(const other of difficultyButtons)other.setAttribute('aria-pressed',String(other===button));void load();
 });
 for(const button of modeButtons)button.addEventListener('click',()=>{
  if(view!=='leaderboard')return;
  const next=button.dataset.catalogDokuMode as 'daily'|'random';if(next===dokuMode)return;
  dokuMode=next;syncDokuMode();void load();
 });
 levelSelect?.addEventListener('change',()=>{if(view==='leaderboard')void load();});
 root.querySelectorAll<HTMLButtonElement>('[data-catalog-view]').forEach(button=>button.addEventListener('click',()=>{
  const next=button.dataset.catalogView as typeof view;if(next===view)return;view=next;root.dataset.catalogView=view;
  root.querySelectorAll<HTMLButtonElement>('[data-catalog-view]').forEach(other=>other.setAttribute('aria-pressed',String(other===button)));
  root.querySelector<HTMLElement>('[data-catalog-ranking-controls]')!.hidden=view==='recent';
  root.querySelector<HTMLElement>('h4')!.textContent=view==='recent'?labels.recentTitle:labels.rankingTitle;
  root.querySelector<HTMLElement>('.eyebrow')!.textContent=view==='recent'?labels.recentEyebrow:labels.rankingEyebrow;
  if(isDoku){if(view==='leaderboard')syncDokuMode();else empty.querySelector<HTMLAnchorElement>('a')!.href='/'+document.documentElement.lang+'/jackdoku/';}
  void load();
 }));
 syncDokuMode();
 if(isDoku)empty.querySelector<HTMLAnchorElement>('a')!.href='/'+document.documentElement.lang+'/jackdoku/';
 void load();
}
