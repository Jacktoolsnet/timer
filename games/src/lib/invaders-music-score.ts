/** Original D-minor space-action score. Six 16-bar scenes share a harmonic
 * clock; the first two bars hand over without restarting the rhythm section. */
export const INVADERS_BPM=124;
export const INVADERS_STEP=60/INVADERS_BPM/4;
export const INVADERS_PHRASE=256;
export const INVADERS_THEMES=[
 {name:'Orbital shadows',bass:[0,0,7,0,12,0,7,3],hook:[12,19,15,14,12,10,7,10]},
 {name:'Hostile signal',bass:[0,12,0,7,0,3,7,12],hook:[19,19,17,15,14,15,12,7]},
 {name:'Debris field',bass:[0,7,10,7,0,12,7,10],hook:[7,12,14,15,19,17,14,10]},
 {name:'Red horizon',bass:[0,0,12,10,7,0,3,7],hook:[24,19,17,19,15,14,12,14]},
 {name:'Siege engine',bass:[0,3,0,7,12,7,0,10],hook:[12,15,19,24,22,19,17,15]},
 {name:'Last defence',bass:[0,12,7,3,0,7,10,12],hook:[19,17,19,15,17,14,15,12]},
] as const;
const clamp=(n:number)=>Math.max(0,Math.min(1,Number.isFinite(n)?n:0));
export function invadersTension(wave:number,lives:number,remaining:number,nearest:number){
 return clamp(.12+Math.max(0,wave-1)*.045+(1-clamp(remaining/32))*.4+clamp((nearest+6)/21)*.28+(lives===1?.18:0));
}
const diatonic=(pitch:number)=>[0,2,4,5,7,9,10].includes(pitch%12)?pitch:pitch+1;
export function invadersScore(step:number,theme:number,tension:number,cleared=false){
 const s=((Math.floor(step)%256)+256)%256,b=s%16,t=INVADERS_THEMES[((theme%6)+6)%6],root=[38,34,41,36][Math.floor(s/64)],energy=clamp(tension),third=root===38?3:4;
 return {root,beat:b,
  bass:!cleared&&(b%4===0||energy>.55&&b%4===2)?diatonic(root+t.bass[Math.floor(b/2)]):null,
  arp:!cleared&&b%(energy>.65?2:4)===0?root+12+[0,7,12,12+third,12,7,third,7][(Math.floor(s/2)+theme)%8]:null,
  lead:!cleared&&s>=64&&s%8===0?38+t.hook[Math.floor(s/8)%8]:null,
  kick:!cleared&&(b===0||b===8||energy>.7&&b===14),
  snare:!cleared&&(b===4||b===12),hat:!cleared&&energy>.25&&b%(energy>.7?2:4)===(energy>.7?0:2)};
}
/** Coprime stride visits all six motifs, avoiding repeated neighbours. */
export function invadersArrangement(step:number){
 const phrase=Math.floor(step/INVADERS_PHRASE),position=step%INVADERS_PHRASE;
 return {theme:phrase*5%6,previous:phrase>0?(phrase-1)*5%6:null,mix:phrase>0?Math.min(1,position/32):1};
}
