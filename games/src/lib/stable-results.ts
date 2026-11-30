/** Local table/spinner crossfade, stable geometry and a minimum loading display.
 * Fetches run immediately; only presentation waits. Callers keep version guards. */
export function createStableResults(container:HTMLElement,content:HTMLElement){
 let height=0,animation:Animation|undefined;
 container.classList.add('stable-results');
 const loader=document.createElement('div');loader.className='results-loader';loader.setAttribute('aria-hidden','true');
 const spinner=document.createElement('span');spinner.className='results-spinner';loader.append(spinner);container.append(loader);
 const reserve=()=>{height=Math.max(height,container.getBoundingClientRect().height);if(height>0)container.style.minHeight=Math.ceil(height)+'px';};
 const motion=()=>!window.matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)').matches;
 return {
  begin(){
   reserve();animation?.cancel();container.dataset.resultsLoading='true';container.setAttribute('aria-busy','true');
   content.style.opacity='0';
   if(!content.hidden&&motion())animation=content.animate([{opacity:1},{opacity:0}],{duration:220,easing:'ease-out'});
   return new Promise<void>(resolve=>window.setTimeout(resolve,2000));
  },
  finish(){
   reserve();animation?.cancel();content.style.opacity='';delete container.dataset.resultsLoading;container.removeAttribute('aria-busy');
   if(!content.hidden&&motion())animation=content.animate([{opacity:0},{opacity:1}],{duration:300,easing:'ease-out'});
  },
 };
}
