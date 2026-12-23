// Both catalogues are server-rendered and visible without JavaScript.
const catalogue = document.querySelector<HTMLElement>('[data-home-catalogue]');
if (catalogue) {
 const tabs = [...catalogue.querySelectorAll<HTMLAnchorElement>('[data-catalogue-tab]')];
 const panels = tabs.map(tab => document.getElementById(tab.dataset.catalogueTab!)!);
 const tablist = catalogue.querySelector<HTMLElement>('.catalogue-tabs')!;
 tablist.setAttribute('role','tablist');
 tabs.forEach((tab,index) => {
  tab.setAttribute('role','tab');
  tab.setAttribute('aria-controls',panels[index].id);
  panels[index].setAttribute('role','tabpanel');
  panels[index].setAttribute('aria-labelledby',tab.id);
  panels[index].tabIndex=0;
 });
 function activate(id:string) {
  tabs.forEach((tab,index) => {
   const selected = panels[index].id === id;
   tab.setAttribute('aria-selected',String(selected));
   tab.tabIndex = selected ? 0 : -1;
   panels[index].hidden = !selected;
  });
  document.dispatchEvent(new CustomEvent('catalogue-change',{detail:{id}}));
 }
 function fromHash(scroll=false) {
  const id = location.hash.slice(1);
  if (id!=='tools' && id!=='games') return;
  activate(id);
  if (scroll) window.scrollTo({top:0,behavior:'instant'});
 }
 activate(location.hash==='#games'?'games':'tools');
 if (location.hash==='#games' || location.hash==='#tools') {
  const showTop=()=>window.scrollTo({top:0,behavior:'instant'});
  requestAnimationFrame(showTop);
  window.addEventListener('load',showTop,{once:true});
 }
 document.addEventListener('click',event=>{
  if (event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link=(event.target as Element).closest<HTMLAnchorElement>('a[href]');
  if (!link || link.target || link.hasAttribute('download')) return;
  const url=new URL(link.href);
  if (url.origin!==location.origin || url.pathname!==location.pathname || !['#tools','#games'].includes(url.hash)) return;
  event.preventDefault();
  if (location.hash!==url.hash) history.pushState(null,'',url);
  activate(url.hash.slice(1));
  if (!tablist.contains(link) && !link.closest('#company-spotlight')) window.scrollTo({top:0,behavior:'instant'});
  else if(link.closest('#company-spotlight')) catalogue.scrollIntoView({block:'start'});
 });
 tablist.addEventListener('keydown',event=>{
  const index=tabs.indexOf(event.target as HTMLAnchorElement);
  if(index<0) return;
  if(event.key===' '){event.preventDefault();tabs[index].click();return;}
  const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:
   event.key==='ArrowRight'?(index+1)%tabs.length:event.key==='ArrowLeft'?(index+tabs.length-1)%tabs.length:-1;
  if(next<0) return;
  event.preventDefault();
  tabs[next].focus();
  tabs[next].click();
 });
 window.addEventListener('hashchange',()=>fromHash(true));
 // A Back navigation to the hashless home restores the default Tools tab.
 window.addEventListener('popstate',()=>{
  if (!location.hash) activate('tools');
  else fromHash();
 });
}
