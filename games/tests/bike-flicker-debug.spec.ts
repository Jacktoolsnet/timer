import {test,expect} from './fixtures';
test('inspect bike travelling frames',async({page},info)=>{
 test.setTimeout(120000);
 await page.addInitScript(()=>{
  localStorage.setItem('jacktools-racer-vehicle-v1','future-bike');
  const raf=requestAnimationFrame;const w=window as any;w.framesDebug=[];
  window.requestAnimationFrame=cb=>raf(t=>{cb(t);if(!w.captureDebug)return;const canvas=document.querySelector('#race-canvas') as HTMLCanvasElement;if(!canvas)return;const gl=canvas.getContext('webgl2');if(!gl)return;
   const pixels=new Uint8Array(32*32*4);gl.readPixels(Math.floor(canvas.width/2)-16,Math.floor(canvas.height*.7)-16,32,32,gl.RGBA,gl.UNSIGNED_BYTE,pixels);let sum=0;for(let i=0;i<pixels.length;i+=4)sum+=pixels[i]+pixels[i+1]+pixels[i+2];w.framesDebug.push({t,brightness:sum/(32*32*3),roll:document.querySelector('#race-stage')?.getAttribute('data-camera-roll')});
  });
 });
 await page.goto('/de/jacktools-racer/');await expect(page.locator('#race-shell')).toHaveAttribute('data-state','ready',{timeout:45000});await page.locator('#race-start').click();await expect(page.locator('#race-shell')).toHaveAttribute('data-state','running',{timeout:60000});
 await page.keyboard.down('ArrowUp');await page.evaluate(()=>(window as any).captureDebug=true);
 for(let i=0;i<8;i++){await page.waitForTimeout(500);await page.locator('#race-stage').screenshot({path:info.outputPath('frame-'+i+'.png')});}
 console.log('actual frames',await page.evaluate(()=>(window as any).framesDebug));
});
