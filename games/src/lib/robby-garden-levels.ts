/** Chapter eight: return freight, occupied workspaces and autonomous interlocks.
 * Familiar workshop motifs are deliberately re-used with new dependencies.
 * Coordinates are authored; no runtime generation, new physics or shorter phases. */
const layouts:readonly(readonly string[])[]=[
 // 71: derived workroom 70, re-authored freight/interlock positions.
 [
  "################",
  "##mCCC#hmhhm#C##",
  "#E#FFFmmqmCY#F##",
  "#K#>>KpZC2#m#I##",
  "#J##Y##m#2m2#m##",
  "#It2hmC1m1m##u##",
  "#h##m3##m#mhmth#",
  "#mmmh#RCmmZpqmC#",
  "#mCmmmmI####YCI#",
  "#m##1m#>>r3#2#2#",
  "################",
 ],
 // 72: derived workroom 62, re-authored freight/interlock positions.
 [
  "################",
  "####hmmh#C#C#C##",
  "#KJImmmhmKmK#F##",
  "#E##mpmmmqmY#I##",
  "##mqZCYmmCm2#m##",
  "#hm#2mmmm#mm#u##",
  "#mCm132mmm2mCpm#",
  "#mIm###mCm#m#mm#",
  "#mC2mCmh#ZCmmmh#",
  "#h#1m#1Rh2#3mmm#",
  "################",
 ],
 // 73: derived workroom 66, re-authored freight/interlock positions.
 [
  "################",
  "##C#hm#EKJ#hm#C#",
  "##F#mmp##Iqmm#F#",
  "##I#mZCYmICYm#J#",
  "##m#hmmhhmmmm#m#",
  "##u#m132m233m#u#",
  "#mpCm###m###mCq#",
  "#mC#mCmmZmhmCmm#",
  "#RmmmC2mmmC2#mm#",
  "#m#m2#1mmm#1hmh#",
  "################",
 ],
 // 74: derived workroom 64, re-authored freight/interlock positions.
 [
  "################",
  "####hm#mmmh#C#C#",
  "#KJIm#C#mmmmI#F#",
  "#E##p#J###mmp#m#",
  "##mZCq>>r1#mm#m#",
  "#hm2#m####mmm#u#",
  "#hC#m#CmmmmqmY2#",
  "#3CmhmmZhCYC3m##",
  "#m#1mCmRCm3#1mm#",
  "#mm#h#21#1###mh#",
  "################",
 ],
 // 75: derived workroom 65, re-authored freight/interlock positions.
 [
  "################",
  "##D##C##mhmhm#C#",
  "##FXmCq#mmqmm#F#",
  "##I#####mZCYm#u#",
  "##m##E##mmmmmm3#",
  "##u##KJIm232mm##",
  "#mpm####p###Cmh#",
  "#hmCYChmCmCmCZm#",
  "#mCmh#mm#m#m#2m#",
  "#3#m2m1hR1m2m1h#",
  "################",
 ],
 // 76: derived workroom 67, re-authored freight/interlock positions.
 [
  "################",
  "##C#hmmmhmmhmmC#",
  "##F#m#OmmmUmpmC#",
  "##K#qm###qmZCmK#",
  "##mtCYm####mmmY#",
  "##u#mmmIJE#12#2#",
  "#mp#12m######Y2#",
  "#hmC##mCmCZtCm##",
  "#mmC1h##h#mm#mm#",
  "#Rm#2mcm1m2hm1h#",
  "################",
 ],
 // 77: derived workroom 61, re-authored freight/interlock positions.
 [
  "################",
  "#h#C#mhmmmmmm#C#",
  "#m#F#mCmCmmpm#F#",
  "#m#I#mFm#mZCY#u#",
  "#m#m#mIhm2mmmm3#",
  "#h#u#m3mm#231m##",
  "#mCpmC#qCm###mh#",
  "#q#mmCYmCmm#####",
  "#hCZm#2m#2mIJK##",
  "#2#mRm1hm1h##E##",
  "################",
 ],
 // 78: derived workroom 69, re-authored freight/interlock positions.
 [
  "################",
  "##C#hpmhmm#C#Cm#",
  "##F#ZCYmhhmImCY#",
  "##J#mmmm###It#2#",
  "##m#m3m#2l<<#m3#",
  "##u#132m####mm##",
  "##mq###hmmhmqCm#",
  "#hpCmmCmmCZCm#m#",
  "#I##Rm#mCmm#mmm#",
  "#JKE#mm1#32t1mh#",
  "################",
 ],
 // 79: derived workroom 68, re-authored freight/interlock positions.
 [
  "################",
  "#h#C#mmhm#C##D##",
  "#mmI###mmqCmXF##",
  "#m#>>r2#m####J##",
  "#mm####mmmYh#m##",
  "#hmmhmChCCmm#u##",
  "#mmqmmCmC#mCpp##",
  "#mZCY2CZ3mhCmIJ#",
  "#mmmm##3#3m#3#K#",
  "#R133mm2h1mm1#E#",
  "################",
 ],
 // 80: derived workroom 70, re-authored freight/interlock positions.
 [
  "################",
  "##mCCCChmhhm#C##",
  "#E#FFFFmqmCY#F##",
  "#K#>>KpZW2#m#I##",
  "#J##Y##m#2m2#m##",
  "#It2hmC1m1m##u##",
  "#h##m3##m#mhmth#",
  "#mmmh#RCmmZpqmC#",
  "#mCmmmmI####YCI#",
  "#m##1m#>>r3#2#2#",
  "################",
 ],
];
export function robbyGardenRows(level:number):string[]{
 if(!Number.isInteger(level)||level<70||level>=80)throw new Error('Unknown garden level');
 return [...layouts[level-70]];
}
