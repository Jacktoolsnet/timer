// Both catalogues are server-rendered and visible without JavaScript.
const catalogue = document.querySelector<HTMLElement>('[data-home-catalogue]');
if (catalogue) {
 const panels=['tools','games'].map(id=>document.getElementById(id)!);
 function activate(id:string) {
  panels.forEach(panel=>{panel.hidden=panel.id!==id;});
  document.querySelectorAll<HTMLElement>('[data-blog-catalogue]').forEach(feature=>{feature.hidden=feature.dataset.blogCatalogue!==id;});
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
  if (!link.closest('#company-spotlight')) window.scrollTo({top:0,behavior:'instant'});
  else if(link.closest('#company-spotlight')) catalogue.scrollIntoView({block:'start'});
 });
 window.addEventListener('hashchange',()=>fromHash(true));
 // A Back navigation to the hashless home restores the default Tools view.
 window.addEventListener('popstate',()=>{
  if (!location.hash) {activate('tools');window.scrollTo({top:0,behavior:'instant'});}
  else fromHash(true);
 });
}
