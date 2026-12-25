import type {IconName} from '../components/Icon.astro';
/** Recognition cues for navigation cards; never part of generated barcode artwork. */
export function formatIcon(format:{id:string;category:string}):IconName {
 if(format.id==='epc')return 'bank';
 if(['isbn','ismn','issn'].includes(format.id))return 'book';
 if(format.category==='postal')return 'post';
 if(/qrcode|d3aqr/.test(format.id))return 'qr';
 if(format.category==='matrix'||/datamatrix|pdf417|aztec|dotcode/.test(format.id))return 'matrix';
 return 'barcode';
}
