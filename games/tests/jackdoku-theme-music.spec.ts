import {test,expect,type Page} from './fixtures';
import {DOKU_MUSIC_TRACKS} from '../src/lib/jackdoku-music';

async function setup(page:Page,background='bamboo'){
 const requests:string[]=[];page.on('request',request=>{if(/\/audio\/(?:jackdoku-calm\.mp3|jackdoku\/[^/]+\.mp3)$/.test(request.url()))requests.push(new URL(request.url()).pathname);});
 await page.addInitScript(background=>{
  localStorage.setItem('jacktools.jackdoku.settings.v1',JSON.stringify({background,sound:false,music:true}));
  (window as any).__dokuRandom=.01;Math.random=()=>(window as any).__dokuRandom;
  const trace={contexts:0,sources:[] as {offset:number;duration:number;loop:boolean}[],stops:0};(window as any).__themeAudio=trace;
  const Native=window.AudioContext;window.AudioContext=class extends Native{
   constructor(options?:AudioContextOptions){super(options);trace.contexts++;}
   createBufferSource(){const source=super.createBufferSource(),start=source.start.bind(source),stop=source.stop.bind(source);
    source.start=(when=0,offset=0)=>{trace.sources.push({offset,duration:source.buffer?.duration??0,loop:source.loop});start(when,offset);};
    source.stop=(when=0)=>{trace.stops++;stop(when);};return source;
   }
  };
 },background);
 return requests;
}
const trace=(page:Page)=>page.evaluate(()=>(window as any).__themeAudio as {contexts:number;sources:{offset:number;duration:number;loop:boolean}[];stops:number});
async function chooseBackground(page:Page,id:string){await page.locator('#doku-settings-open').click();await page.locator('#doku-settings-background-open').click();await page.locator(`[data-doku-background="${id}"]`).click();await expect(page.locator('#doku-settings')).toBeHidden();}

test('all twelve backgrounds select and decode their own loop without eager downloads, and pause keeps its playback position',async({page})=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));const requests=await setup(page);
 await page.goto('/de/jackdoku/');expect((await trace(page)).contexts).toBe(0);expect(requests).toEqual([]);
 await page.locator('#doku-start').click();await expect.poll(async()=>(await trace(page)).sources.length).toBe(1);expect(requests).toEqual(['/audio/jackdoku/bamboo.mp3']);
 await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-music-track','bamboo');
 await page.waitForTimeout(150);await page.locator('#doku-pause').click();await page.locator('#doku-start').click();await expect.poll(async()=>(await trace(page)).sources.length).toBe(2);expect((await trace(page)).sources[1].offset).toBeGreaterThan(0);expect(requests.length).toBe(1);
 let count=2;
 for(const track of DOKU_MUSIC_TRACKS.filter(track=>track.id!=='bamboo')){
  await chooseBackground(page,track.id);await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-music-track',track.id);
  await expect.poll(async()=>(await trace(page)).sources.length).toBe(++count);expect(requests.at(-1)).toBe(track.url);
  const last=(await trace(page)).sources.at(-1)!;expect(last.loop).toBe(true);expect(last.offset).toBe(0);expect(last.duration).toBeCloseTo(track.id==='zen-garden'?87:57,0);
 }
 expect(requests.length).toBe(12);expect(errors).toEqual([]);
});

test('no image chooses again only for a new game/session; settings, pause and a muted game do not fetch or reroll',async({page})=>{
 const requests=await setup(page,'none');await page.goto('/de/jackdoku/');await page.locator('#doku-start').click();await expect.poll(async()=>(await trace(page)).sources.length).toBe(1);
 const shell=page.locator('#jackdoku-shell');await expect(shell).toHaveAttribute('data-music-track','zen-garden');await page.evaluate(()=>(window as any).__dokuRandom=.99);
 await page.locator('#doku-settings-open').click();await page.locator('[data-doku-mode=symbols]').click();await page.locator('#doku-settings-done').click();await expect(shell).toHaveAttribute('data-music-track','zen-garden');
 await page.locator('#doku-pause').click();await page.locator('#doku-start').click();await expect(shell).toHaveAttribute('data-music-track','zen-garden');expect(requests.length).toBe(1);
 await page.locator('#doku-pause').click();await page.locator('#doku-new').click();await page.locator('#doku-replace-confirm').click();await expect(shell).toHaveAttribute('data-music-track','firefly-meadow');await expect.poll(()=>requests.length).toBe(2);
 await page.locator('#doku-settings-open').click();await page.locator('#doku-settings-music').uncheck();await page.locator('#doku-settings-done').click();await chooseBackground(page,'dunes');await expect(shell).toHaveAttribute('data-music-track','dunes');expect(requests.length).toBe(2);
 await page.locator('#doku-pause').click();await page.locator('#doku-settings-open').click();await page.locator('#doku-settings-music').check();await page.locator('#doku-settings-done').click();expect(requests.length).toBe(2);await page.locator('#doku-start').click();await expect.poll(()=>requests.length).toBe(3);expect(requests.at(-1)).toBe('/audio/jackdoku/dunes.mp3');
 await page.reload();expect((await trace(page)).contexts).toBe(0);await page.locator('#doku-start').click();await expect.poll(async()=>(await trace(page)).sources.length).toBe(1);await expect(shell).toHaveAttribute('data-music-track','zen-garden');expect((await trace(page)).sources[0].offset).toBe(0);
});

test('a missing themed MP3 falls back to the original without blocking play or controls',async({page})=>{
 const requests=await setup(page,'moonlit-coast');await page.route('**/audio/jackdoku/moonlit-coast.mp3',route=>route.fulfill({status:404,body:''}));
 await page.goto('/de/jackdoku/');await page.locator('#doku-start').click();await expect.poll(async()=>(await trace(page)).sources.length).toBe(1);
 expect(requests).toEqual(['/audio/jackdoku/moonlit-coast.mp3','/audio/jackdoku-calm.mp3']);expect((await trace(page)).sources[0].duration).toBeCloseTo(87,0);await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');
 await page.locator('#doku-pause').click();await expect(page.locator('#doku-main-menu')).toBeVisible();
});
