import type {Language} from './i18n';
import {discoveryText} from './discovery-text.ts';
import {formatDescription,formatDescriptionText} from './format-descriptions.ts';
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
 const title=id==='epc'?paymentTitles[lang]:discoveryText[lang].generatorTitle.replace('{name}',name);
 const content=formatDescription(id,lang);
 // The first complete, format-specific sentence is a useful summary, not a cut-off text fragment.
 const summary=content.paragraphs[0].match(/^.*?[.!?](?=\s|$)/u)?.[0]||content.paragraphs[0];
 const description=`${title}. ${summary} ${formatDescriptionText[lang].metaSuffix}`;
 return {name,title,description,content};
}
