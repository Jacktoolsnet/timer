import {prepareZXingModule,readBarcodes} from 'zxing-wasm/reader';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';
import {MAX_SCAN_RESULTS,displayScanFormat,type ScanImage,type ScanResponse} from '../lib/scan-results';
// All decoder assets are hosted with this site. Never use the library's default CDN.
prepareZXingModule({overrides:{locateFile:(path,prefix)=>path.endsWith('.wasm')?new URL(wasmUrl,self.location.href).href:prefix+path}});
self.onmessage=async(event:MessageEvent<ScanImage>)=>{
 try{
  const {data,width,height}=event.data;
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>4_194_304||data.length!==width*height*4)throw new Error('invalid_pixels');
  const decoded=await readBarcodes(new ImageData(data,width,height),{maxNumberOfSymbols:MAX_SCAN_RESULTS,tryHarder:true,tryRotate:true,tryInvert:true,returnErrors:false,textMode:'Plain',characterSet:'UTF8'});
  const results=decoded.filter(result=>result.isValid).map(result=>({text:result.text,format:displayScanFormat(result.format),x:Math.min(...Object.values(result.position).map(point=>point.x)),y:Math.min(...Object.values(result.position).map(point=>point.y))})).sort((a,b)=>a.y-b.y||a.x-b.x);
  // Retain equal contents at different positions: these are distinct symbols, not duplicates.
  self.postMessage({ok:true,results,limitReached:results.length>=MAX_SCAN_RESULTS} satisfies ScanResponse);
 }catch{self.postMessage({ok:false,error:'unavailable'} satisfies ScanResponse);}
};
