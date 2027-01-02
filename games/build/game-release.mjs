import {readFile,writeFile,rm} from 'node:fs/promises';
const start='# BEGIN JackTools CalcuFighter release gate';
const end='# END JackTools CalcuFighter release gate';
export const CALCU_FIGHTER_DENY_PATHS=[
 '^/(en|de|es|fr)/jacktools-calcu-fighter(-[a-z-]+)?(/|$)',
 '^/(images|audio)/calcu-fighter(/|$)',
];
/** The archive can overwrite an old deployment without deleting old files.
 * On Apache, explicitly return 404 for those old URLs while the game is hidden. */
export async function finalizeCalcuFighterBuild(dir,enabled){
 const file=new URL('.htaccess',dir);
 let rules=await readFile(file,'utf8').catch(error=>{if(error.code==='ENOENT')return '';throw error;});
 rules=rules.replace(new RegExp(`\\n?${start}[\\s\\S]*?${end}\\n?`,'g'),'').trimEnd();
 if(!enabled){
  rules+='\n\n'+start+'\n<IfModule mod_alias.c>\n'+CALCU_FIGHTER_DENY_PATHS.map(path=>'  RedirectMatch 404 '+path).join('\n')+'\n</IfModule>\n'+end;
  await Promise.all(['images/calcu-fighter/','audio/calcu-fighter/'].map(path=>rm(new URL(path,dir),{recursive:true,force:true})));
 }
 await writeFile(file,rules+'\n');
}
/** Use actual generated pages, so custom Astro build modes and CLI env overrides
 * cannot disagree with the route/catalog decision made by import.meta.env. */
export function gameReleaseIntegration(){
 return {name:'jacktools-game-release',hooks:{'astro:build:done':async({dir,pages})=>{
  const enabled=pages.some(page=>page.pathname.split('/').includes('jacktools-calcu-fighter'));
  await finalizeCalcuFighterBuild(dir,enabled);
 }}};
}
