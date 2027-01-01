import {gameRecentCopy} from '../lib/game-recent-copy';
import {dokuBoardCopy} from '../lib/doku-board-copy';
import {formatDokuTime} from '../lib/doku-leaderboard';
import {dokuDailyCopy} from '../lib/doku-daily-copy';
import {jackdokuCopy} from '../lib/jackdoku-copy';
import {circuitCopy,raceTime} from '../lib/circuit-copy';
import {invadersBoardCopy} from '../lib/invaders-board-copy';
import {classicCopy} from '../lib/classic-invaders-copy';
import {robbyCopy} from '../lib/robby-copy';
import {copy} from '../lib/copy';
import type {RecentGame,RecentRun} from '../lib/game-recent';
import type {Language} from '../lib/i18n';

export function recentRows(entries:RecentRun[],game:RecentGame,lang:Language,levelName:(level:number)=>string){
 const inv=invadersBoardCopy(lang),c=gameRecentCopy(lang),b=dokuBoardCopy(lang),t=copy(lang),d=dokuDailyCopy(lang),number=new Intl.NumberFormat(lang),relative=new Intl.RelativeTimeFormat(lang,{numeric:'auto'}),date=new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Berlin'});
 return entries.map(run=>{
  const row=document.createElement('li'),rank=document.createElement('span'),info=document.createElement('div'),board=document.createElement('b'),metrics=document.createElement('span'),time=document.createElement('time');
  row.className='catalog-recent-row';rank.className='catalog-recent-rank';info.className='catalog-recent-info';
  rank.textContent=(run.rank<=3?['🥇','🥈','🥉'][run.rank-1]+' ':'')+'#'+number.format(run.rank);rank.setAttribute('aria-label',c.rank+' '+number.format(run.rank));rank.title=run.board.mode==='daily'?c.dailyRank:c.overall;
  if(game==='doku'){
   const day=run.board.day?new Intl.DateTimeFormat(lang,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(run.board.day+'T12:00:00Z')):'';
   board.textContent=[run.board.mode==='daily'?d.daily:d.free,jackdokuCopy[lang][run.board.track as 'easy'|'medium'|'hard'],day].filter(Boolean).join(' · ');
   metrics.textContent=formatDokuTime(run.elapsedMs,lang)+' · '+number.format(run.checks!)+' '+b.checks+' · '+number.format(run.hints!)+' '+b.hints;
  }else if(game==='racer'){
   board.textContent=run.board.mode==='endless'?circuitCopy[lang].endless:circuitCopy[lang].circuit+' · '+(run.board.track==='neon-ring'?circuitCopy[lang].track:'JackTools Speedway');
   metrics.textContent=run.board.mode==='circuit'?raceTime(run.elapsedMs/1000):number.format(run.points!)+' '+t.points+' · '+number.format(run.distanceMm!/1000000)+' km · '+number.format(run.checkpoints!)+' CP';
  }else if(game==='robby'){
   board.textContent=robbyCopy[lang].levelLabel+' '+levelName(Number(run.board.track.slice(6))-1);
   metrics.textContent=number.format(run.points!)+' '+t.points+' · '+number.format(run.steps!)+' '+robbyCopy[lang].moves+' · '+formatDokuTime(run.elapsedMs,lang);
  }else{
   board.textContent=classicCopy[lang].mode;metrics.textContent=number.format(run.points!)+' '+t.points+' · '+inv.wave+' '+number.format(run.wave!)+' · '+number.format(run.kills!)+' '+inv.kills;
  }
  const seconds=Math.max(0,Math.floor((Date.now()-Date.parse(run.publishedAt))/1000)),unit=seconds<60?'second':seconds<3600?'minute':seconds<86400?'hour':'day',divisor=unit==='second'?1:unit==='minute'?60:unit==='hour'?3600:86400;
  time.dateTime=run.publishedAt;time.textContent=relative.format(-Math.floor(seconds/divisor),unit);time.title=date.format(new Date(run.publishedAt))+' · Europe/Berlin';
  info.append(board,metrics,time);row.append(rank,info);return row;
 });
}
