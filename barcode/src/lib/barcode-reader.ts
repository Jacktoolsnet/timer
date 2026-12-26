import {MultiFormatReader,RGBLuminanceSource,HybridBinarizer,BinaryBitmap,DecodeHintType,BarcodeFormat} from '@zxing/library';
export interface ScanPixels {gray:Uint8ClampedArray;width:number;height:number}
export interface ScanResult {text:string;format:string}
export function decodeBarcodePixels({gray,width,height}:ScanPixels):ScanResult {
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>4_194_304||gray.length!==width*height)throw new Error('invalid_pixels');
 const reader=new MultiFormatReader();
 const hints=new Map<DecodeHintType,unknown>([[DecodeHintType.TRY_HARDER,true],[DecodeHintType.CHARACTER_SET,'UTF-8']]);
 try{
  // 1D readers already try both row directions; a quarter turn also covers vertical bars.
  for(const rotated of [false,true]){
   let data=gray,w=width,h=height;
   if(rotated){
    data=new Uint8ClampedArray(gray.length);w=height;h=width;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++)data[x*height+height-1-y]=gray[y*width+x];
   }
   for(const inverted of [false,true]){
    const source=new RGBLuminanceSource(data,w,h);
    try{
     const result=reader.decode(new BinaryBitmap(new HybridBinarizer(inverted?source.invert():source)),hints);
     return {text:result.getText(),format:BarcodeFormat[result.getBarcodeFormat()].replaceAll('_',' ')};
    }catch{reader.reset();}
   }
  }
  throw new Error('not_found');
 }finally{reader.reset();}
}
