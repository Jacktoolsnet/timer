/** Build-time only: read installed package notices, never environment files or credentials. */
import {readFile,readdir,stat} from 'node:fs/promises';
import {join,resolve,dirname} from 'node:path';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

function repositoryRoot(){
 for(const start of [process.cwd(),fileURLToPath(new URL('../',import.meta.url))]){
  let directory=resolve(start);
  while(true){if(existsSync(join(directory,'shared/license-inventory.ts')))return directory;const parent=dirname(directory);if(parent===directory)break;directory=parent;}
 }
 throw new Error('Cannot locate JackTools license inventory sources');
}
const root=repositoryRoot();
export const licenseProjects=['company','timer','clock','metronome','stopwatch','breathe','relax','calculator','scenescript','lava','games','sound','barcode','backend','nulltopic'] as const;
export type LicenseProject=typeof licenseProjects[number];
interface PackageInfo {name?:string;version?:string;license?:string|{type?:string};licenses?:{type?:string}[];homepage?:string;repository?:string|{url?:string}}
export interface PackageNotice {name:string;version:string;license:string;url:string;development:boolean;texts:{file:string;text:string;source?:string}[]}
export interface AssetNotice {name:string;url:string;text:string}
const cache=new Map<string,Promise<{packages:PackageNotice[];assets:AssetNotice[];optionalAbsent:number}>>();
const json=async(path:string)=>JSON.parse(await readFile(path,'utf8'));
function publicUrl(input:unknown):string|undefined {
 if(typeof input!=='string')return;
 const shorthand=/^[\w.-]+\/[\w.-]+$/.test(input)?'https://github.com/'+input:input;
 const value=shorthand.replace(/^git\+/,'').replace(/^git:\/\//,'https://').replace(/^git@github.com:/,'https://github.com/').replace(/^https:\/\/github.com:/,'https://github.com/').replace(/\.git$/,'');
 try{const u=new URL(value);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href;}catch{/* Fall back to the public npm page. */}
}
async function noticeTexts(directory:string,prefix='',depth=0):Promise<{file:string;text:string;source?:string}[]> {
 const texts:{file:string;text:string;source?:string}[]=[];
 for(const entry of await readdir(directory,{withFileTypes:true})){
  const file=prefix+entry.name;
  if(entry.isDirectory()&&depth<3&&(/^(licenses?|licences?|legal|notices?)$/i.test(entry.name)||depth>0))texts.push(...await noticeTexts(join(directory,entry.name),file+'/',depth+1));
  else if(entry.isFile()&&(depth>0||/^(licen[sc]e|copying|copyright|notice|authors)(?:[._-].*)?$/i.test(entry.name))){
   const path=join(directory,entry.name);
   if((await stat(path)).size>2_000_000)throw new Error(`License notice too large: ${path}`);
   const text=await readFile(path,'utf8');if(!text.includes('\0'))texts.push({file,text});
  }
 }
 if(!texts.length&&depth===0){
  const readme=(await readdir(directory)).find(name=>/^readme\.md$/i.test(name));
  if(readme){
   const text=await readFile(join(directory,readme),'utf8');
   const match=/^#{1,6}\s+licen[sc]e\s*$/im.exec(text);
   if(match){const notice=text.slice(match.index);if(/copyright/i.test(notice)&&/permission is hereby granted/i.test(notice)&&/THE SOFTWARE/i.test(notice))texts.push({file:readme+' — license section',text:notice});}
  }
 }
 return texts.sort((a,b)=>a.file.localeCompare(b.file));
}
export function licenseInventory(project:LicenseProject){
 if(!licenseProjects.includes(project))throw new Error('Unknown license project');
 if(!cache.has(project))cache.set(project,(async()=>{
  const directory=join(root,project),lock=await json(join(directory,'package-lock.json'));
  if(!lock.packages)throw new Error(`${project}: package-lock packages required`);
  const supplemental=await json(join(root,'shared/license-notices/sources.json'));
  const reviewed=await json(join(root,'shared/license-notices/packages.json'));
  const packages=new Map<string,PackageNotice>();let optionalAbsent=0;
  for(const [path,entry] of Object.entries(lock.packages) as [string,{version?:string;dev?:boolean;optional?:boolean;link?:boolean}][]){
   if(!path.includes('node_modules/')||entry.link)continue;
   const packageDir=resolve(directory,path);
   if(!packageDir.startsWith(directory+'/')||path.split('/').includes('..'))throw new Error('Unsafe package path');
   let pkg:PackageInfo;
   try{pkg=await json(join(packageDir,'package.json'));}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT'&&entry.optional){optionalAbsent++;continue;}throw error;}
   if(!pkg.name||!pkg.version)throw new Error(`${project}: missing package name/version at ${path}`);
   if(entry.version&&pkg.version!==entry.version)throw new Error(`${project}: install dependencies with npm ci; ${pkg.name} differs from lockfile`);
   const key=pkg.name+'@'+pkg.version;
   if(packages.has(key)){if(!entry.dev)packages.get(key)!.development=false;continue;}
   const license=typeof pkg.license==='string'?pkg.license:pkg.license?.type||pkg.licenses?.map(x=>x.type).join(' OR ')||'Not declared';
   const repository=typeof pkg.repository==='string'?pkg.repository:pkg.repository?.url;
   const texts=await noticeTexts(packageDir);
   // bwip-js bundles BWIPP; its original author's notice lives in the PS source,
   // not in a LICENSE-named file. Preserve it in both frontend/backend inventories.
   if(pkg.name==='bwip-js'){
    const source=await readFile(join(packageDir,'barcode.ps'),'utf8');
    const header=source.split('% --BEGIN TEMPLATE--')[0];
    if(!header.includes('Terry Burton')||!header.includes('Permission is hereby granted'))throw new Error('Review BWIPP license header after upgrading bwip-js');
    texts.push({file:'barcode.ps — BWIPP copyright and license',text:header.split('\n').slice(2).map(line=>line.replace(/^% ?/,'')).join('\n').trim()});
    texts.push({file:'fonts/Inconsolata.otf — embedded font copyright',text:'Created by Raph Levien using his own tools and FontForge. Copyright 2006 Raph Levien. Released under the SIL Open Font License, Version 1.1 (see LICENSE.INCONSOLATA). The font is embedded unmodified for barcode captions.'});
   }
   if(!texts.length){
    for(const sourceKey of reviewed[key]||[]){
     const notice=supplemental[sourceKey];if(!notice||!/^[a-zA-Z0-9@._-]+\.txt$/.test(notice.file))throw new Error('Invalid supplemental notice');
     const text=await readFile(join(root,'shared/license-notices',notice.file),'utf8');
     if(createHash('sha256').update(text).digest('hex')!==notice.sha256)throw new Error('Supplemental notice integrity failure');
     texts.push({file:notice.file,text,source:notice.source} as typeof texts[number]);
    }
   }
   packages.set(key,{name:pkg.name,version:pkg.version,license,url:publicUrl(repository)||publicUrl(pkg.homepage)||`https://www.npmjs.com/package/${pkg.name}`,development:!!entry.dev,texts});
  }
  const assets:AssetNotice[]=[];
  for(const folder of ['licenses','fonts']){
   const path=join(directory,'public',folder);
   let names:string[];try{names=await readdir(path);}catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT')continue;throw error;}
   for(const name of names.sort())if(/(?:license|licence|ofl|notice|stars\.txt|three\.txt)/i.test(name)&&/\.(txt|md)$/i.test(name))assets.push({name,url:`/${folder}/${name}`,text:await readFile(join(path,name),'utf8')});
   if(folder==='fonts'&&names.includes('README.md'))assets.unshift({name:'Font sources',url:'/fonts/README.md',text:await readFile(join(path,'README.md'),'utf8')});
  }
  return {packages:[...packages.values()].sort((a,b)=>a.name.localeCompare(b.name)||a.version.localeCompare(b.version)),assets,optionalAbsent};
 })());
 return cache.get(project)!;
}
