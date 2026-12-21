/** Combat-only counters. Interceptions and supply collection are not enemy hits. */
export type WaveStats={shots:number;hits:number;intercepted:number;scoreStart:number};
export type WaveSummary={wave:number;points:number;accuracy:number;intercepted:number;shots:number;hits:number};
export const WAVE_CLEAR_SECONDS=3.6;
export function summarizeWave(wave:number,score:number,stats:WaveStats):WaveSummary{
 return {wave,points:Math.max(0,score-stats.scoreStart),accuracy:stats.shots?Math.min(100,Math.round(stats.hits/stats.shots*100)):0,intercepted:stats.intercepted,shots:stats.shots,hits:stats.hits};
}
export const WAVE_MOODS=[
 {id:'blue-orbit',sky:'#020612',key:'#daeafa',rim:'#9aa7d9',stars:'#a9c9ed',planet:'#132942'},
 {id:'violet-dusk',sky:'#090615',key:'#dad6f9',rim:'#b89bdc',stars:'#c6b5ec',planet:'#292140'},
 {id:'emerald-drift',sky:'#020d13',key:'#d3eeed',rim:'#76c8bd',stars:'#a5ddd4',planet:'#143a3b'},
 {id:'amber-frontier',sky:'#100a12',key:'#f0e2d2',rim:'#d7aa83',stars:'#e6c6a9',planet:'#3a2831'},
 {id:'azure-nebula',sky:'#030b19',key:'#d1e6fa',rim:'#79b5e0',stars:'#a4d5f3',planet:'#19324b'},
 {id:'rose-eclipse',sky:'#100716',key:'#f0dcec',rim:'#d19dbb',stars:'#dfb4d7',planet:'#39213c'},
] as const;
export function waveMood(wave:number){return WAVE_MOODS[(Math.max(1,wave)-1)%WAVE_MOODS.length];}
export function waveMoodBlend(phase:string,waveDelay:number,reduced=false){return phase==='wave-clear'&&!reduced?Math.max(0,Math.min(1,1-waveDelay/WAVE_CLEAR_SECONDS)):0;}
/** Short, bounded ascending launch signature; no repeating warning or noise burst. */
export function waveStartCue(wave:number){
 const root=[261.63,293.66,329.63,349.23,392,293.66][(Math.max(1,wave)-1)%6];
 return [{frequency:root,delay:0,duration:.16,volume:.035},{frequency:root*1.5,delay:.12,duration:.18,volume:.035},{frequency:root*2,delay:.26,duration:.3,volume:.04}];
}
