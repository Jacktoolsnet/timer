/** Presentation only: articulated sparring, never part of scoring or replay. */
export type Point={x:number;y:number};
export type LimbName='frontArm'|'backArm'|'frontLeg'|'backLeg';
export type Strike={at:number;limb:LimbName;target:Point;curve:number;contact?:'knee'};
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
 // Additional bag techniques; the existing Duel deck remains unchanged.
 {id:'low-kick',advance:320,jump:0,turns:0,duck:3,lean:-10,strikes:[strike(.49,'frontLeg',143,-15,-24)]},
 {id:'knee-strike',advance:350,jump:0,turns:0,duck:0,lean:-16,strikes:[{...strike(.50,'frontLeg',44,55,18),contact:'knee'}]},
 {id:'body-hook-roundkick',advance:325,jump:0,turns:0,duck:8,lean:-5,strikes:[strike(.34,'backArm',105,17,-42),strike(.66,'frontLeg',134,-78,-50)]},
 {id:'cross-sidekick',advance:325,jump:0,turns:0,duck:0,lean:-12,strikes:[strike(.34,'backArm',121,-20),strike(.66,'frontLeg',151,-42,-12)]},
];
export function fighterMove(index:number){return FIGHTER_MOVES[((Math.trunc(index)%FIGHTER_MOVES.length)+FIGHTER_MOVES.length)%FIGHTER_MOVES.length];}
const shuffle=(deck:number[],random:()=>number)=>{for(let i=deck.length-1;i>0;i--){const j=Math.min(i,Math.max(0,Math.floor(random()*(i+1))));[deck[i],deck[j]]=[deck[j],deck[i]];}return deck;};
export const DUEL_MOVE_IDS=Array.from({length:24},(_,i)=>i);
export const DOJO_TECHNIQUES:readonly {move:number;minBelt:number;kind:'hand'|'kick'|'special'|'combo'}[]=[
 {move:0,minBelt:0,kind:'hand'},{move:1,minBelt:0,kind:'hand'},{move:2,minBelt:0,kind:'hand'},{move:3,minBelt:1,kind:'hand'},{move:21,minBelt:1,kind:'hand'},
 {move:8,minBelt:0,kind:'kick'},{move:9,minBelt:0,kind:'kick'},{move:10,minBelt:1,kind:'kick'},{move:24,minBelt:0,kind:'kick'},
 {move:25,minBelt:2,kind:'special'},{move:12,minBelt:4,kind:'special'},{move:14,minBelt:5,kind:'special'},
 {move:4,minBelt:1,kind:'combo'},{move:5,minBelt:0,kind:'combo'},{move:7,minBelt:2,kind:'combo'},
 {move:18,minBelt:2,kind:'combo'},{move:26,minBelt:3,kind:'combo'},{move:27,minBelt:4,kind:'combo'},
];
export const DOJO_MOVE_IDS=DOJO_TECHNIQUES.map(t=>t.move);
export const FIGHTER_BONES={armUpper:48,armLower:58,legUpper:79,legLower:81} as const;
/** Even White alternates hands, feet and a short combination. Advanced spins and
 * jumps are occasional additions, not replacements for the basic techniques. */
export function fighterDojoMoveOrder(random:()=>number,belt=0){
 const rank=Number.isInteger(belt)?Math.max(0,Math.min(8,belt)):0,available=DOJO_TECHNIQUES.filter(t=>t.minBelt<=rank),deck:number[]=[];
 const pattern=['hand','kick','combo','hand','kick','special','hand','kick','combo','hand'];let remaining:number[]=[];
 for(const kind of pattern){
  if(!remaining.length)remaining=shuffle(available.map(t=>t.move),random);
  const wanted=remaining.filter(i=>i!==deck.at(-1)&&available.find(t=>t.move===i)!.kind===kind),other=remaining.filter(i=>i!==deck.at(-1));
  const next=(wanted.length?wanted:other)[0];deck.push(next);remaining.splice(remaining.indexOf(next),1);
 }
 return deck;
}
export function fighterMoveOrder(random:()=>number){
 const deck=shuffle([...DUEL_MOVE_IDS],random);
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
export type FighterScene={mode:'idle'|'attack'|'finish'|'bow'|'disappointed'|'ceremony'|'judging';progress:number;playerAttacks:boolean;move:number;time:number;reduced:boolean;finishCounter?:boolean;training?:boolean;trainingAward?:boolean;exam?:boolean;ceremonyBelt?:string;belts?:readonly string[];activeBelt?:string|null};
export type FighterPose={offset:Point;hip:Point;shoulder:Point;head:Point;limbs:Record<LimbName,RigLimb>;yaw:number;roll:number;recoil:number;blink:boolean;fallen:number;guard:number;disappointment?:number;headTilt?:number;feet?:{frontLeg:number;backLeg:number}};
export type FighterBagMotion={swing:number;twist:number;depth:number;glow:number;hitY:number};
/** Superposed impulses: each combo contact changes the still-moving bag. Low
 * impacts have a longer lever; hooks/roundkicks also turn its seams and emblem. */
export function fighterBagMotion(scene:FighterScene):FighterBagMotion{
 const result:FighterBagMotion={swing:0,twist:0,depth:0,glow:0,hitY:-218};
 if(!scene.training||scene.mode!=='attack'||!scene.playerAttacks||scene.reduced)return result;
 const move=fighterMove(scene.move);if(move.throw)return result;
 for(const hit of move.strikes){
  if(scene.progress<hit.at)continue;const age=clamp((scene.progress-hit.at)/(1-hit.at)),decay=(1-age)**2,heavy=hit.limb.endsWith('Leg');
  const lateral=hit.curve<-24||move.turns>0,low=hit.contact==='knee'||heavy&&hit.target.y>-45||!heavy&&hit.target.y>0;
  result.swing+=Math.sin(age*Math.PI*2.7)*decay*(heavy?.20:.13)*(low?1.18:.85);
  result.twist+=Math.sin(age*Math.PI*3)*decay*(lateral?(heavy?1.1:.8):.10)*(hit.limb.startsWith('back')?-1:1);
  result.depth+=Math.sin(Math.PI*clamp(age/.28))*decay*(heavy?1:.6)*(lateral?.45:1);
  const glow=Math.max(0,1-(scene.progress-hit.at)/.14);if(glow>result.glow){result.glow=glow;result.hitY=hit.contact==='knee'?-155:(heavy?-132:-220)+hit.target.y;}
 }
 return result;
}
export function fighterBagReaction(scene:FighterScene){return fighterBagMotion(scene).swing;}
export function fighterStrikePoint(pose:FighterPose,strike:Strike){return strike.contact==='knee'?pose.limbs[strike.limb].joint:pose.limbs[strike.limb].end;}
const dojoReach=new Map<FighterMove,{at:number;advance:number}[]>();
function dojoAdvance(move:FighterMove,p:number){
 let keys=dojoReach.get(move);
 if(!keys){keys=move.strikes.map(hit=>{
  const scene:FighterScene={mode:'attack',progress:hit.at,playerAttacks:true,move:FIGHTER_MOVES.indexOf(move),time:0,reduced:false};
  const pose=rigPose(scene,true,0,move),point=fighterStrikePoint(pose,hit),motion=fighterBagMotion({...scene,training:true});
  const width=1-motion.depth*.1-(1-Math.cos(motion.twist))*.1,angle=motion.swing;
  const surface=300-57*width/Math.cos(angle)+(point.y+pose.offset.y+420)*Math.tan(angle),radius=hit.contact==='knee'?12:hit.limb.endsWith('Arm')?27:37;
  return {at:hit.at,advance:surface+245-point.x-radius+7};
 });dojoReach.set(move,keys);}
 for(let i=1;i<keys.length;i++)if(p<keys[i].at)return mix(keys[i-1].advance,keys[i].advance,smooth((p-keys[i-1].at)/(keys[i].at-keys[i-1].at)));
 return keys.at(-1)!.advance;
}
export function fighterPose(scene:FighterScene,attacker:boolean,phase=0):FighterPose{
 if(scene.training&&(scene.mode==='disappointed'||scene.mode==='attack'&&!scene.playerAttacks))return fighterDisappointedPose(scene,phase);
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
  chamber=absolute(side?45:53,sweep?8:-36);via=absolute(strike.contact==='knee'?55:side?115:95,strike.contact==='knee'?5:move.id.includes('crescent')?-151:strike.target.y+strike.curve);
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
 const advance=scene.training&&attacking?dojoAdvance(move,p):move.advance,offset={x:travel*advance-recoil*18,y:jump?-jump:0};
 const yaw=attacking&&!scene.reduced?move.turns*Math.PI*2*smooth((p-.05)/(move.strikes[0].at-.08)):0;
 const targets:Record<LimbName,Point>={
  backArm:{x:shoulder.x+15+shift,y:shoulder.y-20-breathing-recoil*8},
  frontArm:{x:shoulder.x+49+shift,y:shoulder.y-29-breathing-recoil*6},
  backLeg:{x:-65-shift,y:-7},frontLeg:{x:62-shift,y:-7},
 };
 // Alternating planted feet during the approach/retreat; both land before contact.
 if(attacking&&!scene.reduced&&travel>0&&travel<1){for(const [name,phaseOffset] of [['frontLeg',0],['backLeg',.5]] as const){
  const step=travel*2+phaseOffset,f=step-Math.floor(step),lift=smooth((f-.55)/.45),base=phaseOffset===0?0:-.5;
  targets[name].x+=(lift-f-base)*advance/2;targets[name].y-=Math.sin(Math.PI*lift)*15;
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
 for(const name of ['frontLeg','backLeg'] as const)if(weights[name]>.1)feet[name]=move.id.includes('roundhouse')||move.id.includes('roundkick')||move.id.includes('crescent')?-.6:move.id.includes('front')?-.23:-.05;
 return {offset,hip,shoulder,head,limbs,yaw,roll:0,recoil,blink:!scene.reduced&&Math.sin(t*.83+phase)>.994,fallen:0,guard:1,headTilt:.025+pulse*.035,feet};
}
/** Brief disappointment is feedback, never a hit, punishment or lost balance. */
function fighterDisappointedPose(scene:FighterScene,phase:number):FighterPose{
 const p=scene.reduced?.42:clamp(scene.progress),mood=smooth(p/.22)*(1-smooth((p-.64)/.36));
 const pose=rigPose({...scene,mode:'idle'},true,phase,fighterMove(scene.move));
 pose.shoulder.y+=10*mood;pose.head.x+=16*mood;pose.head.y+=23*mood;pose.headTilt=.025+.28*mood;pose.guard=1-mood;pose.disappointment=mood;
 for(const name of ['frontArm','backArm'] as const){
  const front=name==='frontArm',old=pose.limbs[name],target={x:pose.shoulder.x+(front?14:-15),y:pose.shoulder.y+(front?94:88)};
  pose.limbs[name]=limbIK({x:pose.shoulder.x+(front?9:-10),y:pose.shoulder.y+(front?-2:3)},{x:mix(old.end.x,target.x,mood),y:mix(old.end.y,target.y,mood)},true);
 }
 return pose;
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


export const FIGHTER_EXAM_INTRO_MS=2600;
/** One continuous farewell/presentation, not a cut to two replacement actors. */
export const FIGHTER_CEREMONY_TIMING={opponentOut:1700,masterEnter:1900,masterArrived:3800,bow:3900,bowDown:4200,bowHold:4350,bowEnd:4650,kneel:4800,kneeling:5650,present:5900,approached:6150,presented:6650,attach:6900,release:7200,released:7700,stand:7900,withdrawn:8250,standing:8800,thank:9000,thankDown:9300,thankHold:9450,thankEnd:9750,turn:9900,turned:10200,masterOut:11800,end:12200} as const;
export const FIGHTER_CEREMONY_MS=FIGHTER_CEREMONY_TIMING.end;
export type FighterCeremonyStage='opponent-exit'|'master-enter'|'bow'|'kneel'|'award'|'stand'|'thank'|'master-exit'|'complete';
export function fighterCeremonyStage(progress:number,reduced=false):FighterCeremonyStage{
 const t=reduced?FIGHTER_CEREMONY_MS:Math.round(clamp(progress)*FIGHTER_CEREMONY_MS*1000)/1000,k=FIGHTER_CEREMONY_TIMING;
 return t<k.masterEnter?'opponent-exit':t<k.bow?'master-enter':t<k.kneel?'bow':t<k.present?'kneel':t<k.stand?'award':t<k.thank?'stand':t<k.turn?'thank':t<k.masterOut?'master-exit':'complete';
}
export const FIGHTER_REFEREE_MS=1200;
export const FIGHTER_ROUND_GAP_MS=1000;
export const FIGHTER_REFEREE_PLACEMENT={x:0,y:-70,scale:.62,headRadius:48} as const;
export function fighterArenaScale(width:number,height:number){return Math.min(width/(width/height<1.6?820:1450),height/510);}
export function fighterRefereeAnchor(width:number,height:number){return {x:width/2,headTop:height*.87+(FIGHTER_REFEREE_PLACEMENT.y+(-305-FIGHTER_REFEREE_PLACEMENT.headRadius)*FIGHTER_REFEREE_PLACEMENT.scale)*fighterArenaScale(width,height)};}
export function fighterRefereePoint(scene:FighterScene){return scene.exam&&scene.mode==='judging'?(scene.reduced?1:smooth((scene.progress-.22)/.23)*(1-smooth((scene.progress-.78)/.22))):0;}
/** These are visual variants, not different score values: every answer still
 * awards exactly one point. backArm is screen-left, frontArm screen-right. */
export function fighterRefereeGesture(scene:FighterScene):'low'|'level'|'raised'{
 const move=fighterMove(scene.move);return move.throw||move.jump>=50?'raised':move.strikes.at(-1)!.limb.endsWith('Leg')?'level':'low';
}
export function fighterRefereePose(scene:FighterScene):FighterPose{
 const hip={x:0,y:-164},shoulder={x:0,y:-252},head={x:0,y:-305},point=fighterRefereePoint(scene),gesture=fighterRefereeGesture(scene);
 const prepare=scene.exam&&scene.mode==='judging'&&!scene.reduced?smooth(scene.progress/.15)*(1-smooth((scene.progress-.23)/.22)):0;
 const limbs={} as Record<LimbName,RigLimb>;
 for(const name of ['frontArm','backArm'] as const){
  const right=name==='frontArm',sign=right?1:-1,active=right?!scene.playerAttacks:scene.playerAttacks;
  const rest={x:sign*35,y:shoulder.y+98},chamber={x:-sign*8,y:shoulder.y+35};
  const target={x:sign*(gesture==='low'?119:gesture==='level'?127:100),y:shoulder.y+(gesture==='low'?46:gesture==='level'?0:-65)};
  const ready={x:mix(rest.x,chamber.x,active?prepare:0),y:mix(rest.y,chamber.y,active?prepare:0)};
  limbs[name]=fighterIK({x:sign*27,y:shoulder.y+3},{x:mix(ready.x,target.x,active?point:0),y:mix(ready.y,target.y,active?point:0)},FIGHTER_BONES.armUpper,FIGHTER_BONES.armLower,-sign);
 }
 for(const name of ['frontLeg','backLeg'] as const){const sign=name==='frontLeg'?1:-1;limbs[name]=fighterIK({x:sign*13,y:hip.y},{x:sign*24,y:-7},FIGHTER_BONES.legUpper,FIGHTER_BONES.legLower,-sign);}
 return {offset:{x:0,y:0},hip,shoulder,head,limbs,yaw:0,roll:0,recoil:0,blink:false,fallen:0,guard:0,headTilt:0,feet:{frontLeg:0,backLeg:0}};
}
/** An independent presentation: awarding a band never grants another score or
 * changes the exam answers. Both articulated figures stay grounded. */
export function fighterCeremonyPoses(scene:FighterScene,arenaHalfWidth=760){
 const t=scene.reduced?FIGHTER_CEREMONY_MS:Math.round(clamp(scene.progress)*FIGHTER_CEREMONY_MS*1000)/1000,k=FIGHTER_CEREMONY_TIMING;
 const ease=(start:number,end:number)=>smooth((t-start)/(end-start));
 const gesture=(start:number,down:number,hold:number,end:number)=>ease(start,down)*(1-ease(hold,end));
 const enter=ease(k.masterEnter,k.masterArrived),leave=ease(k.turned,k.masterOut),reach=ease(k.present,k.presented)*(1-ease(k.release,k.released));
 const stage=fighterCeremonyStage(scene.progress,scene.reduced),offstage=Math.max(760,arenaHalfWidth+140);
 const playerX=-245,opponentX=mix(245,offstage,ease(0,k.opponentOut));
 // Keep a respectful distance for both standing bows. Only step closer to
 // tie the band after the player has knelt, then make room to stand again.
 const close=ease(k.kneeling,k.approached)*(1-ease(k.released,k.withdrawn));
 const masterX=mix(mix(offstage,15,enter)-125*close,offstage,leave);
 const masterFacing=t<(k.turn+k.turned)/2?-1:1,turn=ease(k.turn,k.turned);
 const neutral={...scene,mode:'idle' as const,training:false,reduced:true};
 const player=rigPose(neutral,true,0,FIGHTER_MOVES[0]),master=rigPose(neutral,false,0,FIGHTER_MOVES[0]),opponent=rigPose(neutral,false,0,FIGHTER_MOVES[0]);
 // Lower the hips while folding the rear shin onto the mat; the front foot
 // stays planted. Re-solving both legs preserves their fixed bone lengths.
 const kneel=ease(k.kneel,k.kneeling)*(1-ease(k.stand,k.standing));
 player.hip.y+=52*kneel;player.shoulder.y+=52*kneel;player.head.y+=52*kneel;
 const bow=gesture(k.bow,k.bowDown,k.bowHold,k.bowEnd)+gesture(k.thank,k.thankDown,k.thankHold,k.thankEnd);
 player.shoulder.x+=bow*26+kneel*2;player.shoulder.y+=bow*20+kneel*3;player.head.x+=bow*44+kneel*4;player.head.y+=bow*35+kneel*5;player.headTilt=.025+bow*.42+kneel*.05;
 for(const name of ['frontLeg','backLeg'] as const){
  const front=name==='frontLeg';
  player.limbs[name]=limbIK({x:player.hip.x+(front?5:-5),y:player.hip.y},{x:mix(front?62:-65,front?80:-40,kneel),y:mix(-7,front?-7:-18,kneel)},false);
 }
 const relax=ease(0,650)*(1-ease(k.masterOut,k.end));
 player.guard=1-relax;master.guard=0;opponent.guard=1-ease(0,500);
 for(const pose of [player,master,opponent])for(const name of ['frontArm','backArm'] as const){
  const front=name==='frontArm',grip=pose===master?reach:0;
  const rest={x:pose.shoulder.x+(front?14+25*(pose===player?kneel:0):-15),y:pose.shoulder.y+(front?94-15*(pose===player?kneel:0):88)};
  // The master's hands follow the lowered head rather than tying a band in mid-air.
  const target={x:masterX-playerX-player.head.x-(front?42:26),y:player.head.y-(front?24:16)};
  const lowered=pose===player?relax:pose===opponent?ease(0,500):1,original=pose.limbs[name].end;
  const hand={x:mix(original.x,rest.x,lowered),y:mix(original.y,rest.y,lowered)};
  pose.limbs[name]=limbIK({x:pose.shoulder.x+(front?9:-10),y:pose.shoulder.y+(front?-2:3)},{x:mix(hand.x,target.x,grip),y:mix(hand.y,target.y,grip)},true);
 }
 const walking=(pose:FighterPose,start:number,end:number,backward=false)=>{
  if(scene.reduced||t<=start||t>=end)return;
  const progress=(t-start)/(end-start),weight=Math.sin(Math.PI*progress),step=progress*Math.PI*6;
  for(const name of ['frontLeg','backLeg'] as const){
   const front=name==='frontLeg',phase=step+(front?0:Math.PI),old=pose.limbs[name];
   pose.limbs[name]=limbIK(old.start,{x:old.end.x+Math.sin(phase)*22*weight*(backward?-1:1),y:old.end.y-Math.max(0,Math.cos(phase))*14*weight},false);
  }
 };
 walking(opponent,0,k.opponentOut,true);walking(master,k.masterEnter,k.masterArrived);walking(master,k.kneeling,k.approached);walking(master,k.released,k.withdrawn,true);walking(master,k.turned,k.masterOut);
 // Turn on the spot before walking out; the rig narrows through the profile
 // instead of flipping from left to right at full width.
 master.yaw=Math.PI*turn;
 return {player,master,opponent,playerX,masterX,opponentX,masterFacing,stage,opponentVisible:t<k.opponentOut,masterVisible:t>=k.masterEnter&&t<k.masterOut,refereeOpacity:1-ease(0,1000),attached:t>=k.attach,reach,kneel,bow,awardProgress:ease(k.present,k.attach),celebration:clamp((t-k.attach)/(k.end-k.attach))};
}
