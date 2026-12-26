import {decodeBarcodePixels,type ScanPixels} from '../lib/barcode-reader';
self.onmessage=(event:MessageEvent<ScanPixels>)=>{
 try{self.postMessage({ok:true,result:decodeBarcodePixels(event.data)});}
 catch{self.postMessage({ok:false});}
};
