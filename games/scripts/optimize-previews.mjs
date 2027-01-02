/** Rebuild responsive website previews without altering the source screenshots.
 * Run from games with `npm run images:optimize` after changing a cover. */
import sharp from 'sharp';
import {mkdir,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {gamePreviews,previewAsset} from '../src/lib/game-previews.ts';
const root=new URL('../public/',import.meta.url);
await mkdir(new URL('images/previews/',root),{recursive:true});
for(const image of Object.values(gamePreviews)){
 const source=new URL(`images/${image.name}.png`,root),original=await stat(source);
 const metadata=await sharp(fileURLToPath(source)).metadata();
 if(metadata.width!==image.width||metadata.height!==image.height)throw new Error(`Update game-previews.ts dimensions for ${image.name}`);
 for(const width of image.widths){
  const output=new URL(previewAsset(image.name,width).slice(1),root);
  const result=await sharp(fileURLToPath(source)).resize({width,withoutEnlargement:true}).webp({quality:85,effort:6,smartSubsample:true}).toFile(fileURLToPath(output));
  console.log(`${image.name} ${result.width}×${result.height}: ${Math.round(result.size/1024)} KiB (${Math.round(100*(1-result.size/original.size))}% smaller than source)`);
 }
}
