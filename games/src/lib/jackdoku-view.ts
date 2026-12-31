import type {DisplayMode} from './jackdoku-engine';
// Separate hues and lightness levels: no second blue, clear yellow and bright cyan.
export const TOKEN_COLORS=['#2457ed','#ff8a18','#8139bf','#21aa48','#ef43ad','#f5d524','#25d8e5','#db2538','#30343b'];
export const PIECE_STYLES=['flat','ceramic','round'] as const;
export type PieceStyle=typeof PIECE_STYLES[number];
/** Missing or invalid preferences use round stones; valid saved choices stay unchanged. */
export const pieceStylePreference=(value:unknown):PieceStyle=>PIECE_STYLES.find(style=>style===value)??'round';
export const BOARD_MATERIALS=['marble','wood','glass'] as const;
export type BoardMaterial=typeof BOARD_MATERIALS[number];
export const boardMaterialPreference=(value:unknown):BoardMaterial=>BOARD_MATERIALS.find(material=>material===value)??'marble';
/** Count placed canonical values, including givens, never candidate notes.
 * Shared by numbers, symbols and colours; the display mode changes no counts. */
export function placedValueCounts(values:readonly number[]):number[]{
 const counts=Array<number>(10).fill(0);
 for(const value of values)if(Number.isInteger(value)&&value>=1&&value<=9)counts[value]++;
 return counts;
}
const shapes=['<circle cx="12" cy="12" r="7"/>','<path d="m12 3 9 9-9 9-9-9Z"/>','<path d="m12 2 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z"/>','<path d="m12 3 10 17H2Z"/>','<path d="m7 3 10 0 5 9-5 9H7l-5-9Z"/>','<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z"/>','<path d="m14 2-10 12h7l-1 8L21 9h-8Z"/>','<path d="M16 3a9 9 0 1 0 5 14A9 9 0 0 1 16 3Z"/>','<rect x="5" y="5" width="14" height="14" rx="2"/>'];
export const tokenSymbol=(value:number)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true">${shapes[value-1]??''}</svg>`;
/** Values are bounded canonical digits; no user strings enter this markup. */
export function token(value:number,mode:DisplayMode){
 if(!value)return '';
 if(mode==='numbers')return `<span class="doku-piece" aria-hidden="true"><span class="doku-digit">${value}</span></span>`;
 if(mode==='symbols')return `<span class="doku-piece" aria-hidden="true"><span class="doku-symbol">${tokenSymbol(value)}</span></span>`;
 return `<span class="doku-color" style="--token-color:${TOKEN_COLORS[value-1]}" aria-hidden="true"></span>`;
}

/** One non-interactive selection frame shared by all three display modes. */
export const selectionRing='<span class="doku-selection-ring" aria-hidden="true"></span>';

/** A clockwise, centre-out spiral lights every cell exactly once. */
export const CELEBRATION_ORDER=Array.from({length:81},(_,i)=>i).sort((a,b)=>{
 const x=(i:number)=>i%9-4,y=(i:number)=>Math.floor(i/9)-4;
 const ring=(i:number)=>Math.max(Math.abs(x(i)),Math.abs(y(i)));
 const angle=(i:number)=>(Math.atan2(x(i),-y(i))+Math.PI*2)%(Math.PI*2);
 return ring(a)-ring(b)||angle(a)-angle(b);
});
export const CELEBRATION_STEP_MS=16,CELEBRATION_CELL_MS=720;
export const CELEBRATION_DURATION_MS=(CELEBRATION_ORDER.length-1)*CELEBRATION_STEP_MS+CELEBRATION_CELL_MS+120;
