import {test,expect,type Page} from '@playwright/test';
async function backend(page:Page,{enabled=true,forced=false,role='root'}:{enabled?:boolean;forced?:boolean;role?:'root'|'admin'}={}){
 let checks=0,reads=0,running=false,loggedOut=false;
 await page.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(url.pathname.startsWith('/api/v1/')){
   if(url.pathname.endsWith('/auth/logout')){loggedOut=true;return route.fulfill({status:204});}
   if(url.pathname.endsWith('/auth/me'))return route.fulfill({json:{user:{id:'test',username:'test',displayName:'Test',email:'',role,active:true,mustChangePassword:forced},csrfToken:'test-token'}});
   if(url.pathname.endsWith('/indexnow/check')){
    expect(route.request().headers()['x-csrf-token']).toBe('test-token');expect(route.request().postDataJSON()).toEqual({});checks++;running=true;reads=0;return route.fulfill({status:202,json:{started:true}});
   }
   if(url.pathname.endsWith('/admin/indexnow')){
    if(loggedOut)return route.fulfill({status:401,json:{error:'unauthenticated'}});
    if(running&&reads++>0)running=false;
    return route.fulfill({json:{configuration:{enabled,cron:'20 3 * * *',timezone:'Europe/Berlin'},monitor:{running,lastStartedAt:'2027-01-01T02:20:00Z',lastFinishedAt:'2027-01-01T02:21:00Z',reason:checks?'manual':'cron',lastError:null,nextRunAt:'2027-01-02T02:20:00Z'},sites:[
     {host:'jacktools.net',project:'company',lastNotifiedAt:null,retryAfter:null,latest:{status:checks&&!running?'sent':'unchanged',checkedAt:'2027-01-01T02:21:00Z',detected:checks?1:0,pending:0,changes:checks&&!running?[{url:'https://jacktools.net/de/tools/calculator/?<img src=x>',kind:'updated'}]:[],...(checks&&!running?{httpStatus:202}:{})}},
     {host:'timer.jacktools.net',project:'timer',lastNotifiedAt:null,retryAfter:null,latest:{status:'baseline',checkedAt:'2027-01-01T02:21:00Z',detected:0,pending:0,changes:[]}},
     {host:'clock.jacktools.net',project:'clock',lastNotifiedAt:null,retryAfter:null,latest:{status:'error',checkedAt:'2027-01-01T02:21:00Z',detected:0,pending:0,changes:[],error:'manifest_unavailable'}}
    ]}});
   }
   return route.fulfill({status:404,json:{error:'not_found'}});
  }
  if(!['127.0.0.1','localhost'].includes(url.hostname))return route.abort();
  return route.continue();
 });
 return {checks:()=>checks};
}
for(const lang of ['de','en','es','fr'])test('IndexNow dashboard is translated, protected, responsive and can start a check: '+lang,async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));const state=await backend(page);
 await page.goto('/'+lang+'/admin/');await page.locator('#admin-indexnow-tile').click();
 await expect(page.locator('#admin-indexnow-panel')).toBeVisible();await expect(page.locator('#admin-overview')).toBeHidden();
 await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, follow');
 await expect(page.locator('.language-menu a[lang=en]')).toHaveAttribute('href',/\/en\/admin\/indexnow\/$/);
 await expect(page.locator('.indexnow-site')).toHaveCount(3);await expect(page.locator('#indexnow-summary')).toContainText('Europe/Berlin');
 await page.locator('#indexnow-check').click();await expect.poll(()=>state.checks()).toBe(1);
 await expect(page.locator('#indexnow-running')).toBeVisible();await expect(page.locator('#indexnow-check')).toBeDisabled();
 await expect(page.locator('.indexnow-result[data-status=sent]')).toHaveCount(1,{timeout:10000});
 await page.locator('.indexnow-site > summary').first().click();await page.locator('.indexnow-site details summary').click();await expect(page.locator('.indexnow-urls')).toContainText('<img src=x>');await expect(page.locator('.indexnow-urls img')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 if(lang==='de'){await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(100);await page.screenshot({path:'/tmp/indexnow-'+test.info().project.name+'.png',fullPage:true});}
 await page.locator('#admin-logout').click();await expect(page.locator('#admin-indexnow-panel')).toBeHidden();await expect(page).toHaveURL(new RegExp('/'+lang+'/admin/indexnow/$'));await expect(page.locator('#admin-login-panel')).toBeVisible();await expect(page.locator('#admin-login-form [name=username]')).toBeFocused();await expect(page.locator('.indexnow-site')).toHaveCount(0);
 expect(errors).toEqual([]);
});
test('ordinary admin can check, disabled backend cannot, forced password hides panel',async({page})=>{
 await backend(page,{role:'admin'});await page.goto('/de/admin/indexnow/');await expect(page.locator('#indexnow-check')).toBeEnabled();
 await page.unrouteAll();await backend(page,{enabled:false});await page.reload();await expect(page.locator('#indexnow-check')).toBeDisabled();await expect(page.locator('#indexnow-disabled')).toBeVisible();
 await page.unrouteAll();await backend(page,{role:'admin',forced:true});await page.reload();await expect(page.locator('#admin-indexnow-panel')).toBeHidden();await expect(page.locator('#admin-profile-page')).toBeVisible();
});
test('IndexNow dashboard remains usable at 320px with enlarged text',async({page})=>{
 await backend(page);await page.setViewportSize({width:320,height:900});await page.goto('/fr/admin/indexnow/');
 await expect(page.locator('.indexnow-site')).toHaveCount(3);
 await page.addStyleTag({content:'html{font-size:125%!important}'});
 await page.locator('.indexnow-site > summary').last().click();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await expect(page.locator('#indexnow-check')).toBeEnabled();
});
