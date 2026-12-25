/** Select-only combobox; the native select remains the FormData source and no-JS fallback.
 * Keyboard/focus model: https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/
 */
export function enhanceScaleSelect(form:HTMLFormElement){
 const field=form.querySelector<HTMLElement>('[data-scale-select]');
 if(!field||field.dataset.enhanced)return;
 const native=field.querySelector<HTMLSelectElement>('select')!;
 const fallback=field.querySelector<HTMLElement>('[data-scale-native]')!;
 const control=field.querySelector<HTMLElement>('[data-scale-control]')!;
 const trigger=field.querySelector<HTMLButtonElement>('[role=combobox]')!;
 const value=field.querySelector<HTMLElement>('[data-scale-value]')!;
 const list=field.querySelector<HTMLElement>('[role=listbox]')!;
 const options=[...list.querySelectorAll<HTMLElement>('[role=option]')];
 let active=native.selectedIndex,expanded=false,typed='',lastTyped=0;
 function sync(){
  value.textContent=native.selectedOptions[0].text;
  options.forEach((option,index)=>option.setAttribute('aria-selected',String(index===native.selectedIndex)));
 }
 function position(){
  const rect=trigger.getBoundingClientRect();
  const headerBottom=document.querySelector('.site-header')?.getBoundingClientRect().bottom||0;
  const below=innerHeight-rect.bottom-16,above=rect.top-Math.max(16,headerBottom+16);
  const upward=below<list.scrollHeight&&above>below;
  control.dataset.side=upward?'top':'bottom';
  list.style.maxHeight=`${Math.max(46,Math.min(260,upward?above:below))}px`;
 }
 function highlight(index:number){
  active=Math.max(0,Math.min(options.length-1,index));
  options.forEach((option,i)=>option.toggleAttribute('data-active',i===active));
  trigger.setAttribute('aria-activedescendant',options[active].id);
  options[active].scrollIntoView({block:'nearest'});
 }
 function open(index=native.selectedIndex){
  expanded=true;list.hidden=false;trigger.setAttribute('aria-expanded','true');
  position();highlight(index);
 }
 function choose(index:number){
  if(native.selectedIndex!==index){
   native.selectedIndex=index;sync();
   native.dispatchEvent(new Event('input',{bubbles:true}));
   native.dispatchEvent(new Event('change',{bubbles:true}));
  }
 }
 function close(commit=false){
  if(commit&&expanded)choose(active);
  expanded=false;list.hidden=true;trigger.setAttribute('aria-expanded','false');
  trigger.removeAttribute('aria-activedescendant');
  options.forEach(option=>option.removeAttribute('data-active'));typed='';
 }
 trigger.addEventListener('click',()=>expanded?close():open());
 trigger.addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey&&!['ArrowDown','ArrowUp'].includes(event.key))return;
  switch(event.key){
   case 'Enter':case ' ':event.preventDefault();expanded?close(true):open();return;
   case 'ArrowDown':event.preventDefault();if(!expanded)open();else if(!event.altKey)highlight(active+1);return;
   case 'ArrowUp':event.preventDefault();if(expanded&&event.altKey)close(true);else if(!expanded)open(0);else highlight(active-1);return;
   case 'Home':case 'PageUp':event.preventDefault();expanded?highlight(0):open(0);return;
   case 'End':case 'PageDown':event.preventDefault();expanded?highlight(options.length-1):open(options.length-1);return;
   case 'Escape':if(expanded){event.preventDefault();event.stopPropagation();close();}return;
   case 'Tab':close(true);return;
  }
  if(event.key.length===1){
   event.preventDefault();
   typed=Date.now()-lastTyped>700?event.key:typed+event.key;lastTyped=Date.now();
   let index=options.findIndex(option=>option.textContent?.trim().toLowerCase().startsWith(typed.toLowerCase()));
   if(index<0){typed=event.key;index=options.findIndex(option=>option.textContent?.trim().toLowerCase().startsWith(typed.toLowerCase()));}
   if(index>=0)expanded?highlight(index):open(index);
  }
 });
 // Keep focus on the combobox while clicking an option, without preventing touch scrolling.
 list.addEventListener('mousedown',event=>{if((event.target as Element).closest('[role=option]'))event.preventDefault();});
 options.forEach((option,index)=>option.addEventListener('click',()=>{choose(index);close();trigger.focus({preventScroll:true});}));
 trigger.addEventListener('blur',()=>close(true));
 document.addEventListener('pointerdown',event=>{if(!field.contains(event.target as Node))close(true);});
 window.addEventListener('resize',()=>{if(expanded)position();});
 document.addEventListener('scroll',()=>{if(expanded)position();},true);
 native.addEventListener('change',()=>{sync();if(expanded)highlight(native.selectedIndex);});
 form.addEventListener('reset',()=>queueMicrotask(()=>{close();sync();}));
 sync();field.querySelector('label')!.htmlFor=trigger.id;
 fallback.hidden=true;control.hidden=false;field.dataset.enhanced='true';
}
