import {NEON_CIRCUIT} from './circuit-course.ts';
import {SPEEDWAY_COURSE} from './speedway-course.ts';
import {CIRCUIT_BOARD,SPEEDWAY_BOARD} from './racer-leaderboard.ts';
export const CIRCUIT_TRACKS=[
 {id:'neon-ring',course:NEON_CIRCUIT,laps:3,route:'jacktools-racer-circuit',board:CIRCUIT_BOARD},
 {id:'jacktools-speedway',course:SPEEDWAY_COURSE,laps:6,route:'jacktools-racer-speedway',board:SPEEDWAY_BOARD},
] as const;
export const circuitTrack=(id:string)=>CIRCUIT_TRACKS.find(t=>t.id===id)??CIRCUIT_TRACKS[0];
