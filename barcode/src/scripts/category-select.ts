/** Styled select-only combobox. Keep the native select as the filter's source of truth
 * and as a visible fallback if JavaScript is unavailable. Focus stays on the trigger. */
export function enhanceCategorySelect(root:HTMLElement){
 const field=root.querySelector<HTMLElement>('[data-category-select]');
 if(!field||field.dataset.enhanced)return;
 const select=field.querySelector<HTMLSelectElement>('select')!;
 const trigger=field.querySelector<HTMLButtonElement>('[role=combobox]')!;
 const list=field.querySelector<HTMLElement>('[role=listbox]')!;
 const options=[...list.querySelectorAll<HTMLElement>('[role=option]')];
 const value=trigger.querySelector<HTMLElement>('[data-category-value]')!;
 const icon=trigger.querySelector<HTMLElement>('[data-category-icon]')!;
 let open=false,active=select.selectedIndex,typed='',typeTimer:number|undefined;
 function clearTypeahead(){typed='';window.clearTimeout(typeTimer);}
 function activate(index:number){
  active=index;
  options.forEach((option,i)=>option.toggleAttribute('data-active',i===active));
  trigger.setAttribute('aria-activedescendant',options[active].id);
  options[active].scrollIntoView({block:'nearest'});
 }
 function setOpen(next:boolean){
  open=next;list.hidden=!open;trigger.setAttribute('aria-expanded',String(open));
  if(open){positionList();activate(select.selectedIndex);}
  else{trigger.removeAttribute('aria-activedescendant');clearTypeahead();}
 }
 function positionList(){
  const bounds=trigger.getBoundingClientRect();
  const below=window.innerHeight-bounds.bottom-21,above=bounds.top-21;
  const upwards=below<Math.min(list.scrollHeight,280)&&above>below;
  list.dataset.side=upwards?'above':'below';
  list.style.setProperty('--category-space',`${Math.max(80,upwards?above:below)}px`);
 }
 function sync(){
  const index=select.selectedIndex;
  value.textContent=select.options[index].text;
  icon.replaceChildren(options[index].querySelector('.category-option-icon')!.firstElementChild!.cloneNode(true));
  options.forEach((option,i)=>option.setAttribute('aria-selected',String(i===index)));
  if(open)activate(index);
 }
 function choose(index:number){
  select.value=options[index].dataset.value!;
  select.dispatchEvent(new Event('change',{bubbles:true}));
  setOpen(false);trigger.focus({preventScroll:true});
 }
 trigger.addEventListener('click',()=>setOpen(!open));
 trigger.addEventListener('keydown',event=>{
  const {key}=event;
  if(key==='Tab'){setOpen(false);return;}
  if(key==='Escape'){if(open){event.preventDefault();setOpen(false);}return;}
  if(['ArrowDown','ArrowUp','Home','End'].includes(key)){
   event.preventDefault();
   if(!open){setOpen(true);if(key==='ArrowDown'||key==='ArrowUp')return;}
   activate(key==='Home'?0:key==='End'?options.length-1:Math.max(0,Math.min(options.length-1,active+(key==='ArrowDown'?1:-1))));
  }else if(key==='Enter'||key===' '){
   event.preventDefault();if(open)choose(active);else setOpen(true);
  }else if(key.length===1&&!event.ctrlKey&&!event.altKey&&!event.metaKey){
   event.preventDefault();if(!open)setOpen(true);
   typed+=key.toLocaleLowerCase();window.clearTimeout(typeTimer);
   const prefix=[...typed].every(char=>char===typed[0])?typed[0]:typed;
   const start=prefix.length===1?active+1:active;
   for(let offset=0;offset<options.length;offset++){
    const index=(start+offset)%options.length;
    if(select.options[index].text.toLocaleLowerCase().startsWith(prefix)){activate(index);break;}
   }
   typeTimer=window.setTimeout(clearTypeahead,700);
  }
 });
 options.forEach((option,index)=>{
  option.addEventListener('click',()=>choose(index));
 });
 document.addEventListener('click',event=>{if(!field.contains(event.target as Node))setOpen(false);});
 document.addEventListener('focusin',event=>{if(!field.contains(event.target as Node))setOpen(false);});
 window.addEventListener('resize',()=>{if(open)positionList();});
 select.addEventListener('change',sync);
 sync();
 field.querySelector<HTMLLabelElement>('label')!.htmlFor=trigger.id;
 field.querySelector<HTMLElement>('[data-category-fallback]')!.hidden=true;
 field.querySelector<HTMLElement>('[data-category-picker]')!.hidden=false;
 field.dataset.enhanced='true';
}
