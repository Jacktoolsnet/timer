import {dojoSession,dojoSessionData,DOJO_SESSION_KEY,type DojoTraining,type DojoStage} from '../lib/calcu-fighter-dojo-session';
import {DOJO_CURRICULUM,type LearningQuestion} from '../lib/calcu-fighter-curriculum';
import {DOJO_IDS,DOJO_PASS,BELT_COLORS,DOJO_PROGRESS_KEY,dojoProgress,mergeDojoProgress,dojoUnlocked,dojoCanSelect,dojoCanExamine,dojoLearning,dojoLearn,dojoRestart,dojoTrainingQuestions,dojoComplete,dojoPreparedExamQuestions,dojoEquation,dojoImage,dojoMusic,dojoLimit,type DojoId} from '../lib/calcu-fighter-dojos';
import {dojoCopy} from '../lib/calcu-fighter-dojo-copy';
import {fighterCopy} from '../lib/calcu-fighter-copy';
import {fighterQuestions,fighterScore,fighterRandom,FIGHTER_LEVELS,FIGHTER_LIMITS,type FighterLevel,type FighterAnswer} from '../lib/calcu-fighter-engine';
import {fighterApi,fighterRows,fighterTime,type FighterPeriod} from '../lib/calcu-fighter-api';
import {FighterRenderer,type FighterScene} from '../lib/calcu-fighter-renderer';
import {fighterMoveOrder,fighterDojoMoveOrder,fighterCombatEvents,fighterMove,fighterFinishEvents,fighterFinishStage,fighterCeremonyStage,FIGHTER_CEREMONY_TIMING,FIGHTER_FINISH_MS,FIGHTER_EXAM_INTRO_MS,FIGHTER_CEREMONY_MS,FIGHTER_REFEREE_MS,FIGHTER_ROUND_GAP_MS} from '../lib/calcu-fighter-motion';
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
 const d=dojoCopy[lang];
 const toast=createGameToast(shell),api=fighterApi(shell.dataset.apiBase),settingsKey='jacktools.calcu-fighter.settings.v1',bestKey='jacktools.calcu-fighter.best.v1';
 const read=(key:string)=>{try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}};
 const write=(key:string,value:unknown)=>{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
 const stored=read(settingsKey),bestRaw=read(bestKey),bests=bestRaw&&typeof bestRaw==='object'&&!Array.isArray(bestRaw)?bestRaw:{};
 let progress=dojoProgress(read(DOJO_PROGRESS_KEY)),mode:'dojo'|'duel'=stored?.mode==='duel'?'duel':'dojo',selectedDojo:DojoId=DOJO_IDS.includes(stored?.dojo)?stored.dojo:'plus';
 let selectedBelt=dojoCanSelect(progress,selectedDojo,stored?.belt)?stored.belt:dojoUnlocked(progress,selectedDojo);
 type Training=DojoTraining;
 let dojoSaved=true,storageNotice=false;
 let level:FighterLevel=FIGHTER_LEVELS.includes(stored?.level)?stored.level:'easy',practice=stored?.practice===true;
 const audio=new FighterAudio({sound:stored?.sound!==false,music:stored?.music!==false}),renderer=new FighterRenderer(el<HTMLCanvasElement>('canvas'));
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),answers=Array.from(shell.querySelectorAll<HTMLButtonElement>('[data-fighter-answer]'));
 const overlay=el('overlay'),roundIntro=el('round-intro'),countdown=el('countdown'),board=el<HTMLDialogElement>('leaderboard'),publish=el<HTMLDialogElement>('publish');
 type Phase='menu'|'paused'|'countdown'|'question'|'combat'|'finish'|'result'|'exam-intro'|'ceremony'|'judging'|'round-gap';
 type Run={seed:number;level:FighterLevel;practice:boolean;questions:ReturnType<typeof fighterQuestions>|LearningQuestion[];dojo?:Training;moves:number[];answers:FighterAnswer[];ticket?:string;published?:string};
 let pausedMs=0,resumeMs=0,roundIntroMs=0,motionMs=0,combatCue=0,finishCue=0;
 let finishCounter=false,finishDraw=false,ceremonyPromoted=false,ceremonyCue=0;let dojoStage:DojoStage|undefined;
 let phase:Phase='menu',pausedFrom:Phase='question',resumePhase:Phase='question',run:Run|null=null,round=0,questionMs=0,questionAt=0,phaseMs=0,lastFrame=performance.now(),frameId=0,countLabel='',playerAttack=true,move=0,disposed=false;
 let boardLevel=level,period:FighterPeriod='today',boardReturn=false,boardRequest=0,publishing=false,previewing=false;
 function saveSettings(){if(!write(settingsKey,{level,practice,mode,dojo:selectedDojo,belt:selectedBelt,...audio.channels}))toast.show(c.storage);}
 function saveDojo(){
  if(!run?.dojo)return;
  progress=mergeDojoProgress(progress,dojoProgress(read(DOJO_PROGRESS_KEY)));
  const a=write(DOJO_PROGRESS_KEY,progress),b=write(DOJO_SESSION_KEY,dojoSessionData(run.seed,run.dojo,run.questions as LearningQuestion[],run.answers,dojoStage));dojoSaved=a&&b;
  if(!dojoSaved&&!storageNotice){storageNotice=true;toast.show(d.noSave);}
 }
 function clearDojoSession(){try{localStorage.removeItem(DOJO_SESSION_KEY);}catch{}}
 function personal(){const best=bests[level];el('personal').textContent=best&&Number.isInteger(best.correct)&&Number.isFinite(best.responseMs)?`${best.correct} / 10 · ${fighterTime(best.responseMs,lang)}`:c.none;}
 function setPhase(next:Phase){phase=next;shell!.dataset.state=next;for(const button of answers)button.disabled=next!=='question';}
 function running(){return ['question','combat','countdown','finish','exam-intro','ceremony','judging','round-gap'].includes(phase);}
 function renderHud(){
  if(!run)return;const score=fighterScore(run.questions,run.answers);el('round').textContent=String(Math.min(run.questions.length,round+1));
  renderLearningHud();
  for(const [id,value] of [['player-score',score.correct],['cpu-score',run.answers.length-score.correct]] as const){const meter=el(id);meter.setAttribute('aria-valuenow',String(value));Array.from(meter.children).forEach((pip,i)=>(pip as HTMLElement).dataset.empty=String(i>=value));}
 }
 function renderLearningHud(){
  const id=run?.dojo?.id??selectedDojo,rank=run?.dojo?.belt??selectedBelt,learning=dojoLearning(progress,id,rank),exam=!!run?.dojo?.exam;
  const done=exam?run!.answers.length:learning.done,total=exam?run!.questions.length:learning.total,percent=Math.floor(done/total*100);
  el('learning-count').textContent=`${done} / ${total}`;el('learning-percent').textContent=percent+' %';
  const meter=el('learning-meter');meter.setAttribute('aria-valuenow',String(done));meter.setAttribute('aria-valuemax',String(total));meter.setAttribute('aria-label',exam?d.exam:d.learned);meter.style.setProperty('--learned',percent+'%');
 }
 function showQuestion(){
  if(!run)return;const q=run.questions[round];el('equation').textContent='missing' in q?dojoEquation(q):`${q.a} ${q.op} ${q.b} = ?`;
  answers.forEach((button,i)=>{button.querySelector('span')!.textContent=String(q.choices[i]);button.removeAttribute('data-correct');button.removeAttribute('data-wrong');button.setAttribute('aria-label',`${c.answer}: ${q.choices[i]}`);});
  el('round-card').hidden=!!run.dojo&&!run.dojo.exam;el('feedback').textContent='';questionMs=0;questionAt=performance.now();roundIntroMs=0;roundIntro.hidden=!!run.dojo&&!run.dojo.exam;renderHud();updateTimer();
 }
 function updateTimer(){
  const limit=run?FIGHTER_LIMITS[run.level]:FIGHTER_LIMITS[level],remaining=run?.practice?1:Math.max(0,1-questionMs/limit);
  const timer=el('timer');timer.style.setProperty('--remaining',remaining*100+'%');timer.dataset.urgent=String(remaining<.25);
  el('time').textContent=run?.practice?'∞':String(Math.ceil((limit-questionMs)/1000));timer.querySelector('span')!.hidden=!!run?.practice;
 }
 function beginCountdown(target:Phase='question'){
  if(!run||document.querySelector('dialog[open]')||!information.accepted)return;
  resumePhase=target;resumeMs=target==='question'?0:pausedMs;phaseMs=0;lastFrame=performance.now();countLabel='3';countdown.querySelector('strong')!.textContent='3';roundIntro.hidden=false;roundIntroMs=0;countdown.hidden=false;el('round-card').hidden=!!run.dojo;overlay.hidden=true;setPhase('countdown');audio.unlock();audio.setActive(true);audio.cue('count');if(dojoSaved)toast.hide();
 }
 function start(training?:Training,withCountdown=true,restartLearning=false){
  if(document.querySelector('dialog[open]'))return;if(!information.accepted){information.request(()=>start(training,withCountdown,restartLearning));return;}
  if(training)progress=mergeDojoProgress(progress,dojoProgress(read(DOJO_PROGRESS_KEY)));
  if(training&&!dojoCanSelect(progress,training.id,training.belt)){toast.show(d.locked);return;}
  if(training?.exam&&!dojoCanExamine(progress,training.id,training.belt)){toast.show(dojoLearning(progress,training.id,training.belt).ready?d.locked:d.prepare);return;}
  if(training&&!training.exam&&restartLearning)progress=dojoRestart(progress,training.id,training.belt,Date.now());
  mode=training?'dojo':'duel';if(training){selectedDojo=training.id;selectedBelt=training.belt;}applyScene();saveSettings();
  const seed=crypto.getRandomValues(new Uint32Array(1))[0],next:Run={seed,level,practice:training?true:practice,...(training?{dojo:{...training}}:{}),questions:training?(training.exam?dojoPreparedExamQuestions(seed,training.id,training.belt,progress):dojoTrainingQuestions(seed,training.id,training.belt,progress)):fighterQuestions(seed,level),moves:training&&!training.exam?fighterDojoMoveOrder(fighterRandom(seed^0xca1c0),training.belt):fighterMoveOrder(fighterRandom(seed^0xca1c0)),answers:[]};
  if(!next.questions.length){toast.show(d.prepare);return;}
  run=next;dojoStage=undefined;ceremonyPromoted=false;ceremonyCue=0;finishDraw=false;finishCounter=false;finishCue=0;pausedMs=0;round=0;questionMs=0;playerAttack=true;move=0;shell!.dataset.seed=String(seed);shell!.dataset.difficulty=level;shell!.dataset.practice=String(next.practice);delete shell!.dataset.move;delete shell!.dataset.finisher;delete shell!.dataset.winner;delete shell!.dataset.finishStage;
  applyScene();el('result').hidden=true;el('menu-main').hidden=false;el('publish-open').hidden=true;showQuestion();saveDojo();if(training?.exam)beginExamIntro();else if(training&&dojoCanExamine(progress,training.id,training.belt))start({...training,exam:true});else if(withCountdown&&!training)beginCountdown();else{overlay.hidden=true;countdown.hidden=true;setPhase('question');questionAt=performance.now();lastFrame=performance.now();audio.unlock();audio.setActive(true);if(dojoSaved)toast.hide();}
  if(!next.practice)void api.start(level,seed).then(ticket=>{if(run===next){next.ticket=ticket;if(phase==='result'&&!next.published)el('publish-open').hidden=false;}}).catch(()=>{});
 }
 function accrue(now:number){
  if(phase!=='question'||!run)return;questionMs+=Math.max(0,now-questionAt);questionAt=now;
  if(!run.practice&&questionMs>=FIGHTER_LIMITS[run.level])record(null,FIGHTER_LIMITS[run.level]);
 }
 function record(choice:number|null,ms=Math.max(1,Math.round(questionMs))){
  if(!run||phase!=='question')return;
  const q=run.questions[round],correct=choice===q.value;
  if(!run.practice)ms=Math.min(ms,FIGHTER_LIMITS[run.level]);
  if(run.dojo&&!run.dojo.exam){progress=mergeDojoProgress(progress,dojoProgress(read(DOJO_PROGRESS_KEY)));progress=dojoLearn(progress,run.dojo.id,run.dojo.belt,(q as LearningQuestion).taskId,correct,Date.now());}
  roundIntro.hidden=true;run.answers.push({choice,ms});saveDojo();playerAttack=correct;const result=fighterScore(run.questions,run.answers);move=run.moves[run.dojo&&!run.dojo.exam?Math.max(0,result.correct-Number(correct)):round];combatCue=0;shell!.dataset.move=run.dojo&&!run.dojo.exam&&!correct?'disappointed':fighterMove(move).id;phaseMs=0;setPhase('combat');renderHud();
  answers.forEach((button,i)=>{button.dataset.correct=String(q.choices[i]===q.value);button.dataset.wrong=String(q.choices[i]===choice&&!correct);});
  el('feedback').textContent=correct?c.correct:`${choice===null?c.timeout+' · ':''}${c.wrong} ${'missing' in q?dojoEquation(q,true):`${q.a} ${q.op} ${q.b} = ${q.value}`}`;
  audio.cue(correct?'correct':'miss');
  if(run.answers.length===10&&!run.dojo&&result.outcome!=='draw')beginFinish(result.outcome);
 }
 function choose(index:number){if(phase!=='question'||!run||document.querySelector('dialog[open]'))return;accrue(performance.now());if(phase==='question')record(run.questions[round].choices[index]);}
 function pause(){
  if(!running())return;accrue(performance.now());pausedMs=phase==='countdown'?resumeMs:phaseMs;pausedFrom=phase==='countdown'?resumePhase:phase;setPhase('paused');saveDojo();countdown.hidden=true;roundIntro.hidden=true;audio.setActive(false);toast.hide();showMenu();
 }
 function menuView(quick=false){
  overlay.dataset.screen=quick?'pause':'menu';el('main-menu').hidden=quick;el('quick-pause').hidden=!quick;
 }
 function showMenu(){
  const quick=!!run?.dojo&&phase==='paused';menuView(quick);
  overlay.hidden=false;el('menu-main').hidden=false;el('result').hidden=true;el('menu-title').textContent=run&&phase==='paused'?c.paused:c.ready;el('start').querySelector('span')!.textContent=run&&phase==='paused'?c.resume:c.play;el('restart').hidden=!(run&&phase==='paused');personal();overlay.scrollTop=0;
  el('menu-main').hidden=mode==='dojo';el('dojo-menu').hidden=mode!=='dojo';el('mode-select').hidden=!!run&&phase==='paused';el('end-session').hidden=!(run&&phase==='paused');if(mode==='dojo'){el('menu-title').textContent=phase==='paused'?c.paused:d.intro;renderDojoMenu();}applyScene();if(quick&&!document.hidden)el('pause-resume').focus({preventScroll:true});
 }
 function finish(){
  if(!run)return;menuView();const result=fighterScore(run.questions,run.answers);setPhase('result');audio.setActive(false);countdown.hidden=true;roundIntro.hidden=true;
  el('menu-title').textContent=run.practice?c.practiceResult:c[result.outcome];el('menu-main').hidden=true;el('dojo-menu').hidden=true;el('mode-select').hidden=true;el('end-session').hidden=true;el('result').hidden=false;overlay.hidden=false;overlay.scrollTop=0;
  el('result-correct').textContent=result.correct+' / '+run.questions.length;el('result-points').textContent=String(result.points);el('result-time').textContent=fighterTime(result.responseMs,lang);el('result-copy').textContent=run.practice?c.notRanked:c.slow;
  el('publish-open').hidden=run.practice||!run.ticket||!!run.published;
  if(!run.practice){const old=bests[run.level];if(!old||result.correct>old.correct||(result.correct===old.correct&&result.responseMs<old.responseMs)){bests[run.level]={correct:result.correct,responseMs:result.responseMs};write(bestKey,bests);}}
  if(run.dojo)finishDojo(result.correct);else{el('result-points-label').textContent=c.points;el('dojo-award').hidden=true;el('result').dataset.dojo='false';el('result-time').parentElement!.hidden=false;el('again').querySelector('span')!.textContent=c.again;}
  if(dojoStage!=='ceremony')audio.cue(run.dojo?(result.correct/run.questions.length>=.8?'win':'draw'):result.outcome==='win'?'win':'draw');el('again').focus({preventScroll:true});
 }
 function beginFinish(outcome:ReturnType<typeof fighterScore>['outcome']){
  finishDraw=!!run?.dojo||outcome==='draw';finishCounter=!finishDraw&&playerAttack!==(outcome==='win');playerAttack=outcome==='win';phaseMs=0;finishCue=0;
  shell!.dataset.finisher=run?.dojo?'training':finishDraw?'draw':finishCounter?'counter':'combo';shell!.dataset.winner=finishDraw?'draw':playerAttack?'player':'cpu';shell!.dataset.finishStage=finishDraw?'bow':fighterFinishStage(0,finishCounter);
  if(!finishDraw)shell!.dataset.move=finishCounter?'parry-counter':'final-combination';setPhase('finish');
 }
 function beginExamIntro(){
  if(!run?.dojo?.exam)return;dojoStage='exam-intro';phaseMs=0;pausedMs=0;setPhase('exam-intro');overlay.hidden=true;roundIntro.hidden=true;countdown.hidden=true;audio.unlock();audio.setActive(true);audio.cue('go');saveDojo();applyScene();
 }
 function beginCeremony(){
  if(!run?.dojo?.exam)return;progress=mergeDojoProgress(progress,dojoProgress(read(DOJO_PROGRESS_KEY)));const session=run.dojo,result=dojoComplete(progress,session.id,session.belt,true,fighterScore(run.questions,run.answers).correct);
  progress=result.progress;ceremonyPromoted=result.promoted||dojoStage==='ceremony';dojoStage='ceremony';ceremonyCue=0;phaseMs=0;setPhase('ceremony');overlay.hidden=true;roundIntro.hidden=true;countdown.hidden=true;saveDojo();applyScene();
 }
 function next(){
  if(!run)return;
  if(run.dojo&&!run.dojo.exam){
   if(dojoCanExamine(progress,run.dojo.id,run.dojo.belt)){start({...run.dojo,exam:true});return;}
   if(run.answers.length===run.questions.length){start({...run.dojo},false);return;}
  }
  if(run.answers.length===run.questions.length){if(run.dojo?.exam&&fighterScore(run.questions,run.answers).correct>=DOJO_PASS)beginCeremony();else beginFinish(fighterScore(run.questions,run.answers).outcome);return;}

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
 function openBoard(){if(mode!=='duel'||document.querySelector('dialog[open]'))return;boardReturn=running();pause();boardLevel=run?.level??level;board.showModal();void refreshBoard();}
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
 el('restart').addEventListener('click',()=>start());el('again').addEventListener('click',()=>{if(run?.dojo){start(nextTraining());return;}if(run){level=run.level;practice=run.practice;}start();});
 el('result-menu').addEventListener('click',()=>{run=null;setPhase('menu');showMenu();});
 el('pause').addEventListener('click',()=>{if(running())pause();else if(phase==='paused')beginCountdown(pausedFrom);});
 el('privacy').addEventListener('click',()=>{pause();information.review(()=>el('privacy').focus({preventScroll:true}));});
 for(const input of shell.querySelectorAll<HTMLInputElement>('input[name=fighter-level]')){input.checked=input.value===level;input.addEventListener('change',()=>{if(!input.checked)return;level=input.value as FighterLevel;saveSettings();personal();audio.cue('tap');if(run&&phase==='paused')toast.show(c.nextGame);});}
 const sound=el<HTMLInputElement>('sound'),music=el<HTMLInputElement>('music');sound.checked=audio.channels.sound;music.checked=audio.channels.music;
 for(const [input,channel] of [[sound,'sound'],[music,'music']] as const)input.addEventListener('change',()=>{audio.set(channel,input.checked);saveSettings();if(channel==='sound')audio.cue('tap');});
 el<HTMLInputElement>('practice').checked=practice;el('training-note').hidden=!practice;
 el('practice').addEventListener('change',()=>{practice=el<HTMLInputElement>('practice').checked;el('training-note').hidden=!practice;saveSettings();if(run&&phase!=='result')toast.show(c.nextGame);});
 connectGameAudioSettings(shell,{controls:{sound,music},canOpen:()=>information.accepted&&!publish.open&&!board.open,isRunning:running,pause,resume:()=>beginCountdown(pausedFrom)});
 connectGameExit(shell,{hasProgress:()=>!!run&&phase!=='result'&&(!run.dojo||!dojoSaved),pause:()=>{boardReturn=false;pause();}});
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
   if(phaseMs>=3300){countdown.hidden=true;roundIntroMs=0;roundIntro.hidden=resumePhase!=='question'||!!run?.dojo&&!run.dojo.exam;phaseMs=resumeMs;setPhase(resumePhase);if(resumePhase==='question')el('round-card').hidden=!!run?.dojo&&!run.dojo.exam;questionAt=now;}
  }
  else if(phase==='exam-intro'){
   phaseMs+=dt;if(phaseMs>=FIGHTER_EXAM_INTRO_MS){dojoStage=undefined;saveDojo();beginCountdown();}
  }
  else if(phase==='ceremony'){
   phaseMs+=dt;for(const [i,at] of [300,FIGHTER_CEREMONY_TIMING.attach].entries())if(ceremonyCue===i&&phaseMs>=at){ceremonyCue++;if(phaseMs-at<160)audio.cue(i?'win':'go');}
   // The award is already persisted. Replace its snapshot with the next learning
   // session immediately, without a result menu or another start countdown.
   if(phaseMs>=FIGHTER_CEREMONY_MS)start(nextTraining(),false);
  }
  else if(phase==='combat'){
   phaseMs+=dt;const events=run?.dojo&&!run.dojo.exam&&!playerAttack?[]:fighterCombatEvents(move);
   while(combatCue<events.length&&phaseMs>=events[combatCue].at*1500){const event=events[combatCue++];if(phaseMs-event.at*1500<160)audio.fight(run?.dojo&&!run.dojo.exam&&playerAttack&&event.kind==='impact'?'bag':event.kind,event.heavy,event.variant);}
   if(phaseMs>=1500){if(run?.dojo?.exam){dojoStage='judging';phaseMs=0;setPhase('judging');saveDojo();}else next();}
  }
  else if(phase==='judging'){
   phaseMs+=dt;if(phaseMs>=FIGHTER_REFEREE_MS){dojoStage='round-gap';phaseMs=0;setPhase('round-gap');saveDojo();}
  }
  else if(phase==='round-gap'){
   phaseMs+=dt;if(phaseMs>=FIGHTER_ROUND_GAP_MS){dojoStage=undefined;saveDojo();next();}
  }
  else if(phase==='finish'){
   phaseMs+=dt;
   if(!finishDraw){const events=fighterFinishEvents(finishCounter);while(finishCue<events.length&&phaseMs>=events[finishCue].at*FIGHTER_FINISH_MS){const event=events[finishCue++];if(phaseMs-event.at*FIGHTER_FINISH_MS<160)audio.fight(event.kind,event.heavy,event.variant);}shell!.dataset.finishStage=fighterFinishStage(phaseMs/FIGHTER_FINISH_MS,finishCounter);}
   if(phaseMs>=(finishDraw?2300:FIGHTER_FINISH_MS))finish();
  }
  const visualPhase=phase==='paused'?pausedFrom:phase==='countdown'?resumePhase:phase,visualMs=phase==='paused'?pausedMs:phase==='countdown'?resumeMs:phaseMs;
  const finalPose=visualPhase==='finish'||phase==='result';
  const visualMode:FighterScene['mode']=visualPhase==='combat'?(run?.dojo&&!run.dojo.exam&&!playerAttack?'disappointed':'attack'):visualPhase==='judging'?'judging':(visualPhase==='ceremony'||phase==='result'&&dojoStage==='ceremony')?'ceremony':finalPose?(finishDraw?'bow':'finish'):'idle';
  renderer.draw({mode:visualMode,progress:phase==='result'?1:Math.min(1,visualMs/(visualPhase==='judging'?FIGHTER_REFEREE_MS:visualPhase==='ceremony'?FIGHTER_CEREMONY_MS:finalPose?(finishDraw?2300:FIGHTER_FINISH_MS):1500)),playerAttacks:playerAttack,move,time:motionMs,reduced:reduced.matches,finishCounter,training:mode==='dojo'&&!run?.dojo?.exam,exam:!!run?.dojo?.exam,ceremonyBelt:run?.dojo?BELT_COLORS[run.dojo.belt]:undefined,trainingAward:!!run?.dojo&&run.answers.length===run.questions.length&&fighterScore(run.questions,run.answers).correct/run.questions.length>=.8,belts:DOJO_IDS.map(id=>BELT_COLORS[progress.belts[id]]),activeBelt:mode==='dojo'?(visualMode==='ceremony'?(run!.dojo!.belt===0?null:BELT_COLORS[run!.dojo!.belt-1]):progress.passed[selectedDojo]<0?null:BELT_COLORS[progress.belts[selectedDojo]]):undefined});
  const intro=el('exam-intro'),introHidden=phase!=='exam-intro';if(intro.hidden!==introHidden)intro.hidden=introHidden;
  if(!introHidden){const color=BELT_COLORS[run!.dojo!.belt],label=el('exam-belt'),name=d.belts[run!.dojo!.belt];if(intro.style.getPropertyValue('--belt')!==color)intro.style.setProperty('--belt',color);if(label.textContent!==name)label.textContent=name;}
  const caption=el('ceremony-caption'),captionHidden=visualPhase!=='ceremony';if(caption.hidden!==captionHidden)caption.hidden=captionHidden;
  if(!captionHidden){
   const stage=fighterCeremonyStage(visualMs/FIGHTER_CEREMONY_MS,reduced.matches);shell!.dataset.ceremonyStage=stage;
   const text=stage==='opponent-exit'||stage==='master-enter'?d.passed:d.ceremony;if(caption.textContent!==text)caption.textContent=text;
  }else delete shell!.dataset.ceremonyStage;
  frameId=requestAnimationFrame(frame);
 }
 window.addEventListener('pagehide',e=>{pause();if(e.persisted)return;disposed=true;cancelAnimationFrame(frameId);resize.disconnect();renderer.dispose();audio.dispose();toast.dispose();});
 function applyScene(){
  shell!.dataset.mode=mode;const id=run?.dojo?.id??selectedDojo;
  const src=mode==='dojo'?dojoImage(id):'/images/calcu-fighter/dojo.webp',image=shell!.querySelector<HTMLImageElement>('.fighter-scenery')!;
  if(image.getAttribute('src')!==src)image.src=src;audio.setTrack(mode==='dojo'?dojoMusic(id):'/audio/calcu-fighter/dojo.mp3');
  const exam=!!run?.dojo?.exam;for(const meter of shell!.querySelectorAll<HTMLElement>('.fighter-vitality'))meter.hidden=mode==='dojo'&&!exam;el('learning').hidden=mode!=='dojo'||exam;shell!.dataset.dojoExam=String(exam);renderLearningHud();
  el('timer').hidden=mode==='dojo';el('opponent-name').textContent=mode==='dojo'?(exam?d.examOpponent:d.mistakes):c.cpu;
  el('cpu-score').setAttribute('aria-label',mode==='dojo'?(exam?d.examOpponent:d.mistakes):c.cpu+' · '+c.points);
  el('practice').closest('label')!.hidden=mode==='dojo';for(const id of ['rank-open','menu-rank'])el(id).hidden=mode==='dojo';el('rank-open').setAttribute('aria-label',c.leaderboard);
  const band=(mode==='dojo'?[id]:DOJO_IDS).map(key=>d.names[DOJO_IDS.indexOf(key)]+': '+(progress.passed[key]<0?d.noBelt:d.belts[progress.belts[key]])).join(' · ');el<HTMLCanvasElement>('canvas').setAttribute('aria-label',(mode==='dojo'?d.training+' · '+(exam?d.examOpponent:d.bag):d.band)+' · '+band);shell!.dataset.headband=DOJO_IDS.map(key=>String(progress.belts[key])).join(',');
  if(mode==='dojo'){const session=run?.dojo;shell!.dataset.dojo=id;shell!.dataset.dojoRank=String(session?.belt??selectedBelt);}else{delete shell!.dataset.dojo;delete shell!.dataset.dojoRank;}
  shell!.querySelectorAll<HTMLButtonElement>('[data-fighter-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.fighterMode===mode)));
 }
 function renderDojoMenu(){
  const paused=!!run&&phase==='paused',earned=progress.belts[selectedDojo],passed=progress.passed[selectedDojo],unlocked=dojoUnlocked(progress,selectedDojo),index=DOJO_IDS.indexOf(selectedDojo);
  for(const [i,id] of DOJO_IDS.entries()){
   const rank=progress.belts[id],color=BELT_COLORS[rank];
   const badge=shell!.querySelector<HTMLElement>(`[data-dojo-current=${id}]`)!;badge.style.setProperty('--belt',color);badge.dataset.earned=String(progress.passed[id]>=0);const label=progress.passed[id]<0?d.noBelt:d.belts[rank];badge.querySelector('b')!.textContent=label;badge.title=progress.passed[id]<0?d.noBelt:d.belt+' '+label;
   shell!.querySelector(`[data-dojo-choice=${id}]`)!.setAttribute('aria-label',`${d.names[i]} · ${progress.passed[id]<0?d.noBelt:d.earned+': '+d.belt+' '+d.belts[rank]}`);
  }
  el<HTMLImageElement>('dojo-preview').src=dojoImage(selectedDojo);el('dojo-title').textContent=d.places[index];el('dojo-owned').textContent=passed<0?d.noBelt:`${d.earned}: ${d.belt} ${d.belts[earned]}`;
  shell!.querySelectorAll<HTMLButtonElement>('[data-dojo-choice]').forEach(button=>{button.setAttribute('aria-pressed',String(button.dataset.dojoChoice===selectedDojo));button.disabled=paused;});
  shell!.querySelectorAll<HTMLButtonElement>('[data-dojo-belt]').forEach(button=>{
   const rank=Number(button.dataset.dojoBelt),locked=rank>unlocked;
   button.setAttribute('aria-pressed',String(rank===selectedBelt));button.dataset.earned=String(rank<=passed);button.dataset.locked=String(locked);
   button.querySelector('b')!.textContent=rank<=passed?'✓':locked?'':'→';button.querySelector<HTMLElement>('[data-dojo-lock]')!.toggleAttribute('hidden',!locked);button.disabled=paused||locked;
   const learning=dojoLearning(progress,selectedDojo,rank);button.querySelector('[data-dojo-percent]')!.textContent=learning.percent+' %';button.style.setProperty('--learned',learning.percent*3.6+'deg');
   button.setAttribute('aria-label',`${d.belt} ${d.belts[rank]} · ${d.range} ${dojoLimit(rank)}${[2,5,8].includes(rank)?' · '+d.unknown:''} · ${learning.done} / ${learning.total} · ${learning.percent} % · ${locked?d.locked:rank<=passed?d.earned:d.next}`);
  });
  el('dojo-play').querySelector('span')!.textContent=paused?d.resume:d.practice;el('dojo-exam').querySelector('span')!.textContent=paused?d.restart:earned===8?d.master:d.exam;
  el('dojo-exam').hidden=paused&&pausedFrom==='ceremony';el<HTMLButtonElement>('dojo-exam').disabled=!paused&&!dojoCanExamine(progress,selectedDojo,selectedBelt);
 }
 function nextTraining():Training{
  const previous=run!.dojo!,passed=progress.passed[previous.id]>=previous.belt;
  return {id:previous.id,belt:previous.exam&&passed?dojoUnlocked(progress,previous.id):previous.belt,exam:!passed&&dojoCanExamine(progress,previous.id,previous.belt)};
 }
 function finishDojo(correct:number){
  if(!run?.dojo)return;const session=run.dojo;progress=mergeDojoProgress(progress,dojoProgress(read(DOJO_PROGRESS_KEY)));
  const completed=dojoComplete(progress,session.id,session.belt,session.exam,correct),result={...completed,promoted:completed.promoted||ceremonyPromoted};progress=result.progress;
  if(!write(DOJO_PROGRESS_KEY,progress)){storageNotice=true;toast.show(d.noSave);}clearDojoSession();
  el('result').dataset.dojo='true';el('result-time').parentElement!.hidden=true;el('dojo-award').hidden=false;el('dojo-award').dataset.promoted=String(result.promoted);
  el('dojo-award').style.setProperty('--belt',BELT_COLORS[progress.belts[session.id]]);el('award-belt').textContent=d.belt+' '+d.belts[progress.belts[session.id]];
  el('award-caption').textContent=result.promoted?(session.belt===0?d.passed:d.certificate):d.names[DOJO_IDS.indexOf(session.id)];
  const learning=dojoLearning(progress,session.id,session.belt);
  if(!session.exam){el('award-caption').textContent=d.learned;el('award-belt').textContent=`${learning.done} / ${learning.total}`;}
  el('result-points-label').textContent=d.learning;el('result-points').textContent=learning.percent+' %';
  el('menu-title').textContent=result.promoted?(session.belt===0?d.passed:d.promoted):session.exam?(result.passed?d.passed:d.tryAgain):d.done;el('result-copy').textContent=session.exam?d.noLoss:'';el('again').querySelector('span')!.textContent=nextTraining().exam?(session.exam?d.retryExam:d.exam):d.continue;

  if(result.promoted)selectedBelt=dojoUnlocked(progress,session.id);saveSettings();renderDojoMenu();applyScene();
 }
 for(const button of shell.querySelectorAll<HTMLButtonElement>('[data-fighter-mode]'))button.addEventListener('click',()=>{if(run&&phase==='paused')return;mode=button.dataset.fighterMode as 'dojo'|'duel';run=null;setPhase('menu');showMenu();saveSettings();});
 for(const button of shell.querySelectorAll<HTMLButtonElement>('[data-dojo-choice]'))button.addEventListener('click',()=>{selectedDojo=button.dataset.dojoChoice as DojoId;selectedBelt=dojoUnlocked(progress,selectedDojo);renderDojoMenu();applyScene();saveSettings();});
 for(const button of shell.querySelectorAll<HTMLButtonElement>('[data-dojo-belt]'))button.addEventListener('click',()=>{const rank=Number(button.dataset.dojoBelt);if(phase==='paused'||!dojoCanSelect(progress,selectedDojo,rank))return;selectedBelt=rank;renderDojoMenu();applyScene();saveSettings();});
 el('dojo-play').addEventListener('click',()=>{if(run?.dojo&&phase==='paused')beginCountdown(pausedFrom);else start({id:selectedDojo,belt:selectedBelt,exam:false},true,true);});
 el('dojo-exam').addEventListener('click',()=>{if(run?.dojo&&phase==='paused')start({...run.dojo},true,!run.dojo.exam);else start({id:selectedDojo,belt:selectedBelt,exam:true});});
 function endSession(){
  if(document.querySelector('dialog[open]')||phase!=='paused'||!run)return;
  if(run.dojo){saveDojo();if(run.dojo.exam&&progress.passed[run.dojo.id]>=run.dojo.belt)selectedBelt=dojoUnlocked(progress,run.dojo.id);clearDojoSession();}
  run=null;dojoStage=undefined;phaseMs=0;setPhase('menu');showMenu();saveSettings();el('menu-title').focus({preventScroll:true});
 }
 el('end-session').addEventListener('click',endSession);
 el('pause-end').addEventListener('click',endSession);
 el('pause-resume').addEventListener('click',()=>{if(run?.dojo&&phase==='paused')beginCountdown(pausedFrom);});
 el('pause-restart').addEventListener('click',()=>{
  if(!run?.dojo||phase!=='paused'||document.querySelector('dialog[open]'))return;
  // The belt has already been saved during its presentation. Replaying only
  // the ceremony must not retake an earned exam or award another colour.
  if(pausedFrom==='ceremony'){pausedMs=0;ceremonyCue=0;beginCountdown('ceremony');}
  else start({...run.dojo},true,!run.dojo.exam);
 });
 window.addEventListener('storage',event=>{if(event.key===DOJO_PROGRESS_KEY){progress=mergeDojoProgress(progress,dojoProgress(read(DOJO_PROGRESS_KEY)));renderDojoMenu();applyScene();}});
 const savedDojo=read(DOJO_SESSION_KEY),restored=dojoSession(savedDojo,progress);
 if(restored&&mode==='dojo'){
  mode='dojo';selectedDojo=restored.dojo.id;selectedBelt=restored.dojo.belt;
  run={...restored,level,practice:true,moves:restored.dojo.exam?fighterMoveOrder(fighterRandom(restored.seed^0xca1c0)):fighterDojoMoveOrder(fighterRandom(restored.seed^0xca1c0),restored.dojo.belt)};shell.dataset.seed=String(run.seed);shell.dataset.practice='true';shell.dataset.difficulty=level;
  dojoStage=restored.stage;ceremonyPromoted=restored.stage==='ceremony';
  if(restored.stage){if(restored.stage==='judging'||restored.stage==='round-gap'){round=run.answers.length-1;playerAttack=run.answers[round].choice===run.questions[round].value;move=run.moves[round];}pausedFrom=restored.stage;pausedMs=0;setPhase('paused');}
  else if(run.answers.length===run.questions.length){round=run.answers.length-1;playerAttack=run.answers[round].choice===run.questions[round].value;move=run.moves[round];combatCue=fighterCombatEvents(move).length;pausedFrom='combat';pausedMs=1500;setPhase('paused');}
  else{round=run.answers.length;showQuestion();pausedFrom='question';pausedMs=0;setPhase('paused');}
  renderHud();if(savedDojo?.curriculum!==DOJO_CURRICULUM)saveDojo();
 }
 showMenu();frameId=requestAnimationFrame(frame);information.request(()=>{});
}
