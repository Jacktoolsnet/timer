import {request} from 'node:https';
import {lookup} from 'node:dns/promises';
import {publicAddress} from './certificate-probe.js';
export type IndexNowResponse={status:number;body:string;retryAfter?:string;robots?:string};
/** Only registry hosts / the fixed IndexNow endpoint are passed by the monitor.
 * No redirects, cookies or credentials; bounded DNS, TLS, body and total time.
 * Public-only DNS answers and pinned connection prevent rebinding/SSRF.
 */
export function indexNowRequest(url:URL,options:{method?:'GET'|'POST';body?:string;signal:AbortSignal;maxBytes?:number},dependencies:{resolve?:(host:string)=>Promise<{address:string;family:number}[]>;send?:typeof request}={}):Promise<IndexNowResponse>{
 return new Promise((resolve,reject)=>{
  const controller=new AbortController();let settled=false;
  const finish=(error?:Error,value?:IndexNowResponse)=>{if(settled)return;settled=true;clearTimeout(timer);options.signal.removeEventListener('abort',cancel);controller.abort();if(error)reject(error);else resolve(value!);};
  const cancel=()=>finish(new Error('request_cancelled'));
  const timer=setTimeout(()=>finish(new Error('request_timeout')),15000);
  options.signal.addEventListener('abort',cancel,{once:true});
  if(options.signal.aborted){cancel();return;}
  if(url.protocol!=='https:'||url.port||url.username||url.password||url.hash){finish(new Error('invalid_url'));return;}
  void (dependencies.resolve?dependencies.resolve(url.hostname):lookup(url.hostname,{all:true,verbatim:true})).then(addresses=>{
   if(settled)return;
   if(!addresses.length||addresses.some(a=>!publicAddress(a.address))){finish(new Error('private_address'));return;}
   const address=addresses[0];
   const req=(dependencies.send||request)(url,{method:options.method||'GET',signal:controller.signal,family:address.family,
    lookup:(_hostname,_options,callback)=>callback(null,address.address,address.family),
    headers:{'User-Agent':'JackTools-IndexNow/1.0','Accept-Encoding':'identity','Cache-Control':'no-cache',...(options.body?{'Content-Type':'application/json; charset=utf-8','Content-Length':String(Buffer.byteLength(options.body))}:{})}},res=>{
     const chunks:Buffer[]=[];let size=0;
     res.on('data',(chunk:Buffer)=>{size+=chunk.length;if(size>(options.maxBytes||4_000_000)){finish(new Error('response_too_large'));res.destroy();}else chunks.push(chunk);});
     res.on('error',()=>finish(new Error('response_failed')));
     res.on('end',()=>finish(undefined,{status:res.statusCode||0,body:Buffer.concat(chunks).toString('utf8'),retryAfter:res.headers['retry-after'],robots:String(res.headers['x-robots-tag']||'')}));
    });
   req.on('error',()=>finish(new Error('request_failed')));req.end(options.body);
  }).catch(()=>finish(new Error('dns_failed')));
 });
}
