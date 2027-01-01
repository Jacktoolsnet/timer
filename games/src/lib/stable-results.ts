/** Local table/spinner crossfade, stable geometry and a minimum loading display.
 * Fetches run immediately; only presentation waits. Callers keep version guards. */
export function createStableResults(container:HTMLElement,content:HTMLElement,extraContent:HTMLElement[]=[]){
 let height=0;const animations:Animation[]=[],contents=[content,...extraContent];
 const cancel=()=>{animations.splice(0).forEach(a=>a.cancel());};
 container.classList.add('stable-results');
 const loader=document.createElement('div');loader.className='results-loader';loader.setAttribute('aria-hidden','true');
 const spinner=document.createElement('span');spinner.className='results-spinner';loader.append(spinner);container.append(loader);
 const reserve=()=>{height=Math.max(height,container.getBoundingClientRect().height);if(height>0)container.style.minHeight=Math.ceil(height)+'px';};
 const motion=()=>!window.matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)').matches;
 return {
  begin(){
   // Read before cancelling: a repeated request may interrupt an existing fade
   // or find already invisible content. Never resurrect it at full opacity.
   const animate=motion(),opacity=animate?contents.map(item=>item.hidden?0:Number.parseFloat(getComputedStyle(item).opacity)):[];
   reserve();cancel();container.dataset.resultsLoading='true';container.setAttribute('aria-busy','true');
   for(const [index,item] of contents.entries()){item.style.opacity='0';item.inert=true;
    if(!item.hidden&&animate&&opacity[index]>0)animations.push(item.animate([{opacity:opacity[index]},{opacity:0}],{duration:220,easing:'ease-out'}));
   }
   return new Promise<void>(resolve=>window.setTimeout(resolve,2000));
  },
  finish(){
   reserve();cancel();for(const item of contents){item.style.opacity='';item.inert=false;}delete container.dataset.resultsLoading;container.removeAttribute('aria-busy');
   if(motion())for(const item of contents)if(!item.hidden)animations.push(item.animate([{opacity:0},{opacity:1}],{duration:300,easing:'ease-out'}));
  },
 };
}
