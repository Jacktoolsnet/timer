import {fighterPose,fighterBagMotion,fighterStrikePoint,fighterMove,fighterFinishEvents,fighterRefereePose,fighterRefereePoint,fighterCeremonyPoses,fighterArenaScale,fighterRefereeAnchor,FIGHTER_REFEREE_PLACEMENT,type FighterScene,type FighterPose,type RigLimb,type LimbName,type Point} from './calcu-fighter-motion';
export type {FighterScene} from './calcu-fighter-motion';
/** Warm illustrated stick figures with a fixed-length, two-bone limb rig. */
export class FighterRenderer {
 private ctx:CanvasRenderingContext2D;private observer:ResizeObserver;private lastDraw='';
 private previousMode?:FighterScene['mode'];private previousView?:{x:number;y:number;scale:number;width:number};private ceremonyView?:{x:number;y:number;scale:number;width:number};
 constructor(private canvas:HTMLCanvasElement){this.ctx=canvas.getContext('2d')!;this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas);this.resize();}
 private resize(){this.lastDraw='';const d=Math.min(devicePixelRatio||1,2),r=this.canvas.getBoundingClientRect();this.canvas.width=Math.max(1,Math.round(r.width*d));this.canvas.height=Math.max(1,Math.round(r.height*d));this.canvas.parentElement?.style.setProperty('--referee-head-top',fighterRefereeAnchor(r.width,r.height).headTop+'px');}
 dispose(){this.observer.disconnect();}
 draw(scene:FighterScene){
  const stamp=scene.reduced?'still':`${Math.floor(scene.progress*100)}:${Math.floor(scene.time/33)}`;
  const key=`${scene.mode}:${scene.playerAttacks}:${scene.move}:${!!scene.finishCounter}:${!!scene.training}:${!!scene.exam}:${scene.ceremonyBelt}:${scene.belts?.join(',')}:${scene.activeBelt}:${stamp}`;if(key===this.lastDraw)return;this.lastDraw=key;
  const c=this.ctx,w=this.canvas.width,h=this.canvas.height;c.clearRect(0,0,w,h);
  const scale=fighterArenaScale(w,h),targetView={x:w/2,y:h*.87,scale,width:w};let view=targetView;
  if(scene.mode==='ceremony'){
   if(this.previousMode!=='ceremony')this.ceremonyView=this.previousView;
   const from=this.ceremonyView;
   if(!scene.reduced&&from?.width===w){const t=Math.max(0,Math.min(1,scene.progress/.16)),ease=t*t*(3-2*t);view={...targetView,y:from.y+(targetView.y-from.y)*ease,scale:from.scale+(scale-from.scale)*ease};}
  }else this.ceremonyView=undefined;
  this.previousMode=scene.mode;this.previousView=view;
  c.save();c.translate(view.x,view.y);c.scale(view.scale,view.scale);
  if(scene.mode==='ceremony'){this.ceremony(c,scene,w/(2*view.scale));c.restore();return;}
  if(scene.exam)this.referee(c,scene);
  const left=fighterPose(scene,scene.playerAttacks),right=fighterPose(scene,!scene.playerAttacks,1.7);
  if(!scene.training&&scene.mode==='attack'&&fighterMove(scene.move).throw&&!scene.playerAttacks){this.figure(c,245,-1,'#ffb32e',right,scene);this.figure(c,-245,1,'#16dce7',left,scene);}
  else{this.figure(c,-245,1,'#16dce7',left,scene);if(scene.training)this.punchingBag(c,scene);else this.figure(c,245,-1,'#ffb32e',right,scene);}
  if(!scene.reduced&&scene.mode==='attack'){if(!scene.training||scene.playerAttacks)this.combatEffects(c,scene);}
  if(!scene.reduced&&scene.mode==='finish')this.finishEffects(c,scene);
  if(!scene.reduced&&((scene.mode==='finish'&&scene.progress>.79)||(scene.training&&scene.trainingAward&&scene.mode==='bow'))){
   const p=scene.training?scene.progress:(scene.progress-.79)/.21;for(let i=0;i<32;i++){const a=i*2.399,x=Math.cos(a)*p*550,y=-200-Math.sin(i*1.7)*p*180+p*p*200;c.fillStyle=i%2?'#ffcf6a':'#5cf5ed';c.globalAlpha=Math.sin(Math.PI*p);c.save();c.translate(x,y);c.rotate(p*8+i);c.fillRect(-3,-6,6,12);c.restore();}c.globalAlpha=1;
  }
  c.restore();
 }
 /** A dedicated front-facing official, rather than a side-on fighter skin. */
 private referee(c:CanvasRenderingContext2D,s:FighterScene){
  const p=fighterRefereePose(s),power=fighterRefereePoint(s),direction=s.playerAttacks?-1:1;c.save();c.translate(FIGHTER_REFEREE_PLACEMENT.x,FIGHTER_REFEREE_PLACEMENT.y);c.scale(FIGHTER_REFEREE_PLACEMENT.scale,FIGHTER_REFEREE_PLACEMENT.scale);
  c.fillStyle='#061d2445';c.beginPath();c.ellipse(0,0,66,9,0,0,Math.PI*2);c.fill();
  const line=(rig:RigLimb,arm=false)=>{c.lineJoin='round';c.lineCap='round';c.strokeStyle='#ead6a9';c.lineWidth=arm?19:21;c.beginPath();c.moveTo(rig.start.x,rig.start.y);c.lineTo(rig.joint.x,rig.joint.y);c.lineTo(rig.end.x,rig.end.y);c.stroke();c.strokeStyle='#1b2731';c.lineWidth=arm?15:17;c.stroke();c.fillStyle='#26363f';c.strokeStyle='#e2d3ab';c.lineWidth=1.2;c.beginPath();c.arc(rig.joint.x,rig.joint.y,arm?6:7,0,Math.PI*2);c.fill();c.stroke();};
  for(const name of ['backLeg','frontLeg'] as const){const leg=p.limbs[name];line(leg);c.save();c.translate(leg.end.x,leg.end.y);c.scale(name==='backLeg'?-1:1,1);c.fillStyle='#d5e8df';c.strokeStyle='#182a32';c.lineWidth=3;c.beginPath();c.roundRect(-13,-7,34,14,6);c.fill();c.stroke();c.strokeStyle='#fff4d8';c.lineWidth=2;c.beginPath();c.moveTo(-7,-3);c.lineTo(13,-3);c.stroke();c.restore();}
  // Broad, symmetric shoulders, a centred placket/collar and vertical stripes.
  c.strokeStyle='#ead6a9';c.lineWidth=22;c.beginPath();c.moveTo(0,p.head.y+42);c.lineTo(0,p.shoulder.y+8);c.stroke();c.strokeStyle='#1b2731';c.lineWidth=17;c.stroke();
  c.save();c.beginPath();c.moveTo(-27,p.shoulder.y);c.quadraticCurveTo(-36,p.shoulder.y+12,-30,p.shoulder.y+27);c.lineTo(-24,p.hip.y+7);c.lineTo(24,p.hip.y+7);c.lineTo(30,p.shoulder.y+27);c.quadraticCurveTo(36,p.shoulder.y+12,27,p.shoulder.y);c.closePath();c.fillStyle='#e2eae1';c.fill();c.strokeStyle='#19333c';c.lineWidth=3;c.stroke();c.clip();c.strokeStyle='#26363f';c.lineWidth=7;
  for(let x=-28;x<=28;x+=14){c.beginPath();c.moveTo(x,p.shoulder.y);c.lineTo(x,p.hip.y+12);c.stroke();}c.restore();
  c.strokeStyle='#fff0ce';c.lineWidth=3;c.beginPath();c.moveTo(-12,p.shoulder.y+3);c.lineTo(0,p.shoulder.y+15);c.lineTo(12,p.shoulder.y+3);c.stroke();c.strokeStyle='#233f45';c.lineWidth=2;c.beginPath();c.moveTo(0,p.shoulder.y+15);c.lineTo(0,p.hip.y);c.stroke();
  c.strokeStyle='#b9cec2';c.lineWidth=1.5;c.beginPath();c.moveTo(-10,p.shoulder.y+12);c.lineTo(0,p.shoulder.y+38);c.lineTo(10,p.shoulder.y+12);c.stroke();c.fillStyle='#efd49a';c.beginPath();c.roundRect(-7,p.shoulder.y+34,14,9,3);c.fill();
  for(const name of ['backArm','frontArm'] as const){const arm=p.limbs[name];line(arm,true);c.strokeStyle='#e2eae1';c.lineWidth=18;c.beginPath();c.moveTo(arm.start.x,arm.start.y);c.lineTo(arm.start.x+(arm.joint.x-arm.start.x)*.42,arm.start.y+(arm.joint.y-arm.start.y)*.42);c.stroke();
   // Open, flat palms make the direction clear without boxing gloves or poles.
   c.save();c.translate(arm.end.x,arm.end.y);c.rotate(Math.atan2(arm.end.y-arm.joint.y,arm.end.x-arm.joint.x));c.fillStyle='#26363f';c.strokeStyle='#f0dbad';c.lineWidth=1.5;c.beginPath();c.moveTo(-9,-7);c.lineTo(7,-7);c.quadraticCurveTo(19,-6,18,0);c.lineTo(15,6);c.lineTo(3,6);c.quadraticCurveTo(-1,13,-5,9);c.lineTo(-9,4);c.closePath();c.fill();c.stroke();c.strokeStyle='#b6c8bd';c.lineWidth=1;for(const x of [6,10,14]){c.beginPath();c.moveTo(x,-4);c.lineTo(x,3);c.stroke();}c.restore();
  }
  c.save();c.translate(p.head.x,p.head.y);c.fillStyle='#22323a';c.strokeStyle='#efdbac';c.lineWidth=2;for(const x of [-47,47]){c.beginPath();c.ellipse(x,0,6,9,0,0,Math.PI*2);c.fill();c.stroke();}
  const head=c.createRadialGradient(-15,-18,5,0,0,52);head.addColorStop(0,'#3b3a42');head.addColorStop(1,'#101d27');c.fillStyle=head;c.lineWidth=3;c.beginPath();c.arc(0,0,48,0,Math.PI*2);c.fill();c.stroke();c.save();c.beginPath();c.arc(0,0,47,0,Math.PI*2);c.clip();c.fillStyle='#c7e9da';c.fillRect(-48,-34,96,12);c.fillStyle='#ffffff55';c.fillRect(-48,-34,96,3);c.restore();
  for(const x of [-17,17]){c.fillStyle='#fff5db';c.beginPath();c.ellipse(x,-1,8,11,0,0,Math.PI*2);c.fill();c.fillStyle='#152a34';c.beginPath();c.ellipse(x+direction*power*2,0,3.5,7,0,0,Math.PI*2);c.fill();}
  c.strokeStyle='#fff0ce';c.lineWidth=3;c.lineCap='round';c.beginPath();c.moveTo(-27,-18);c.lineTo(-8,-19);c.moveTo(8,-19);c.lineTo(27,-18);c.stroke();c.strokeStyle='#b8c5bd';c.lineWidth=1.5;c.beginPath();c.moveTo(0,6);c.lineTo(-2,12);c.lineTo(3,12);c.stroke();c.strokeStyle='#e6c6a9';c.lineWidth=2.5;c.beginPath();c.moveTo(-11,24);c.quadraticCurveTo(0,31,11,24);c.stroke();c.restore();
  if(power>0){const hand=p.limbs[s.playerAttacks?'backArm':'frontArm'].end;c.save();c.globalAlpha=power;c.translate(hand.x+direction*35,hand.y-35);c.fillStyle=s.playerAttacks?'#39e6ed':'#ffc452';c.strokeStyle='#17323a';c.lineWidth=2;c.beginPath();c.roundRect(-26,-18,52,32,9);c.fill();c.stroke();c.fillStyle='#092a30';c.textAlign='center';c.font='bold 25px Trebuchet MS';c.fillText('+1',0,6);c.restore();}
  c.restore();
 }
 private ceremony(c:CanvasRenderingContext2D,s:FighterScene,arenaHalfWidth:number){
  const poses=fighterCeremonyPoses(s,arenaHalfWidth),target=s.ceremonyBelt??'#ffe052',old=s.activeBelt===undefined?'#fff5dc':s.activeBelt;
  if(poses.refereeOpacity>0){c.save();c.globalAlpha=poses.refereeOpacity;this.referee(c,{...s,mode:'idle'});c.restore();}
  this.figure(c,poses.playerX,1,'#16dce7',poses.player,{...s,training:true,belts:undefined,activeBelt:poses.attached?target:old});
  if(poses.opponentVisible)this.figure(c,poses.opponentX,-1,'#ffb32e',poses.opponent,s);
  if(poses.masterVisible)this.figure(c,poses.masterX,poses.masterFacing,'#eee8d2',poses.master,{...s,training:true,belts:undefined,activeBelt:'#18222b'},'master');
  const head={x:poses.playerX+poses.player.head.x,y:poses.player.head.y};
  if(poses.reach>0&&!poses.attached&&!s.reduced){
   const hand=poses.master.limbs.frontArm.end,x=poses.masterX+poses.masterFacing*hand.x,y=hand.y,t=poses.awardProgress;
   c.save();c.strokeStyle=target;c.shadowColor=target;c.shadowBlur=10;c.lineWidth=13;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(head.x+70,head.y-65,head.x+50-100*t,head.y-24);c.stroke();c.restore();
  }
  if(poses.attached&&!s.reduced){const t=Math.min(1,poses.celebration*4);c.save();c.globalAlpha=(1-t)*.3;c.strokeStyle=target;c.lineWidth=3;c.shadowColor=target;c.shadowBlur=12;c.beginPath();c.ellipse(head.x,head.y,60+t*35,58+t*30,0,0,Math.PI*2);c.stroke();c.restore();}
 }
 private combatEffects(c:CanvasRenderingContext2D,s:FighterScene){
  if(fighterMove(s.move).throw){this.throwEffects(c,s);return;}
  const move=fighterMove(s.move),sign=s.playerAttacks?1:-1,color=s.playerAttacks?'#85fcff':'#ffe19a',pose=fighterPose(s,true);
  c.save();c.scale(sign,1);
  // Short arcs follow the actual animated hands/feet, not a screen-wide flash.
  for(const name of ['frontArm','backArm','frontLeg','backLeg'] as LimbName[]){
   const limb=pose.limbs[name];if(limb.power<.18)continue;
   const knee=move.strikes.some(hit=>hit.limb===name&&hit.contact==='knee'),point=knee?limb.joint:limb.end,x=-245+pose.offset.x+point.x,y=pose.offset.y+point.y;
   c.save();c.globalAlpha=limb.power*.6;c.strokeStyle=color;c.shadowColor=color;c.shadowBlur=10;c.lineCap='round';c.lineWidth=name.endsWith('Leg')?7:4;c.beginPath();c.moveTo(x-80*limb.power,y+22);c.quadraticCurveTo(x-35,y-30,x+8,y);c.stroke();c.restore();
  }
  for(const strike of move.strikes){
   const age=s.progress-strike.at;if(age<0||age>.19)continue;
   const peak=fighterPose({...s,progress:strike.at},true),contact=fighterStrikePoint(peak,strike);
   const x=-245+peak.offset.x+contact.x+14,y=peak.offset.y+contact.y;
   const p=age/.19,alpha=(1-p)*.85;c.save();c.translate(x,y);c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=3;c.shadowColor=color;c.shadowBlur=10;
   c.beginPath();c.ellipse(0,0,12+p*48,9+p*37,-.3,0,Math.PI*2);c.stroke();
   for(let i=0;i<12;i++){const a=i*2.399+strike.at,r=8+p*(30+i%3*13);c.strokeStyle=i%3?'#fff0bd':color;c.lineWidth=i%3?2:4;c.beginPath();c.moveTo(Math.cos(a)*r,Math.sin(a)*r);c.lineTo(Math.cos(a)*(r+6+13*(1-p)),Math.sin(a)*(r+6+13*(1-p)));c.stroke();}
   if(p<.32){c.fillStyle='#fff7d3';c.globalAlpha=(1-p/.32)*.65;c.beginPath();for(let i=0;i<12;i++){const a=i*Math.PI/6,r=i%2?7:23;i?c.lineTo(Math.cos(a)*r,Math.sin(a)*r):c.moveTo(Math.cos(a)*r,Math.sin(a)*r);}c.closePath();c.fill();}c.restore();
  }
  if(move.jump>0&&s.progress>.79&&s.progress<.99){const p=(s.progress-.79)/.2;c.save();c.globalAlpha=(1-p)*.22;c.fillStyle='#ffe1a3';for(let i=0;i<7;i++){c.beginPath();c.ellipse(-225+pose.offset.x+(i-3)*20*p,-4-i%2*10*p,10+p*13,3+p*6,0,0,Math.PI*2);c.fill();}c.restore();}
  c.restore();
 }
 private throwEffects(c:CanvasRenderingContext2D,s:FighterScene){
  const age=s.progress-.70;if(age<0||age>.18)return;
  const defender=fighterPose({...s,progress:.70},false),side=s.playerAttacks?-1:1,x=-side*245+side*(defender.offset.x+defender.hip.x),p=age/.18;
  c.save();c.globalAlpha=(1-p)*.45;c.strokeStyle='#c8f9e3';c.lineWidth=3;c.beginPath();c.ellipse(x,-3,25+p*95,5+p*12,0,0,Math.PI*2);c.stroke();c.fillStyle='#ffe2ad';
  for(let i=0;i<8;i++){c.beginPath();c.ellipse(x+(i-3.5)*22*p,-7-(i%3)*15*p,5+p*8,3+p*3,0,0,Math.PI*2);c.fill();}c.restore();
 }
 private punchingBag(c:CanvasRenderingContext2D,s:FighterScene){
  const motion=fighterBagMotion(s),sway=motion.swing,glow=motion.glow,turn=Math.sin(motion.twist),width=1-motion.depth*.1-(1-Math.cos(motion.twist))*.1;
  c.save();c.fillStyle='#061d2445';c.beginPath();c.ellipse(300+Math.sin(sway)*330,0,83,12,0,0,Math.PI*2);c.fill();
  // Ceiling bracket stays still; chains, straps and bag swing as one object.
  c.translate(300,0);c.fillStyle='#183942';c.strokeStyle='#c8d8ba';c.lineWidth=2;c.beginPath();c.roundRect(-62,-438,124,17,5);c.fill();c.stroke();
  for(const x of [-43,43]){c.fillStyle='#e7c68b';c.beginPath();c.arc(x,-430,4,0,Math.PI*2);c.fill();}
  c.translate(0,-420);c.rotate(-sway);c.translate(0,420);
  c.strokeStyle='#bdd8cc';c.lineWidth=3;for(let i=0;i<8;i++){c.beginPath();c.ellipse(0,-413+i*10,i%2?3:6,7,0,0,Math.PI*2);c.stroke();}
  c.strokeStyle='#233b42';c.lineWidth=10;for(const x of [-34,34]){c.beginPath();c.moveTo(0,-335);c.lineTo(x,-298);c.stroke();c.strokeStyle='#a9c5b7';c.lineWidth=2;c.stroke();c.strokeStyle='#233b42';c.lineWidth=10;}
  // Leather, seams and emblem suggest a turning cylinder, independent of its pendulum.
  c.scale(width,1);const leather=c.createLinearGradient(-57,0,57,0);leather.addColorStop(0,'#102d35');leather.addColorStop(.24,'#417f7c');leather.addColorStop(.48+turn*.12,'#57958b');leather.addColorStop(.78,'#285d63');leather.addColorStop(1,'#0c2933');
  c.fillStyle=leather;c.strokeStyle='#c5d6b1';c.lineWidth=2.5;c.beginPath();c.roundRect(-57,-302,114,252,31);c.fill();c.stroke();
  const cuff=(y:number)=>{const g=c.createLinearGradient(-55,0,55,0);g.addColorStop(0,'#95603a');g.addColorStop(.4,'#efbb70');g.addColorStop(1,'#9b633e');c.fillStyle=g;c.strokeStyle='#ffe1a0';c.lineWidth=1.5;c.beginPath();c.roundRect(-53,y,106,20,8);c.fill();c.stroke();};
  cuff(-292);cuff(-91);
  c.strokeStyle='#b9d1b58a';c.lineWidth=1;c.setLineDash([3,5]);for(const base of [-43,43]){const x=base+turn*18;c.beginPath();c.moveTo(x,-265);c.bezierCurveTo(x+turn*6,-220,x+turn*6,-150,x,-102);c.stroke();}c.setLineDash([]);
  for(const y of [-281,-81])for(const x of [-35,35]){c.fillStyle='#fff0c4';c.beginPath();c.arc(x,y,2.4,0,Math.PI*2);c.fill();}
  c.save();c.translate(turn*29,0);c.scale(1-Math.abs(turn)*.12,1);c.strokeStyle=glow?'#b9fff0':'#decd99';c.shadowColor='#88ffe0';c.shadowBlur=glow*24;c.lineWidth=3;c.beginPath();c.ellipse(-4,-218,26,32,0,0,Math.PI*2);c.stroke();c.lineWidth=1.5;c.beginPath();c.ellipse(-4,-218,16,20,0,0,Math.PI*2);c.stroke();c.fillStyle='#f0da9c';c.beginPath();c.arc(-4,-218,4,0,Math.PI*2);c.fill();c.restore();
  if(glow>0){const y=Math.max(-276,Math.min(-76,motion.hitY));c.save();c.globalAlpha=glow*.7;c.strokeStyle='#c0fff0';c.shadowColor='#69ffe3';c.shadowBlur=22*glow;c.lineWidth=3;c.beginPath();c.ellipse(-49,y,8+(1-glow)*10,13+(1-glow)*15,0,0,Math.PI*2);c.stroke();c.restore();}
  c.fillStyle='#ffffff13';c.beginPath();c.roundRect(-30+turn*12,-260,10,148,5);c.fill();c.restore();
 }
 private finishEffects(c:CanvasRenderingContext2D,s:FighterScene){
  const sign=s.playerAttacks?1:-1,color=s.playerAttacks?'#85fcff':'#ffe19a',events=fighterFinishEvents(!!s.finishCounter);
  c.save();c.scale(sign,1);
  const active=fighterPose(s,true);
  for(const name of ['frontArm','backArm'] as const){
   const limb=active.limbs[name];if(limb.power<.25)continue;
   c.save();c.globalAlpha=limb.power*.45;c.strokeStyle=color;c.lineWidth=4;c.lineCap='round';c.beginPath();
   const x=-245+active.offset.x+limb.end.x,y=limb.end.y;c.moveTo(x-55,y+15);c.quadraticCurveTo(x-27,y-20,x+7,y);c.stroke();c.restore();
  }
  for(const event of events){
   const age=s.progress-event.at;if(age<0||age>.095)continue;
   const fade=1-age/.095;
   if(event.kind==='impact'&&event.limb){
    const pose=fighterPose({...s,progress:event.at},true),hand=pose.limbs[event.limb].end;
    c.save();c.translate(-245+pose.offset.x+hand.x+14,pose.offset.y+hand.y);c.globalAlpha=fade*.9;c.strokeStyle=color;c.shadowColor=color;c.shadowBlur=12;c.lineWidth=3;
    c.beginPath();c.arc(0,0,12+(1-fade)*55,0,Math.PI*2);c.stroke();
    for(let i=0;i<12;i++){const a=i*Math.PI/6,r=10+(1-fade)*55;c.strokeStyle=i%2?color:'#fff1c0';c.beginPath();c.moveTo(Math.cos(a)*r,Math.sin(a)*r);c.lineTo(Math.cos(a)*(r+fade*18),Math.sin(a)*(r+fade*18));c.stroke();}c.restore();
   }else if(event.kind==='block'){
    const pose=fighterPose({...s,progress:event.at},true),hand=pose.limbs.frontArm.end;
    c.save();c.translate(-245+pose.offset.x+hand.x,hand.y);c.globalAlpha=fade;c.strokeStyle='#a5fff0';c.shadowColor='#65fff0';c.shadowBlur=14;c.lineWidth=5;
    c.beginPath();c.ellipse(6,0,23+(1-fade)*15,43+(1-fade)*15,0,-1.3,1.3);c.stroke();c.lineWidth=2;c.beginPath();c.moveTo(12,-18);c.lineTo(27,0);c.lineTo(12,18);c.stroke();c.restore();
   }else if(event.kind==='land'){
    const loser=fighterPose({...s,progress:event.at},false);c.save();c.globalAlpha=fade*.3;c.fillStyle='#ffe2ad';
    for(let i=0;i<8;i++){c.beginPath();c.ellipse(245-loser.offset.x+25+(i-3.5)*22*(1-fade),-6-(i%3)*8*(1-fade),13+(1-fade)*17,4+(1-fade)*10,0,0,Math.PI*2);c.fill();}c.restore();
   }
  }
  c.restore();
 }
 private figure(c:CanvasRenderingContext2D,base:number,facing:number,color:string,p:FighterPose,s:FighterScene,role:'fighter'|'referee'|'master'='fighter'){
  const noBand=role==='fighter'&&facing===1&&(s.training||s.exam)&&s.activeBelt===null;
  c.save();c.translate(base,0);c.scale(facing,1);
  c.save();const shadow=c.createRadialGradient(p.offset.x,0,5,p.offset.x,0,112);shadow.addColorStop(0,'#1b080a80');shadow.addColorStop(1,'#1b080a00');c.fillStyle=shadow;c.translate(p.offset.x,0);c.scale(1,.17);c.beginPath();c.ellipse(0,0,112,65,0,0,Math.PI*2);c.fill();c.restore();
  c.translate(p.offset.x,p.offset.y);c.translate(p.hip.x,p.hip.y);c.rotate(p.roll);c.scale(.74+.26*Math.abs(Math.cos(p.yaw)),1);c.translate(-p.hip.x,-p.hip.y);
  const body=c.createLinearGradient(-60,-280,75,0);body.addColorStop(0,'#38343e');body.addColorStop(.4,'#171b23');body.addColorStop(1,'#090d13');
  const line=(points:Point[],width:number)=>{c.lineJoin='round';c.lineCap='round';c.strokeStyle='#ffdc9d';c.lineWidth=width+3;c.beginPath();points.forEach((v,i)=>i?c.lineTo(v.x,v.y):c.moveTo(v.x,v.y));c.stroke();c.strokeStyle=body;c.lineWidth=width;c.stroke();};
  const limb=(rig:RigLimb,arm:boolean)=>{line([rig.start,rig.joint,rig.end],arm?17:21);c.fillStyle='#1b222a';c.strokeStyle='#e7c48c';c.lineWidth=1.5;c.beginPath();c.arc(rig.joint.x,rig.joint.y,arm?8:10,0,Math.PI*2);c.fill();c.stroke();c.fillStyle='#ffffff2b';c.beginPath();c.arc(rig.joint.x-2,rig.joint.y-3,arm?3:4,0,Math.PI*2);c.fill();};
  const glove=(rig:RigLimb)=>{c.save();c.translate(rig.end.x,rig.end.y);c.rotate(Math.atan2(rig.end.y-rig.joint.y,rig.end.x-rig.joint.x));c.fillStyle=color;c.strokeStyle='#08242a';c.lineWidth=2;c.beginPath();c.roundRect(-20,-12,24,24,6);c.fill();c.stroke();const g=c.createRadialGradient(1,-9,2,6,0,25);g.addColorStop(0,'#504751');g.addColorStop(1,'#11161e');c.fillStyle=g;c.strokeStyle='#ffe2ad';c.beginPath();c.ellipse(6,0,23,21,0,0,Math.PI*2);c.fill();c.stroke();c.restore();};
  const shoe=(rig:RigLimb,angle=0)=>{c.save();c.translate(rig.end.x,rig.end.y);if(p.fallen)c.rotate(-p.roll*p.fallen);else c.rotate(angle);c.fillStyle=color;c.strokeStyle='#111b21';c.lineWidth=4;c.beginPath();c.ellipse(8,0,31,13,-.06,Math.PI,Math.PI*2);c.lineTo(39,7);c.lineTo(-23,7);c.closePath();c.fill();c.stroke();c.fillStyle='#ffffff45';c.beginPath();c.ellipse(9,-5,20,4,0,0,Math.PI*2);c.fill();c.restore();};
  limb(p.limbs.backLeg,false);shoe(p.limbs.backLeg,p.feet?.backLeg??0);limb(p.limbs.backArm,true);glove(p.limbs.backArm);
  line([p.hip,{x:(p.shoulder.x+p.hip.x)*.5,y:p.hip.y-44},p.shoulder],25);
  if(role!=='fighter'){
   c.save();c.beginPath();c.moveTo(p.shoulder.x-19,p.shoulder.y+1);c.lineTo(p.shoulder.x+18,p.shoulder.y+1);c.lineTo(p.hip.x+27,p.hip.y+11);c.lineTo(p.hip.x-26,p.hip.y+11);c.closePath();c.fillStyle=role==='master'?'#f1e7cc':'#e3eee7';c.fill();c.strokeStyle='#253b3c';c.lineWidth=2;c.stroke();c.clip();
   if(role==='referee'){c.strokeStyle='#26363f';c.lineWidth=7;for(let x=-35;x<=35;x+=14){c.beginPath();c.moveTo(p.shoulder.x+x,p.shoulder.y);c.lineTo(p.hip.x+x,p.hip.y+15);c.stroke();}}
   else{c.strokeStyle='#bba782';c.lineWidth=3;c.beginPath();c.moveTo(p.shoulder.x-13,p.shoulder.y+3);c.lineTo(p.hip.x+10,p.hip.y-16);c.moveTo(p.shoulder.x+12,p.shoulder.y+3);c.lineTo(p.hip.x-14,p.hip.y-18);c.stroke();}
   c.restore();
  }
  if(!noBand){c.fillStyle=role==='master'?'#18222b':facing===1&&s.activeBelt?s.activeBelt:color;c.globalAlpha=.9;c.beginPath();c.ellipse(p.hip.x,p.hip.y-9,15,4,0,0,Math.PI*2);c.fill();c.globalAlpha=1;}
  limb(p.limbs.frontLeg,false);shoe(p.limbs.frontLeg,p.feet?.frontLeg??0);if(Math.cos(p.yaw)<=-.15){limb(p.limbs.frontArm,true);glove(p.limbs.frontArm);}
  // Ribbons, head and expression preserve the approved friendly silhouette.
  c.save();c.translate(p.head.x,p.head.y);c.rotate(p.headTilt??0);const t=s.reduced?0:s.time/1000;
  const bandColor=role==='master'?'#18222b':facing===1&&(s.training||s.exam)&&s.activeBelt?s.activeBelt:color;
  c.fillStyle=bandColor;c.strokeStyle='#08242a';c.lineWidth=2;
  if(!noBand)for(const [dy,sgn] of [[-2,-1],[9,1]]){c.beginPath();c.moveTo(-44,dy);c.bezierCurveTo(-74,dy+sgn*10,-90,dy+18+Math.sin(t*5+p.yaw)*7,-116,dy+sgn*31);c.lineTo(-101,dy+sgn*8);c.quadraticCurveTo(-75,dy-14,-44,dy-7);c.closePath();c.fill();c.stroke();}
  const head=c.createRadialGradient(-23,-24,8,2,4,60);head.addColorStop(0,'#3b333b');head.addColorStop(.65,'#191a21');head.addColorStop(1,'#10151b');c.fillStyle=head;c.strokeStyle='#ffe3a7';c.lineWidth=3;c.beginPath();c.arc(0,0,54,0,Math.PI*2);c.fill();c.stroke();
  if(!noBand){c.save();c.beginPath();c.arc(0,0,53,0,Math.PI*2);c.clip();c.rotate(-.08);c.fillStyle=bandColor;c.fillRect(-60,-36,125,23);if(role==='fighter'&&facing===1&&!s.training&&!s.exam&&s.belts?.length===5){s.belts.forEach((belt,i)=>{c.fillStyle=belt;c.fillRect(-60+i*25,-36,25,23);c.strokeStyle='#162b3199';c.lineWidth=1;c.strokeRect(-60+i*25,-36,25,23);});}c.fillStyle='#ffffff66';c.fillRect(-60,-36,125,4);c.restore();}
  const mood=p.disappointment??0;
  if(Math.cos(p.yaw)>-.15){
   c.fillStyle='#fff9e6';for(const ex of [9,35]){c.beginPath();c.ellipse(ex,2,8,p.recoil>.2||p.fallen>.45||p.blink?3:13-mood*6,0,0,Math.PI*2);c.fill();if(p.recoil<=.2&&p.fallen<=.45&&!p.blink){c.fillStyle='#102029';c.beginPath();c.ellipse(ex+3,3+mood*5,3.5,8-mood*3,0,0,Math.PI*2);c.fill();c.fillStyle='#fff9e6';}}
   c.strokeStyle='#fff8e4';c.lineCap='round';c.lineWidth=3.5;c.beginPath();c.moveTo(2,role==='fighter'?-19+mood*8:-17);c.lineTo(16,role==='fighter'?-15-mood*5:-17);c.moveTo(30,role==='fighter'?-15-mood*5:-17);c.lineTo(44,role==='fighter'?-20+mood*8:-17);c.stroke();
   if(mood>.15){c.strokeStyle='#efb39a';c.lineWidth=3;c.beginPath();c.moveTo(14,32);c.quadraticCurveTo(22,24,30,32);c.stroke();}else{c.fillStyle='#efb39a';c.beginPath();c.ellipse(22,25,p.recoil>.2?5:9,5,.1,0,Math.PI);c.fill();}
  }else if(!noBand){c.fillStyle=bandColor;c.beginPath();c.roundRect(-12,-25,24,18,5);c.fill();}
  if(role==='master'){c.fillStyle='#eee6d0';c.strokeStyle='#b7ad94';c.lineWidth=1.5;c.beginPath();c.moveTo(-2,25);c.quadraticCurveTo(22,39,45,24);c.quadraticCurveTo(40,57,20,66);c.quadraticCurveTo(2,56,-2,25);c.fill();c.stroke();c.strokeStyle='#fff5df';c.lineWidth=5;c.beginPath();c.moveTo(2,-17);c.lineTo(17,-18);c.moveTo(29,-18);c.lineTo(44,-17);c.stroke();}
  c.restore();
  // Near-side glove protects the cheek in front of the head, not hidden behind it.
  if(Math.cos(p.yaw)>-.15){limb(p.limbs.frontArm,true);glove(p.limbs.frontArm);}
  if((p.recoil>.25||p.fallen>.45)&&!s.reduced){c.save();c.globalAlpha=Math.max(p.recoil,p.fallen*.65)*.55;c.strokeStyle='#ffe8a6';c.lineWidth=2;for(let i=0;i<3;i++){const a=s.time/180+i*2.1,x=p.head.x+Math.cos(a)*68,y=p.head.y-50+Math.sin(a)*13;c.beginPath();c.moveTo(x-4,y);c.lineTo(x+4,y);c.moveTo(x,y-4);c.lineTo(x,y+4);c.stroke();}c.restore();}
  c.restore();
 }
}
