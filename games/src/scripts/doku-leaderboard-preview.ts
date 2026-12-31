import {dokuBoardCopy} from '../lib/doku-board-copy';
import {formatDokuTime,type createDokuLeaderboardApi} from '../lib/doku-leaderboard';
import type {Difficulty} from '../lib/jackdoku-engine';
import type {Language} from '../lib/i18n';
import {createStableResults} from '../lib/stable-results';

/** Read-only Top 10: all-time free play or the current server day. */
export function createDokuLeaderboardPreview(shell:HTMLElement,lang:Language,api:ReturnType<typeof createDokuLeaderboardApi>,visible:()=>boolean,mode:'daily'|'random'='daily'){
 const el=(id:string)=>shell.querySelector<HTMLElement>('#doku-'+(mode==='daily'?'daily':'free')+'-'+id)!;
 const table=el('table'),empty=el('empty'),status=el('board-status'),stable=createStableResults(el('results'),table,[empty]);
 const t=dokuBoardCopy(lang),number=new Intl.NumberFormat(lang);
 let version=0,key='',loadedAt=0,pending=false,waiting=false,minimum=Promise.resolve();
 function hide(){version++;key='';pending=waiting=false;stable.finish();}
 return {
  hide,
  invalidate(){key='';loadedAt=0;},
  waiting(loading:boolean){
   if(waiting&&loading)return;
   const request=++version;key='';loadedAt=0;pending=false;waiting=loading;status.textContent='';
   if(loading)minimum=stable.begin();else{table.hidden=empty.hidden=true;void minimum.then(()=>{if(request===version)stable.finish();});}
  },
  async show(task:{difficulty:Difficulty;day?:string},ownRun?:string){
   if(!visible())return;
   const nextKey=(task.day??'random')+'/'+task.difficulty+'/'+(ownRun??'');
   if(key===nextKey&&(pending||Date.now()-loadedAt<30000))return;
   const request=++version;key=nextKey;loadedAt=0;pending=true;status.textContent='';
   if(!waiting)minimum=stable.begin();waiting=false;
   const presentation=minimum;
   if(task.day)el('card').dataset.day=task.day;el('card').dataset.difficulty=task.difficulty;
   try{
    const data=await api.list(task.difficulty,'all',ownRun,task.day);await presentation;
    if(request!==version||!visible()){if(request===version)key='';return;}
    const rows=data.entries.slice(0,10).map(entry=>{
     const row=document.createElement('tr');row.dataset.own=String(entry.isOwn);row.title=t.groups[entry.tier];
     const rank=(entry.rank<=3?['🥇','🥈','🥉'][entry.rank-1]+' ':'')+number.format(entry.rank);
     for(const text of [rank,formatDokuTime(entry.elapsedMs,lang),number.format(entry.checks),number.format(entry.hints)]){const cell=document.createElement('td');cell.textContent=text;row.append(cell);}return row;
    });
    el('rows').replaceChildren(...rows);table.hidden=!rows.length;empty.hidden=!!rows.length;loadedAt=Date.now();
   }catch{
    await presentation;if(request!==version||!visible())return;
    table.hidden=empty.hidden=true;status.textContent=t.error;loadedAt=Date.now();
   }finally{if(request===version){pending=false;stable.finish();}}
  },
 };
}
