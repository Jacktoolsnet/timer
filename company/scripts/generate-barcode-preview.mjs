// Optional asset generation, not part of the Company build. Uses the Barcode project's existing encoder.
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
const loadEncoder=createRequire(new URL('../../barcode/package.json',import.meta.url));
const bwip=loadEncoder('bwip-js/node');
const directory=new URL('../public/images/barcode/',import.meta.url);
mkdirSync(directory,{recursive:true});
for(const [name,options] of Object.entries({qrcode:{bcid:'qrcode',text:'https://barcode.jacktools.net/',scale:4,padding:16},code128:{bcid:'code128',text:'JACKTOOLS',scale:2,height:10,padding:12}})){
 writeFileSync(new URL(name+'.svg',directory),bwip.render(options,bwip.drawingSVG()));
}
