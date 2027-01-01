import {createHash} from 'node:crypto';
export type IndexNowEntry={url:string;hash:string;htmlHash:string};
export type IndexNowChange={url:string;kind:'added'|'updated'|'removed'};
export const contentHash=(text:string)=>createHash('sha256').update(text).digest('hex');
export function parseIndexNowManifest(raw:string,host:string):IndexNowEntry[]{
 const data=JSON.parse(raw);
 if(data?.version!==1||data.host!==host||!Array.isArray(data.entries)||!data.entries.length||data.entries.length>10000)throw new Error('invalid_manifest');
 const seen=new Set<string>();
 for(const row of data.entries){
  if(!row||typeof row.url!=='string'||row.url.length>2048||! /^[a-f0-9]{64}$/.test(row.hash)||! /^[a-f0-9]{64}$/.test(row.htmlHash))throw new Error('invalid_manifest');
  const url=new URL(row.url);
  if(url.origin!=='https://'+host||url.username||url.password||url.search||url.hash||url.href!==row.url||seen.has(row.url)||/\/(?:api|admin)(?:\/|$)/i.test(url.pathname)||/\.(?:json|txt|xml|zip)$/i.test(url.pathname))throw new Error('invalid_manifest');
  seen.add(row.url);
 }
 return data.entries.map((row:IndexNowEntry)=>({url:row.url,hash:row.hash,htmlHash:row.htmlHash}));
}
export function indexNowChanges(previous:Record<string,string>,entries:IndexNowEntry[]):IndexNowChange[]{
 const current=new Map(entries.map(row=>[row.url,row.hash]));
 return [...entries.filter(row=>previous[row.url]!==row.hash).map(row=>({url:row.url,kind:Object.hasOwn(previous,row.url)?'updated' as const:'added' as const})),
  ...Object.keys(previous).filter(url=>!current.has(url)).map(url=>({url,kind:'removed' as const}))];
}
