import {Router} from 'express';
import bwipjs from 'bwip-js';
import {BarcodeInputError,captionDrawing,planBarcode,requestFromQuery} from './barcode-core.js';

/** Public, stateless image endpoint. No database, credentials, payload logs or caches. */
export function barcodeRouter({perMinute=60,totalPerMinute=240}={}) {
 const router=Router(),clients=new Map<string,{until:number;hits:number}>();
 // Expire IP counters even when traffic stops; never retain an unbounded idle map.
 setInterval(()=>{const now=Date.now();for(const [key,value] of clients)if(value.until<=now)clients.delete(key);},30_000).unref();
 let windowEnd=0,total=0,active=0;
 router.use((_req,res,next)=>{
  res.set({'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer',
   'Cross-Origin-Resource-Policy':'cross-origin','Content-Security-Policy':"default-src 'none'; sandbox; base-uri 'none'"});
  next();
 });
 router.get('/:type.:extension',async(req,res)=>{
  const now=Date.now();
  if(now>=windowEnd){windowEnd=now+60_000;total=0;for(const [key,value] of clients)if(value.until<=now)clients.delete(key);}
  const key=req.ip||'unknown';let client=clients.get(key);
  if(!client||client.until<=now){
   if(!client&&clients.size>=4096){res.set('Retry-After','60').status(429).json({error:'rate_limited'});return;}
   client={until:now+60_000,hits:0};clients.set(key,client);
  }
  if(++client.hits>perMinute||++total>totalPerMinute){res.set('Retry-After','60').status(429).json({error:'rate_limited'});return;}
  if(active>=2){res.set('Retry-After','2').status(503).json({error:'busy'});return;}
  const {type,extension}=req.params;
  if(!['png','svg'].includes(extension)){res.status(400).json({error:'invalid_format'});return;}
  if(req.originalUrl.length>12_000){res.status(414).json({error:'url_too_long'});return;}
  active++;
  try{
   const query=new URLSearchParams(req.originalUrl.includes('?')?req.originalUrl.slice(req.originalUrl.indexOf('?')+1):'');
   const plan=planBarcode(requestFromQuery(type,query));
   if(extension==='svg'){
    const svg=bwipjs.render(plan.options,captionDrawing(bwipjs.drawingSVG(),plan,bwipjs));
    res.type('image/svg+xml').send(svg);
   }else{
    const image=await bwipjs.render(plan.options,captionDrawing(bwipjs.drawingZlibPng(),plan,bwipjs));
    res.type('image/png').send(image);
   }
  }catch(error){
   // Encoder exceptions can contain the supplied payload. Never return or log them.
   const code=error instanceof BarcodeInputError?error.code:'invalid_barcode';
   res.status(400).json({error:code});
  }finally{active--;}
 });
 router.use((_req,res)=>{res.status(404).json({error:'not_found'});});
 return router;
}
