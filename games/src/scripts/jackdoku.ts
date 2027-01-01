import {DAILY_RUN_KEY,dailyDate,dailyRunTask,type DokuDailyTask} from '../lib/doku-daily';
import {dokuDailyCopy} from '../lib/doku-daily-copy';
import {createDokuLeaderboardApi} from '../lib/doku-leaderboard';
import {createDokuLeaderboardMenu} from './doku-leaderboard-menu';
import {createDokuLeaderboardPreview} from './doku-leaderboard-preview';
import {createGameInformation} from '../lib/game-information';
import {RUN_KEY,STATS_KEY,PEERS,assisted,conflicts,createRun,digits,enter,clearIncorrectEntries,finished,nextHint,restore,serialize,undo,type Difficulty,type DisplayMode,type Run} from '../lib/jackdoku-engine';
import {jackdokuCopy} from '../lib/jackdoku-copy';
import {token,selectionRing,placedValueCounts,pieceStylePreference,boardMaterialPreference,CELEBRATION_ORDER,CELEBRATION_STEP_MS,CELEBRATION_CELL_MS,CELEBRATION_DURATION_MS} from '../lib/jackdoku-view';
import {JackDokuAudio} from '../lib/jackdoku-audio';
import {bindDokuTap} from '../lib/jackdoku-input';
import {hintEvidence} from '../lib/jackdoku-hints';
import {JackDokuBackground,backgroundPreferences,backgroundName,dokuBackground,backgroundAsset} from '../lib/jackdoku-backgrounds';
import {connectGameExit,gameExitOpen} from '../lib/game-viewport';
import type {Language} from '../lib/i18n';
const shell=document.querySelector<HTMLElement>('#jackdoku-shell');
if(shell){
 const lang=document.documentElement.lang as Language,c=jackdokuCopy[lang]??jackdokuCopy.en;
 const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById('doku-'+id) as T;
 const overlay=el('overlay'),entry=el<HTMLDialogElement>('entry'),replace=el<HTMLDialogElement>('replace');
 const settingsDialog=el<HTMLDialogElement>('settings');
 const backgroundPanel=el('background-panel');
 let settingsBackgroundOpen=false;
 let settingsReturn:{playing:boolean;state:string;focus:HTMLElement|null;scroll:number}|null=null;
 const play=shell.querySelector<HTMLElement>('.doku-play')!,stage=shell.querySelector<HTMLElement>('.doku-stage')!;
 const cells=Array.from(shell.querySelectorAll<HTMLButtonElement>('[data-cell]')),keys=Array.from(shell.querySelectorAll<HTMLButtonElement>('[data-value]'));
 const renderedTokens=new WeakMap<HTMLElement,string>();
 function renderToken(element:HTMLElement,markup:string){
  if(renderedTokens.get(element)===markup)return;
  element.innerHTML=markup;renderedTokens.set(element,markup);
 }
 let storage:Storage|null=null,storageOK=true;try{storage=localStorage;}catch{storageOK=false;}
 const read=(key:string)=>{try{return storage?.getItem(key)??null;}catch{storageOK=false;return null;}};
 const write=(key:string,value:string)=>{try{if(!storage)throw new Error('Storage unavailable');storage.setItem(key,value);return true;}catch{storageOK=false;return false;}};
 const remove=(key:string)=>{try{storage?.removeItem(key);}catch{storageOK=false;}};
 const parsed=(key:string)=>{try{const raw=read(key);return raw&&raw.length<200000?JSON.parse(raw):null;}catch{return null;}};
 const settingsKey='jacktools.jackdoku.settings.v1',settings=parsed(settingsKey);
 const audio=new JackDokuAudio({sound:settings?.sound!==false,music:settings?.music!==false});
 let background=backgroundPreferences(settings);
 const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 const backdrop=new JackDokuBackground(el('backdrop'),reducedMotion,()=>syncBackground());
 let mode:DisplayMode=['numbers','symbols','colors'].includes(settings?.mode)?settings.mode:'colors',noteMode=false;
 let pieceStyle=pieceStylePreference(settings?.pieceStyle);
 let boardMaterial=boardMaterialPreference(settings?.boardMaterial);
 const restoredValue=restore(read(RUN_KEY)),restored=restoredValue?.daily?null:restoredValue;
 const restoredDaily=restore(read(DAILY_RUN_KEY));
 let dailyRun:Run|null=restoredDaily?.daily?restoredDaily:null,freeRun:Run=restored??createRun('easy',Math.floor(Math.random()*0xffffffff)),freeStarted=!!restored;
 let playMode:'random'|'daily'='random',dailyTask:DokuDailyTask|null=null,dailyBusy=false,dailyRequest=0,dailyAttempt=0,dailyStatus='';
 const dailyCopy=dokuDailyCopy(lang),dailyApi=createDokuLeaderboardApi(shell.dataset.apiBase||'');
 let run:Run=freeRun;
 let musicRun:Run|null=null;
 const previewVisible=()=>!document.hidden&&!overlay.hidden&&!el('main-menu').hidden;
 const dailyPreview=createDokuLeaderboardPreview(shell,lang,dailyApi,()=>playMode==='daily'&&previewVisible());
 const freePreview=createDokuLeaderboardPreview(shell,lang,dailyApi,()=>playMode==='random'&&previewVisible(),'random');
 const dailyOwnRun=(task:DokuDailyTask)=>run.daily?.day===task.day&&run.difficulty===task.difficulty?run.ranking?.runId:undefined;
 const chosenDifficulty=()=>shell!.querySelector<HTMLInputElement>('input[name=doku-level]:checked')!.value as Difficulty;
 function showFreePreview(){const difficulty=chosenDifficulty();void freePreview.show({difficulty},!run.daily&&run.difficulty===difficulty?run.ranking?.runId:undefined);}
 let started=!!restored,playing=false,selected=run.givens.findIndex(v=>!v);
 let toastTimer:number|undefined,toastClearTimer:number|undefined,celebrationTimer:number|undefined,celebrating=false,celebrationWrongCount=0;
 shell.style.setProperty('--doku-win-cell-duration',CELEBRATION_CELL_MS+'ms');
 CELEBRATION_ORDER.forEach((cell,order)=>cells[cell].style.setProperty('--doku-win-delay',order*CELEBRATION_STEP_MS+'ms'));
 let checking=false,checkTimer:number|undefined,hintOrigin:number|null=null,hintScroll:number|null=null;
 let checkedMistakes:number[]=[];
 let bad=new Set<number>(),pending:ReturnType<typeof nextHint>=null,operation:'new'|'clear'='new',lastTime=performance.now(),saveElapsed=0;
 type Stat={solved:number;helped:number;best:number};
 const stats:Record<Difficulty,Stat>={easy:{solved:0,helped:0,best:0},medium:{solved:0,helped:0,best:0},hard:{solved:0,helped:0,best:0}},storedStats=parsed(STATS_KEY);
 for(const d of ['easy','medium','hard'] as const)for(const key of ['solved','helped','best'] as const){const v=storedStats?.[d]?.[key];if(Number.isFinite(v)&&v>=0&&v<=1e9)stats[d][key]=v;}
 const label=(v:number)=>mode==='numbers'?String(v):mode==='symbols'?c.symbolNames[v-1]:c.colorNames[v-1];
 const time=(ms:number)=>{const s=Math.floor(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
 const format=(text:string,values:Record<string,string|number>)=>Object.entries(values).reduce((s,[key,value])=>s.replaceAll('{'+key+'}',String(value)),text);
 const position=(cell:number)=>`${c.row} ${Math.floor(cell/9)+1}, ${c.column} ${cell%9+1}`;
 function storageMessage(){const message=el('storage');message.textContent=storageOK?'':c.notSaved;message.hidden=storageOK;message.dataset.failed=String(!storageOK);}
 function save(target:Run=run){if(target!==run){if(target===freeRun||target===dailyRun)write(target.daily?DAILY_RUN_KEY:RUN_KEY,serialize(target));storageMessage();return;}if(playMode==='random'){freeRun=run;freeStarted=started;}else if(started&&run.daily)dailyRun=run;if(started)write(playMode==='daily'?DAILY_RUN_KEY:RUN_KEY,serialize(run));storageMessage();}
 function syncPlayMode(){
  const daily=playMode==='daily';shell!.dataset.playMode=playMode;
  shell!.querySelectorAll<HTMLButtonElement>('[data-doku-play-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.dokuPlayMode===playMode)));
  const levels=shell!.querySelector<HTMLFieldSetElement>('.doku-difficulties')!;levels.hidden=daily;levels.disabled=daily;
  shell!.querySelector<HTMLElement>('.doku-personal')!.hidden=daily;el('daily-card').hidden=!daily;el('free-card').hidden=daily;
  el('daily-status').textContent=dailyStatus;
  if(!daily){dailyPreview.hide();showFreePreview();}
  else{freePreview.hide();if(dailyStatus)dailyPreview.waiting(dailyStatus===dailyCopy.loading);else if(dailyTask)void dailyPreview.show(dailyTask,dailyOwnRun(dailyTask));}
  el('daily-saved').hidden=!dailyRun?.daily||dailyRun.daily.day===dailyTask?.day;
  if(dailyRun?.daily)el('daily-saved').textContent=dailyCopy.saved+' · '+dailyDate(dailyRun.daily.day,lang)+' · '+c[dailyRun.difficulty];
  el('start').querySelector('[data-doku-start-label]')!.textContent=started&&!finished(run)?c.resume:daily?dailyCopy.start:c.play;
  el('new').querySelector('[data-doku-new-label]')!.textContent=daily?(dailyRun?.daily&&dailyTask&&dailyRun.daily.day!==dailyTask.day?dailyCopy.today:dailyCopy.retry):c.newGame;
  for(const id of ['start','new'])el<HTMLButtonElement>(id).disabled=dailyBusy;
 }
 async function refreshDaily(quiet=false){
  const request=++dailyRequest;if(!quiet){dailyStatus=dailyCopy.loading;syncPlayMode();}
  try{const task=await dailyApi.daily();if(request!==dailyRequest)return null;dailyTask=task;dailyStatus='';syncPlayMode();return task;}
  catch{if(request===dailyRequest){dailyStatus=dailyCopy.unavailable;syncPlayMode();}return null;}
 }
 function choosePlayMode(next:'random'|'daily'){
  if(next===playMode||entry.open||settingsDialog.open||replace.open||gameExitOpen()||leaderboard.open)return;
  pause();dailyRequest++;dailyAttempt++;dailyBusy=false;playMode=next;
  run=next==='daily'?(dailyRun??createRun('easy',0)):freeRun;started=next==='daily'?!!dailyRun:freeStarted;
  selected=Math.max(0,run.values.findIndex((v,i)=>!v&&!run.givens[i]));noteMode=false;clearHint();pause();
  if(next==='daily')void refreshDaily();
 }
 function installRun(next:Run){
  cancelCelebration();el('result').hidden=true;overlay.dataset.screen='menu';run=next;
  if(!run.daily)for(const input of shell!.querySelectorAll<HTMLInputElement>('input[name=doku-level]'))input.checked=input.value===run.difficulty;
  leaderboard.close();leaderboard.start(run);started=true;selected=run.givens.findIndex(v=>!v);noteMode=false;clearHint();setStatus('');save();syncPlayMode();resume();
 }
 async function startDailyAttempt(previous?:Run){
  if(dailyBusy)return;const attempt=++dailyAttempt;dailyBusy=true;syncPlayMode();
  const task=previous?dailyRunTask(previous):await refreshDaily();
  if(attempt!==dailyAttempt)return;dailyBusy=false;syncPlayMode();
  if(document.hidden||!document.hasFocus())return;
  if(!task||playMode!=='daily'||entry.open||settingsDialog.open||replace.open||gameExitOpen()||!information.accepted)return;
  const next=createRun(task.difficulty,task.seed);next.daily={day:task.day,ruleset:'sudoku-v1'};installRun(next);
 }
 function saveSettings(){write(settingsKey,JSON.stringify({mode,pieceStyle,boardMaterial,...audio.channels,...background}));storageMessage();}
 function syncAudio(){const channels=audio.channels;for(const input of shell!.querySelectorAll<HTMLInputElement>('[data-doku-audio]'))input.checked=channels[input.dataset.dokuAudio as 'sound'|'music'];shell!.dataset.sound=String(channels.sound);shell!.dataset.music=String(channels.music);}
 function syncBackground(){
  shell!.dataset.background=background.background;backdrop.apply(background);
  audio.setBackground(background.background);shell!.dataset.musicTrack=audio.musicTrack;
  const name=backgroundName(background.background,lang,c.noBackground),record=dokuBackground(background.background);
  for(const prefix of ['settings-background']){
   const preview=el<HTMLImageElement>(prefix+'-preview');el(prefix+'-current').textContent=name;preview.hidden=!record;
   if(record){const src=backgroundAsset(record.id,'thumb');if(preview.getAttribute('src')!==src)preview.src=src;}else preview.removeAttribute('src');
  }
  for(const input of shell!.querySelectorAll<HTMLInputElement>('input[name=doku-background]'))input.checked=input.value===background.background;
  const motion=el<HTMLInputElement>('background-motion');motion.checked=background.backgroundMotion&&!reducedMotion.matches;motion.disabled=!record||reducedMotion.matches;
  el('background-reduced').hidden=!record||!reducedMotion.matches;
 }
 function setStatus(text:string){
  // Validation feedback uses the floating toast, never the inline help area.
  el('status').textContent=text===c.checkBad?'':text;
  if(text===c.checkBad)showToast(text,'warning');
 }
 function dismissToast(immediate=true){
  window.clearTimeout(toastTimer);window.clearTimeout(toastClearTimer);toastTimer=toastClearTimer=undefined;
  el('toast').dataset.visible='false';
  const clear=()=>{el('toast-message').textContent='';toastClearTimer=undefined;};
  if(immediate||reducedMotion.matches)clear();else toastClearTimer=window.setTimeout(clear,180);
 }
 function showToast(text:string,kind:'success'|'warning'='success'){
  dismissToast();el('toast').dataset.kind=kind;el('toast-message').textContent=text;el('toast').dataset.visible='true';
  toastTimer=window.setTimeout(()=>dismissToast(false),3000);
 }

 function active(){return playing&&!leaderboard.open&&!settingsDialog.open&&!entry.open&&!replace.open&&!gameExitOpen();}
 function canConfigure(){return settingsDialog.open&&!entry.open&&!replace.open&&!gameExitOpen();}
 function renderSettingsPreview(){el('settings-preview').innerHTML=Array.from({length:9},(_,i)=>`<span class="doku-preview-cell">${token(i+1,mode)}</span>`).join('');}
 // The gallery belongs to settings; closing restores the prior game/menu state.
 function closeSettingsBackgrounds(focus=false){
  settingsBackgroundOpen=false;backgroundPanel.hidden=true;
  el('settings-main').hidden=false;el('settings-background-host').hidden=true;el('settings-background-back').hidden=true;
  el('settings-background-open').setAttribute('aria-expanded','false');el('settings-title').textContent=c.preferences;settingsDialog.dataset.screen='settings';
  settingsDialog.scrollTop=0;if(focus)el('settings-background-open').focus({preventScroll:true});
 }
 function openSettingsBackgrounds(){
  if(!canConfigure()||settingsBackgroundOpen)return;
  settingsBackgroundOpen=true;backgroundPanel.hidden=false;
  el('settings-main').hidden=true;el('settings-background-host').hidden=false;el('settings-background-back').hidden=false;
  el('settings-background-open').setAttribute('aria-expanded','true');el('settings-title').textContent=c.chooseBackground;settingsDialog.dataset.screen='backgrounds';
  settingsDialog.scrollTop=0;el('settings-title').focus({preventScroll:true});
 }
 function dismissSettings(){settingsReturn=null;closeSettingsBackgrounds();if(settingsDialog.open)settingsDialog.close();el('settings-open').setAttribute('aria-expanded','false');}
 function openSettings(){
  if(settingsDialog.open||entry.open||replace.open||gameExitOpen()||leaderboard.open||celebrating)return;
  settingsReturn={playing,state:shell!.dataset.state??'paused',focus:document.activeElement as HTMLElement|null,scroll:stage.scrollTop};
  dismissToast();cancelCheck();accrueHintTime();suspendPlay();save();play.inert=true;shell!.dataset.state='settings';
  renderSettingsPreview();settingsDialog.showModal();el('settings-open').setAttribute('aria-expanded','true');el('settings-title').focus({preventScroll:true});
 }
 settingsDialog.addEventListener('close',()=>{
  closeSettingsBackgrounds();
  const origin=settingsReturn;settingsReturn=null;el('settings-open').setAttribute('aria-expanded','false');if(!origin)return;
  if(entry.open||replace.open||gameExitOpen()||(origin.playing&&(document.hidden||!document.hasFocus()))){pause();return;}
  shell!.dataset.state=origin.state;play.inert=!origin.playing;lastTime=performance.now();
  if(origin.playing){playing=true;lastTime=performance.now();audio.setActive(true);}
  render();stage.scrollTop=origin.scroll;
  (origin.focus?.isConnected?origin.focus:el('settings-open')).focus({preventScroll:true});
 });
 settingsDialog.addEventListener('cancel',event=>{
  if(settingsBackgroundOpen){event.preventDefault();closeSettingsBackgrounds(true);}
 });
 settingsDialog.addEventListener('keydown',event=>{
  if(event.key!=='Tab'||!settingsDialog.open)return;
  const controls=Array.from(settingsDialog.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled)')).filter(control=>control.getClientRects().length);
  const first=controls[0],last=controls.at(-1);if(!first||!last)return;
  if(event.shiftKey&&(document.activeElement===first||document.activeElement===el('settings-title'))){event.preventDefault();last.focus();}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
 });
 function dismissCheckFeedback(){
  checkedMistakes=[];el('clear-wrong').hidden=true;
  if(!bad.size)return;
  // Discard solution-based check/hint marks, but retain ordinary duplicate
  // warnings that already existed independently of an explicit check.
  const duplicates=new Set(conflicts(run.values));
  for(const i of bad){cells[i].classList.toggle('error',duplicates.has(i));cells[i].setAttribute('aria-invalid',String(duplicates.has(i)));}
  bad.clear();
 }
 function cancelCheck(preserveResult=false){
  if(!preserveResult)dismissCheckFeedback();
  window.clearTimeout(checkTimer);checkTimer=undefined;checking=false;shell!.dataset.checking='false';
  el('board').setAttribute('aria-busy','false');el<HTMLButtonElement>('check').disabled=false;
  for(const cell of cells)cell.classList.remove('check-scan');
 }
 function clearHint(){
  dismissToast();cancelCheck();pending=null;el('hint-panel').hidden=true;play.hidden=false;
  if(hintOrigin!==null){selected=hintOrigin;hintOrigin=null;}
  if(hintScroll!==null){stage.scrollTop=hintScroll;hintScroll=null;}
 }
 function accrueHintTime(){if(el('hint-panel').hidden||settingsDialog.open)return;const now=performance.now();run.elapsed+=Math.max(0,Math.min(5000,now-lastTime));lastTime=now;el('time').textContent=time(run.elapsed);}
 function backFromHint(){if(el('hint-panel').hidden)return;accrueHintTime();clearHint();resume();el('hint').focus({preventScroll:true});}
 function suspendPlay(){
  audio.setActive(false);
  if(playing){run.elapsed+=Math.max(0,Math.min(5000,performance.now()-lastTime));playing=false;}
 }
 function showHint(){
  const hint=pending;if(!hint)return;
  hintOrigin=selected;hintScroll=stage.scrollTop;selected=hint.cell;renderHint();
  suspendPlay();lastTime=performance.now();save();render();play.hidden=true;play.inert=true;el('hint-panel').hidden=false;overlay.hidden=true;shell!.dataset.state='hint';stage.scrollTop=0;
  void audio.cue('hint');el('hint-title').focus({preventScroll:true});
 }
 function renderHint(){
  const hint=pending;if(!hint)return;el('hint-steps').replaceChildren();el('hint-board').replaceChildren();
  shell!.querySelectorAll<HTMLElement>('[data-hint-column]').forEach(label=>{label.dataset.active=String(Number(label.dataset.hintColumn)===hint.cell%9+1);});
  shell!.querySelectorAll<HTMLElement>('[data-hint-row]').forEach(label=>{label.dataset.active=String(Number(label.dataset.hintRow)===Math.floor(hint.cell/9)+1);});
  const unitName=(unit:number)=>`${unit<9?c.row:unit<18?c.column:c.block} ${unit%9+1}`;
  const evidence=hintEvidence(run.values,hint.steps);
  const focus=new Set(hint.steps.flatMap(step=>step.cells)),removed=new Set(hint.steps.flatMap(step=>step.remove?.map(item=>item.cell)??[]));
  for(let i=0;i<81;i++){
   const cell=document.createElement('span');cell.className='doku-hint-cell';cell.dataset.hintCell=String(i);
   cell.classList.toggle('given',!!run.givens[i]);cell.classList.toggle('related',PEERS[hint.cell].includes(i));cell.classList.toggle('focus',focus.has(i));cell.classList.toggle('removed',removed.has(i));cell.classList.toggle('target',i===hint.cell);
   cell.innerHTML=i===hint.cell?'<span class="doku-hint-target-mark">?</span>':token(run.values[i],mode);el('hint-board').append(cell);
  }
  for(const proof of evidence){
   const step=proof.step,li=document.createElement('li'),reason=document.createElement('p');
   const values={value:label(step.value??hint.value),row:Math.floor((step.cell??hint.cell)/9)+1,col:(step.cell??hint.cell)%9+1,unit:step.unit===undefined?'':unitName(step.unit)};
   reason.textContent=step.kind==='single'?format(proof.initial.length===proof.remaining.length?c.hintSingleDirect:c.hintSingleDerived,values):step.kind==='hidden'?format(c.hintHiddenAt,values):c[step.kind];li.append(reason);
   const details=document.createElement('div');details.className='doku-hint-evidence';
   const fact=(text:string,kind?:string)=>{const p=document.createElement('p');p.textContent=text;if(kind)p.dataset.hintFact=kind;details.append(p);};
   for(const unit of proof.units)fact(format(step.kind==='single'?c.hintUnitMissing:c.hintUnitValues,{unit:unitName(unit.unit),values:(step.kind==='single'?unit.missing:unit.values).map(label).join(', ')||c.none}));
   if(step.kind==='single'){
    if(proof.initial.length!==proof.remaining.length)fact(format(c.hintInitial,{values:proof.initial.map(label).join(', ')}));
    if(proof.blockAlternatives.length)fact(format(c.hintSingleOtherPositions,{value:label(step.value!),cells:proof.blockAlternatives.map(position).join('; ')}),'alternatives');
    fact(format(c.hintRemaining,{values:proof.remaining.map(label).join(', ')}),'remaining');
   }else if(step.kind==='hidden')fact(format(c.hintPositions,{value:label(step.value!),cells:proof.positions.map(position).join('; ')}));
   if(details.childElementCount)li.append(details);
   if(step.remove?.length){const command=document.createElement('b');command.textContent=format(c.hintRemove,{value:step.digits.map(label).join(', '),cells:step.remove.map(r=>`(${Math.floor(r.cell/9)+1}, ${r.cell%9+1})`).join(', ')});li.append(command);}
   el('hint-steps').append(li);
  }
  el('hint-value').innerHTML=token(hint.value,mode);el('hint-place').textContent=format(c.hintPlace,{value:label(hint.value),row:Math.floor(hint.cell/9)+1,col:hint.cell%9+1});
 }
 function checkEntries(){
  if(!active()||checking)return;
  clearHint();run.checks++;setStatus('');save();render();
  const queue=run.values.flatMap((v,i)=>v?[i]:[]);
  const inspect=(i:number)=>{
   if(run.values[i]!==run.solution[i]){bad.add(i);cells[i].classList.add('error');cells[i].setAttribute('aria-invalid','true');}
  };
  const finish=()=>{cancelCheck(true);checkedMistakes=[...bad].filter(i=>!run.givens[i]);el('clear-wrong').hidden=!checkedMistakes.length;setStatus(bad.size?c.checkBad:'');if(!bad.size)showToast(c.checkGood);void audio.cue(bad.size?'conflict':'good');render();};
  // Respect reduced motion and never let a delayed result outlive an edit,
  // a pause or the current puzzle. One timer drives the overlapping light sweep.
  checking=true;shell!.dataset.checking='true';el('board').setAttribute('aria-busy','true');el<HTMLButtonElement>('check').disabled=true;
  let cursor=0;
  const step=()=>{
   if(!active()){cancelCheck();return;}
   if(reducedMotion.matches){for(const i of queue.slice(cursor))inspect(i);finish();return;}
   const i=queue[cursor++];
   if(i===undefined){finish();return;}
   cells[i].classList.add('check-scan');inspect(i);
   checkTimer=window.setTimeout(cursor<queue.length?step:finish,cursor<queue.length?40:280);
  };
  if(reducedMotion.matches)step();else checkTimer=window.setTimeout(step,40);
 }
 function renderStats(){
  el('stats').replaceChildren();
  for(const d of ['easy','medium','hard'] as const){
   const card=document.createElement('div');card.className='doku-stat';
   for(const text of [c[d],`${c.solved}: ${stats[d].solved}`,c.best,stats[d].best?time(stats[d].best):c.none]){const item=document.createElement(card.children.length%2?'b':'span');item.textContent=text;card.append(item);}el('stats').append(card);
  }
 }
 function render(){
  const errors=new Set([...conflicts(run.values),...bad]),value=run.values[selected],hints=new Set(pending?.steps.flatMap(s=>s.cells)??[]);
  for(let i=0;i<81;i++){
   const cell=cells[i],v=run.values[i],notes=digits(run.notes[i]);
   cell.classList.toggle('given',!!run.givens[i]);cell.classList.toggle('selected',i===selected);cell.classList.toggle('related',PEERS[selected].includes(i));cell.classList.toggle('same',!!v&&v===value);cell.classList.toggle('error',errors.has(i));cell.classList.toggle('hint-cell',hints.has(i));
   cell.dataset.value=String(v);cell.dataset.given=String(!!run.givens[i]);cell.setAttribute('aria-selected',String(i===selected));cell.setAttribute('aria-readonly',String(!!run.givens[i]));cell.setAttribute('aria-invalid',String(errors.has(i)));cell.tabIndex=i===selected?0:-1;
   cell.setAttribute('aria-label',`${position(i)}: ${v?label(v):c.empty}${run.givens[i]?', '+c.given:''}${!v&&notes.length?', '+c.candidates+': '+notes.map(label).join(', '):''}`);
   renderToken(cell,v?token(v,mode):notes.length?`<span class="doku-notes-grid" aria-hidden="true">${Array.from({length:9},(_,n)=>`<span>${run.notes[i]&(1<<n)?token(n+1,mode):''}</span>`).join('')}</span>`:'');
   const ring=cell.querySelector('.doku-selection-ring');
   if(i===selected){if(!ring)cell.insertAdjacentHTML('beforeend',selectionRing);}else ring?.remove();
  }
  const counts=placedValueCounts(run.values),solved=finished(run);
  for(const key of keys){const v=Number(key.dataset.value),complete=counts[v]>=9;renderToken(key.querySelector<HTMLElement>('[data-token]')!,token(v,mode));key.setAttribute('aria-label',mode==='numbers'?String(v):`${v}: ${label(v)}`);key.dataset.complete=String(complete);key.disabled=!playing||solved||complete;}
  for(const button of shell!.querySelectorAll<HTMLButtonElement>('[data-doku-mode]'))button.setAttribute('aria-pressed',String(button.dataset.dokuMode===mode));
  for(const button of shell!.querySelectorAll<HTMLButtonElement>('[data-doku-piece-style]'))button.setAttribute('aria-pressed',String(button.dataset.dokuPieceStyle===pieceStyle));
  for(const button of shell!.querySelectorAll<HTMLButtonElement>('[data-doku-board-material]'))button.setAttribute('aria-pressed',String(button.dataset.dokuBoardMaterial===boardMaterial));
  el<HTMLButtonElement>('undo').disabled=!run.history.length||finished(run);
  el<HTMLButtonElement>('check').disabled=checking;
  el<HTMLButtonElement>('notes').setAttribute('aria-pressed',String(noteMode));
  el('filled').textContent=run.values.filter(Boolean).length+' / 81';el('time').textContent=time(run.elapsed);el('difficulty').textContent=c[run.difficulty];
  shell!.dataset.mode=mode;shell!.dataset.pieceStyle=pieceStyle;shell!.dataset.boardMaterial=boardMaterial;shell!.dataset.difficulty=run.difficulty;shell!.dataset.hints=String(run.hints);shell!.dataset.assisted=String(assisted(run));
 }
 function cancelCelebration(){
  window.clearTimeout(celebrationTimer);celebrationTimer=undefined;celebrating=false;shell!.dataset.celebrating='false';celebrationWrongCount=0;
 }
 function finishCelebration(){
  const wrong=celebrationWrongCount;
  if(!wrong){showResult();return;}
  // A full board is not necessarily a win. Reveal only the count, never the
  // solution positions or the bulk-delete action from an explicit check.
  cancelCelebration();resume();
  if(active()){
   showToast(format(wrong===1?c.fullWrongOne:c.fullWrongMany,{count:wrong}),'warning');
   void audio.cue('conflict');
  }
 }
 function showResult(){
  if(!finished(run))return;
  pause(true);el('main-menu').hidden=true;el('result').hidden=false;overlay.dataset.screen='result';
  el('result-body').textContent=el('menu-body').textContent;
  el('again').setAttribute('aria-label',run.daily?dailyCopy.retry+' · '+dailyDate(run.daily.day,lang):c.playAgain);el('again').title=run.daily?dailyCopy.retry+' · '+dailyDate(run.daily.day,lang):c.playAgain+' · '+c[run.difficulty];el('again').focus({preventScroll:true});
  void leaderboard.offer(run);
 }
 function pause(won=finished(run)){
  const fromGame=overlay.hidden||el('main-menu').hidden;
  leaderboard.close();dismissSettings();
  if(!el('hint-panel').hidden){accrueHintTime();clearHint();}
  cancelCelebration();dismissToast();cancelCheck();suspendPlay();el('main-menu').hidden=false;el('result').hidden=true;overlay.dataset.screen='menu';
  overlay.hidden=false;shell!.dataset.state=won?'won':started?'paused':'ready';
  overlay.scrollTop=0;
  play.inert=true;
  el('menu-title').textContent=won?c.won:started?c.paused:c.ready;
  el('menu-body').textContent=won?`${c.wonBody} ${time(run.elapsed)} · ${assisted(run)?c.assisted:c.unassisted}`:c.pitch;
  el('start').querySelector('[data-doku-start-label]')!.textContent=started&&!won?c.resume:c.play;
  save();render();renderStats();syncPlayMode();
  if(fromGame&&playMode==='daily'&&!document.hidden)void refreshDaily(true);
 }
 function resume(){
  if(entry.open||settingsDialog.open||replace.open||gameExitOpen()||leaderboard.open)return;
  if(!information.accepted){information.request(()=>resume());return;}
  if(!el('hint-panel').hidden){accrueHintTime();clearHint();}
  if(!started||finished(run)){newPuzzle();return;}
  if(musicRun!==run){audio.beginGame(background.background);musicRun=run;}
  shell!.dataset.musicTrack=audio.musicTrack;
  overlay.hidden=true;playing=true;lastTime=performance.now();shell!.dataset.state='playing';play.inert=false;render();cells[selected].focus({preventScroll:true});audio.setActive(true);
 }
 function newPuzzle(sameDifficulty?:Difficulty,previousDaily?:Run){
  if(entry.open||settingsDialog.open||replace.open||gameExitOpen()||leaderboard.open)return;
  if(!information.accepted){information.request(()=>newPuzzle(sameDifficulty,previousDaily));return;}
  if(playMode==='daily'){void startDailyAttempt(previousDaily);return;}
  const choice=shell!.querySelector<HTMLInputElement>('input[name=doku-level]:checked')?.value;
  const difficulty:Difficulty=sameDifficulty??(choice==='medium'||choice==='hard'?choice:'easy');
  const seed=Math.floor(Math.random()*0xffffffff);
  installRun(createRun(difficulty,seed===run.seed?(seed+1)>>>0:seed));
 }
 function completed(){
  if(run.values.some(v=>!v)||celebrating||!el('result').hidden)return;
  const wrong=run.values.reduce((count,v,i)=>count+Number(v!==run.solution[i]),0);
  dismissToast();cancelCheck();suspendPlay();celebrationWrongCount=wrong;
  if(!wrong){
   if(!run.counted&&!run.daily){const s=stats[run.difficulty];s.solved++;if(assisted(run))s.helped++;else {const ms=Math.max(1,run.elapsed);s.best=s.best?Math.min(s.best,ms):ms;}run.counted=true;write(STATS_KEY,JSON.stringify(stats));}
   if(run.daily)run.counted=true;
  }
  save();render();play.inert=true;setStatus('');overlay.hidden=true;
  if(!wrong&&!document.hidden)void audio.cue('win');
  if(reducedMotion.matches){finishCelebration();return;}
  celebrating=true;shell!.dataset.state='celebrating';shell!.dataset.celebrating='true';
  el('pause').focus({preventScroll:true});
  celebrationTimer=window.setTimeout(finishCelebration,CELEBRATION_DURATION_MS);
 }
 function input(value:number,forceCell=selected,forceNormal=false){
  if(!active())return;
  cancelCheck();
  if(run.givens[forceCell]){setStatus(c.fixed);return;}
  clearHint();if(enter(run,forceCell,value,forceNormal?false:noteMode)){selected=forceCell;const conflict=conflicts(run.values).length>0;setStatus(conflict?c.conflict:'');void audio.cue(value===0?'erase':noteMode&&!forceNormal?'note':conflict?'conflict':'place',value);save();render();completed();}
 }
 function select(cell:number,focus=false,confirm=false){cancelCheck();if(cell!==selected||confirm)void audio.cue('select');selected=Math.max(0,Math.min(80,cell));render();if(focus)cells[selected].focus({preventScroll:true});setStatus(run.givens[selected]?c.fixed:'');}
 bindDokuTap(el('board'),'[data-cell]',cell=>{if(active())select(Number(cell.dataset.cell),false,true);});
 bindDokuTap(el('keypad'),'[data-value]',key=>input(Number(key.dataset.value)));
 el('erase').addEventListener('click',()=>input(0,selected,true));
 el('undo').addEventListener('click',()=>{if(active()&&undo(run)){clearHint();render();save();setStatus(c.undo);void audio.cue('undo');completed();}});
 el('notes').addEventListener('click',()=>{if(active()){cancelCheck();noteMode=!noteMode;render();void audio.cue('note');setStatus(noteMode?c.noteOn:c.noteOff);}});
 el('check').addEventListener('click',checkEntries);
 el('clear-wrong').addEventListener('click',()=>{
  if(!active()||!checkedMistakes.length)return;
  const checked=[...checkedMistakes];clearHint();
  if(clearIncorrectEntries(run,checked)){setStatus('');save();render();void audio.cue('erase');}
  el('check').focus({preventScroll:true});
 });
 el('hint').addEventListener('click',()=>{
  if(!active()||pending)return;
  dismissToast();cancelCheck();bad=new Set(run.values.flatMap((v,i)=>v&&v!==run.solution[i]?[i]:[]));
  run.hints++;
  if(bad.size){setStatus(c.checkBad);void audio.cue('conflict');render();save();return;}
  pending=nextHint(run.values);if(!pending){setStatus(c.checkBad);render();save();return;}
  showHint();
 });
 el('hint-back').addEventListener('click',backFromHint);
 el('apply-hint').addEventListener('click',()=>{
  if(!pending||el('hint-panel').hidden||entry.open||replace.open||gameExitOpen())return;
  const hint=pending;accrueHintTime();clearHint();resume();input(hint.value,hint.cell,true);
  if(playing){cells[hint.cell].focus({preventScroll:true});cells[hint.cell].scrollIntoView({block:'nearest'});}
 });
 const appearanceChanged=()=>{saveSettings();render();renderSettingsPreview();if(!el('hint-panel').hidden)renderHint();};
 for(const button of shell.querySelectorAll<HTMLButtonElement>('[data-doku-mode]'))button.addEventListener('click',()=>{if(!canConfigure())return;mode=button.dataset.dokuMode as DisplayMode;appearanceChanged();});
 for(const button of shell.querySelectorAll<HTMLButtonElement>('[data-doku-piece-style]'))button.addEventListener('click',()=>{if(!canConfigure())return;pieceStyle=pieceStylePreference(button.dataset.dokuPieceStyle);appearanceChanged();});
 for(const button of shell.querySelectorAll<HTMLButtonElement>('[data-doku-board-material]'))button.addEventListener('click',()=>{if(!canConfigure())return;boardMaterial=boardMaterialPreference(button.dataset.dokuBoardMaterial);appearanceChanged();});
 el('settings-open').addEventListener('click',openSettings);
 el('settings-background-open').addEventListener('click',openSettingsBackgrounds);
 el('settings-background-back').addEventListener('click',()=>closeSettingsBackgrounds(true));
 for(const id of ['settings-close','settings-done'])el(id).addEventListener('click',()=>settingsDialog.close());
 for(const input of shell.querySelectorAll<HTMLInputElement>('input[name=doku-background]')){
  const choose=()=>{
   if(!input.checked||!canConfigure()||!settingsBackgroundOpen)return;
   background={...background,background:dokuBackground(input.value)?.id??'none'};syncBackground();saveSettings();
   // Restore the state from before settings: playing resumes, paused stays paused.
   settingsDialog.close();
  };
  input.addEventListener('change',choose); // Native radio/arrow-key selection.
  input.addEventListener('click',choose); // Selecting the already checked image also closes.
  input.addEventListener('keydown',event=>{
   if(['Space','Enter','NumpadEnter'].includes(event.code)){event.preventDefault();input.click();}
  });
 }
 el('background-motion').addEventListener('change',()=>{background.backgroundMotion=el<HTMLInputElement>('background-motion').checked;syncBackground();saveSettings();});
 for(const input of shell.querySelectorAll<HTMLInputElement>('[data-doku-audio]'))input.addEventListener('change',()=>{const channel=input.dataset.dokuAudio;if(channel!=='sound'&&channel!=='music')return;audio.setChannels({...audio.channels,[channel]:input.checked});syncAudio();saveSettings();if(channel==='sound'&&audio.channels.sound)void audio.cue('note');});
 async function fullscreen(){
  cancelCheck();
  try{if(document.fullscreenElement)await document.exitFullscreen();else await shell!.requestFullscreen();}
  catch{setStatus(c.fullscreenError);if(!overlay.hidden)el('menu-body').textContent=c.fullscreenError;}
 }
 const fullscreenButton=shell.querySelector<HTMLButtonElement>('[data-doku-fullscreen]')!;
 fullscreenButton.addEventListener('click',fullscreen);
 document.addEventListener('fullscreenchange',()=>{const active=String(document.fullscreenElement===shell);fullscreenButton.setAttribute('aria-pressed',active);shell!.dataset.fullscreen=active;});
 el('pause').addEventListener('click',()=>{if(playing||celebrating||!el('result').hidden||!el('hint-panel').hidden)pause();else resume();});el('start').addEventListener('click',resume);
 el('again').addEventListener('click',()=>{if(!el('result').hidden&&finished(run))newPuzzle(run.difficulty,run.daily?run:undefined);});
 el('result-menu').addEventListener('click',()=>{pause(true);el('menu-title').focus({preventScroll:true});});
 el('new').addEventListener('click',()=>{
  if(!started||finished(run)){newPuzzle();return;}
  pause();operation='new';el('replace-title').textContent=c.replaceTitle;el('replace-body').textContent=playMode==='daily'?dailyCopy.replace:c.replaceBody;el('replace-confirm').textContent=c.replace;replace.showModal();
 });
 el('clear').addEventListener('click',()=>{pause();operation='clear';el('replace-title').textContent=c.clearTitle;el('replace-body').textContent=dailyCopy.clear;el('replace-confirm').textContent=c.clear;replace.showModal();});
 el('replace-cancel').addEventListener('click',()=>replace.close());
 el('replace-confirm').addEventListener('click',()=>{
  replace.close();if(operation==='new'){newPuzzle();return;}
  for(const key of [RUN_KEY,DAILY_RUN_KEY,STATS_KEY,settingsKey])remove(key);
  for(const s of Object.values(stats)){s.solved=0;s.helped=0;s.best=0;}
  dailyRequest++;dailyAttempt++;dailyBusy=false;dailyRun=null;playMode='random';freeStarted=false;
  run=freeRun=createRun('easy',Math.floor(Math.random()*0xffffffff));started=false;mode='colors';pieceStyle=pieceStylePreference(null);boardMaterial=boardMaterialPreference(null);background=backgroundPreferences(null);syncBackground();audio.setChannels({sound:true,music:true});syncAudio();noteMode=false;selected=run.givens.findIndex(v=>!v);clearHint();pause();el('menu-body').textContent=c.cleared;
  for(const input of shell!.querySelectorAll<HTMLInputElement>('input[name=doku-level]'))input.checked=input.value==='easy';
  freePreview.invalidate();syncPlayMode();
 });
 const information=createGameInformation(entry,()=>pause());
 const leaderboard=createDokuLeaderboardMenu(shell,lang,{run:()=>run,mode:()=>playMode,allowed:()=>information.accepted&&!gameExitOpen(),save,published:()=>{dailyPreview.invalidate();freePreview.invalidate();syncPlayMode();}});
 shell.querySelectorAll<HTMLButtonElement>('[data-doku-play-mode]').forEach(button=>button.addEventListener('click',()=>choosePlayMode(button.dataset.dokuPlayMode as 'random'|'daily')));
 shell.querySelectorAll<HTMLInputElement>('input[name=doku-level]').forEach(input=>input.addEventListener('change',()=>syncPlayMode()));
 el('board-open').addEventListener('click',()=>{pause();leaderboard.show(undefined,{difficulty:chosenDifficulty(),period:'all'});});
 el('free-reload').addEventListener('click',()=>{freePreview.invalidate();showFreePreview();});
 el('daily-board-open').addEventListener('click',()=>{pause();leaderboard.show(dailyTask??undefined);});
 el('daily-reload').addEventListener('click',()=>{if(playMode==='daily')void refreshDaily();});
 el('privacy').addEventListener('click',()=>{pause();information.review(()=>el('privacy').focus({preventScroll:true}));});
 // Autosaved puzzles can leave directly. If storage is blocked, the common X
 // confirmation protects the only remaining in-memory copy instead.
 connectGameExit(shell,{hasProgress:()=>started&&!finished(run)&&!storageOK,pause:()=>pause()});
 document.addEventListener('keydown',event=>{
  const target=event.target as HTMLElement;
  if(entry.open||replace.open||settingsDialog.open||gameExitOpen()||leaderboard.open)return;
  // Let focused action buttons handle Space natively (including the header gear).
  // Space on the puzzle itself remains the established pause shortcut.
  if(event.code==='Space'&&target.closest('button:not(.doku-cell),a,summary,input,select,textarea'))return;
  if(celebrating||!el('result').hidden){
   if(['Escape','KeyP'].includes(event.code)||(event.code==='Space'&&(celebrating||!target.closest('button')))){event.preventDefault();pause();el('menu-title').focus({preventScroll:true});}
   return;
  }
  if(!el('hint-panel').hidden){
   if(event.code==='Escape'){event.preventDefault();backFromHint();}
   else if(['Space','KeyP'].includes(event.code)&&!target.closest('button')){event.preventDefault();pause();}
   return;
  }
  if(target.closest('.doku-menu')||target.matches('input,select,textarea'))return;
  if((event.ctrlKey||event.metaKey)&&event.code==='KeyZ'){if(active()){event.preventDefault();el('undo').click();}return;}
  if(event.ctrlKey||event.metaKey||event.altKey)return;
  if(['Space','KeyP','Escape'].includes(event.code)&&!target.closest('.doku-tools button')){event.preventDefault();if(playing)pause();else resume();return;}
  if(!active())return;
  if(/^[1-9]$/.test(event.key)){event.preventDefault();input(Number(event.key));}
  else if(['Delete','Backspace'].includes(event.key)){event.preventDefault();input(0,selected,true);}
  else if(event.code==='KeyN'){event.preventDefault();el('notes').click();}
  else if(event.key.startsWith('Arrow')){event.preventDefault();const r=Math.floor(selected/9),col=selected%9;select(event.key==='ArrowLeft'?r*9+Math.max(0,col-1):event.key==='ArrowRight'?r*9+Math.min(8,col+1):event.key==='ArrowUp'?Math.max(0,r-1)*9+col:Math.min(8,r+1)*9+col,true);}
 });
 const tick=window.setInterval(()=>{if(!el('hint-panel').hidden&&!settingsDialog.open){accrueHintTime();save();}if(active()){const now=performance.now(),dt=Math.max(0,Math.min(5000,now-lastTime));run.elapsed+=dt;lastTime=now;saveElapsed+=dt;el('time').textContent=time(run.elapsed);if(saveElapsed>10000){saveElapsed=0;save();}}},1000);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&(playing||celebrating||(!el('hint-panel').hidden&&!settingsDialog.open)))pause();});
 window.addEventListener('blur',()=>{if(playing||celebrating||(!el('hint-panel').hidden&&!settingsDialog.open))pause();});
 reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches&&celebrating)finishCelebration();});
 window.addEventListener('pagehide',event=>{pause();if(!event.persisted){window.clearInterval(tick);audio.dispose();backdrop.dispose();}});
 const picked=shell.querySelector<HTMLInputElement>(`input[name=doku-level][value=${run.difficulty}]`);if(picked)picked.checked=true;
 syncAudio();syncBackground();if(finished(run))showResult();else pause();
 if(new URLSearchParams(location.search).get('mode')==='daily')choosePlayMode('daily');
 information.request(()=>el('start').focus({preventScroll:true}));
}
