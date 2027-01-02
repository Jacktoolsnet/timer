import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {calcuFighterEnabled,CALCU_FIGHTER_ROUTES} from '../src/lib/game-release.ts';
import {finalizeCalcuFighterBuild,CALCU_FIGHTER_DENY_PATHS,gameReleaseIntegration} from '../build/game-release.mjs';

test('CalcuFighter is always local in development and production requires an explicit true release flag',()=>{
 assert.equal(calcuFighterEnabled({}),false);assert.equal(calcuFighterEnabled({DEV:false}),false);
 for(const flag of [undefined,'','false','FALSE','TRUE','1','yes',' true ']){assert.equal(calcuFighterEnabled({DEV:false,PUBLIC_CALCU_FIGHTER_ENABLED:flag}),false);assert.equal(calcuFighterEnabled({DEV:true,PUBLIC_CALCU_FIGHTER_ENABLED:flag}),true);}
 assert.equal(calcuFighterEnabled({DEV:false,PUBLIC_CALCU_FIGHTER_ENABLED:'true'}),true);
 assert.equal(CALCU_FIGHTER_ROUTES.length,5);
});
test('the hidden build removes only copied CalcuFighter assets and adds idempotent Apache 404 rules; a released build removes the guard',async t=>{
 const root=await mkdtemp(join(tmpdir(),'games-release-')),dir=pathToFileURL(root+sep);t.after(()=>rm(root,{recursive:true,force:true}));
 const legacy='# Existing redirects\nRedirectMatch 301 ^/old$ /new/\n';await writeFile(new URL('.htaccess',dir),legacy);
 for(const path of ['images/calcu-fighter/','audio/calcu-fighter/','images/racer/','audio/racer/']){await mkdir(new URL(path,dir),{recursive:true});await writeFile(new URL(path+'keep.txt',dir),'asset');}
 await finalizeCalcuFighterBuild(dir,false);assert.equal(existsSync(new URL('images/calcu-fighter/',dir)),false);assert.equal(existsSync(new URL('audio/calcu-fighter/',dir)),false);assert.equal(await readFile(new URL('images/racer/keep.txt',dir),'utf8'),'asset');
 const first=await readFile(new URL('.htaccess',dir),'utf8');assert.ok(first.includes(legacy.trim()));for(const path of CALCU_FIGHTER_DENY_PATHS)assert.ok(first.includes('RedirectMatch 404 '+path));
 await finalizeCalcuFighterBuild(dir,false);assert.equal(await readFile(new URL('.htaccess',dir),'utf8'),first);
 await finalizeCalcuFighterBuild(dir,true);assert.equal(await readFile(new URL('.htaccess',dir),'utf8'),legacy);
});
test('stale game/document/asset URLs match the guard, but other games and API routes never match it',()=>{
 const denied=(path:string)=>CALCU_FIGHTER_DENY_PATHS.some(pattern=>new RegExp(pattern).test(path));
 for(const lang of ['en','de','es','fr'])for(const route of CALCU_FIGHTER_ROUTES)for(const suffix of ['','/','/index.html'])assert.ok(denied('/'+lang+'/'+route+suffix));
 for(const path of ['/images/calcu-fighter/preview.webp','/audio/calcu-fighter/dojos/minus.mp3'])assert.ok(denied(path));
 for(const path of ['/','/de/','/de/jacktools-racer/','/en/jackdoku/','/de/jackinvaders/','/de/jacktools-robby-quest/','/api/v1/games/calcu-fighter/recent/','/images/jackdoku-preview.png'])assert.equal(denied(path),false);
});
test('the finalizer follows generated game pages instead of a potentially different custom build-mode environment',async t=>{
 const root=await mkdtemp(join(tmpdir(),'games-release-hook-')),dir=pathToFileURL(root+sep);t.after(()=>rm(root,{recursive:true,force:true}));
 const hook=gameReleaseIntegration().hooks['astro:build:done'];
 await hook({dir,pages:[{pathname:'de/'},{pathname:'de/jackdoku/'}]});assert.match(await readFile(new URL('.htaccess',dir),'utf8'),/RedirectMatch 404/);
 await hook({dir,pages:[{pathname:'de/jacktools-calcu-fighter/'}]});assert.doesNotMatch(await readFile(new URL('.htaccess',dir),'utf8'),/release gate|RedirectMatch 404/);
});
