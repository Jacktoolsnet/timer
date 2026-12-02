/** Deliberately stricter than regional limited-ad eligibility: no explicit
 * Google + purpose 1/3/4 consent means no manual ad request. The page loads the Google tag separately for CMP bootstrap. The CMP and
 * Google still evaluate the complete TC string, restrictions and other purposes. */
export type AdConsentData={cmpStatus?:string;eventStatus?:string;tcString?:string;listenerId?:number;purpose?:{consents?:Record<number,boolean>};vendor?:{consents?:Record<number,boolean>}};
export function hasRankAdConsent(data:AdConsentData|undefined,success:boolean):boolean{
 return success && data?.cmpStatus==='loaded' && ['tcloaded','useractioncomplete'].includes(data.eventStatus||'')
  && !!data.tcString && data.vendor?.consents?.[755]===true
  && [1,3,4].every(id=>data.purpose?.consents?.[id]===true);
}
type TcfApi=(command:string,version:number,callback:(data:AdConsentData,success:boolean)=>void,parameter?:number)=>void;
type AdWindow=Window & {__tcfapi?:TcfApi;adsbygoogle?:{push:(value:Record<string,never>)=>unknown}};
export function setupConsentAd(placement:HTMLElement,dialog?:HTMLDialogElement){
 const host=window as AdWindow;
 const eligible=()=>!dialog||dialog.open;
 const slot=placement.dataset.slot||'';
 if(!/^\d+$/.test(slot))return;
 let allowed=false,attempted=false,disposed=false,subscribed=false,listenerId:number|undefined;
 let send:(()=>void)|undefined;
 let cmp:TcfApi|undefined,timer:number|undefined,adObserver:MutationObserver|undefined;
 const empty=()=>{placement.hidden=true;placement.dataset.state='empty';};
 const maybeRequest=()=>{
  if(disposed||!allowed||!eligible())return;
  send?.();
  if(attempted){placement.hidden=placement.dataset.state!=='filled';return;}
  // Do not request an ad in an invisible or too narrow placement.
  placement.hidden=false;
  if(placement.clientWidth<300){placement.hidden=true;return;}
  attempted=true;placement.dataset.state='pending';
  const ad=document.createElement('ins');ad.className='adsbygoogle';ad.style.display='block';
  ad.dataset.adClient='ca-pub-5182500947872057';ad.dataset.adSlot=slot;
  ad.dataset.adFormat='horizontal';ad.dataset.fullWidthResponsive='true';
  placement.append(ad);
  const update=()=>{
   const state=ad.dataset.adStatus;
   if(state==='filled'){window.clearTimeout(timer);placement.dataset.state='filled';placement.hidden=!allowed;}
   else if(state==='unfilled'||state==='unfill-optimized'){window.clearTimeout(timer);empty();}
  };
  adObserver=new MutationObserver(update);adObserver.observe(ad,{attributes:true,attributeFilter:['data-ad-status']});
  let ready=false,pushed=false;
  const request=()=>{
   if(disposed||!allowed||!eligible()||!ready||pushed)return;
   placement.hidden=false;
   if(placement.clientWidth<300){placement.hidden=true;return;}
   pushed=true;
   try{host.adsbygoogle??=[] as Record<string,never>[];host.adsbygoogle.push({});}catch{empty();}
  };
  send=request;
  const existing=document.querySelector<HTMLScriptElement>('script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]');
  if(existing){ready=true;request();}
  else{
   const script=document.createElement('script');script.async=true;script.crossOrigin='anonymous';
   script.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5182500947872057';
   script.addEventListener('load',()=>{ready=true;request();},{once:true});script.addEventListener('error',empty,{once:true});document.head.append(script);
  }
  // Ad blockers / stalled delivery must not leave a permanent empty box.
  // Keep observing: a late filled response may still become visible.
  timer=window.setTimeout(()=>{if(placement.dataset.state==='pending')empty();},10000);
 };
 const connect=()=>{
  if(subscribed||!host.__tcfapi)return;
  cmp=host.__tcfapi;subscribed=true;
  try{cmp('addEventListener',2,(data,success)=>{
   if(disposed)return;
   listenerId=data?.listenerId??listenerId;
   allowed=hasRankAdConsent(data,success);
   if(!allowed){placement.hidden=true;}else{maybeRequest();if(placement.dataset.state==='filled')placement.hidden=false;}
  });}catch{subscribed=false;allowed=false;empty();}
 };
 const dialogObserver=dialog?new MutationObserver(()=>{if(eligible()){connect();maybeRequest();}}):undefined;
 if(dialog)dialogObserver!.observe(dialog,{attributes:true,attributeFilter:['open']});
 const poll=window.setInterval(connect,1000);connect();
 const dispose=()=>{
  disposed=true;window.clearInterval(poll);window.clearTimeout(timer);dialogObserver?.disconnect();adObserver?.disconnect();empty();
  if(listenerId!==undefined)try{cmp?.('removeEventListener',2,()=>{},listenerId);}catch{/* fail closed */}
 };
 window.addEventListener('pagehide',event=>{if(!event.persisted)dispose();},{once:true});
 return dispose;
}

/** Result ads additionally require the result dialog to be open. */
export function setupRankAd(placement:HTMLElement,dialog:HTMLDialogElement){return setupConsentAd(placement,dialog);}
