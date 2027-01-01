/** Presentation only: articulated sparring, never part of scoring or replay. */
export type Point={x:number;y:number};
export type LimbName='frontArm'|'backArm'|'frontLeg'|'backLeg';
export type Strike={at:number;limb:LimbName;target:Point;curve:number};
export type FighterMove={id:string;advance:number;jump:number;turns:number;duck:number;lean:number;strikes:readonly Strike[]};
const strike=(at:number,limb:LimbName,x:number,y:number,curve=0):Strike=>({at,limb,target:{x,y},curve});
export const FIGHTER_MOVES:readonly FighterMove[]=[
 {id:'lead-straight',advance:345,jump:0,turns:0,duck:0,lean:12,strikes:[strike(.46,'frontArm',123,-27)]},
 {id:'rear-cross',advance:350,jump:0,turns:0,duck:0,lean:19,strikes:[strike(.49,'backArm',123,-20)]},
 {id:'lead-hook',advance:350,jump:0,turns:0,duck:6,lean:10,strikes:[strike(.48,'frontArm',111,-44,-46)]},
 {id:'rising-uppercut',advance:365,jump:14,turns:0,duck:24,lean:8,strikes:[strike(.50,'backArm',77,-94,44)]},
 {id:'double-jab',advance:345,jump:0,turns:0,duck:0,lean:10,strikes:[strike(.35,'frontArm',123,-24),strike(.64,'frontArm',123,-31)]},
 {id:'jab-cross',advance:350,jump:0,turns:0,duck:0,lean:17,strikes:[strike(.35,'frontArm',122,-27),strike(.64,'backArm',123,-18)]},
 {id:'body-head',advance:360,jump:0,turns:0,duck:17,lean:15,strikes:[strike(.36,'backArm',120,25),strike(.65,'frontArm',120,-33)]},
 {id:'cross-hook',advance:355,jump:0,turns:0,duck:8,lean:16,strikes:[strike(.36,'backArm',121,-17),strike(.65,'frontArm',110,-45,-45)]},
 {id:'front-kick',advance:330,jump:0,turns:0,duck:0,lean:-12,strikes:[strike(.48,'frontLeg',126,-93,22)]},
 {id:'side-kick',advance:335,jump:0,turns:0,duck:0,lean:-24,strikes:[strike(.49,'frontLeg',152,-42,-12)]},
 {id:'roundhouse',advance:335,jump:8,turns:0,duck:0,lean:-18,strikes:[strike(.50,'frontLeg',134,-83,-50)]},
 {id:'low-sweep',advance:345,jump:0,turns:0,duck:52,lean:-8,strikes:[strike(.49,'backLeg',143,56,40)]},
 {id:'spinning-back-kick',advance:340,jump:18,turns:1,duck:0,lean:-22,strikes:[strike(.57,'backLeg',151,-38,15)]},
 {id:'crescent-kick',advance:345,jump:12,turns:0,duck:0,lean:-20,strikes:[strike(.51,'frontLeg',99,-117,-65)]},
 {id:'jump-front-kick',advance:335,jump:62,turns:0,duck:0,lean:-12,strikes:[strike(.51,'frontLeg',140,-63,22)]},
 {id:'jump-side-kick',advance:335,jump:76,turns:0,duck:0,lean:-27,strikes:[strike(.53,'frontLeg',153,-25,-14)]},
 {id:'tornado-kick',advance:340,jump:54,turns:1,duck:0,lean:-16,strikes:[strike(.59,'backLeg',139,-71,-46)]},
 {id:'duck-counter',advance:365,jump:0,turns:0,duck:38,lean:19,strikes:[strike(.53,'frontArm',123,-13,15)]},
 {id:'jab-kick',advance:345,jump:15,turns:0,duck:0,lean:-3,strikes:[strike(.34,'frontArm',122,-25),strike(.67,'frontLeg',146,-56,22)]},
 {id:'flying-double-kick',advance:340,jump:82,turns:0,duck:0,lean:-19,strikes:[strike(.40,'frontLeg',147,-32,-20),strike(.68,'backLeg',140,-69,32)]},
];
export function fighterMove(index:number){return FIGHTER_MOVES[((Math.trunc(index)%FIGHTER_MOVES.length)+FIGHTER_MOVES.length)%FIGHTER_MOVES.length];}
export function fighterMoveOrder(random:()=>number){const deck=FIGHTER_MOVES.map((_,i)=>i);for(let i=deck.length-1;i>0;i--){const j=Math.min(i,Math.max(0,Math.floor(random()*(i+1))));[deck[i],deck[j]]=[deck[j],deck[i]];}return deck;}
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const smooth=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const strikePower=(p:number,at:number)=>p<at?smooth((p-at+.17)/.17):1-smooth((p-at)/.17);
export const impactPower=(p:number,at:number)=>p>=at&&p<at+.15?Math.sin((p-at)/.15*Math.PI):0;
export type RigLimb={start:Point;joint:Point;end:Point;power:number};
/** Two fixed-length bones, including the unreachable/zero-distance cases. */
export function fighterIK(start:Point,target:Point,upper:number,lower:number,bend:number):RigLimb{
 const dx=target.x-start.x,dy=target.y-start.y,d=Math.hypot(dx,dy),ux=d>.00001?dx/d:1,uy=d>.00001?dy/d:0;
 const reach=Math.max(Math.abs(upper-lower)+.001,Math.min(upper+lower-.001,d));
 const along=(upper*upper-lower*lower+reach*reach)/(2*reach),height=Math.sqrt(Math.max(0,upper*upper-along*along));
 return {start:{...start},joint:{x:start.x+ux*along-uy*height*bend,y:start.y+uy*along+ux*height*bend},end:{x:start.x+ux*reach,y:start.y+uy*reach},power:0};
}
export type FighterScene={mode:'idle'|'attack'|'finish'|'bow';progress:number;playerAttacks:boolean;move:number;time:number;reduced:boolean;finishCounter?:boolean;training?:boolean;trainingAward?:boolean;belts?:readonly string[];activeBelt?:string};
export type FighterPose={offset:Point;hip:Point;shoulder:Point;head:Point;limbs:Record<LimbName,RigLimb>;yaw:number;roll:number;recoil:number;blink:boolean;fallen:number;guard:number};
/** A wrong Dojo answer never creates an attack or a recoil pose. */
export function fighterBagReaction(scene:FighterScene){
 if(!scene.training||scene.mode!=='attack'||!scene.playerAttacks||scene.reduced)return 0;
 const contact=fighterMove(scene.move).strikes[0].at,age=clamp((scene.progress-contact)/(1-contact));
 return Math.sin(age*Math.PI*2.5)*Math.pow(1-age,2)*.14;
}
export function fighterPose(scene:FighterScene,attacker:boolean,phase=0):FighterPose{
 if(scene.training&&scene.mode==='attack'&&!scene.playerAttacks)scene={...scene,mode:'idle'};
 if(scene.mode==='finish')return fighterFinishPose(scene,attacker);
 return rigPose(scene,attacker,phase,fighterMove(scene.move));
}
function rigPose(scene:FighterScene,attacker:boolean,phase:number,move:FighterMove,approach?:number):FighterPose{
 const p=scene.reduced?move.strikes[0].at:clamp(scene.progress),t=scene.reduced?0:scene.time/1000;
 const fighting=scene.mode==='attack',attacking=fighting&&attacker;
 const travel=attacking?(approach??smooth(p/.24)*(1-smooth((p-.77)/.23))):0;
 const recoil=fighting&&!attacker?Math.max(...move.strikes.map(s=>impactPower(p,s.at))):0;
 const pulse=attacking?Math.max(...move.strikes.map(s=>strikePower(p,s.at))):0;
 const bounce=scene.reduced?0:Math.sin(t*5+phase),shift=scene.reduced?0:Math.sin(t*1.6+phase);
 const jump=!scene.reduced&&attacking?move.jump*Math.sin(Math.PI*smooth((p-.10)/.77)):0;
 const duck=attacking?move.duck*travel:0;
 const hip={x:shift*9,y:-132+Math.abs(bounce)*9+duck+recoil*9};
 const lean=8+shift*5+(attacking?move.lean*pulse:0)-recoil*29;
 const shoulder={x:hip.x+lean,y:hip.y-88+(scene.mode==='bow'?30:0)};
 const head={x:shoulder.x+lean*.27,y:shoulder.y-57+(scene.mode==='bow'?14:0)};
 const offset={x:travel*move.advance-recoil*23,y:jump?-jump:0};
 const yaw=attacking&&!scene.reduced?move.turns*Math.PI*2*smooth((p-.05)/(move.strikes[0].at-.08)):0;
 const targets:Record<LimbName,Point>={
  backArm:{x:shoulder.x-55+shift*6,y:shoulder.y-8-bounce*8-recoil*25},
  frontArm:{x:shoulder.x+73+shift*6,y:shoulder.y-18+bounce*8-recoil*17},
  backLeg:{x:-61-shift*5,y:-7-(scene.reduced?0:Math.max(0,Math.sin(t*2.7+phase)))*8},
  frontLeg:{x:66-shift*5,y:-7-(scene.reduced?0:Math.max(0,-Math.sin(t*2.7+phase)))*8},
 };
 const starts:Record<LimbName,Point>={backArm:{x:shoulder.x-7,y:shoulder.y+3},frontArm:{x:shoulder.x+7,y:shoulder.y-2},backLeg:{x:hip.x-5,y:hip.y},frontLeg:{x:hip.x+5,y:hip.y}};
 const weights:Record<LimbName,number>={backArm:0,frontArm:0,backLeg:0,frontLeg:0};
 if(attacking)for(const strike of move.strikes){
  const power=strikePower(p,strike.at);if(power<=weights[strike.limb])continue;
  weights[strike.limb]=power;const anchor=strike.limb.endsWith('Arm')?shoulder:hip,from=targets[strike.limb];
  targets[strike.limb]={x:mix(from.x,anchor.x+strike.target.x,power),y:mix(from.y,anchor.y+strike.target.y,power)+Math.sin(Math.PI*power)*strike.curve};
 }
 // In the air the non-striking knee tucks rather than dragging below the body.
 if(jump>8)for(const name of ['backLeg','frontLeg'] as const)if(weights[name]<.1){targets[name].y-=jump*.65;targets[name].x+=name==='backLeg'?20:-12;}
 const limbs={} as Record<LimbName,RigLimb>;
 for(const name of Object.keys(targets) as LimbName[]){const arm=name.endsWith('Arm');limbs[name]=fighterIK(starts[name],targets[name],arm?61:79,arm?65:81,!arm||name.startsWith('back')?-1:1);limbs[name].power=weights[name];}
 return {offset,hip,shoulder,head,limbs,yaw,roll:0,recoil,blink:!scene.reduced&&Math.sin(t*.83+phase)>.994,fallen:0,guard:0};
}
export function fighterCombatEvents(index:number){return fighterMove(index).strikes.flatMap((s,i)=>[
 {at:s.at-.16,kind:'swing' as const,heavy:s.limb.endsWith('Leg'),variant:index+i},
 {at:s.at,kind:'impact' as const,heavy:s.limb.endsWith('Leg'),variant:index+i},
 ]).sort((a,b)=>a.at-b.at);}

export const FIGHTER_FINISH_MS=3600;
const finishMove=(counter:boolean):FighterMove=>({id:'final-combination',advance:345,jump:0,turns:0,duck:5,lean:16,strikes:[
 strike(counter?.36:.27,'frontArm',122,-24),strike(counter?.49:.41,'backArm',123,-16),strike(counter?.62:.56,'frontArm',110,-40,-32),
]});
export function fighterFinishStage(progress:number,counter:boolean){
 const p=clamp(progress),last=counter?.62:.56;
 return counter&&p<.25?'block':p<last?'combo':p<last+.23?'fall':'settled';
}
/** Winner/loser here are independent of who answered the tenth question. */
function fighterFinishPose(scene:FighterScene,winner:boolean):FighterPose{
 const p=scene.reduced?1:clamp(scene.progress),counter=!!scene.finishCounter,move=finishMove(counter),last=move.strikes[2].at;
 const opening=counter?smooth(p/.07)*(1-smooth((p-.21)/.1)):0;
 const close=smooth((p-(counter?.24:0))/.16)*(1-smooth((p-.74)/.2));
 const quiet={...scene,mode:'attack' as const,time:0,progress:p,reduced:false};
 if(winner){
  const pose=rigPose(quiet,true,0,move,close);
  if(opening>0){
   const block=Math.sin(Math.PI*clamp((p-.04)/.24)),guard=clamp(block*1.4);pose.guard=guard;pose.offset.x-=guard*13;
   pose.shoulder.x-=guard*12;pose.head.x-=guard*15;pose.shoulder.y+=guard*7;pose.head.y+=guard*7;
   for(const name of ['frontArm','backArm'] as const){
    const old=pose.limbs[name],front=name==='frontArm';
    pose.limbs[name]=fighterIK({x:pose.shoulder.x+(front?7:-7),y:pose.shoulder.y+(front?-2:3)},{x:mix(old.end.x,front?107:53,guard),y:mix(old.end.y,front?-247:-268,guard)},61,65,front?1:-1);
   }
  }
  return pose;
 }
 let pose=rigPose(quiet,false,0,move);
 if(counter&&p<.31){
  // The attempted final strike stops at the winner's raised gloves, never at
  // their face. It retreats before the counter-combination closes the gap.
  pose=rigPose({...quiet,progress:clamp(p/.37)},true,0,FIGHTER_MOVES[0]);
  pose.offset.x=260*opening;pose.offset.y=0;pose.recoil=impactPower(p,.17)*.45;
 }
 const fall=smooth((p-last)/.23);pose.fallen=fall;
 if(fall>0){
  pose.offset.x=mix(pose.offset.x,65,fall);pose.offset.y=mix(pose.offset.y,78,fall);pose.roll=-Math.PI*.5*fall;pose.yaw=0;
  pose.hip.x=mix(pose.hip.x,0,fall);pose.shoulder.x=mix(pose.shoulder.x,0,fall);pose.head.x=mix(pose.head.x,0,fall);
  // Relaxed, bent arms and knees settle on the mat instead of stretching or
  // rotating straight through it. The entire two-bone rig remains intact.
  const rest:Record<LimbName,Point>={frontArm:{x:-30,y:-150},backArm:{x:-28,y:-289},frontLeg:{x:-35,y:-15},backLeg:{x:-35,y:-40}};
  for(const name of Object.keys(rest) as LimbName[]){
   const old=pose.limbs[name],arm=name.endsWith('Arm'),start=arm?{x:pose.shoulder.x+(name==='frontArm'?7:-7),y:pose.shoulder.y+(name==='frontArm'?-2:3)}:{x:pose.hip.x+(name==='frontLeg'?5:-5),y:pose.hip.y};
   pose.limbs[name]=fighterIK(start,{x:mix(old.end.x,rest[name].x,fall),y:mix(old.end.y,rest[name].y,fall)},arm?61:79,arm?65:81,!arm||name.startsWith('back')?-1:1);
  }
 }
 return pose;
}
export function fighterFinishEvents(counter:boolean){
 const events:{at:number;kind:'swing'|'impact'|'block'|'land';heavy:boolean;variant:number;limb?:LimbName}[]=[];
 if(counter)events.push({at:.105,kind:'swing',heavy:false,variant:0},{at:.17,kind:'block',heavy:false,variant:0});
 finishMove(counter).strikes.forEach((s,i)=>events.push({at:s.at-.055,kind:'swing',heavy:false,variant:i,limb:s.limb},{at:s.at,kind:'impact',heavy:i===2,variant:i,limb:s.limb}));
 events.push({at:(counter?.62:.56)+.20,kind:'land',heavy:true,variant:0});
 return events.sort((a,b)=>a.at-b.at);
}
