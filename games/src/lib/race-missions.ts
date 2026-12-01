import {biomeAt,REGION_LENGTH,type Biome} from './race-course.ts';
import type {Race} from './race-engine.ts';
import type {RaceScore} from './race-score.ts';
export const missionGoals={neon:600,city:3,mountains:500,tunnel:600,coast:800,desert:6,forest:1,harbor:2,canyon:650,energy:700} as const;
function task(region:number,race:Race,score:RaceScore){const biome=biomeAt(region*REGION_LENGTH,race.courseSeed);return {region,biome,startDistance:race.distance,elapsed:0,progress:0,completed:false,clean:0,fastSeconds:0,passed:score.cleanOvertakes,near:score.nearMisses};}
export function createMissions(race:Race,score:RaceScore){return {active:task(Math.floor(race.distance/REGION_LENGTH),race,score),completed:0,visited:new Set<Biome>([biomeAt(race.distance,race.courseSeed)]),cleanStreak:0,longestClean:0,bestSection:{biome:'neon' as Biome,metres:0},previousDistance:race.distance};}
export type Missions=ReturnType<typeof createMissions>;
/** No clock bonuses. One optional 750-point task per 1.2 km landscape. */
export function stepMissions(m:Missions,race:Race,score:RaceScore,dt:number){
 const distance=Math.max(0,race.distance-m.previousDistance);m.previousDistance=Math.max(m.previousDistance,race.distance);
 const region=Math.floor(m.previousDistance/REGION_LENGTH);
 if(region!==m.active.region)m.active=task(region,race,score);
 const a=m.active,contact=!!race.rail||!!race.feedback||race.traffic.some(car=>car.contact);m.visited.add(a.biome);a.elapsed+=dt;
 m.cleanStreak=contact?0:m.cleanStreak+distance;m.longestClean=Math.max(m.longestClean,m.cleanStreak);
 a.clean=contact?0:Math.min(REGION_LENGTH,a.clean+distance);
 if(a.clean>m.bestSection.metres)m.bestSection={biome:a.biome,metres:a.clean};
 a.fastSeconds=race.speed>=280/3.6&&!contact?a.fastSeconds+dt:0;
 if(a.biome==='city'||a.biome==='harbor')a.progress=Math.max(0,score.cleanOvertakes-a.passed);
 else if(a.biome==='forest')a.progress=Math.max(0,score.nearMisses-a.near);
 else if(a.biome==='desert')a.progress=a.fastSeconds;
 else if(a.biome==='tunnel')a.progress=(race.distance-a.startDistance)/Math.max(.01,a.elapsed)*3.6>=180?race.distance-a.startDistance:0;
 else a.progress=a.clean;
 const goal=missionGoals[a.biome];a.progress=Math.min(goal,a.progress);
 if(!a.completed&&a.progress>=goal){a.completed=true;m.completed++;score.points+=750;}
}
