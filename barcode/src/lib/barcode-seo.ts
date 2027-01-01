import type {Language} from './i18n';
import {discoveryText} from './discovery-text.ts';
import {formatDescription} from './format-descriptions.ts';
import {barcodeSearchCopy} from './search-copy.ts';
import {formatUse} from './format-information.ts';
import {barcodeFormats} from '../../../backend/src/barcode-catalog.ts';
const names:Record<string,Record<Language,string>>={
 qrcode:{de:'QR-Code',en:'QR code',es:'Código QR',fr:'Code QR'},
 ean2:{de:'EAN-2',en:'EAN-2',es:'EAN-2',fr:'EAN-2'},
 ean5:{de:'EAN-5',en:'EAN-5',es:'EAN-5',fr:'EAN-5'},
 rectangularmicroqrcode:{de:'rMQR',en:'rMQR',es:'rMQR',fr:'rMQR'},
 pharmacode:{de:'Pharmacode',en:'Pharmacode',es:'Pharmacode',fr:'Pharmacode'},
 pharmacode2:{de:'Zweispuriger Pharmacode',en:'Two-track Pharmacode',es:'Pharmacode de dos pistas',fr:'Pharmacode à deux pistes'}
};
const paymentTitles:Record<Language,string>={de:'GiroCode-Generator für SEPA-Überweisungen',en:'SEPA GiroCode generator',es:'Generador GiroCode para transferencias SEPA',fr:'Générateur GiroCode pour virements SEPA'};
export function barcodeSeo(id:string,catalogName:string,lang:Language){
 const name=names[id]?.[lang]||catalogName;
 const copy=barcodeSearchCopy[lang];
 const title=id==='qrcode'?copy.qrTitle:id==='ean13'?copy.eanTitle:id==='epc'?paymentTitles[lang]:discoveryText[lang].generatorTitle.replace('{name}',name);
 const content=formatDescription(id,lang);
 const lead=id==='qrcode'?copy.qrLead:id==='ean13'?copy.eanLead:id==='epc'?copy.paymentLead:copy.action.replace('{name}',name);
 const format=barcodeFormats.find(format=>format.id===id);
 const purpose=formatUse(id==='epc'?'epc':format!,lang);
 const summary=purpose.match(/^.*?[.!?](?=\s|$)/u)?.[0]||purpose;
 const description=['qrcode','ean13','epc'].includes(id)?lead:`${lead} ${summary}`;
 return {name,title,description,lead,content};
}
