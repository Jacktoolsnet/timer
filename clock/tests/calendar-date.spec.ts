import {test,expect} from '@playwright/test';
import {isoCalendarWeek} from '../src/lib/calendar-week';

for(const language of ['de','en','fr','es'])test(`calendar sheet shows weekday above the day and month before year (${language})`,async({page})=>{
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.fulfill({body:''}));
 await page.clock.install({time:new Date('2026-11-28T12:00:00Z')});
 await page.goto(`/${language}/`);
 const calendar=page.locator('#styled-date .date-calendar');
 await expect(calendar).toBeVisible();
 await expect(calendar.locator('.date-month')).toHaveText(new Intl.DateTimeFormat(language,{weekday:'long',timeZone:'UTC'}).format(new Date('2026-11-28T12:00:00Z')));
 await expect(calendar.locator('.date-day')).toHaveText('28');
 const month=new Intl.DateTimeFormat(language,{month:'long',timeZone:'UTC'}).format(new Date('2026-11-28T12:00:00Z'));
 await expect(calendar.locator('.date-footer')).toHaveText(`${month} · 2026`);
 const boxes=await calendar.locator('.date-month,.date-day,.date-footer').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().top));
 expect(boxes[0]).toBeLessThan(boxes[1]);expect(boxes[1]).toBeLessThan(boxes[2]);
});

test('calendar sheet updates weekday, month and year across midnight in the selected zone',async({page})=>{
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.fulfill({body:''}));
 await page.clock.install({time:new Date('2026-12-31T22:59:59Z')});
 await page.goto('/de/');
 await page.locator('[name=zone]').evaluate(el=>{(el as HTMLSelectElement).value='Europe/Berlin';el.dispatchEvent(new Event('change',{bubbles:true}));});
 await page.locator('[name=calendarWeek]').check();
 await expect(page.locator('.date-week')).toHaveText('KW 53');
 await expect(page.locator('.date-month')).toHaveText('Donnerstag');
 await expect(page.locator('.date-footer')).toHaveText('Dezember · 2026');
 await page.clock.fastForward(2000);
 await expect(page.locator('.date-month')).toHaveText('Freitag');
 await expect(page.locator('.date-day')).toHaveText('01');
 await expect(page.locator('.date-footer')).toHaveText('Januar · 2027');
 await expect(page.locator('.date-week')).toHaveText('KW 53');
 await expect(page.locator('#styled-date')).toHaveAttribute('aria-label',/Freitag.*01.*Januar.*2027.*Kalenderwoche 53.*2026/);
});

test('ISO calendar weeks handle week-year boundaries',()=>{
 for(const [year,month,day,week,weekYear] of [[2021,1,1,53,2020],[2021,1,4,1,2021],[2027,1,1,53,2026],[2026,11,28,48,2026],[2026,11,30,49,2026],[2024,12,30,1,2025]])expect(isoCalendarWeek(year,month,day)).toEqual({week,year:weekYear});
});

for(const [language,label] of [['de','KW'],['en','Wk'],['fr','Sem.'],['es','Sem.']])test(`optional calendar week follows selected timezone and date style (${language})`,async({page})=>{
 await page.clock.install({time:new Date('2026-11-29T23:30:00Z')});
 await page.goto(`/${language}/`);
 const toggle=page.locator('[name=calendarWeek]'),badge=page.locator('.date-week');
 await expect(toggle).not.toBeChecked();await expect(badge).toBeHidden();
 await toggle.check();
 await page.locator('[name=zone]').evaluate(el=>{(el as HTMLSelectElement).value='UTC';el.dispatchEvent(new Event('change',{bubbles:true}));});
 await expect(badge).toHaveText(`${label} 48`);await expect(badge).toBeVisible();
 await page.locator('[name=zone]').evaluate(el=>{(el as HTMLSelectElement).value='Europe/Berlin';el.dispatchEvent(new Event('change',{bubbles:true}));});
 await expect(badge).toHaveText(`${label} 49`);
 await page.locator('[name=dateView]').evaluate(el=>{(el as HTMLSelectElement).value='textDate';el.dispatchEvent(new Event('change',{bubbles:true}));});
 await expect(page.locator('#clock-calendar-week')).toBeVisible();await expect(badge).toBeHidden();
 await expect(page.locator('#clock-date')).toContainText(`${label} 49`);
 await page.locator('[name=dateView]').evaluate(el=>{(el as HTMLSelectElement).value='calendarDate';el.dispatchEvent(new Event('change',{bubbles:true}));});
 await expect(toggle).toBeChecked();await expect(badge).toBeVisible();
 await toggle.uncheck();await expect(badge).toBeHidden();
});


test('calendar week is retained with preference consent and displayed in focus mode',async({page})=>{
 await page.clock.install({time:new Date('2026-11-28T12:00:00Z')});
 await page.goto('/de/');
 await page.locator('#palette-dropdown summary').click();await page.locator('#remember-preferences').check();
 await page.locator('#palette-dropdown summary').click();
 await page.locator('[name=calendarWeek]').check();
 await page.reload();await expect(page.locator('[name=calendarWeek]')).toBeChecked();
 await page.locator('#clock-focus').click();
 await expect(page.locator('.date-week')).toBeVisible();await expect(page.locator('.date-week')).toHaveText('KW 48');
});

for(const dateView of ['textDate','elegantDate','flipDate'])test(`${dateView} has a themed surface following background transparency, including focus mode`,async({page})=>{
 await page.goto('/de/');
 const select=async(name:string,value:string)=>page.locator(`[name=${name}]`).evaluate((el,value)=>{(el as HTMLSelectElement).value=value;el.dispatchEvent(new Event('change',{bubbles:true}));},value);
 await select('dateView',dateView);
 const panel=page.locator(dateView==='textDate'?'#clock-date':'#styled-date');
 await expect(panel).toBeVisible();await expect(panel).toHaveCSS('border-top-style','solid');
 await expect(panel).toHaveCSS('border-radius',dateView==='textDate'?'10px':'14px');
 const background=()=>panel.evaluate(el=>getComputedStyle(el).backgroundColor);
 const opaque=await background();
 await select('background','mountains');
 await expect.poll(background).toBe(opaque);
 await page.locator('[name=transparency]').evaluate(el=>{(el as HTMLInputElement).value='60';el.dispatchEvent(new Event('change',{bubbles:true}));});
 await expect.poll(background).not.toBe(opaque);
 await expect(page.locator('.clock-card')).toHaveCSS('--clock-surface-opacity','40%');
 await page.locator('#clock-focus').click();
 await expect(panel).toBeVisible();
 const text=page.locator(dateView==='textDate'?'#clock-date':dateView==='elegantDate'?'.date-elegant':'.date-flap-caption');
 expect(await text.evaluate(el=>getComputedStyle(el).color)).toBe(await panel.evaluate(el=>getComputedStyle(el).color));
 await select('background','none');
 await expect.poll(background).toBe(opaque);
});

for(const dateView of ['elegantDate','flipDate'])test(`${dateView} supports optional week numbers and updates at the ISO week boundary`,async({page})=>{
 await page.clock.install({time:new Date('2026-11-29T23:59:50Z')});
 await page.goto('/de/');
 const select=async(name:string,value:string)=>page.locator(`[name=${name}]`).evaluate((el,value)=>{(el as HTMLSelectElement).value=value;el.dispatchEvent(new Event('change',{bubbles:true}));},value);
 await select('zone','UTC');await select('dateView',dateView);
 const toggle=page.locator('[name=calendarWeek]');await expect(toggle).toBeVisible();await expect(toggle).toBeEnabled();
 const week=page.locator(dateView==='elegantDate'?'.date-elegant-week':'.date-flip-week');
 await expect(week).toBeHidden();await toggle.check();await expect(week).toBeVisible();
 const value=()=>page.locator('.date-week-flaps .flip-digit').evaluateAll(nodes=>nodes.map(n=>(n as HTMLElement).dataset.value).join(''));
 if(dateView==='elegantDate')await expect(week).toHaveText('Kalenderwoche 48');
 else {expect(await value()).toBe('KW 48');await expect(week.locator('.flip-half')).toHaveCount(10);}
 await page.clock.fastForward(11000);
 if(dateView==='elegantDate')await expect(week).toHaveText('Kalenderwoche 49');
 else await expect.poll(value).toBe('KW 49');
 await expect(page.locator('#styled-date')).toHaveAttribute('aria-label',/Kalenderwoche 49/);
 await page.locator('#clock-focus').click();await expect(week).toBeVisible();
 await page.keyboard.press('Escape');await toggle.uncheck();await expect(week).toBeHidden();
});


for(const language of ['de','en','fr','es'])test(`flip date renders localized weekday, month, year and punctuation as flaps (${language})`,async({page})=>{
 await page.clock.install({time:new Date('2026-03-04T12:00:00Z')});
 await page.goto(`/${language}/`);
 await page.locator('[name=dateView]').evaluate(el=>{(el as HTMLSelectElement).value='flipDate';el.dispatchEvent(new Event('change',{bubbles:true}));});
 const value=(selector:string)=>page.locator(selector+' .flip-digit').evaluateAll(nodes=>nodes.map(n=>(n as HTMLElement).dataset.value).join(''));
 const date=new Date('2026-03-04T12:00:00Z');
 const weekday=new Intl.DateTimeFormat(language,{weekday:'long',timeZone:'UTC'}).format(date).toLocaleUpperCase(language);
 const month=new Intl.DateTimeFormat(language,{month:'long',timeZone:'UTC'}).format(date).toLocaleUpperCase(language);
 await expect.poll(()=>value('.date-flap-weekday')).toBe(weekday);
 await expect.poll(()=>value('.date-flap-caption')).toBe(`${month} · 2026`);
 await expect.poll(()=>value('.date-flaps')).toBe(language==='en'?'03/04':'04/03');
 await expect(page.locator('.date-flaps .flip-separator')).toHaveCount(0);
 const panel=page.locator('#styled-date');
 const bounds=await panel.boundingBox();
 expect(bounds!.width).toBeLessThanOrEqual(await page.evaluate(()=>innerWidth));
});

test('text flaps support letters, diacritics and punctuation without clock separators',async({page})=>{
 await page.goto('/de/');
 const result=await page.evaluate(async()=>{
  const source='/src/scripts/flip-clock.ts';
  const {createFlipText,createFlipClock}=await import(source);
  const root=document.createElement('div');document.body.append(root);
  const render=createFlipText(root);const value='ÄÖÜ ß ÉÑ!?.,:;/-()·';render(value,false);
  const first=[...root.children].map(el=>(el as HTMLElement).dataset.value).join('');
  render('KW 01',false);render('KW 02',true);
  const current=[...root.children].map(el=>(el as HTMLElement).dataset.value).join('');
  const clock=document.createElement('div');const tick=createFlipClock(clock);
  tick([{type:'hour',value:'9'},{type:'minute',value:'59'}],false);
  tick([{type:'hour',value:'10'},{type:'minute',value:'00'}],false);
  return {first,current,separators:root.querySelectorAll('.flip-separator').length,moving:root.querySelectorAll('.flip-moving').length,clock:[...clock.children].map(el=>(el as HTMLElement).dataset.value??el.textContent).join('')};
 });
 expect(result.first).toBe('ÄÖÜ ß ÉÑ!?.,:;/-()·');expect(result.current).toBe('KW 02');expect(result.separators).toBe(0);expect(result.moving).toBe(2);expect(result.clock).toBe('10:00');
});


for(const [language,label] of [['de','KW'],['en','Wk'],['fr','Sem.'],['es','Sem.']])test(`text date week is optional and follows selected timezone (${language})`,async({page})=>{
 await page.clock.install({time:new Date('2026-11-29T23:30:00Z')});
 await page.goto(`/${language}/`);
 const select=async(name:string,value:string)=>page.locator(`[name=${name}]`).evaluate((el,value)=>{(el as HTMLSelectElement).value=value;el.dispatchEvent(new Event('change',{bubbles:true}));},value);
 await select('dateView','textDate');await select('zone','UTC');
 const toggle=page.locator('[name=calendarWeek]'),date=page.locator('#clock-date');
 await expect(toggle).toBeEnabled();await expect(toggle).not.toBeChecked();
 await expect(date).not.toContainText(label+' 48');await toggle.check();
 await expect(date).toContainText(' · '+label+' 48');
 await select('zone','Europe/Berlin');await expect(date).toContainText(' · '+label+' 49');
 for(const format of ['short','medium','long']){await select('date',format);await expect(date).toContainText(' · '+label+' 49');}
 await toggle.uncheck();await expect(date).not.toContainText(label+' 49');
 await select('date','off');await expect(date).toBeHidden();await expect(page.locator('#clock-calendar-week')).toBeHidden();
});
