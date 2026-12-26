import {robbyCircuitPowered,robbyPlatePressed,type RobbySnapshot} from './robby-engine.ts';

/** Each input lights independently; gate power still requires ALL its plates.
 * Switch overrides and occupied-gate safety must not invent pressed inputs. */
export function robbyCircuitInputs(state:RobbySnapshot,channel:number){
 const circuit=state.circuits?.find(c=>c.channel===channel);
 const pressed=(circuit?.plates??[]).map(p=>robbyPlatePressed(state,p.x,p.y));
 return {pressed,active:pressed.filter(Boolean).length,required:pressed.length,powered:robbyCircuitPowered(state,channel)};
}
