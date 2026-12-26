/** Capture actual public Barcode UI with fictional example data; never request camera permission. */
import {chromium} from '@playwright/test';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const base=process.env.BARCODE_PREVIEW_URL||'http://127.0.0.1:4440';
const metadata=new URL('../src/lib/tool-galleries.json',import.meta.url);
const galleries=JSON.parse(await readFile(metadata,'utf8'));
const directory=new URL('../public/images/galleries/barcode/',import.meta.url);await mkdir(directory,{recursive:true});
const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:1200,height:1600},reducedMotion:'reduce'});
 await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
 let qrImage;
 const routes=['qrcode','code128','ean13','epc','wifi','read','usage',''];
 const styles=['technical','warm','minimal','soft','soft','technical','minimal','warm'];
 for(const [index,route] of routes.entries()){
  await page.goto(`${base}/de/${route?route+'/':''}`);
  await page.evaluate(({index,style})=>{document.documentElement.dataset.style=style;document.documentElement.dataset.theme=index===1?'dark':'light';document.documentElement.dataset.palette=['green','blue','teal','violet','orange','green','blue','rose'][index];},{index,style:styles[index]});
  let selector='.barcode-workspace';
  if(index<5){
   await page.locator('#use-example').click();await page.locator('#barcode-image').waitFor({state:'visible'});
   if(index===0){const waiting=page.waitForEvent('download');await page.locator('#download-png').click();qrImage=await readFile(await (await waiting).path());}
  }else if(route==='read'){
   await page.locator('#reader-file').setInputFiles({name:'qr-beispiel.png',mimeType:'image/png',buffer:qrImage});
   await page.locator('[data-reader-text]').waitFor({state:'visible',timeout:20000});
  }else if(route==='usage')selector='#examples';
  else{await page.locator('#format-search').fill('QR');selector='.catalog-discovery';}
  const file=new URL(`${index+1}.png`,directory);
  const png=await page.locator(selector).screenshot({path:fileURLToPath(file),animations:'disabled'});
  galleries.barcode[index].width=png.readUInt32BE(16);galleries.barcode[index].height=png.readUInt32BE(20);
 }
 await writeFile(metadata,JSON.stringify(galleries,null,2)+'\n');
}finally{await browser.close();}
