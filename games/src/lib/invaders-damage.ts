import type {ClassicRun} from './classic-invaders-engine.ts';
export const DAMAGE_END_DELAY=1150,REDUCED_DAMAGE_END_DELAY=260;
export function invadersDamageState(run:Pick<ClassicRun,'phase'|'hits'>&Partial<Pick<ClassicRun,'repairs'>>){
 const shattered=run.phase==='gameover';
 return {level:shattered?3:Math.min(3,Math.max(0,Number.isFinite(run.hits)?Math.floor(run.hits)-(run.repairs??0):0)),shattered};
}
/** Local SVG/DOM presentation only. No camera shake, WebGL postprocessing or
 * scoring changes. Persistent cracks follow this run; transient animations clean up. */
export function createInvadersDamage(root:HTMLElement){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),flash=root.querySelector<HTMLElement>('.damage-flash')!,shards=[...root.querySelectorAll<SVGElement>('.glass-shard')];
 const animations=new Set<Animation>();let last:ClassicRun|undefined,hits=0,shattered=false,disposed=false;
 function stopTransient(){for(const a of animations)a.cancel();animations.clear();}
 const onMotion=()=>{if(reduced.matches)stopTransient();};reduced.addEventListener('change',onMotion);
 function animate(node:Element,frames:Keyframe[],options:KeyframeAnimationOptions){const animation=node.animate(frames,options);animations.add(animation);animation.onfinish=()=>{animations.delete(animation);animation.cancel();};}
 return {
  get endDelay(){return reduced.matches?REDUCED_DAMAGE_END_DELAY:DAMAGE_END_DELAY;},
  draw(run:ClassicRun){
   if(disposed)return;
   if(last!==run){stopTransient();last=run;hits=run.hits;shattered=false;}
   const state=invadersDamageState(run),hit=run.hits>hits;hits=run.hits;
   root.dataset.level=String(state.level);root.dataset.shattered=String(state.shattered);
   if(!reduced.matches){
    if(hit){stopTransient();animate(flash,[{opacity:0},{opacity:.8,offset:.12},{opacity:0}],{duration:520,easing:'ease-out'});}
    if(state.shattered&&!shattered)for(const [i,piece] of shards.entries())animate(piece,[{opacity:0,transform:'translate(0,0) rotate(0deg)'},{opacity:.75,offset:.12},{opacity:0,transform:'translate(var(--shard-x),var(--shard-y)) rotate(var(--shard-turn))'}],{duration:900,delay:i*20,easing:'cubic-bezier(.2,.6,.35,1)'});
   }
   shattered=state.shattered;
  },
  stopTransient,
  dispose(){disposed=true;stopTransient();reduced.removeEventListener('change',onMotion);last=undefined;},
 };
}
