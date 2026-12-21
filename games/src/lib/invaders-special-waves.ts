/** Special encounters retain 32 targets and the ordinary score budget. */
export type SpecialWave='classic'|'pincer'|'command';
export function specialWave(wave:number):SpecialWave{
 return wave>=6&&wave%6===0?'command':wave>=4&&wave%4===0?'pincer':'classic';
}
export const COMMAND_HP=6;
export const COMMAND_CORE_X=.82,COMMAND_CORE_RADIUS=.48;
export function commandCoreHit(shotX:number,shipX:number){
 return Math.abs(Math.abs(shotX-shipX)-COMMAND_CORE_X)<=COMMAND_CORE_RADIUS;
}
