import {expect,type Page} from '@playwright/test';

export async function openGameSettings(page:Page){
 const dialog=page.locator('#game-audio-settings');
 if(!await dialog.isVisible())await page.locator('[data-game-settings-open]').click();
 await expect(dialog).toBeVisible();return dialog;
}
export async function closeGameSettings(page:Page){
 const dialog=page.locator('#game-audio-settings');
 if(await dialog.isVisible()){await dialog.locator('.game-audio-done').click();await expect(dialog).toBeHidden();}
}
export async function toggleGameSettings(page:Page){
 if(await page.locator('#game-audio-settings').isVisible())await closeGameSettings(page);else await openGameSettings(page);
}
export async function withGameSettings(page:Page,action:()=>Promise<unknown>){
 const open=await page.locator('#game-audio-settings').isVisible();await openGameSettings(page);
 try{await action();}finally{if(!open)await closeGameSettings(page);}
}
export async function setGameAudio(page:Page,prefix:string,values:{sound?:boolean;music?:boolean}){
 await withGameSettings(page,async()=>{
  for(const [channel,enabled] of Object.entries(values)){
   const input=page.locator('#'+prefix+'-'+channel);await expect(input).toBeEnabled();await input.setChecked(enabled!);await expect(input).toBeEnabled();
  }
 });
}
export async function clickGameSetting(page:Page,selector:string){await withGameSettings(page,async()=>{
 const control=page.locator(selector);await expect(control).toBeEnabled();await control.click();await expect(control).toBeEnabled();
});}
