import {fighterPose,fighterMove,fighterFinishEvents,type FighterScene,type FighterPose,type RigLimb,type LimbName,type Point} from './calcu-fighter-motion';
export type {FighterScene} from './calcu-fighter-motion';
/** Warm illustrated stick figures with a fixed-length, two-bone limb rig. */
export class FighterRenderer {
 private ctx:CanvasRenderingContext2D;private observer:ResizeObserver;private lastDraw='';
 constructor(private canvas:HTMLCanvasElement){this.ctx=canvas.getContext('2d')!;this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas);this.resize();}
 private resize(){this.lastDraw='';const d=Math.min(devicePixelRatio||1,2),r=this.canvas.getBoundingClientRect();this.canvas.width=Math.max(1,Math.round(r.width*d));this.canvas.height=Math.max(1,Math.round(r.height*d));}
 dispose(){this.observer.disconnect();}
 draw(scene:FighterScene){
  const stamp=scene.reduced?'still':`${Math.floor(scene.progress*100)}:${Math.floor(scene.time/33)}`;
  const key=`${scene.mode}:${scene.playerAttacks}:${scene.move}:${!!scene.finishCounter}:${!!scene.training}:${scene.belts?.join(',')}:${scene.activeBelt}:${stamp}`;if(key===this.lastDraw)return;this.lastDraw=key;
  const c=this.ctx,w=this.canvas.width,h=this.canvas.height;c.clearRect(0,0,w,h);
  const scale=Math.min(w/(w/h<1.6?820:1450),h/510);c.save();c.translate(w/2,h*.87);c.scale(scale,scale);
  const left=fighterPose(scene,scene.playerAttacks),right=fighterPose(scene,!scene.playerAttacks,1.7);
  if(scene.training&&scene.mode==='attack'&&!scene.playerAttacks){const p=scene.progress,smooth=(n:number)=>{const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t);};left.offset.x+=285*smooth(p/.24)*(1-smooth((p-.77)/.23));}
  this.figure(c,-245,1,'#16dce7',left,scene);if(scene.training)this.dummy(c,scene);else this.figure(c,245,-1,'#ffb32e',right,scene);
  if(!scene.reduced&&scene.mode==='attack'){if(!scene.training||scene.playerAttacks)this.combatEffects(c,scene);}
  if(!scene.reduced&&scene.mode==='finish')this.finishEffects(c,scene);
  if(!scene.reduced&&((scene.mode==='finish'&&scene.progress>.79)||(scene.training&&scene.trainingAward&&scene.mode==='bow'))){
   const p=scene.training?scene.progress:(scene.progress-.79)/.21;for(let i=0;i<32;i++){const a=i*2.399,x=Math.cos(a)*p*550,y=-200-Math.sin(i*1.7)*p*180+p*p*200;c.fillStyle=i%2?'#ffcf6a':'#5cf5ed';c.globalAlpha=Math.sin(Math.PI*p);c.save();c.translate(x,y);c.rotate(p*8+i);c.fillRect(-3,-6,6,12);c.restore();}c.globalAlpha=1;
  }
  c.restore();
 }
 private combatEffects(c:CanvasRenderingContext2D,s:FighterScene){
  const move=fighterMove(s.move),sign=s.playerAttacks?1:-1,color=s.playerAttacks?'#85fcff':'#ffe19a',pose=fighterPose(s,true);
  c.save();c.scale(sign,1);
  // Short arcs follow the actual animated hands/feet, not a screen-wide flash.
  for(const name of ['frontArm','backArm','frontLeg','backLeg'] as LimbName[]){
   const limb=pose.limbs[name];if(limb.power<.18)continue;
   const x=-245+pose.offset.x+limb.end.x,y=pose.offset.y+limb.end.y;
   c.save();c.globalAlpha=limb.power*.6;c.strokeStyle=color;c.shadowColor=color;c.shadowBlur=10;c.lineCap='round';c.lineWidth=name.endsWith('Leg')?7:4;c.beginPath();c.moveTo(x-80*limb.power,y+22);c.quadraticCurveTo(x-35,y-30,x+8,y);c.stroke();c.restore();
  }
  for(const strike of move.strikes){
   const age=s.progress-strike.at;if(age<0||age>.19)continue;
   const peak=fighterPose({...s,progress:strike.at},true),contact=peak.limbs[strike.limb].end;
   const x=-245+peak.offset.x+contact.x+14,y=peak.offset.y+contact.y;
   const p=age/.19,alpha=(1-p)*.85;c.save();c.translate(x,y);c.globalAlpha=alpha;c.strokeStyle=color;c.lineWidth=3;c.shadowColor=color;c.shadowBlur=10;
   c.beginPath();c.ellipse(0,0,12+p*48,9+p*37,-.3,0,Math.PI*2);c.stroke();
   for(let i=0;i<12;i++){const a=i*2.399+strike.at,r=8+p*(30+i%3*13);c.strokeStyle=i%3?'#fff0bd':color;c.lineWidth=i%3?2:4;c.beginPath();c.moveTo(Math.cos(a)*r,Math.sin(a)*r);c.lineTo(Math.cos(a)*(r+6+13*(1-p)),Math.sin(a)*(r+6+13*(1-p)));c.stroke();}
   if(p<.32){c.fillStyle='#fff7d3';c.globalAlpha=(1-p/.32)*.65;c.beginPath();for(let i=0;i<12;i++){const a=i*Math.PI/6,r=i%2?7:23;i?c.lineTo(Math.cos(a)*r,Math.sin(a)*r):c.moveTo(Math.cos(a)*r,Math.sin(a)*r);}c.closePath();c.fill();}c.restore();
  }
  if(move.jump>0&&s.progress>.79&&s.progress<.99){const p=(s.progress-.79)/.2;c.save();c.globalAlpha=(1-p)*.22;c.fillStyle='#ffe1a3';for(let i=0;i<7;i++){c.beginPath();c.ellipse(-225+pose.offset.x+(i-3)*20*p,-4-i%2*10*p,10+p*13,3+p*6,0,0,Math.PI*2);c.fill();}c.restore();}
  c.restore();
 }
 private dummy(c:CanvasRenderingContext2D,s:FighterScene){
  const c0=Math.max(0,Math.min(1,s.progress)),smooth=(n:number)=>{const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t);},strikes=fighterMove(s.move).strikes;
  let angle=s.reduced?0:Math.sin(s.time/1400)*.05;
  if(s.mode==='attack'&&!s.reduced){
   if(s.playerAttacks)angle=strikes.reduce((n,hit)=>n+smooth((c0-hit.at)/.24)*Math.PI*2,0);
   else{let previous=0,index=0;for(const hit of strikes){if(c0<=hit.at){angle=(index+(c0-previous)/(hit.at-previous))*Math.PI*2;break;}previous=hit.at;index++;angle=index*Math.PI*2+(c0-previous)*9;}
   }
  }
  c.save();c.translate(210,0);c.fillStyle='#080d1a55';c.beginPath();c.ellipse(0,0,100,14,0,0,Math.PI*2);c.fill();
  const wood=c.createLinearGradient(-40,0,40,0);wood.addColorStop(0,'#613c25');wood.addColorStop(.24,'#c89a59');wood.addColorStop(.55,'#966332');wood.addColorStop(1,'#543322');
  c.fillStyle=wood;c.strokeStyle='#f0c687';c.lineWidth=2;c.beginPath();c.roundRect(-58,-20,116,22,6);c.fill();c.stroke();
  c.fillStyle='#756d4c';c.beginPath();c.roundRect(-32,-42,64,28,5);c.fill();c.stroke();
  c.fillStyle=wood;c.beginPath();c.roundRect(-30,-291,60,258,20);c.fill();c.stroke();
  c.strokeStyle='#422b2366';c.lineWidth=1.5;for(let i=0;i<6;i++){c.beginPath();c.moveTo(-20+i*8,-278);c.bezierCurveTo(-31+i*8,-225,-9+i*8,-135,-20+i*8,-45);c.stroke();}
  c.fillStyle='#d5ac68';c.strokeStyle='#6b472b';c.beginPath();c.ellipse(0,-290,28,10,0,0,Math.PI*2);c.fill();c.stroke();c.beginPath();c.ellipse(0,-290,17,5,0,0,Math.PI*2);c.stroke();
  c.strokeStyle='#292d29';c.lineWidth=8;for(const y of [-268,-142,-55]){c.beginPath();c.moveTo(-28,y);c.lineTo(28,y);c.stroke();}
  const arm=(y:number,a:number,length:number)=>{const x=Math.cos(a)*length,depth=Math.sin(a)*11;c.strokeStyle='#f0cf9a';c.lineWidth=22;c.lineCap='round';c.beginPath();c.moveTo(0,y);c.lineTo(x,y+depth);c.stroke();c.strokeStyle='#9e6d3d';c.lineWidth=18;c.stroke();c.fillStyle='#285658';c.strokeStyle='#9fddd0';c.lineWidth=2;c.beginPath();c.ellipse(x,y+depth,19,23,0,0,Math.PI*2);c.fill();c.stroke();c.fillStyle='#67bcb030';c.beginPath();c.ellipse(x-4,y+depth-6,9,10,0,0,Math.PI*2);c.fill();};
  arm(-178,angle+2.1,100);arm(-225,angle+Math.PI,166);arm(-225,angle,92);
  c.fillStyle='#e7c68b';c.strokeStyle='#50432e';c.lineWidth=2;c.beginPath();c.arc(0,-225,15,0,Math.PI*2);c.fill();c.stroke();c.beginPath();c.arc(0,-225,5,0,Math.PI*2);c.stroke();
  c.restore();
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
 private figure(c:CanvasRenderingContext2D,base:number,facing:number,color:string,p:FighterPose,s:FighterScene){
  c.save();c.translate(base,0);c.scale(facing,1);
  c.save();const shadow=c.createRadialGradient(p.offset.x,0,5,p.offset.x,0,112);shadow.addColorStop(0,'#1b080a80');shadow.addColorStop(1,'#1b080a00');c.fillStyle=shadow;c.translate(p.offset.x,0);c.scale(1,.17);c.beginPath();c.ellipse(0,0,112,65,0,0,Math.PI*2);c.fill();c.restore();
  c.translate(p.offset.x,p.offset.y);c.translate(p.hip.x,p.hip.y);c.rotate(p.roll);c.scale(.74+.26*Math.abs(Math.cos(p.yaw)),1);c.translate(-p.hip.x,-p.hip.y);
  const body=c.createLinearGradient(-60,-280,75,0);body.addColorStop(0,'#38343e');body.addColorStop(.4,'#171b23');body.addColorStop(1,'#090d13');
  const line=(points:Point[],width:number)=>{c.lineJoin='round';c.lineCap='round';c.strokeStyle='#ffdc9d';c.lineWidth=width+3;c.beginPath();points.forEach((v,i)=>i?c.lineTo(v.x,v.y):c.moveTo(v.x,v.y));c.stroke();c.strokeStyle=body;c.lineWidth=width;c.stroke();};
  const limb=(rig:RigLimb,arm:boolean)=>{line([rig.start,rig.joint,rig.end],arm?17:21);c.fillStyle='#1b222a';c.strokeStyle='#e7c48c';c.lineWidth=1.5;c.beginPath();c.arc(rig.joint.x,rig.joint.y,arm?8:10,0,Math.PI*2);c.fill();c.stroke();c.fillStyle='#ffffff2b';c.beginPath();c.arc(rig.joint.x-2,rig.joint.y-3,arm?3:4,0,Math.PI*2);c.fill();};
  const glove=(rig:RigLimb)=>{c.save();c.translate(rig.end.x,rig.end.y);c.rotate(Math.atan2(rig.end.y-rig.joint.y,rig.end.x-rig.joint.x));c.fillStyle=color;c.strokeStyle='#08242a';c.lineWidth=2;c.beginPath();c.roundRect(-20,-12,24,24,6);c.fill();c.stroke();const g=c.createRadialGradient(1,-9,2,6,0,25);g.addColorStop(0,'#504751');g.addColorStop(1,'#11161e');c.fillStyle=g;c.strokeStyle='#ffe2ad';c.beginPath();c.ellipse(6,0,23,21,0,0,Math.PI*2);c.fill();c.stroke();c.restore();};
  const shoe=(rig:RigLimb)=>{c.save();c.translate(rig.end.x,rig.end.y);if(p.fallen)c.rotate(-p.roll*p.fallen);if(rig.power>.12)c.rotate(Math.atan2(rig.end.y-rig.joint.y,rig.end.x-rig.joint.x)*rig.power);c.fillStyle=color;c.strokeStyle='#111b21';c.lineWidth=4;c.beginPath();c.ellipse(8,0,31,13,-.06,Math.PI,Math.PI*2);c.lineTo(39,7);c.lineTo(-23,7);c.closePath();c.fill();c.stroke();c.fillStyle='#ffffff45';c.beginPath();c.ellipse(9,-5,20,4,0,0,Math.PI*2);c.fill();c.restore();};
  limb(p.limbs.backLeg,false);shoe(p.limbs.backLeg);limb(p.limbs.backArm,true);glove(p.limbs.backArm);
  line([p.hip,{x:(p.shoulder.x+p.hip.x)*.5,y:p.hip.y-44},p.shoulder],25);
  c.fillStyle=facing===1&&s.activeBelt?s.activeBelt:color;c.globalAlpha=.9;c.beginPath();c.ellipse(p.hip.x,p.hip.y-9,15,4,0,0,Math.PI*2);c.fill();c.globalAlpha=1;
  limb(p.limbs.frontLeg,false);shoe(p.limbs.frontLeg);limb(p.limbs.frontArm,true);glove(p.limbs.frontArm);
  // Ribbons, head and expression preserve the approved friendly silhouette.
  c.save();c.translate(p.head.x,p.head.y);const t=s.reduced?0:s.time/1000;
  const bandColor=facing===1&&s.training&&s.activeBelt?s.activeBelt:color;
  c.fillStyle=bandColor;c.strokeStyle='#08242a';c.lineWidth=2;
  for(const [dy,sgn] of [[-2,-1],[9,1]]){c.beginPath();c.moveTo(-44,dy);c.bezierCurveTo(-74,dy+sgn*10,-90,dy+18+Math.sin(t*5+p.yaw)*7,-116,dy+sgn*31);c.lineTo(-101,dy+sgn*8);c.quadraticCurveTo(-75,dy-14,-44,dy-7);c.closePath();c.fill();c.stroke();}
  const head=c.createRadialGradient(-23,-24,8,2,4,60);head.addColorStop(0,'#3b333b');head.addColorStop(.65,'#191a21');head.addColorStop(1,'#10151b');c.fillStyle=head;c.strokeStyle='#ffe3a7';c.lineWidth=3;c.beginPath();c.arc(0,0,54,0,Math.PI*2);c.fill();c.stroke();
  c.save();c.beginPath();c.arc(0,0,53,0,Math.PI*2);c.clip();c.rotate(-.08);c.fillStyle=bandColor;c.fillRect(-60,-36,125,23);if(facing===1&&!s.training&&s.belts?.length===5){s.belts.forEach((belt,i)=>{c.fillStyle=belt;c.fillRect(-60+i*25,-36,25,23);c.strokeStyle='#162b3199';c.lineWidth=1;c.strokeRect(-60+i*25,-36,25,23);});}c.fillStyle='#ffffff66';c.fillRect(-60,-36,125,4);c.restore();
  if(Math.cos(p.yaw)>-.15){
   c.fillStyle='#fff9e6';for(const ex of [9,35]){c.beginPath();c.ellipse(ex,2,8,p.recoil>.2||p.fallen>.45||p.blink?3:13,0,0,Math.PI*2);c.fill();if(p.recoil<=.2&&p.fallen<=.45&&!p.blink){c.fillStyle='#102029';c.beginPath();c.ellipse(ex+3,3,3.5,8,0,0,Math.PI*2);c.fill();c.fillStyle='#fff9e6';}}
   c.strokeStyle='#fff8e4';c.lineCap='round';c.lineWidth=3.5;c.beginPath();c.moveTo(2,-19);c.lineTo(16,-15);c.moveTo(30,-15);c.lineTo(44,-20);c.stroke();
   c.fillStyle='#efb39a';c.beginPath();c.ellipse(22,25,p.recoil>.2?5:9,5,.1,0,Math.PI);c.fill();
  }else{c.fillStyle=bandColor;c.beginPath();c.roundRect(-12,-25,24,18,5);c.fill();}
  c.restore();
  if((p.recoil>.25||p.fallen>.45)&&!s.reduced){c.save();c.globalAlpha=Math.max(p.recoil,p.fallen*.65)*.55;c.strokeStyle='#ffe8a6';c.lineWidth=2;for(let i=0;i<3;i++){const a=s.time/180+i*2.1,x=p.head.x+Math.cos(a)*68,y=p.head.y-50+Math.sin(a)*13;c.beginPath();c.moveTo(x-4,y);c.lineTo(x+4,y);c.moveTo(x,y-4);c.lineTo(x,y+4);c.stroke();}c.restore();}
  c.restore();
 }
}
