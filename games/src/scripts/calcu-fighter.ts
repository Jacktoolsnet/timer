import {fighterCopy} from '../lib/calcu-fighter-copy';
import {fighterQuestions,fighterScore,fighterRandom,FIGHTER_LEVELS,FIGHTER_LIMITS,type FighterLevel,type FighterAnswer} from '../lib/calcu-fighter-engine';
import {fighterApi,fighterRows,fighterTime,type FighterPeriod} from '../lib/calcu-fighter-api';
import {FighterRenderer,type FighterScene} from '../lib/calcu-fighter-renderer';
import {fighterMoveOrder,fighterCombatEvents,fighterMove,fighterFinishEvents,fighterFinishStage,FIGHTER_FINISH_MS} from '../lib/calcu-fighter-motion';
import {FighterAudio} from '../lib/calcu-fighter-audio';
import {createGameInformation} from '../lib/game-information';
import {connectGameExit,gameExitOpen} from '../lib/game-viewport';
import {connectGameAudioSettings} from '../lib/game-audio-settings';
import {createGameToast} from '../lib/game-toast';
import type {Language} from '../lib/i18n';
const shell=document.querySelector<HTMLElement>('#fighter-shell');
if(shell){
 const lang=document.documentElement.lang as Language,c=fighterCopy[lang]??fighterCopy.en;
 const el=<T extends HTMLElement=HTMLElement>(name:string)=>document.getElementById('fighter-'+name) as T;
 const toast=createGameToast(shell),api=fighterApi(shell.dataset.apiBase),settingsKey='jacktools.calcu-fighter.settings.v1',bestKey='jacktools.calcu-fighter.best.v1';
 const read=(key:string)=>{try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}};
 const write=(key:string,value:unknown)=>{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
 const stored=read(settingsKey),bestRaw=read(bestKey),bests=bestRaw&&typeof bestRaw==='object'&&!Array.isArray(bestRaw)?bestRaw:{};
 let level:FighterLevel=FIGHTER_LEVELS.includes(stored?.level)?stored.level:'easy',practice=stored?.practice===true;
 const audio=new FighterAudio({sound:stored?.sound!==false,music:stored?.music!==false}),renderer=new FighterRenderer(el<HTMLCanvasElement>('canvas'));
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),answers=Array.from(shell.querySelectorAll<HTMLButtonElement>('[data-fighter-answer]'));
 const overlay=el('overlay'),roundIntro=el('round-intro'),countdown=el('countdown'),board=el<HTMLDialogElement>('leaderboard'),publish=el<HTMLDialogElement>('publish');
 type Phase='menu'|'paused'|'countdown'|'question'|'combat'|'finish'|'result';
 type Run={seed:number;level:FighterLevel;practice:boolean;questions:ReturnType<typeof fighterQuestions>;moves:number[];answers:FighterAnswer[];ticket?:string;published?:string};
 let pausedMs=0,resumeMs=0,roundIntroMs=0,motionMs=0,combatCue=0,finishCue=0;
 let finishCounter=false,finishDraw=false;
 let phase:Phase='menu',pausedFrom:Phase='question',resumePhase:Phase='question',run:Run|null=null,round=0,questionMs=0,questionAt=0,phaseMs=0,lastFrame=performance.now(),frameId=0,countLabel='',playerAttack=true,move=0,disposed=false;
 let boardLevel=level,period:FighterPeriod='today',boardReturn=false,boardRequest=0,publishing=false,previewing=false;
 function saveSettings(){if(!write(settingsKey,{level,practice,...audio.channels}))toast.show(c.storage);}
 function personal(){const best=bests[level];el('personal').textContent=best&&Number.isInteger(best.correct)&&Number.isFinite(best.responseMs)?`${best.correct} / 10 · ${fighterTime(best.responseMs,lang)}`:c.none;}
 function setPhase(next:Phase){phase=next;shell!.dataset.state=next;for(const button of answers)button.disabled=next!=='question';}
 function running(){return ['question','combat','countdown','finish'].includes(phase);}
 function renderHud(){
  if(!run)return;const score=fighterScore(run.questions,run.answers);el('round').textContent=String(Math.min(10,round+1));
  for(const [id,value] of [['player-score',score.correct],['cpu-score',run.answers.length-score.correct]] as const){const meter=el(id);meter.setAttribute('aria-valuenow',String(value));Array.from(meter.children).forEach((pip,i)=>(pip as HTMLElement).dataset.empty=String(i>=value));}
 }
 function showQuestion(){
  if(!run)return;const q=run.questions[round];el('equation').textContent=`${q.a} ${q.op} ${q.b} = ?`;
  answers.forEach((button,i)=>{button.querySelector('span')!.textContent=String(q.choices[i]);button.querySelector('i')!.textContent='';button.removeAttribute('data-correct');button.removeAttribute('data-wrong');button.setAttribute('aria-label',`${c.answer}: ${q.choices[i]} · ${c.key} ${i+1}`);});
  el('feedback').textContent='';questionMs=0;questionAt=performance.now();roundIntroMs=0;roundIntro.hidden=false;renderHud();updateTimer();
 }
 function updateTimer(){
  const limit=run?FIGHTER_LIMITS[run.level]:FIGHTER_LIMITS[level],remaining=run?.practice?1:Math.max(0,1-questionMs/limit);
  const timer=el('timer');timer.style.setProperty('--remaining',remaining*100+'%');timer.dataset.urgent=String(remaining<.25);
  el('time').textContent=run?.practice?'∞':String(Math.ceil((limit-questionMs)/1000));timer.querySelector('span')!.hidden=!!run?.practice;
 }
 function beginCountdown(target:Phase='question'){
  if(!run||document.querySelector('dialog[open]')||!information.accepted)return;
  resumePhase=target;resumeMs=target==='question'?0:pausedMs;phaseMs=0;lastFrame=performance.now();countLabel='3';countdown.querySelector('strong')!.textContent='3';roundIntro.hidden=false;roundIntroMs=0;countdown.hidden=false;overlay.hidden=true;setPhase('countdown');audio.unlock();audio.setActive(true);audio.cue('count');toast.hide();
 }
 function start(){
  if(document.querySelector('dialog[open]'))return;if(!information.accepted){information.request(start);return;}
  const seed=crypto.getRandomValues(new Uint32Array(1))[0],next:Run={seed,level,practice,questions:fighterQuestions(seed,level),moves:fighterMoveOrder(fighterRandom(seed^0xca1c0)),answers:[]};
  run=next;finishDraw=false;finishCounter=false;finishCue=0;pausedMs=0;round=0;questionMs=0;playerAttack=true;move=0;shell!.dataset.seed=String(seed);shell!.dataset.difficulty=level;shell!.dataset.practice=String(practice);delete shell!.dataset.move;delete shell!.dataset.finisher;delete shell!.dataset.winner;delete shell!.dataset.finishStage;
  el('result').hidden=true;el('menu-main').hidden=false;el('publish-open').hidden=true;showQuestion();beginCountdown();
  if(!practice)void api.start(level,seed).then(ticket=>{if(run===next){next.ticket=ticket;if(phase==='result'&&!next.published)el('publish-open').hidden=false;}}).catch(()=>{});
 }
 function accrue(now:number){
  if(phase!=='question'||!run)return;questionMs+=Math.max(0,now-questionAt);questionAt=now;
  if(!run.practice&&questionMs>=FIGHTER_LIMITS[run.level])record(null,FIGHTER_LIMITS[run.level]);
 }
 function record(choice:number|null,ms=Math.max(1,Math.round(questionMs))){
  if(!run||phase!=='question')return;
  const q=run.questions[round],correct=choice===q.value;
  if(!run.practice)ms=Math.min(ms,FIGHTER_LIMITS[run.level]);
  roundIntro.hidden=true;run.answers.push({choice,ms});playerAttack=correct;move=run.moves[round];combatCue=0;shell!.dataset.move=fighterMove(move).id;phaseMs=0;setPhase('combat');renderHud();
  answers.forEach((button,i)=>{button.dataset.correct=String(q.choices[i]===q.value);button.dataset.wrong=String(q.choices[i]===choice&&!correct);button.querySelector('i')!.textContent=q.choices[i]===q.value?'✓':q.choices[i]===choice?'×':'';});
  el('feedback').textContent=correct?c.correct:`${choice===null?c.timeout+' · ':''}${c.wrong} ${q.a} ${q.op} ${q.b} = ${q.value}`;
  audio.cue(correct?'correct':'miss');
  const result=fighterScore(run.questions,run.answers);if(run.answers.length===10&&result.outcome!=='draw')beginFinish(result.outcome);
 }
 function choose(index:number){if(phase!=='question'||!run||document.querySelector('dialog[open]'))return;accrue(performance.now());if(phase==='question')record(run.questions[round].choices[index]);}
 function pause(){
  if(!running())return;accrue(performance.now());pausedMs=phase==='countdown'?resumeMs:phaseMs;pausedFrom=phase==='countdown'?resumePhase:phase;setPhase('paused');countdown.hidden=true;roundIntro.hidden=true;audio.setActive(false);toast.hide();showMenu();
 }
 function showMenu(){
  overlay.hidden=false;el('menu-main').hidden=false;el('result').hidden=true;el('menu-title').textContent=run&&phase==='paused'?c.paused:c.ready;el('start').querySelector('span')!.textContent=run&&phase==='paused'?c.resume:c.play;el('restart').hidden=!(run&&phase==='paused');personal();overlay.scrollTop=0;
 }
 function finish(){
  if(!run)return;const result=fighterScore(run.questions,run.answers);setPhase('result');audio.setActive(false);countdown.hidden=true;roundIntro.hidden=true;
  el('menu-title').textContent=run.practice?c.practiceResult:c[result.outcome];el('menu-main').hidden=true;el('result').hidden=false;overlay.hidden=false;overlay.scrollTop=0;
  el('result-correct').textContent=result.correct+' / 10';el('result-points').textContent=String(result.points);el('result-time').textContent=fighterTime(result.responseMs,lang);el('result-copy').textContent=run.practice?c.notRanked:c.slow;
  el('publish-open').hidden=run.practice||!run.ticket||!!run.published;
  if(!run.practice){const old=bests[run.level];if(!old||result.correct>old.correct||(result.correct===old.correct&&result.responseMs<old.responseMs)){bests[run.level]={correct:result.correct,responseMs:result.responseMs};write(bestKey,bests);}}
  audio.cue(result.outcome==='win'?'win':'draw');el('again').focus({preventScroll:true});
 }
 function beginFinish(outcome:ReturnType<typeof fighterScore>['outcome']){
  finishDraw=outcome==='draw';finishCounter=!finishDraw&&playerAttack!==(outcome==='win');playerAttack=outcome==='win';phaseMs=0;finishCue=0;
  shell!.dataset.finisher=finishDraw?'draw':finishCounter?'counter':'combo';shell!.dataset.winner=finishDraw?'draw':playerAttack?'player':'cpu';shell!.dataset.finishStage=finishDraw?'bow':fighterFinishStage(0,finishCounter);
  if(!finishDraw)shell!.dataset.move=finishCounter?'parry-counter':'final-combination';setPhase('finish');
 }
 function next(){
  if(!run)return;if(run.answers.length===10){beginFinish(fighterScore(run.questions,run.answers).outcome);return;}
  round++;showQuestion();questionAt=performance.now();setPhase('question');
 }
 const information=createGameInformation(el<HTMLDialogElement>('entry'),()=>{pause();boardReturn=false;if(board.open)board.close();if(publish.open)publish.close();});
 async function refreshBoard(){
  const request=++boardRequest;const container=el('board-content'),table=el('table'),empty=container.querySelector<HTMLElement>('[data-fighter-empty]')!,status=el('board-status');
  table.hidden=true;empty.hidden=true;status.textContent=c.loading;container.setAttribute('aria-busy','true');
  shell!.querySelectorAll<HTMLButtonElement>('[data-fighter-period]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.fighterPeriod===period)));
  shell!.querySelectorAll<HTMLButtonElement>('[data-fighter-board-level]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.fighterBoardLevel===boardLevel)));
  const outcome=api.list(boardLevel,period).then(entries=>({entries}),()=>({error:true as const}));const [result]=await Promise.all([outcome,new Promise(r=>setTimeout(r,2000))]);
  if(request!==boardRequest||!board.open)return;container.setAttribute('aria-busy','false');
  if('error' in result){status.textContent=c.unavailable;return;}
  status.textContent='';fighterRows(table.querySelector('tbody')!,result.entries,lang);table.hidden=!result.entries.length;empty.hidden=!!result.entries.length;
  if(!reduced.matches)container.animate([{opacity:0},{opacity:1}],{duration:240,easing:'ease-out'});
 }
 function openBoard(){if(document.querySelector('dialog[open]'))return;boardReturn=running();pause();boardLevel=run?.level??level;board.showModal();void refreshBoard();}
 board.addEventListener('close',()=>{boardRequest++;const resume=boardReturn;boardReturn=false;if(resume&&!document.hidden&&document.hasFocus()&&!gameExitOpen())beginCountdown(pausedFrom);});
 shell.querySelectorAll<HTMLButtonElement>('[data-fighter-board-close]').forEach(b=>b.addEventListener('click',()=>board.close()));
 shell.querySelectorAll<HTMLButtonElement>('[data-fighter-period]').forEach(b=>b.addEventListener('click',()=>{period=b.dataset.fighterPeriod as FighterPeriod;void refreshBoard();}));
 shell.querySelectorAll<HTMLButtonElement>('[data-fighter-board-level]').forEach(b=>b.addEventListener('click',()=>{boardLevel=b.dataset.fighterBoardLevel as FighterLevel;void refreshBoard();}));
 el('reload').addEventListener('click',()=>void refreshBoard());for(const id of ['rank-open','menu-rank'])el(id).addEventListener('click',openBoard);
 async function openPublish(){
  const current=run;if(!current||phase!=='result'||current.practice||!current.ticket||current.published||previewing||document.querySelector('dialog[open]'))return;
  previewing=true;el<HTMLButtonElement>('publish-open').disabled=true;
  try{const score=fighterScore(current.questions,current.answers),result=await api.preview(current.level,score.correct,score.responseMs);
   if(run!==current||phase!=='result'||document.querySelector('dialog[open]'))return;
   el('preview-rank').textContent=String(result.rank);fighterRows(el('preview-rows'),result.entries,lang);publish.showModal();
  }catch{toast.show(c.unavailable);}finally{previewing=false;el<HTMLButtonElement>('publish-open').disabled=false;}
 }
 el('publish-open').addEventListener('click',()=>void openPublish());for(const id of ['publish-close','publish-no'])el(id).addEventListener('click',()=>{if(!publishing)publish.close();});publish.addEventListener('cancel',e=>{if(publishing)e.preventDefault();});
 el('publish-yes').addEventListener('click',async()=>{
  const current=run;if(!current?.ticket||current.published||publishing||!publish.open||phase!=='result')return;
  publishing=true;el<HTMLButtonElement>('publish-yes').disabled=true;
  try{const id=await api.publish(current.ticket,current.answers);current.published=id;if(run===current){el('publish-open').hidden=true;publish.close();toast.show(c.published);}}
  catch{toast.show(c.publishFailed);}finally{publishing=false;el<HTMLButtonElement>('publish-yes').disabled=false;}
 });
 answers.forEach((button,i)=>button.addEventListener('click',()=>choose(i)));
 el('start').addEventListener('click',()=>{if(run&&phase==='paused')beginCountdown(pausedFrom);else start();});
 el('restart').addEventListener('click',start);el('again').addEventListener('click',()=>{if(run){level=run.level;practice=run.practice;}start();});
 el('result-menu').addEventListener('click',()=>{run=null;setPhase('menu');showMenu();});
 el('pause').addEventListener('click',()=>{if(running())pause();else if(phase==='paused')beginCountdown(pausedFrom);});
 el('privacy').addEventListener('click',()=>{pause();information.review(()=>el('privacy').focus({preventScroll:true}));});
 for(const input of shell.querySelectorAll<HTMLInputElement>('input[name=fighter-level]')){input.checked=input.value===level;input.addEventListener('change',()=>{if(!input.checked)return;level=input.value as FighterLevel;saveSettings();personal();audio.cue('tap');if(run&&phase==='paused')toast.show(c.nextGame);});}
 const sound=el<HTMLInputElement>('sound'),music=el<HTMLInputElement>('music');sound.checked=audio.channels.sound;music.checked=audio.channels.music;
 for(const [input,channel] of [[sound,'sound'],[music,'music']] as const)input.addEventListener('change',()=>{audio.set(channel,input.checked);saveSettings();if(channel==='sound')audio.cue('tap');});
 el<HTMLInputElement>('practice').checked=practice;el('training-note').hidden=!practice;
 el('practice').addEventListener('change',()=>{practice=el<HTMLInputElement>('practice').checked;el('training-note').hidden=!practice;saveSettings();if(run&&phase!=='result')toast.show(c.nextGame);});
 connectGameAudioSettings(shell,{controls:{sound,music},canOpen:()=>information.accepted&&!publish.open&&!board.open,isRunning:running,pause,resume:()=>beginCountdown(pausedFrom)});
 connectGameExit(shell,{hasProgress:()=>!!run&&phase!=='result',pause:()=>{boardReturn=false;pause();}});
 const full=el<HTMLButtonElement>('fullscreen');full.addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await shell!.requestFullscreen();}catch{toast.show(c.fullscreenError);}});
 document.addEventListener('fullscreenchange',()=>full.setAttribute('aria-pressed',String(document.fullscreenElement===shell)));
 document.addEventListener('keydown',event=>{
  if(document.querySelector('dialog[open]')||gameExitOpen()||event.ctrlKey||event.metaKey||event.altKey||event.repeat)return;
  const target=event.target as HTMLElement;
  if(target.matches('input,select,textarea,a'))return;
  if(event.code==='Space'&&target.closest('button'))return;
  if(['Space','KeyP'].includes(event.code)){event.preventDefault();if(running())pause();else if(phase==='paused')beginCountdown(pausedFrom);return;}
  if(phase==='question'&&/^[1-4]$/.test(event.key)){event.preventDefault();choose(Number(event.key)-1);}
 });
 const loseFocus=()=>{boardReturn=false;if(running())pause();};document.addEventListener('visibilitychange',()=>{if(document.hidden)loseFocus();});window.addEventListener('blur',loseFocus);
 const header=shell.querySelector<HTMLElement>('.fighter-header')!,resize=new ResizeObserver(()=>shell!.style.setProperty('--fighter-header-height',header.getBoundingClientRect().height+'px'));resize.observe(header);
 function frame(now:number){
  if(disposed)return;const dt=Math.max(0,Math.min(1000,now-lastFrame));lastFrame=now;if(running())motionMs+=dt;
  if(phase==='question'){roundIntroMs+=dt;if(roundIntroMs>=1600)roundIntro.hidden=true;accrue(now);updateTimer();}
  else if(phase==='countdown'){
   phaseMs+=dt;const label=phaseMs>=3000?c.go:String(3-Math.floor(phaseMs/1000));if(label!==countLabel){countLabel=label;countdown.querySelector('strong')!.textContent=label;audio.cue(phaseMs>=3000?'go':'count');}
   if(phaseMs>=3300){countdown.hidden=true;roundIntroMs=0;roundIntro.hidden=resumePhase!=='question';phaseMs=resumeMs;setPhase(resumePhase);questionAt=now;}
  }
  else if(phase==='combat'){
   phaseMs+=dt;const events=fighterCombatEvents(move);
   while(combatCue<events.length&&phaseMs>=events[combatCue].at*1500){const event=events[combatCue++];if(phaseMs-event.at*1500<160)audio.fight(event.kind,event.heavy,event.variant);}
   if(phaseMs>=1500)next();
  }
  else if(phase==='finish'){
   phaseMs+=dt;
   if(!finishDraw){const events=fighterFinishEvents(finishCounter);while(finishCue<events.length&&phaseMs>=events[finishCue].at*FIGHTER_FINISH_MS){const event=events[finishCue++];if(phaseMs-event.at*FIGHTER_FINISH_MS<160)audio.fight(event.kind,event.heavy,event.variant);}shell!.dataset.finishStage=fighterFinishStage(phaseMs/FIGHTER_FINISH_MS,finishCounter);}
   if(phaseMs>=(finishDraw?2300:FIGHTER_FINISH_MS))finish();
  }
  const visualPhase=phase==='paused'?pausedFrom:phase==='countdown'?resumePhase:phase,visualMs=phase==='paused'?pausedMs:phase==='countdown'?resumeMs:phaseMs;
  const finalPose=visualPhase==='finish'||phase==='result';
  const mode:FighterScene['mode']=visualPhase==='combat'?'attack':finalPose?(finishDraw?'bow':'finish'):'idle';
  renderer.draw({mode,progress:phase==='result'?1:Math.min(1,visualMs/(finalPose?(finishDraw?2300:FIGHTER_FINISH_MS):1500)),playerAttacks:playerAttack,move,time:motionMs,reduced:reduced.matches,finishCounter});
  frameId=requestAnimationFrame(frame);
 }
 window.addEventListener('pagehide',e=>{pause();if(e.persisted)return;disposed=true;cancelAnimationFrame(frameId);resize.disconnect();renderer.dispose();audio.dispose();toast.dispose();});
 showMenu();frameId=requestAnimationFrame(frame);information.request(()=>{});
}
