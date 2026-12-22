import {ROBBY_FRAGILE_TICKS,ROBBY_TICK,type RobbyFloor} from './robby-engine.ts';
/** Presentation only; the engine owns every deadline and terrain change. */
export function robbyFloorPose(floor:RobbyFloor,tick:number,subTick=0,reduced=false){
 const fraction=Number.isFinite(subTick)?Math.max(0,Math.min(ROBBY_TICK,subTick))/ROBBY_TICK:0;
 const progress=floor.breakAt===undefined?0:Math.max(0,Math.min(1,(ROBBY_FRAGILE_TICKS-floor.breakAt+tick+fraction)/ROBBY_FRAGILE_TICKS));
 const broken=floor.brokenAt!==undefined;
 const collapse=broken?Math.max(0,Math.min(1,((tick-floor.brokenAt!)*ROBBY_TICK+fraction*ROBBY_TICK)/.65)):0;
 return {progress,stage:floor.breakAt===undefined?0:Math.min(3,1+Math.floor(progress*3)),broken,collapse,visible:!broken||!reduced&&collapse<1};
}
