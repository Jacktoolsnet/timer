import {circuitStandings,CIRCUIT_LAPS,type CircuitRun} from './circuit-run.ts';
import {raceTime,circuitCopy} from './circuit-copy.ts';
import type {Language} from './i18n.ts';
export function circuitResultRows(run:CircuitRun){
 const standings=circuitStandings(run),leader=standings[0]?.finishTime??null;
 const bests=standings.flatMap(car=>car.lapTimes.filter(time=>Number.isFinite(time)&&time>0));
 const fastest=bests.length?Math.min(...bests):null;
 return standings.map((car,index)=>{
  const laps=car.lapTimes.filter(time=>Number.isFinite(time)&&time>0),best=laps.length?Math.min(...laps):null;
  return {rank:index+1,id:car.id,isPlayer:car.id===0,finished:car.finishTime!==null,time:car.finishTime,
   gap:car.finishTime!==null&&leader!==null?Math.max(0,car.finishTime-leader):null,
   best,fastest:best!==null&&best===fastest,lap:Math.min(CIRCUIT_LAPS,car.completed+1)};
 });
}
/** Shared production/preview renderer. All race-derived text uses textContent. */
export function renderCircuitClassification(body:HTMLElement,run:CircuitRun,t:typeof circuitCopy.en,lang:Language){
 const fragment=document.createDocumentFragment(),format=new Intl.NumberFormat(lang,{minimumFractionDigits:3,maximumFractionDigits:3});
 for(const row of circuitResultRows(run)){
  const tr=document.createElement('tr');tr.dataset.player=String(row.isPlayer);tr.dataset.finished=String(row.finished);if(row.finished&&row.rank<=3)tr.dataset.podium=String(row.rank);
  const position=document.createElement('th');position.scope='row';const badge=document.createElement('span');badge.className='classification-position';badge.textContent=String(row.rank);position.append(badge);
  const driver=document.createElement('td'),name=document.createElement('strong'),detail=document.createElement('small');driver.className='classification-driver';name.textContent=row.isPlayer?t.you:t.rival+' '+row.id;
  detail.textContent=row.best!==null?t.bestLap+' · '+raceTime(row.best):t.lap+' '+row.lap+' / '+CIRCUIT_LAPS;
  if(row.fastest){detail.className='classification-fastest';detail.title=t.bestLap;}
  driver.append(name,detail);
  const time=document.createElement('td');time.className='classification-time';time.textContent=row.finished?raceTime(row.time):t.pending;
  const gap=document.createElement('td');gap.className='classification-gap';
  if(row.finished&&row.rank===1){const winner=document.createElement('span');winner.className='classification-winner';winner.textContent=t.winner;gap.append(winner);}
  else gap.textContent=row.gap!==null?'+'+format.format(row.gap)+' s':'—';
  tr.append(position,driver,time,gap);fragment.append(tr);
 }
 body.replaceChildren(fragment);
}
