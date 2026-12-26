/** Discovery is deliberately independent of the barcode encoder/download bundle. */
import {enhanceCategorySelect} from './category-select';
const root=document.querySelector<HTMLElement>('[data-format-catalog]');
if(root){
 enhanceCategorySelect(root);
 const search=root.querySelector<HTMLInputElement>('#format-search')!,category=root.querySelector<HTMLSelectElement>('#format-category')!;
 const cards=[...root.querySelectorAll<HTMLAnchorElement>('[data-format]')],more=root.querySelector<HTMLDetailsElement>('#more-formats');
 const normalize=(text:string)=>text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[-‐‑–—]/g,' ');
 const index=new Map(cards.map(card=>[card,normalize(card.dataset.format!)]));
 let filtering=false,previouslyOpen=more?.open||false;
 function filter(){
  const terms=normalize(search.value).trim().split(/\s+/).filter(Boolean),active=terms.length>0||!!category.value;
  if(more){
   if(active&&!filtering)previouslyOpen=more.open;
   if(active)more.open=true;else if(filtering)more.open=previouslyOpen;
  }
  filtering=active;
  let count=0;
  for(const card of cards){
   card.hidden=!terms.every(term=>index.get(card)!.includes(term))||!!category.value&&card.dataset.category!==category.value;
   if(!card.hidden)count++;
  }
  root!.querySelector('#format-count')!.textContent=`${count} / ${cards.length} ${root!.dataset.countLabel}`;
  (root!.querySelector('#no-formats') as HTMLElement).hidden=count>0;
  if(more)more.hidden=!cards.some(card=>more.contains(card)&&!card.hidden);
 }
 search.addEventListener('input',filter);category.addEventListener('change',filter);
 // Respect a browser-restored search field after back navigation.
 if(search.value||category.value)filter();
}
export {};
