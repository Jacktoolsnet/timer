/** App-owned scan results; never interpret decoded contents as HTML or URLs. */
export const MAX_SCAN_RESULTS=32;
export interface ScanImage {data:Uint8ClampedArray<ArrayBuffer>;width:number;height:number}
export interface ScanDetection {text:string;format:string;x:number;y:number}
export interface ScanResponse {ok:boolean;results?:ScanDetection[];limitReached?:boolean;error?:'unavailable'}
export function displayScanFormat(format:string):string {
 const names:Record<string,string>={QRCode:'QR CODE',MicroQRCode:'MICRO QR CODE',RMQRCode:'rMQR',DataMatrix:'DATA MATRIX'};
 return names[format]||format.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/([a-zA-Z])(\d)/g,'$1 $2').toUpperCase();
}
export function scanResultsText(results:ScanDetection[]):string {
 return results.length===1?results[0].text:results.map((result,index)=>`${index+1}. ${result.format}\n${result.text}`).join('\n\n');
}
