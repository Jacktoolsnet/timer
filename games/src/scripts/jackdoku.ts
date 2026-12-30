import {ACK_KEY,ACK_VERSION,RUN_KEY,STATS_KEY,PEERS,assisted,conflicts,createRun,digits,enter,finished,nextHint,restore,serialize,undo,type Difficulty,type DisplayMode,type Run} from '../lib/jackdoku-engine';
import {jackdokuCopy} from '../lib/jackdoku-copy';
import {token,transparencyPreference} from '../lib/jackdoku-view';
import {JackDokuAudio} from '../lib/jackdoku-audio';
import {JackDokuBackground,backgroundPreferences,backgroundName,dokuBackground,backgroundAsset} from '../lib/jackdoku-backgrounds';
import {connectGameExit,gameExitOpen} from '../lib/game-viewport';
import type {Language} from '../lib/i18n';
const shell=document.querySelector<HTMLElement>('#jackdoku-shell');
if(shell){
 const lang=document.documentElement.lang as Language,c=jackdokuCopy[lang]??jackdokuCopy.en;
 const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById('doku-'+id) as T;
 const overlay=el('overlay'),entry=el<HTMLDialogElement>('entry'),replace=el<HTMLDialogElement>('replace');
 const cells=Array.from(shell.querySelectorAll<HTMLButtonElement>('[data-cell]')),keys=Array.from(shell.querySelectorAll<HTMLButtonElement>('[data-value]'));
 const switches=Array.from(entry.querySelectorAll<HTMLInputElement>('input[type=checkbox]'));
 let storage:Storage|null=null,storageOK=true;try{storage=localStorage;}catch{storageOK=false;}
 const read=(key:string)=>{try{return storage?.getItem(key)??null;}catch{storageOK=false;return null;}};
 const write=(key:string,value:string)=>{try{if(!storage)throw new Error('Storage unavailable');storage.setItem(key,value);return true;}catch{storageOK=false;return false;}};
 const remove=(key:string)=>{try{storage?.removeItem(key);}catch{storageOK=false;}};
 const parsed=(key:string)=>{try{const raw=read(key);return raw&&raw.length<200000?JSON.parse(raw):null;}catch{return null;}};
 const settingsKey='jacktools.jackdoku.settings.v1',settings=parsed(settingsKey);
 const audio=new JackDokuAudio({sound:settings?.sound!==false,music:settings?.music!==false});
 let background=backgroundPreferences(settings),transparency=transparencyPreference(settings);
 const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
 const backdrop=new JackDokuBackground(el('backdrop'),reducedMotion,()=>syncBackground());
 let mode:DisplayMode=['numbers','symbols','colors'].includes(settings?.mode)?settings.mode:'numbers',noteMode=false;
 const restored=restore(read(RUN_KEY));
 let run:Run=restored??createRun('easy',Math.floor(Math.random()*0xffffffff));
 let started=!!restored,playing=false,selected=run.givens.findIndex(v=>!v),accepted=read(ACK_KEY)===ACK_VERSION;
 let checking=false,checkTimer:number|undefined;
 let bad=new Set<number>(),pending:ReturnType<typeof nextHint>=null,operation:'new'|'clear'='new',lastTime=performance.now(),saveElapsed=0;
 type Stat={solved:number;helped:number;best:number};
 const stats:Record<Difficulty,Stat>={easy:{solved:0,helped:0,best:0},medium:{solved:0,helped:0,best:0},hard:{solved:0,helped:0,best:0}},storedStats=parsed(STATS_KEY);
 for(const d of ['easy','medium','hard'] as const)for(const key of ['solved','helped','best'] as const){const v=storedStats?.[d]?.[key];if(Number.isFinite(v)&&v>=0&&v<=1e9)stats[d][key]=v;}
 const label=(v:number)=>mode==='numbers'?String(v):mode==='symbols'?c.symbolNames[v-1]:c.colorNames[v-1];
 const time=(ms:number)=>{const s=Math.floor(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
 const format=(text:string,values:Record<string,string|number>)=>Object.entries(values).reduce((s,[key,value])=>s.replaceAll('{'+key+'}',String(value)),text);
 const position=(cell:number)=>`${c.row} ${Math.floor(cell/9)+1}, ${c.column} ${cell%9+1}`;
 function storageMessage(){const message=el('storage');message.textContent=storageOK?'':c.notSaved;message.hidden=storageOK;message.dataset.failed=String(!storageOK);}
 function save(){if(started)write(RUN_KEY,serialize(run));storageMessage();}
 function saveSettings(){write(settingsKey,JSON.stringify({mode,...audio.channels,...background,transparency}));storageMessage();}
 function syncAudio(){const channels=audio.channels;el<HTMLInputElement>('sound').checked=channels.sound;el<HTMLInputElement>('music').checked=channels.music;shell!.dataset.sound=String(channels.sound);shell!.dataset.music=String(channels.music);}
 function syncTransparency(){
  const value=String(transparency),range=el<HTMLInputElement>('transparency');range.value=value;range.setAttribute('aria-valuetext',value+' %');el('transparency-value').textContent=value+' %';
  shell!.dataset.translucent=String(transparency>0);
  shell!.style.setProperty('--doku-surface-opacity',(100-transparency)+'%');
  // Control labels keep a darker scrim; coloured values retain their identity.
  shell!.style.setProperty('--doku-control-opacity',(100-transparency/2)+'%');
  shell!.style.setProperty('--doku-color-opacity',Math.max(65,100-transparency)+'%');
 }
 function syncBackground(){
  shell!.dataset.background=background.background;backdrop.apply(background);
  const name=backgroundName(background.background,lang,c.noBackground),record=dokuBackground(background.background),preview=el<HTMLImageElement>('background-preview');
  el('background-current').textContent=name;preview.hidden=!record;
  if(record){const src=backgroundAsset(record.id,'thumb');if(preview.getAttribute('src')!==src)preview.src=src;}else preview.removeAttribute('src');
  for(const input of shell!.querySelectorAll<HTMLInputElement>('input[name=doku-background]'))input.checked=input.value===background.background;
  const motion=el<HTMLInputElement>('background-motion');motion.checked=background.backgroundMotion&&!reducedMotion.matches;motion.disabled=!record||reducedMotion.matches;
  el('background-reduced').hidden=!record||!reducedMotion.matches;
 }
 function closeBackgrounds(focus=false){el('background-panel').hidden=true;el('main-menu').hidden=false;overlay.scrollTop=0;if(focus)el('background-open').focus({preventScroll:true});}
 function setStatus(text:string){el('status').textContent=text;}
 function active(){return playing&&accepted&&!entry.open&&!replace.open&&!gameExitOpen();}
 function cancelCheck(){
  window.clearTimeout(checkTimer);checkTimer=undefined;checking=false;shell!.dataset.checking='false';
  el('board').setAttribute('aria-busy','false');el<HTMLButtonElement>('check').disabled=false;
  for(const cell of cells)cell.classList.remove('check-scan');
 }
 function clearHint(){cancelCheck();pending=null;bad.clear();el('hint-panel').hidden=true;}
 function checkEntries(){
  if(!active()||checking)return;
  clearHint();run.checks++;setStatus('');save();render();
  const queue=run.values.flatMap((v,i)=>v?[i]:[]);
  const inspect=(i:number)=>{
   if(run.values[i]!==run.solution[i]){bad.add(i);cells[i].classList.add('error');cells[i].setAttribute('aria-invalid','true');}
  };
  const finish=()=>{cancelCheck();setStatus(bad.size?c.checkBad:c.checkGood);void audio.cue(bad.size?'conflict':'good');render();};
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
   cell.innerHTML=v?token(v,mode):notes.length?`<span class="doku-notes-grid" aria-hidden="true">${Array.from({length:9},(_,n)=>`<span>${run.notes[i]&(1<<n)?token(n+1,mode):''}</span>`).join('')}</span>`:'';
  }
  for(const key of keys){const v=Number(key.dataset.value);key.querySelector('[data-token]')!.innerHTML=token(v,mode);const badge=key.querySelector<HTMLElement>('[data-key]')!;badge.textContent=String(v);badge.hidden=mode!=='symbols';key.setAttribute('aria-label',mode==='numbers'?String(v):`${v}: ${label(v)}`);key.disabled=!playing||finished(run);}
  for(const button of shell!.querySelectorAll<HTMLButtonElement>('[data-doku-mode]'))button.setAttribute('aria-pressed',String(button.dataset.dokuMode===mode));
  el<HTMLButtonElement>('undo').disabled=!run.history.length||finished(run);
  el<HTMLButtonElement>('check').disabled=checking;
  el<HTMLButtonElement>('notes').setAttribute('aria-pressed',String(noteMode));
  el('filled').textContent=run.values.filter(Boolean).length+' / 81';el('time').textContent=time(run.elapsed);el('difficulty').textContent=c[run.difficulty];
  shell!.dataset.mode=mode;shell!.dataset.difficulty=run.difficulty;shell!.dataset.hints=String(run.hints);shell!.dataset.assisted=String(assisted(run));
 }
 function pause(won=finished(run)){
  cancelCheck();audio.setActive(false);closeBackgrounds();
  if(playing){run.elapsed+=Math.max(0,Math.min(5000,performance.now()-lastTime));playing=false;}
  overlay.hidden=false;shell!.dataset.state=won?'won':started?'paused':'ready';
  overlay.scrollTop=0;
  shell!.querySelector<HTMLElement>('.doku-play')!.inert=true;
  el('menu-title').textContent=won?c.won:started?c.paused:c.ready;
  el('menu-body').textContent=won?`${c.wonBody} ${time(run.elapsed)} · ${assisted(run)?c.assisted:c.unassisted}`:c.pitch;
  el('start').textContent=started&&!won?c.resume:c.play;
  save();render();renderStats();
 }
 function resume(){
  if(!accepted){showEntry();return;}
  if(!started||finished(run)){newPuzzle();return;}
  overlay.hidden=true;playing=true;lastTime=performance.now();shell!.dataset.state='playing';shell!.querySelector<HTMLElement>('.doku-play')!.inert=false;render();cells[selected].focus({preventScroll:true});audio.setActive(true);
 }
 function newPuzzle(){
  if(!accepted){showEntry();return;}
  const choice=shell!.querySelector<HTMLInputElement>('input[name=doku-level]:checked')?.value;
  const difficulty:Difficulty=choice==='medium'||choice==='hard'?choice:'easy';
  run=createRun(difficulty,Math.floor(Math.random()*0xffffffff));started=true;selected=run.givens.findIndex(v=>!v);noteMode=false;clearHint();setStatus('');save();resume();
 }
 function completed(){
  if(!finished(run))return;
  if(!run.counted){const s=stats[run.difficulty];s.solved++;if(assisted(run))s.helped++;else {const ms=Math.max(1,run.elapsed+performance.now()-lastTime);s.best=s.best?Math.min(s.best,ms):ms;}run.counted=true;write(STATS_KEY,JSON.stringify(stats));}
  pause(true);if(!document.hidden)void audio.cue('win');el('menu-title').focus({preventScroll:true});
 }
 function input(value:number,forceCell=selected,forceNormal=false){
  if(!active())return;
  if(run.givens[forceCell]){setStatus(c.fixed);return;}
  clearHint();if(enter(run,forceCell,value,forceNormal?false:noteMode)){selected=forceCell;const conflict=conflicts(run.values).length>0;setStatus(conflict?c.conflict:'');void audio.cue(value===0?'erase':noteMode&&!forceNormal?'note':conflict?'conflict':'place',value);save();render();completed();}
 }
 function select(cell:number,focus=false){if(cell!==selected)void audio.cue('select');selected=Math.max(0,Math.min(80,cell));render();if(focus)cells[selected].focus({preventScroll:true});setStatus(run.givens[selected]?c.fixed:'');}
 cells.forEach((cell,i)=>cell.addEventListener('click',()=>{if(active())select(i);}));
 keys.forEach(key=>key.addEventListener('click',()=>input(Number(key.dataset.value))));
 el('erase').addEventListener('click',()=>input(0,selected,true));
 el('undo').addEventListener('click',()=>{if(active()&&undo(run)){clearHint();render();save();setStatus(c.undo);void audio.cue('undo');completed();}});
 el('notes').addEventListener('click',()=>{if(active()){noteMode=!noteMode;render();void audio.cue('note');setStatus(noteMode?c.noteOn:c.noteOff);}});
 el('check').addEventListener('click',checkEntries);
 el('hint').addEventListener('click',()=>{
  if(!active()||pending)return;
  cancelCheck();bad=new Set(run.values.flatMap((v,i)=>v&&v!==run.solution[i]?[i]:[]));
  run.hints++;
  if(bad.size){setStatus(c.checkBad);void audio.cue('conflict');render();save();return;}
  pending=nextHint(run.values);if(!pending){setStatus(c.checkBad);render();save();return;}
  selected=pending.cell;el('hint-steps').replaceChildren();
  for(const step of pending.steps){const li=document.createElement('li');li.textContent=c[step.kind]+' '+(step.cell!==undefined?format(c.hintPlace,{value:label(step.value!),row:Math.floor(step.cell/9)+1,col:step.cell%9+1}):format(c.hintRemove,{value:step.digits.map(label).join(', '),cells:(step.remove??[]).map(r=>`(${Math.floor(r.cell/9)+1}, ${r.cell%9+1})`).join(', ')}));el('hint-steps').append(li);}
  el('hint-panel').hidden=false;void audio.cue('hint');setStatus(c.hintIntro);render();save();el('hint-panel').scrollIntoView({block:'nearest'});
 });
 el('apply-hint').addEventListener('click',()=>{if(pending&&active()){const h=pending;input(h.value,h.cell,true);if(playing){cells[h.cell].focus({preventScroll:true});cells[h.cell].scrollIntoView({block:'nearest'});}}});
 for(const button of shell.querySelectorAll<HTMLButtonElement>('[data-doku-mode]'))button.addEventListener('click',()=>{mode=button.dataset.dokuMode as DisplayMode;saveSettings();clearHint();render();});
 el('transparency').addEventListener('input',()=>{transparency=transparencyPreference({transparency:Number(el<HTMLInputElement>('transparency').value)});syncTransparency();});
 el('transparency').addEventListener('change',saveSettings);
 el('background-open').addEventListener('click',()=>{pause();el('main-menu').hidden=true;el('background-panel').hidden=false;overlay.scrollTop=0;el('background-title').focus({preventScroll:true});});
 el('background-back').addEventListener('click',()=>closeBackgrounds(true));
 for(const input of shell.querySelectorAll<HTMLInputElement>('input[name=doku-background]'))input.addEventListener('change',()=>{if(input.checked){background={...background,background:dokuBackground(input.value)?.id??'none'};syncBackground();saveSettings();}});
 el('background-motion').addEventListener('change',()=>{background.backgroundMotion=el<HTMLInputElement>('background-motion').checked;syncBackground();saveSettings();});
 for(const channel of ['sound','music'] as const)el(channel).addEventListener('change',()=>{audio.setChannels({sound:el<HTMLInputElement>('sound').checked,music:el<HTMLInputElement>('music').checked});syncAudio();saveSettings();if(channel==='sound'&&audio.channels.sound)void audio.cue('note');});
 async function fullscreen(){
  try{if(document.fullscreenElement)await document.exitFullscreen();else await shell!.requestFullscreen();}
  catch{setStatus(c.fullscreenError);if(!overlay.hidden)el('menu-body').textContent=c.fullscreenError;}
 }
 const fullscreenButton=shell.querySelector<HTMLButtonElement>('[data-doku-fullscreen]')!;
 fullscreenButton.addEventListener('click',fullscreen);
 document.addEventListener('fullscreenchange',()=>{const active=String(document.fullscreenElement===shell);fullscreenButton.setAttribute('aria-pressed',active);shell!.dataset.fullscreen=active;});
 el('pause').addEventListener('click',()=>{if(playing)pause();else resume();});el('start').addEventListener('click',resume);
 el('new').addEventListener('click',()=>{
  if(!started||finished(run)){newPuzzle();return;}
  pause();operation='new';el('replace-title').textContent=c.replaceTitle;el('replace-body').textContent=c.replaceBody;el('replace-confirm').textContent=c.replace;replace.showModal();
 });
 el('clear').addEventListener('click',()=>{pause();operation='clear';el('replace-title').textContent=c.clearTitle;el('replace-body').textContent=c.clearBody;el('replace-confirm').textContent=c.clear;replace.showModal();});
 el('replace-cancel').addEventListener('click',()=>replace.close());
 el('replace-confirm').addEventListener('click',()=>{
  replace.close();if(operation==='new'){newPuzzle();return;}
  for(const key of [RUN_KEY,STATS_KEY,settingsKey])remove(key);
  for(const s of Object.values(stats)){s.solved=0;s.helped=0;s.best=0;}
  run=createRun('easy',Math.floor(Math.random()*0xffffffff));started=false;mode='numbers';background=backgroundPreferences(null);transparency=0;syncTransparency();syncBackground();audio.setChannels({sound:true,music:true});syncAudio();noteMode=false;selected=run.givens.findIndex(v=>!v);clearHint();pause();el('menu-body').textContent=c.cleared;
  for(const input of shell!.querySelectorAll<HTMLInputElement>('input[name=doku-level]'))input.checked=input.value==='easy';
 });
 function syncEntry(){
  const all=switches.every(input=>input.checked);el<HTMLButtonElement>('confirm').disabled=!all;
  if(!all&&accepted){accepted=false;remove(ACK_KEY);pause();}
  el('revoke').hidden=!accepted;
 }
 function showEntry(){pause();for(const input of switches)input.checked=accepted;syncEntry();if(!entry.open)entry.showModal();}
 switches.forEach(input=>input.addEventListener('change',syncEntry));
 el('entry-form').addEventListener('submit',event=>{event.preventDefault();if(!switches.every(input=>input.checked))return;accepted=true;write(ACK_KEY,ACK_VERSION);entry.close();el('start').focus({preventScroll:true});storageMessage();});
 entry.addEventListener('cancel',event=>{if(!accepted||!switches.every(input=>input.checked))event.preventDefault();});
 el('privacy').addEventListener('click',showEntry);
 document.addEventListener('entry-confirmation-cleared',()=>{accepted=false;showEntry();});
 el('revoke').addEventListener('click',()=>{accepted=false;remove(ACK_KEY);for(const input of switches)input.checked=false;syncEntry();pause();});
 // Autosaved puzzles can leave directly. If storage is blocked, the common X
 // confirmation protects the only remaining in-memory copy instead.
 connectGameExit(shell,{hasProgress:()=>started&&!finished(run)&&!storageOK,pause:()=>pause()});
 document.addEventListener('keydown',event=>{
  const target=event.target as HTMLElement;
  if(entry.open||replace.open||gameExitOpen())return;
  if(!el('background-panel').hidden){if(event.code==='Escape'){event.preventDefault();closeBackgrounds(true);}return;}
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
 const tick=window.setInterval(()=>{if(active()){const now=performance.now(),dt=Math.max(0,Math.min(5000,now-lastTime));run.elapsed+=dt;lastTime=now;saveElapsed+=dt;el('time').textContent=time(run.elapsed);if(saveElapsed>10000){saveElapsed=0;save();}}},1000);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause();});
 window.addEventListener('blur',()=>{if(playing)pause();});
 window.addEventListener('pagehide',event=>{pause();if(!event.persisted){window.clearInterval(tick);audio.dispose();backdrop.dispose();}});
 const picked=shell.querySelector<HTMLInputElement>(`input[name=doku-level][value=${run.difficulty}]`);if(picked)picked.checked=true;
 syncAudio();syncBackground();syncTransparency();pause();if(!accepted)showEntry();
}
