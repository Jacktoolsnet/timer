/** Presentation only: articulated sparring, never part of scoring or replay. */
export type Point={x:number;y:number};
export type LimbName='frontArm'|'backArm'|'frontLeg'|'backLeg';
export type Strike={at:number;limb:LimbName;target:Point;curve:number};
export type FighterMove={id:string;advance:number;jump:number;turns:number;duck:number;lean:number;strikes:readonly Strike[];throw?:'hip'|'foot'};
const strike=(at:number,limb:LimbName,x:number,y:number,curve=0):Strike=>({at,limb,target:{x,y},curve});
export const FIGHTER_MOVES:readonly FighterMove[]=[
 {id:'lead-straight',advance:300,jump:0,turns:0,duck:0,lean:12,strikes:[strike(.46,'frontArm',123,-27)]},
 {id:'rear-cross',advance:300,jump:0,turns:0,duck:0,lean:19,strikes:[strike(.49,'backArm',123,-20)]},
 {id:'lead-hook',advance:300,jump:0,turns:0,duck:6,lean:10,strikes:[strike(.48,'frontArm',111,-44,-46)]},
 {id:'rising-uppercut',advance:310,jump:0,turns:0,duck:20,lean:12,strikes:[strike(.50,'backArm',91,-38,44)]},
 {id:'double-jab',advance:300,jump:0,turns:0,duck:0,lean:10,strikes:[strike(.35,'frontArm',123,-24),strike(.64,'frontArm',123,-31)]},
 {id:'jab-cross',advance:300,jump:0,turns:0,duck:0,lean:17,strikes:[strike(.35,'frontArm',122,-27),strike(.64,'backArm',123,-18)]},
 {id:'body-head',advance:300,jump:0,turns:0,duck:17,lean:15,strikes:[strike(.36,'backArm',120,25),strike(.65,'frontArm',120,-33)]},
 {id:'cross-hook',advance:300,jump:0,turns:0,duck:8,lean:16,strikes:[strike(.36,'backArm',121,-17),strike(.65,'frontArm',110,-45,-45)]},
 {id:'front-kick',advance:330,jump:0,turns:0,duck:0,lean:-12,strikes:[strike(.48,'frontLeg',126,-93,22)]},
 {id:'side-kick',advance:335,jump:0,turns:0,duck:0,lean:-24,strikes:[strike(.49,'frontLeg',152,-42,-12)]},
 {id:'roundhouse',advance:335,jump:8,turns:0,duck:0,lean:-18,strikes:[strike(.50,'frontLeg',134,-83,-50)]},
 {id:'low-sweep',advance:345,jump:0,turns:0,duck:52,lean:-8,strikes:[strike(.49,'backLeg',143,56,40)]},
 {id:'spinning-back-kick',advance:340,jump:18,turns:1,duck:0,lean:-22,strikes:[strike(.57,'backLeg',151,-38,15)]},
 {id:'crescent-kick',advance:345,jump:12,turns:0,duck:0,lean:-20,strikes:[strike(.51,'frontLeg',99,-117,-65)]},
 {id:'jump-front-kick',advance:335,jump:62,turns:0,duck:0,lean:-12,strikes:[strike(.51,'frontLeg',140,-63,22)]},
 {id:'jump-side-kick',advance:335,jump:76,turns:0,duck:0,lean:-27,strikes:[strike(.53,'frontLeg',153,-25,-14)]},
 {id:'tornado-kick',advance:340,jump:54,turns:1,duck:0,lean:-16,strikes:[strike(.59,'backLeg',139,-71,-46)]},
 {id:'duck-counter',advance:300,jump:0,turns:0,duck:38,lean:19,strikes:[strike(.53,'frontArm',123,-13,15)]},
 {id:'jab-kick',advance:315,jump:15,turns:0,duck:0,lean:-3,strikes:[strike(.34,'frontArm',122,-25),strike(.67,'frontLeg',146,-56,22)]},
 {id:'flying-double-kick',advance:340,jump:82,turns:0,duck:0,lean:-19,strikes:[strike(.40,'frontLeg',147,-32,-20),strike(.68,'backLeg',140,-69,32)]},
 {id:'body-straight',advance:300,jump:0,turns:0,duck:14,lean:18,strikes:[strike(.48,'backArm',110,16)]},
 {id:'lead-backfist',advance:300,jump:0,turns:0,duck:0,lean:8,strikes:[strike(.47,'frontArm',106,-33,-32)]},
 {id:'hip-throw',advance:330,jump:0,turns:0,duck:40,lean:20,throw:'hip',strikes:[strike(.70,'frontArm',90,-18)]},
 {id:'foot-sweep-throw',advance:270,jump:0,turns:0,duck:12,lean:12,throw:'foot',strikes:[strike(.70,'frontLeg',70,125)]},
];
export function fighterMove(index:number){return FIGHTER_MOVES[((Math.trunc(index)%FIGHTER_MOVES.length)+FIGHTER_MOVES.length)%FIGHTER_MOVES.length];}
const shuffle=(deck:number[],random:()=>number)=>{for(let i=deck.length-1;i>0;i--){const j=Math.min(i,Math.max(0,Math.floor(random()*(i+1))));[deck[i],deck[j]]=[deck[j],deck[i]];}return deck;};
export const DOJO_MOVE_IDS=[0,1,2,3,20,21] as const;
export const FIGHTER_BONES={armUpper:48,armLower:58,legUpper:79,legLower:81} as const;
export function fighterDojoMoveOrder(random:()=>number){const first=shuffle([...DOJO_MOVE_IDS],random),second=shuffle([...DOJO_MOVE_IDS],random);if(first.at(-1)===second[0])[second[0],second[1]]=[second[1],second[0]];return [...first,...second].slice(0,10);}
export function fighterMoveOrder(random:()=>number){
 const deck=shuffle(FIGHTER_MOVES.map((_,i)=>i),random);
 if(fighterMove(deck[0]).throw){const index=deck.findIndex(i=>!fighterMove(i).throw);[deck[0],deck[index]]=[deck[index],deck[0]];}
 // Show a paired technique before the tenth-round finisher, not as the opener.
 if(!deck.slice(1,9).some(i=>fighterMove(i).throw)){const index=deck.findIndex(i=>!!fighterMove(i).throw);[deck[6],deck[index]]=[deck[index],deck[6]];}
 return deck;
}
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const smooth=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const strikePower=(p:number,at:number)=>p<at?smooth((p-at+.12)/.12):1-smooth((p-at)/.20);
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
export type FighterPose={offset:Point;hip:Point;shoulder:Point;head:Point;limbs:Record<LimbName,RigLimb>;yaw:number;roll:number;recoil:number;blink:boolean;fallen:number;guard:number;headTilt?:number;feet?:{frontLeg:number;backLeg:number}};
/** A wrong Dojo answer never creates an attack or a recoil pose. */
export function fighterBagReaction(scene:FighterScene){
 if(!scene.training||scene.mode!=='attack'||!scene.playerAttacks||scene.reduced)return 0;
 const contact=fighterMove(scene.move).strikes[0].at,age=clamp((scene.progress-contact)/(1-contact));
 return Math.sin(age*Math.PI*2.5)*Math.pow(1-age,2)*.14;
}
export function fighterPose(scene:FighterScene,attacker:boolean,phase=0):FighterPose{
 if(scene.training&&scene.mode==='attack'&&!scene.playerAttacks)scene={...scene,mode:'idle'};
 if(scene.mode==='finish')return fighterFinishPose(scene,attacker);
 if(scene.mode==='attack'&&fighterMove(scene.move).throw&&!scene.training)return fighterThrowPose(scene,attacker);
 return rigPose(scene,attacker,phase,fighterMove(scene.move));
}
function limbIK(start:Point,target:Point,arm:boolean):RigLimb{return fighterIK(start,target,arm?FIGHTER_BONES.armUpper:FIGHTER_BONES.legUpper,arm?FIGHTER_BONES.armLower:FIGHTER_BONES.legLower,arm?1:-1);}
function quadratic(a:Point,b:Point,c:Point,t:number):Point{const u=1-t;return {x:u*u*a.x+2*u*t*b.x+t*t*c.x,y:u*u*a.y+2*u*t*b.y+t*t*c.y};}
/** Local hand/foot keys: load, chamber, fast release, contact, retract to guard.
 * The non-striking hand is never used as a balance prop or dropped to the waist. */
function strikeTarget(guard:Point,anchor:Point,strike:Strike,move:FighterMove,p:number){
 const at=strike.at,start=at-.25,launch=at-.12,end=at+.21,arm=strike.limb.endsWith('Arm');if(p<=start||p>=end)return {point:guard,power:0};
 const absolute=(x:number,y:number)=>({x:anchor.x+x,y:anchor.y+y});
 let chamber:Point,via:Point;
 if(arm){
  const hook=strike.curve<-24,upper=strike.curve>30;
  chamber=upper?absolute(21,24):hook?absolute(48,-6):absolute(10,-22);
  via=upper?absolute(76,10):hook?absolute(108,-75):absolute(strike.target.x*.65,strike.target.y-3);
 }else{
  const side=move.id.includes('side')||move.id.includes('back-kick'),sweep=move.id==='low-sweep';
  chamber=absolute(side?45:53,sweep?8:-36);via=absolute(side?115:95,move.id.includes('crescent')?-151:strike.target.y+strike.curve);
 }
 const target=absolute(strike.target.x,strike.target.y);
 if(p<launch)return {point:quadratic(guard,chamber,chamber,smooth((p-start)/(launch-start))),power:0};
 if(p<=at)return {point:quadratic(chamber,via,target,smooth((p-launch)/(at-launch))),power:strikePower(p,at)};
 // Recover along a shorter line, rather than reversing a hook or kick in place.
 return {point:quadratic(target,absolute(arm?34:38,arm?-13:-30),guard,smooth((p-at)/(end-at))),power:strikePower(p,at)};
}
function rigPose(scene:FighterScene,attacker:boolean,phase:number,move:FighterMove,approach?:number):FighterPose{
 const p=scene.reduced?move.strikes[0].at:clamp(scene.progress),t=scene.reduced?0:scene.time/1000;
 const fighting=scene.mode==='attack',attacking=fighting&&attacker,first=move.strikes[0].at,last=move.strikes.at(-1)!.at;
 const travel=attacking?(approach??smooth(p/Math.max(.18,first-.12))*(1-smooth((p-Math.max(.78,last+.1))/(1-Math.max(.78,last+.1))))):0;
 const recoil=fighting&&!attacker?Math.max(...move.strikes.map(s=>impactPower(p,s.at))):0;
 const pulse=attacking?Math.max(...move.strikes.map(s=>strikePower(p,s.at))):0;
 const load=attacking?Math.max(...move.strikes.map(s=>p>s.at-.25&&p<s.at?Math.sin(Math.PI*clamp((p-s.at+.25)/.25)):0)):0;
 const breathing=scene.reduced?0:Math.sin(t*2.7+phase),shift=scene.reduced?0:Math.sin(t*1.6+phase);
 const jump=!scene.reduced&&attacking?move.jump*Math.sin(Math.PI*smooth((p-.10)/.77)):0;
 const duck=attacking?move.duck*(move.id==='rising-uppercut'?load:travel):0;
 const hip={x:shift*3+(attacking?pulse*5:0),y:-132+breathing*1.2+duck+recoil*7};
 const lean=9+shift*2+(attacking?move.lean*pulse:0)-recoil*20;
 const shoulder={x:hip.x+lean,y:hip.y-88+(scene.mode==='bow'?30:0)};
 const head={x:shoulder.x+lean*.2,y:shoulder.y-53+(scene.mode==='bow'?14:0)+pulse*1.5};
 const offset={x:travel*move.advance-recoil*18,y:jump?-jump:0};
 const yaw=attacking&&!scene.reduced?move.turns*Math.PI*2*smooth((p-.05)/(move.strikes[0].at-.08)):0;
 const targets:Record<LimbName,Point>={
  backArm:{x:shoulder.x+15+shift,y:shoulder.y-20-breathing-recoil*8},
  frontArm:{x:shoulder.x+49+shift,y:shoulder.y-29-breathing-recoil*6},
  backLeg:{x:-65-shift,y:-7},frontLeg:{x:62-shift,y:-7},
 };
 // Alternating planted feet during the approach/retreat; both land before contact.
 if(attacking&&!scene.reduced&&travel>0&&travel<1){for(const [name,phaseOffset] of [['frontLeg',0],['backLeg',.5]] as const){
  const step=travel*2+phaseOffset,f=step-Math.floor(step),lift=smooth((f-.55)/.45),base=phaseOffset===0?0:-.5;
  targets[name].x+=(lift-f-base)*move.advance/2;targets[name].y-=Math.sin(Math.PI*lift)*15;
 }}
 const starts:Record<LimbName,Point>={backArm:{x:shoulder.x-10,y:shoulder.y+3},frontArm:{x:shoulder.x+9,y:shoulder.y-2},backLeg:{x:hip.x-5,y:hip.y},frontLeg:{x:hip.x+5,y:hip.y}};
 const weights:Record<LimbName,number>={backArm:0,frontArm:0,backLeg:0,frontLeg:0};
 if(attacking)for(const strike of move.strikes){
  if(p<=strike.at-.25||p>=strike.at+.21)continue;
  const anchor=strike.limb.endsWith('Arm')?shoulder:hip,animated=strikeTarget(targets[strike.limb],anchor,strike,move,p);
  if(animated.power<weights[strike.limb])continue;targets[strike.limb]=animated.point;weights[strike.limb]=animated.power;
 }
 if(jump>8)for(const name of ['backLeg','frontLeg'] as const)if(weights[name]<.1){targets[name].y-=jump*.65;targets[name].x+=name==='backLeg'?20:-12;}
 const limbs={} as Record<LimbName,RigLimb>;
 for(const name of Object.keys(targets) as LimbName[]){limbs[name]=limbIK(starts[name],targets[name],name.endsWith('Arm'));limbs[name].power=weights[name];}
 const feet={frontLeg:0,backLeg:-pulse*.15};
 for(const name of ['frontLeg','backLeg'] as const)if(weights[name]>.1)feet[name]=move.id.includes('roundhouse')||move.id.includes('crescent')?-.6:move.id.includes('front')?-.23:-.05;
 return {offset,hip,shoulder,head,limbs,yaw,roll:0,recoil,blink:!scene.reduced&&Math.sin(t*.83+phase)>.994,fallen:0,guard:1,headTilt:.025+pulse*.035,feet};
}
const rotatePoint=(point:Point,pivot:Point,angle:number)=>({x:pivot.x+(point.x-pivot.x)*Math.cos(angle)-(point.y-pivot.y)*Math.sin(angle),y:pivot.y+(point.x-pivot.x)*Math.sin(angle)+(point.y-pivot.y)*Math.cos(angle)});
function groundOffset(pose:FighterPose){
 const points=[{point:pose.head,radius:54},{point:pose.hip,radius:16},...Object.entries(pose.limbs).flatMap(([name,l])=>[{point:l.end,radius:name.endsWith('Arm')?24:Math.abs(Math.sin(pose.roll))*38+Math.abs(Math.cos(pose.roll))*7},{point:l.joint,radius:12}])];
 return -Math.max(...points.map(({point,radius})=>rotatePoint(point,pose.hip,pose.roll).y+radius));
}
/** Paired, stylised sport choreography: establish grip, shift balance, turn/reap,
 * controlled flight, mat landing and recovery. No neck locks or violent impacts. */
function fighterThrowPose(scene:FighterScene,attacker:boolean):FighterPose{
 const p=scene.reduced?0:clamp(scene.progress),move=fighterMove(scene.move),hipThrow=move.throw==='hip';
 const enter=smooth(p/.24),turn=smooth((p-.2)/.21),flight=smooth((p-.4)/.30),land=smooth((p-.64)/.06),recover=smooth((p-.83)/.17),close=enter*(1-recover);
 const pose=rigPose({...scene,mode:'idle',time:0,reduced:true},attacker,0,move);
 if(attacker){
  pose.offset.x=move.advance*close;pose.hip.y+=(hipThrow?39:16)*turn*(1-flight)+8*flight*(1-recover);
  pose.shoulder.y=pose.hip.y-88;pose.head.y=pose.shoulder.y-53;
  pose.roll=(hipThrow?.20:.08)*turn*(1-recover);pose.yaw=hipThrow?Math.PI*turn*(1-recover):0;
  for(const name of ['frontArm','backArm'] as const){const front=name==='frontArm',target={x:pose.shoulder.x+mix(front?49:15,front?99:76,close),y:pose.shoulder.y+mix(front?-29:-20,(hipThrow?8:-8)+flight*25,close)};pose.limbs[name]=limbIK({x:pose.shoulder.x+(front?9:-10),y:pose.shoulder.y+(front?-2:3)},target,true);}
  for(const name of ['frontLeg','backLeg'] as const){const front=name==='frontLeg',target={x:front?62:-65,y:-7};if(!hipThrow&&front){const sweep=Math.sin(Math.PI*clamp((p-.32)/.37));target.x+=8*sweep;target.y-=10*sweep;}
   pose.limbs[name]=limbIK({x:pose.hip.x+(front?5:-5),y:pose.hip.y},target,false);if(!hipThrow&&front)pose.limbs[name].power=Math.sin(Math.PI*clamp((p-.32)/.37));}
 }else{
  const pulled=hipThrow?195:155,landing=hipThrow?285:190;
  const x=flight<.5?mix(pulled,hipThrow?145:175,smooth(flight*2)):mix(hipThrow?145:175,landing,smooth((flight-.5)*2));
  const worldX=mix(245,mix(pulled,x,flight>0?1:0),enter);
  pose.offset.x=(245-worldX)*(1-recover);pose.offset.y=-Math.sin(Math.PI*flight)*(hipThrow?115:42)*(1-recover);
  pose.roll=(hipThrow?1:-1)*(turn*.15+flight*(Math.PI/2-.15))*(1-recover);pose.fallen=land*(1-recover);
  // Fold knees/arms into a soft landing, then re-form the guard.
  for(const name of Object.keys(pose.limbs) as LimbName[]){const old=pose.limbs[name],arm=name.endsWith('Arm'),front=name.startsWith('front'),fold=land*(1-recover),rest=arm?{x:front?12:-22,y:front?-174:-225}:{x:front?22:-30,y:front?-15:-34};
   pose.limbs[name]=limbIK(old.start,{x:mix(old.end.x,rest.x,fold),y:mix(old.end.y,rest.y,fold)},arm);}
  pose.offset.y=mix(pose.offset.y,groundOffset(pose),land);
 }
 // A planted foot or tucked knee may not pass through the mat while rotating.
 pose.offset.y=Math.min(pose.offset.y,groundOffset(pose));if(Math.abs(pose.offset.y)<1e-8)pose.offset.y=0;
 return pose;
}
export function fighterCombatEvents(index:number){if(fighterMove(index).throw)return [{at:.24,kind:'block' as const,heavy:false,variant:index},{at:.42,kind:'swing' as const,heavy:false,variant:index},{at:.70,kind:'land' as const,heavy:true,variant:index}];return fighterMove(index).strikes.flatMap((s,i)=>[
 {at:s.at-.16,kind:'swing' as const,heavy:s.limb.endsWith('Leg'),variant:index+i},
 {at:s.at,kind:'impact' as const,heavy:s.limb.endsWith('Leg'),variant:index+i},
 ]).sort((a,b)=>a.at-b.at);}

export const FIGHTER_FINISH_MS=3600;
const finishMove=(counter:boolean):FighterMove=>({id:'final-combination',advance:300,jump:0,turns:0,duck:5,lean:16,strikes:[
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
    pose.limbs[name]=fighterIK({x:pose.shoulder.x+(front?7:-7),y:pose.shoulder.y+(front?-2:3)},{x:mix(old.end.x,front?107:53,guard),y:mix(old.end.y,front?-247:-268,guard)},FIGHTER_BONES.armUpper,FIGHTER_BONES.armLower,1);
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
   pose.limbs[name]=fighterIK(start,{x:mix(old.end.x,rest[name].x,fall),y:mix(old.end.y,rest[name].y,fall)},arm?FIGHTER_BONES.armUpper:FIGHTER_BONES.legUpper,arm?FIGHTER_BONES.armLower:FIGHTER_BONES.legLower,arm?1:-1);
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
