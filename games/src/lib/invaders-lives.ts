import type {ClassicRun} from './classic-invaders-engine.ts';
/** The rightmost remaining heart is the current life. Shielding never adds a slot. */
export function invadersLivesState(lives:number,shield:boolean){
 const count=Number.isFinite(lives)?Math.max(0,Math.min(3,Math.floor(lives))):0;
 return Array.from({length:3},(_,index)=>({alive:index<count,shielded:shield&&count>0&&index===count-1}));
}
export function drawInvadersLives(root:HTMLElement,run:Pick<ClassicRun,'lives'|'powerShield'>,labels:{lives:string;protectedLife:string}){
 const states=invadersLivesState(run.lives,run.powerShield),count=states.filter(s=>s.alive).length,protectedIndex=states.findIndex(s=>s.shielded),key=count+':'+protectedIndex;
 if(root.dataset.livesKey===key)return;
 root.dataset.livesKey=key;root.dataset.count=String(count);root.dataset.protected=String(protectedIndex);
 root.querySelectorAll<HTMLElement>('[data-life-slot]').forEach((slot,index)=>{slot.dataset.alive=String(states[index].alive);slot.dataset.shielded=String(states[index].shielded);});
 root.setAttribute('aria-label',`${labels.lives}: ${count}${protectedIndex>=0?' · '+labels.protectedLife:''}`);
}
