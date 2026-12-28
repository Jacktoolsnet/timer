/** Chapter ten: familiar workshop assemblies, hand-reworked supply graphs.
 * Nine room motifs alternate; 91/100 deliberately reprise the relay.
 * Literal boards: no runtime transforms, randomness or changes to physics. */
const layouts:readonly(readonly string[])[]=[
 // 91: The self-closing tower.
 [
  "################",
  "##hCCCCChhCh#C##",
  "#E#FFFFIq2CY#F##",
  "#K#>>KpZW2#m#I##",
  "#J##Y##2#2m2#m##",
  "#It2hmC1m1m##u##",
  "#h##C3##m#mhmth#",
  "#mmmF#mCmmZpqmC#",
  "#mCm2RCI####YCI#",
  "#m##12#>>r3#2#2#",
  "################"
 ],
 // 92: Bidirectional receiving.
 [
  "################",
  "####hC#hmmCCC#C#",
  "#KJImFC#mmFFI#F#",
  "#E##pmJ###3mp#m#",
  "##mZCq>>r1#mm#m#",
  "#hm2#3####mmm#u#",
  "#hC#m#CmmmCqmY2#",
  "#3CmhmmZCmFW3m##",
  "#m#1mCmRC33#1mh#",
  "#mm#h#21#1###mh#",
  "################"
 ],
 // 93: The travelling foundation.
 [
  "################",
  "####hCmC#C#C#C##",
  "#KJImFmFmKmK#F##",
  "#E##mpm3mqmm#I##",
  "##mqZCY#mCmm#m##",
  "#hm#2mmmCmmC#u##",
  "#mCm132mCm2FCpm#",
  "#mIm###mC3#2#mh#",
  "#mC2mCmh#2C3Ymh#",
  "#h#1m#1Rh2#3h3m#",
  "################"
 ],
 // 94: The supporting belt.
 [
  "################",
  "##C#hpmChC#C#Ch#",
  "##F#ZCYFhF3ImCY#",
  "##J#mmmm###It#2#",
  "##m#m33#2l<<#m3#",
  "##u#132m###CZm##",
  "##mq###hCmCCqCm#",
  "#hpCmmCmFmFC3#m#",
  "#I##Rt#mC3m#2mh#",
  "#JKE#mm1#32m1mh#",
  "################"
 ],
 // 95: The cleared magnetic runway.
 [
  "################",
  "##C#ChhmCmhCmhC#",
  "##F#F#OmFmUFpmC#",
  "##K#qC##Fq1ZCmK#",
  "##mtmFY####2mmY#",
  "##u#2mmIJE#12#2#",
  "#mp#12mC#####Y2#",
  "#hmC##mCmCZtCm##",
  "#mmC1h##2#mm#mm#",
  "#Rm#2mcm1m2hm1h#",
  "################"
 ],
 // 96: The raised unloading bay.
 [
  "################",
  "##C#Cm#EKJ#hC#C#",
  "##F#Fhp##IqmF#F#",
  "##I#mZCYZICYm#J#",
  "##m#hmmhCmmmC#m#",
  "##u#m132F23mF#u#",
  "#mpCR###m##2mCq#",
  "#mC#mCmmmmh3Wmt#",
  "#mmm3C2mhtC2#mm#",
  "#m#m2#1m1m#1hmh#",
  "################"
 ],
 // 97: Crowns across the workshop.
 [
  "################",
  "#h#C#mhmChCtC#C#",
  "#m#F#mCmCmFpF#F#",
  "#m#I#mFm#3ZCh#u#",
  "#m#m#YIhY23m3t3#",
  "#h#u#C3mC#231I##",
  "#mCpZC#qCm###J##",
  "#q#mmC3mC3###K##",
  "#hCZm#2m#2###E##",
  "#2#mRm1hm1######",
  "################"
 ],
 // 98: Four loads and a return.
 [
  "################",
  "##D#hC#CCChCh#C#",
  "##FXmCqCFFqFm#F#",
  "##J#####mZWYm#u#",
  "##m##E##m1m1mm1#",
  "##u##IKJm313Cm##",
  "#mpm####p###Cmh#",
  "#hmCYChmCmCmC1m#",
  "#mCmh#mm#m#m#3m#",
  "#11m3m2YR2m3m2h#",
  "################"
 ],
 // 99: The exchanged assignments.
 [
  "################",
  "#h#C#mmhm#C##D##",
  "#mmJ###mmqCmXF##",
  "#m#>>r1#m####I##",
  "#Ym####hCmYh#m##",
  "#hmmhmCCCCmC#u##",
  "#mmqCmCFC#CCpp##",
  "#mZCFmW333hC3JI#",
  "#mmm3##3#3m#3#K#",
  "#R233mm1h23m2#E#",
  "################"
 ],
 // 100: The master workshop.
 [
  "################",
  "##hCCCCChhCh#C##",
  "#E#FFFFFq2CY#F##",
  "#K#>>Kp2W2#m#I##",
  "#J##Y##2#2m2#m##",
  "#It2hmC1m1Z##u##",
  "#h##C3##m#Chmth#",
  "#mmmF#mCmmFpqmC#",
  "#mCm2RCI####YCI#",
  "#m##12#>>r3#2#2#",
  "################"
 ]
];
export function robbyHeartRows(level:number):string[]{
 if(!Number.isInteger(level)||level<90||level>=100)throw new Error('Unknown heart workshop');
 return [...layouts[level-90]];
}
