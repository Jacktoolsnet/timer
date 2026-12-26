import {qrAssistantIds} from '../lib/qr-payload';
import {languages} from '../lib/i18n';
import {sitemapResponse} from '../lib/sitemap';
import {barcodeFormats} from '../../../backend/src/barcode-catalog';
export function GET({site}:{site:URL|undefined}){
 if(!site)throw new Error('Configure site for sitemap.');
 const routes=['','usage','epc','read',...qrAssistantIds,...barcodeFormats.map(f=>f.id)];
 const url=(lang:string,route:string)=>new URL(`/${lang}/${route?route+'/':''}`,site);
 return sitemapResponse(routes.flatMap(route=>languages.map(lang=>({url:url(lang,route),alternatives:[...languages.map(l=>({language:l,url:url(l,route)})),{language:'x-default',url:url('en',route)}]}))));
}
