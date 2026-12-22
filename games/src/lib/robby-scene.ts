import * as THREE from 'three';
import {type RobbySnapshot} from './robby-engine';
/** A frontal cutaway: XY is the puzzle, Z is decorative depth only. */
export function createRobbyScene(canvas:HTMLCanvasElement,host:HTMLElement,initial:RobbySnapshot){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));renderer.outputColorSpace=THREE.SRGBColorSpace;
 const scene=new THREE.Scene();scene.background=new THREE.Color('#07151d');
 const camera=new THREE.OrthographicCamera(-9,9,6.2,-6.2,.1,80);camera.position.set(0,0,25);camera.lookAt(0,0,0);
 scene.add(new THREE.AmbientLight('#a9d8e6',2.2));
 const key=new THREE.DirectionalLight('#fff0cb',3.3);key.position.set(-5,8,12);scene.add(key);
 const fill=new THREE.DirectionalLight('#63ccff',1.8);fill.position.set(8,-2,7);scene.add(fill);
 const world=new THREE.Group();scene.add(world);
 const materials=new Set<THREE.Material>(),geometries=new Set<THREE.BufferGeometry>();
 function mat(color:string,metalness=.1,roughness=.65,emissive?:string){const m=new THREE.MeshStandardMaterial({color,metalness,roughness,emissive:emissive??'#000000',emissiveIntensity:emissive?.length?1.4:0});materials.add(m);return m;}
 const metal=mat('#758b92',.7,.44),dark=mat('#152c38',.65,.4),silver=mat('#b4c7cd',.75,.3),amber=mat('#ffbb50',.15,.3,'#ff9d27'),cyan=mat('#71f5ff',.1,.2,'#15bacd'),pink=mat('#ff6eae',.2,.25,'#d72b70'),ivory=mat('#e3dfc5',.45,.38),visor=mat('#082a3a',.6,.15);
 function geo<G extends THREE.BufferGeometry>(g:G):G{geometries.add(g);return g;}
 const unitBox=geo(new THREE.BoxGeometry(1,1,1)),sphere=geo(new THREE.SphereGeometry(1,18,12));
 function bevel(w:number,h:number,depth:number,r=.06){
  const s=new THREE.Shape(),x=-w/2,y=-h/2;
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  const g=geo(new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:1,curveSegments:3}));g.translate(0,0,-depth/2);return g;
 }
 pink.emissiveIntensity=.65;
 const tileGeo=bevel(.93,.93,.42),panelGeo=bevel(.965,.965,.08,.04),lumpGeo=geo(new THREE.IcosahedronGeometry(.12,0));
 const tileUV=tileGeo.getAttribute('uv');for(let i=0;i<tileUV.count;i++)tileUV.setXY(i,(tileUV.getX(i)+.465)/.93,(tileUV.getY(i)+.465)/.93);
 function mesh(g:THREE.BufferGeometry,m:THREE.Material,parent:THREE.Object3D,x=0,y=0,z=0){const object=new THREE.Mesh(g,m);object.position.set(x,y,z);parent.add(object);return object;}
 function box(parent:THREE.Object3D,m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number){const o=mesh(unitBox,m,parent,x,y,z);o.scale.set(w,h,d);return o;}
 const pos=(x:number,y:number)=>[x-(initial.width-1)/2,(initial.height-1)/2-y] as const;
 const dummy=new THREE.Object3D(),tileCount=initial.tiles.length;
 const panels=new THREE.InstancedMesh(panelGeo,dark,tileCount);world.add(panels);
 const mossMaterial=mat('#69872f',.03,.96),lumpMaterial=mat('#92ad3a',0,1);
 // Local procedural texture: no image downloads or repeated diagonal fronds.
 const mossCanvas=document.createElement('canvas');mossCanvas.width=mossCanvas.height=128;
 const ctx=mossCanvas.getContext('2d')!;ctx.fillStyle='#b9b9b9';ctx.fillRect(0,0,128,128);
 const hash=(n:number)=>{let v=(n+1)*374761393;v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295;};
 for(let i=0;i<1800;i++){const light=Math.floor(90+hash(i*7)*145);ctx.fillStyle=`rgb(${light},${light},${light})`;ctx.beginPath();ctx.ellipse(hash(i*3)*128,hash(i*3+1)*128,.5+hash(i)*2.8,.5+hash(i+8)*2.1,hash(i+9)*6.28,0,Math.PI*2);ctx.fill();}
 const mossTexture=new THREE.CanvasTexture(mossCanvas);mossTexture.colorSpace=THREE.SRGBColorSpace;mossMaterial.map=mossTexture;
 const moss=new THREE.InstancedMesh(tileGeo,mossMaterial,tileCount),lumps=new THREE.InstancedMesh(lumpGeo,lumpMaterial,tileCount*7);world.add(moss,lumps);
 const scratch=new THREE.Color();
 initial.tiles.forEach((tile,index)=>{
  const x=index%initial.width,y=Math.floor(index/initial.width),[wx,wy]=pos(x,y);
  dummy.position.set(wx,wy,-.35);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();panels.setMatrixAt(index,dummy.matrix);
  if(tile==='wall'){
   mesh(tileGeo,metal,world,wx,wy,.03);
   box(world,dark,wx,wy,.255,.69,.65,.03);
   box(world,metal,wx,wy,.28,.62,.56,.05);
   if((x+y)%3===0)box(world,amber,wx,wy-.19,.32,.32,.045,.04);
   for(const dx of [-.32,.32])box(world,silver,wx+dx,wy+.31,.28,.045,.045,.04);
  }
  moss.setColorAt(index,scratch.setHSL(.19+(index%7)*.004,.48,.30+(index%5)*.018));
 });panels.instanceMatrix.needsUpdate=true;
 let lastTiles:readonly string[]=[];
 function updateMoss(state:RobbySnapshot){
  if(state.tiles.every((tile,i)=>tile===lastTiles[i]))return;
  state.tiles.forEach((tile,index)=>{
   const alive=tile==='moss'||tile==='heart',[wx,wy]=pos(index%state.width,Math.floor(index/state.width));
   dummy.rotation.set(0,0,0);dummy.position.set(wx,wy,.025);dummy.scale.setScalar(alive?1:0);dummy.updateMatrix();moss.setMatrixAt(index,dummy.matrix);
   for(let j=0;j<7;j++){
    const seed=index*13+j*31;dummy.position.set(wx+(hash(seed)-.5)*.76,wy+(hash(seed+23)-.5)*.76,.27);dummy.rotation.set(seed%5,seed%7,seed%3);dummy.scale.setScalar(alive?.55+(seed%5)*.16:0);dummy.updateMatrix();lumps.setMatrixAt(index*7+j,dummy.matrix);
   }
  });moss.instanceMatrix.needsUpdate=true;lumps.instanceMatrix.needsUpdate=true;lastTiles=[...state.tiles];
 }
 const heartShape=new THREE.Shape();heartShape.moveTo(0,-.25);heartShape.bezierCurveTo(-.5,.04,-.35,.47,0,.24);heartShape.bezierCurveTo(.35,.47,.5,.04,0,-.25);
 const heartGeo=geo(new THREE.ExtrudeGeometry(heartShape,{depth:.13,bevelEnabled:true,bevelSize:.04,bevelThickness:.035,bevelSegments:2,curveSegments:8}));
 const hearts=new Map<number,THREE.Mesh>();initial.tiles.forEach((tile,i)=>{if(tile==='heart'){const [x,y]=pos(i%initial.width,Math.floor(i/initial.width));hearts.set(i,mesh(heartGeo,pink,world,x,y,.35));}});
 const dynamic=new Map<number,THREE.Group>();
 const ringGeo=geo(new THREE.TorusGeometry(.35,.026,6,24));
 for(const object of initial.objects){
  const g=new THREE.Group();world.add(g);dynamic.set(object.id,g);
  if(object.kind==='rock'){
   const rock=mesh(sphere,silver,g);rock.scale.setScalar(.405);
   for(const angle of [0,Math.PI/2]){const ring=mesh(ringGeo,dark,g);ring.rotation.y=angle+.35;ring.rotation.x=.45;ring.scale.setScalar(1.13);}
   box(g,cyan,0,.15,.378,.15,.025,.02);
  }else{
   const balloon=mesh(sphere,mat('#48cbd8',.45,.25,'#14626c'),g);balloon.scale.set(.32,.36,.25);
   mesh(ringGeo,cyan,g,0,0,.04).scale.set(.9,1,1);
   box(g,amber,0,-.36,0,.12,.12,.15);box(g,cyan,0,-.46,0,.05,.08,.05);
   const shine=mesh(sphere,cyan,g,-.12,.15,.21);shine.scale.set(.055,.1,.025);
  }
 }
 // Entire robot including hands, feet and antenna fits in < .9 x .94 cells.
 const robot=new THREE.Group();world.add(robot);
 const headGeo=bevel(.51,.32,.28,.08),bodyGeo=bevel(.34,.30,.23,.06),visorGeo=bevel(.40,.21,.045,.065);
 mesh(headGeo,ivory,robot,0,.20,.27);mesh(visorGeo,visor,robot,0,.20,.44);
 for(const x of [-.105,.105])box(robot,cyan,x,.205,.48,.05,.105,.025);
 mesh(bodyGeo,ivory,robot,0,-.14,.24);box(robot,dark,0,-.13,.37,.22,.15,.025);box(robot,amber,0,-.13,.39,.09,.04,.025);
 for(const side of [-1,1]){
  const ear=mesh(sphere,metal,robot,side*.285,.2,.26);ear.scale.set(.055,.09,.075);
  box(robot,cyan,side*.31,.2,.32,.025,.09,.04);
  box(robot,metal,side*.235,-.11,.25,.07,.17,.08);box(robot,ivory,side*.28,-.20,.29,.085,.075,.09);
  box(robot,dark,side*.10,-.335,.24,.085,.10,.10);box(robot,ivory,side*.105,-.40,.29,.14,.08,.19);
 }
 box(robot,metal,0,.41,.26,.025,.07,.025);mesh(sphere,cyan,robot,0,.46,.26).scale.setScalar(.025);
 const robotSize=new THREE.Box3().setFromObject(robot).getSize(new THREE.Vector3());
 const exitCell=initial.tiles.indexOf('exit'),[ex,ey]=pos(exitCell%initial.width,Math.floor(exitCell/initial.width)),exitGroup=new THREE.Group();exitGroup.position.set(ex,ey,.1);world.add(exitGroup);
 mesh(tileGeo,metal,exitGroup);box(exitGroup,visor,0,0,.24,.73,.77,.08);
 const portalMaterial=mat('#56786a',.3,.3),portal=new THREE.Group();exitGroup.add(portal);
 for(const x of [-.30,.30])box(portal,portalMaterial,x,0,.32,.055,.65,.055);
 for(const y of [-.30,.30])box(portal,portalMaterial,0,y,.32,.60,.055,.055);
 for(const side of [-1,1]){const bar=box(portal,portalMaterial,side*.09,.02,.34,.06,.25,.04);bar.rotation.z=side*.75;}
 // Outer conduits and restrained indicator lights give the cutaway a workshop frame.
 for(const side of [-1,1]){
  box(world,metal,side*(initial.width/2+.12),0,-.02,.16,initial.height+.35,.35);
  for(const y of [-3.6,0,3.6])box(world,cyan,side*(initial.width/2+.13),y,.2,.07,.64,.06);
 }
 const leaves=new THREE.InstancedMesh(geo(new THREE.IcosahedronGeometry(.11,0)),lumpMaterial,100);world.add(leaves);
 for(let i=0;i<100;i++){const side=i%2?1:-1;dummy.position.set(side*(initial.width/2-.28)+(i%5)*.045,initial.height/2-.7-(i%19)*.17,.35);dummy.rotation.set(0,0,i);dummy.scale.set(.65,1.7,.5);dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix);}leaves.instanceMatrix.needsUpdate=true;
 const particles=Array.from({length:24},()=>{const p=mesh(lumpGeo,lumpMaterial,world);p.visible=false;return {mesh:p,life:0,vx:0,vy:0};});let particleIndex=0,lastMoves=-1,lastHearts=-1;
 let initialized=false,lastTime=0;const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function draw(state:RobbySnapshot,now=0,animate=false){
  const dt=lastTime?Math.min(.05,Math.max(0,(now-lastTime)/1000)):0;lastTime=now;updateMoss(state);
  const speed=!initialized||!animate||reduced.matches?1:1-Math.exp(-dt*30);
  const [rx,ry]=pos(state.player.x,state.player.y);robot.position.x+=(rx-robot.position.x)*speed;robot.position.y+=(ry-robot.position.y)*speed;
  robot.visible=state.phase!=='lost'||!animate;robot.rotation.z=0;
  for(const ob of state.objects){const g=dynamic.get(ob.id)!;const [x,y]=pos(ob.x,ob.y);g.position.x+=(x-g.position.x)*speed;g.position.y+=(y-g.position.y)*speed;g.position.z=.29;}
  for(const [index,heart] of hearts){heart.visible=state.tiles[index]==='heart';heart.rotation.y=animate&&!reduced.matches?Math.sin(now*.0018+index)*.18:0;}
  const unlocked=state.hearts===state.total;portalMaterial.color.set(unlocked?'#98ff80':'#617d74');portalMaterial.emissive.set(unlocked?'#45c531':'#0a1a14');portalMaterial.emissiveIntensity=unlocked?1.7:0;
  if(animate&&!reduced.matches&&initialized&&state.moves!==lastMoves){
   const color=state.hearts>lastHearts?pink:lumpMaterial;
   for(let i=0;i<6;i++){const p=particles[particleIndex++%particles.length];p.mesh.material=color;p.mesh.position.set(rx+(i%3-.9)*.13,ry,.55);p.mesh.scale.setScalar(.22+(i%2)*.10);p.life=.35;p.vx=(i-2.5)*.65;p.vy=.8+(i%3)*.25;p.mesh.visible=true;}
  }
  for(const p of particles){if(!animate||reduced.matches){p.life=0;p.mesh.visible=false;continue;}p.life-=dt;p.mesh.visible=p.life>0;if(p.life>0){p.mesh.position.x+=p.vx*dt;p.mesh.position.y+=p.vy*dt;p.vy-=5*dt;}}
  lastMoves=state.moves;lastHearts=state.hearts;initialized=true;renderer.render(scene,camera);
 }
 function resize(){const {width,height}=host.getBoundingClientRect();if(!width||!height)return;renderer.setSize(width,height,false);const aspect=width/height,vw=initial.width+.9,vh=initial.height+.6,h=Math.max(vh,vw/aspect),w=h*aspect;camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix();renderer.render(scene,camera);}
 const observer=new ResizeObserver(resize);observer.observe(host);resize();draw(initial);
 return {renderer,draw,robotSize,dispose(){observer.disconnect();renderer.setAnimationLoop(null);for(const g of geometries)g.dispose();for(const m of materials)m.dispose();mossTexture.dispose();renderer.dispose();}};
}
