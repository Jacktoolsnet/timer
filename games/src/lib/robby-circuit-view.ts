import {robbyCircuitPowered,robbyPlatePressed,robbyTile,type RobbyObject,type RobbySnapshot} from './robby-engine.ts';

export const ROBBY_CIRCUIT_COLORS=['#45e7f2','#f073b5','#ffc762'] as const;

/** Use the occupied tile, independently of other inputs or latched gate power. */
export function robbyPlateColor(state:RobbySnapshot,point:{x:number;y:number}){
 if(robbyTile(state,point.x,point.y)!=='plate')return;
 const channel=state.circuits?.find(c=>c.plates.some(p=>p.x===point.x&&p.y===point.y))?.channel;
 return channel===undefined?undefined:ROBBY_CIRCUIT_COLORS[channel-1];
}

/** Supporting crates cannot pass their colour up a stack; preserve bomb warnings. */
export function robbyCargoPlateColor(state:RobbySnapshot,object:RobbyObject){
 if(object.kind==='crate'||object.kind==='rock')return robbyPlateColor(state,object);
}

/** Each input lights independently; gate power still requires ALL its plates.
 * Switch overrides and occupied-gate safety must not invent pressed inputs. */
export function robbyCircuitInputs(state:RobbySnapshot,channel:number){
 const circuit=state.circuits?.find(c=>c.channel===channel);
 const pressed=(circuit?.plates??[]).map(p=>robbyPlatePressed(state,p.x,p.y));
 return {pressed,active:pressed.filter(Boolean).length,required:pressed.length,powered:robbyCircuitPowered(state,channel)};
}
