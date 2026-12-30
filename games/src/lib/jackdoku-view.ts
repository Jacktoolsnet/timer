import type {DisplayMode} from './jackdoku-engine';
export const DOKU_TRANSPARENCY_MAX=70;
/** Old saves remain opaque; only a bounded numeric preference reaches CSS. */
export function transparencyPreference(settings:unknown):number{
 const value=settings&&typeof settings==='object'?(settings as Record<string,unknown>).transparency:undefined;
 return typeof value==='number'&&Number.isFinite(value)?Math.max(0,Math.min(DOKU_TRANSPARENCY_MAX,Math.round(value/5)*5)):0;
}
// Separate hues and lightness levels: no second blue, clear yellow and bright cyan.
export const TOKEN_COLORS=['#2457ed','#ff8a18','#8139bf','#21aa48','#ef43ad','#f5d524','#25d8e5','#db2538','#30343b'];
const shapes=['<circle cx="12" cy="12" r="7"/>','<path d="m12 3 9 9-9 9-9-9Z"/>','<path d="m12 2 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z"/>','<path d="m12 3 10 17H2Z"/>','<path d="m7 3 10 0 5 9-5 9H7l-5-9Z"/>','<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z"/>','<path d="m14 2-10 12h7l-1 8L21 9h-8Z"/>','<path d="M16 3a9 9 0 1 0 5 14A9 9 0 0 1 16 3Z"/>','<rect x="5" y="5" width="14" height="14" rx="2"/>'];
export const tokenSymbol=(value:number)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true">${shapes[value-1]??''}</svg>`;
/** Values are bounded canonical digits; no user strings enter this markup. */
export function token(value:number,mode:DisplayMode){
 if(!value)return '';
 if(mode==='numbers')return `<span class="doku-digit" aria-hidden="true">${value}</span>`;
 if(mode==='symbols')return `<span class="doku-symbol" aria-hidden="true">${tokenSymbol(value)}</span>`;
 return `<span class="doku-color" style="--token-color:${TOKEN_COLORS[value-1]}" aria-hidden="true"></span>`;
}
