import {createRobbyLeaderboardApi} from '../lib/robby-leaderboard';
import {createStableResults} from '../lib/stable-results';
import {createInvadersLeaderboardApi} from '../lib/invaders-leaderboard';
import {createLeaderboardApi,type LeaderboardPeriod} from '../lib/racer-leaderboard';
/** Read-only catalogue. Never creates tickets, identifies a player or publishes. */
export function setupCatalogLeaderboard(root:HTMLElement){
 const isInvaders=root.dataset.game==='invaders',isRobby=root.dataset.game==='robby';
 const levelSelect=root.querySelector<HTMLSelectElement>('[data-catalog-level]');
 const base=root.dataset.apiBase||'';
 const api=isInvaders?createInvadersLeaderboardApi(base):createLeaderboardApi(base);
 const robbyApi=isRobby?createRobbyLeaderboardApi(base):null;
 const labels=JSON.parse(root.dataset.copy!);
 const status=root.querySelector<HTMLElement>('[data-catalog-status]')!;
 const retry=root.querySelector<HTMLButtonElement>('[data-catalog-retry]')!;
 const table=root.querySelector<HTMLElement>('[data-catalog-table]')!;
 const rows=root.querySelector('tbody')!;
 const empty=root.querySelector<HTMLElement>('[data-leaderboard-empty]')!;
 const transition=createStableResults(root.querySelector<HTMLElement>('[data-catalog-results]')!,table,[empty]);
 const buttons=[...root.querySelectorAll<HTMLButtonElement>('[data-catalog-period]')];
 const number=new Intl.NumberFormat(document.documentElement.lang);
 const km=new Intl.NumberFormat(document.documentElement.lang,{minimumFractionDigits:2,maximumFractionDigits:2});
 let period:LeaderboardPeriod='today',version=0;
 async function load(){
  const current=++version;root.setAttribute('aria-busy','true');
  const loading=transition.begin();retry.hidden=true;status.textContent=labels.loading;
  try{
   const result=robbyApi?await robbyApi.list(Number(levelSelect!.value),period):await api.list(period);await loading;if(current!==version)return;
   const nextRows:HTMLTableRowElement[]=[];
   for(const run of result.entries.slice(0,10)){
    const row=document.createElement('tr');
    const rank=(run.rank<=3?['🥇','🥈','🥉'][run.rank-1]+' ':'')+number.format(run.rank);
    const values='steps' in run?[rank,number.format(run.points),number.format(run.steps),km.format(run.elapsedMs/1000)+' s']:'wave' in run?[rank,number.format(run.points),number.format(run.wave),number.format(run.kills)]:[rank,number.format(run.points),km.format(run.distanceMm/1000000)+' km',number.format(run.checkpoints)];
    for(const value of values){
     const cell=document.createElement('td');cell.textContent=value;row.append(cell);
    }
    nextRows.push(row);
   }
   rows.replaceChildren(...nextRows);
   table.hidden=!rows.children.length;status.textContent='';empty.hidden=!!rows.children.length;
  }catch{await loading;if(current===version){rows.replaceChildren();table.hidden=true;empty.hidden=true;status.textContent=labels.error;retry.hidden=false;}}
  finally{if(current===version){root.removeAttribute('aria-busy');transition.finish();}}
 }
 for(const button of buttons)button.addEventListener('click',()=>{
  if(button.dataset.catalogPeriod===period)return;
  period=button.dataset.catalogPeriod as LeaderboardPeriod;
  for(const other of buttons)other.setAttribute('aria-pressed',String(other===button));void load();
 });
 levelSelect?.addEventListener('change',()=>void load());
 retry.addEventListener('click',()=>void load());void load();
}
