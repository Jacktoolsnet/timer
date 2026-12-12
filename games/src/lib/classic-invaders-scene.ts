import * as T from 'three';
import {orientClassicBattle,positionClassicCockpit,classicStackPoint,CLASSIC_SPACE_LATERAL_SCALE} from './classic-invaders-view.ts';
import {createClassicSpace} from './classic-invaders-space.ts';
import {FIELD_HALF,PLAYER_Z,INVASION_Z,BONUS_Z,type ClassicRun} from './classic-invaders-engine.ts';
/** One unchanged simulation: volumetric cockpit and independent tactical overview. */
export function createClassicScene(canvas:HTMLCanvasElement,stage:HTMLElement){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 const scene=new T.Scene();const battle=new T.Group(),board=new T.Group();scene.add(battle);battle.add(board);orientClassicBattle(battle);board.position.z=-PLAYER_Z;scene.background=new T.Color('#030817');const mapCamera=new T.OrthographicCamera(-24,24,24,-24,.1,350);const camera=new T.PerspectiveCamera(72,1,.1,350);const mapSlot=stage.querySelector<HTMLElement>('#classic-map-view')!;let width=1,height=1,mapRect={x:0,y:0,w:1,h:1};
 battle.updateMatrixWorld(true);mapCamera.position.set(0,60,35).applyMatrix4(board.matrixWorld);mapCamera.up.set(0,1,0).transformDirection(board.matrixWorld);mapCamera.lookAt(new T.Vector3(0,0,-2.5).applyMatrix4(board.matrixWorld));
 scene.add(new T.HemisphereLight('#a9d9ff','#251b42',2.5));const sun=new T.DirectionalLight('#e4f6ff',3);sun.position.set(-15,35,20);scene.add(sun);const underLight=new T.DirectionalLight('#8ad9ff',2.2);underLight.position.set(5,-20,12);scene.add(underLight);
 const metal=(color:string,glow?:string)=>new T.MeshStandardMaterial({color,roughness:.5,metalness:.55,emissive:glow??'#000',emissiveIntensity:glow?.4:0});
 const navy=metal('#172a41'),silver=metal('#a2c2d6'),cyan=new T.MeshBasicMaterial({color:'#75f5ff',toneMapped:false}),pink=new T.MeshBasicMaterial({color:'#ff8fd7',toneMapped:false}),gold=new T.MeshBasicMaterial({color:'#ffd38c',toneMapped:false});
 const mesh=(g:T.BufferGeometry,m:T.Material,parent:T.Object3D=board)=>{const o=new T.Mesh(g,m);parent.add(o);return o;};
 const deck=mesh(new T.BoxGeometry(34,.65,45),metal('#0a182a'));deck.position.set(0,-.65,-2.5);
 const grid=new T.GridHelper(34,34,'#1b5872','#102e45');grid.position.set(0,-.31,-2.5);grid.scale.z=45/34;board.add(grid);
 const borders:T.Mesh[]=[];
 for(const x of [-17,17]){const rail=mesh(new T.BoxGeometry(.07,.06,45),cyan);rail.position.set(x,-.25,-2.5);borders.push(rail);}
 for(const z of [-25,20]){const rail=mesh(new T.BoxGeometry(34,.06,.07),cyan);rail.position.set(0,-.25,z);borders.push(rail);}
 for(let x=-15;x<16;x+=2){const warning=mesh(new T.BoxGeometry(1,.035,.075),gold);warning.position.set(x,-.22,INVASION_Z);borders.push(warning);}
 // An uninteractive station/planet backdrop preserves the space setting without hiding the threats.
 const station=mesh(new T.IcosahedronGeometry(9,3),metal('#1c324f'));station.position.set(29,-14,-36);
 const stationWire=new T.LineSegments(new T.WireframeGeometry(new T.IcosahedronGeometry(9.03,2)),new T.LineBasicMaterial({color:'#28758a',transparent:true,opacity:.45}));stationWire.position.copy(station.position);board.add(stationWire);
 for(const a of [0,.9,1.8]){const ring=mesh(new T.TorusGeometry(9.1,.035,5,80),cyan);ring.position.copy(station.position);ring.rotation.set(a,.4,a*.3);}
 let seed=48831;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const stars=new Float32Array(900*3);for(let i=0;i<900;i++){const y=random()*2-1,theta=random()*Math.PI*2,r=95+random()*30,side=Math.sqrt(1-y*y);stars.set([r*side*Math.cos(theta),r*y,r*side*Math.sin(theta)],i*3);}const starGeo=new T.BufferGeometry();starGeo.setAttribute('position',new T.BufferAttribute(stars,3));scene.add(new T.Points(starGeo,new T.PointsMaterial({color:'#95b8e4',size:1.2,sizeAttenuation:false})));
 // Shared original drone silhouettes: beveled manta wings, luminous reactor and articulated outriggers.
 const bodyGeo=new T.OctahedronGeometry(.7,1),eyeGeo=new T.SphereGeometry(.12,8,6),legGeo=new T.BoxGeometry(.14,.16,.65),coreGeo=new T.OctahedronGeometry(.26);
 const wingShape=new T.Shape();wingShape.moveTo(-1.1,.55);wingShape.lineTo(-.65,-.55);wingShape.lineTo(0,-.15);wingShape.lineTo(.65,-.55);wingShape.lineTo(1.1,.55);wingShape.lineTo(.45,.3);wingShape.lineTo(0,.6);wingShape.lineTo(-.45,.3);wingShape.closePath();
 const wingGeo=new T.ExtrudeGeometry(wingShape,{depth:.13,bevelEnabled:true,bevelThickness:.05,bevelSize:.04,bevelSegments:1,steps:1});wingGeo.rotateX(Math.PI/2);
 const rows=[metal('#ad639a','#6e264f'),metal('#806aa8','#3d215e'),metal('#b6748b','#68273d'),metal('#778aa9','#3a285c')];
 const enemies=Array.from({length:32},()=>{const group=new T.Group();board.add(group);const body=mesh(bodyGeo,navy,group);body.scale.set(1,.85,1);const wing=mesh(wingGeo,silver,group);wing.position.y=.2;const core=mesh(coreGeo,pink,group);core.position.set(0,.52,0);const underside=mesh(coreGeo,pink,group);underside.position.set(0,-.52,0);underside.scale.set(1.2,.75,1.2);const keel=mesh(new T.BoxGeometry(.4,.25,.85),navy,group);keel.position.set(0,-.35,.2);for(const x of [-.65,.65]){const light=mesh(eyeGeo,gold,group);light.position.set(x,-.25,.25);}for(const x of [-.32,.32]){const eye=mesh(eyeGeo,gold,group);eye.position.set(x,.35,.46);}const legs=[];for(const x of [-.8,.8]){const leg=mesh(legGeo,silver,group);leg.position.set(x,0,.7);legs.push(leg);}return {group,wing,legs,id:-1,x:0,z:0,toX:0,toZ:0,at:0};});
 const player=new T.Group();board.add(player);
 const shipShape=new T.Shape();shipShape.moveTo(0,-1.25);shipShape.lineTo(.38,-.3);shipShape.lineTo(1.15,.85);shipShape.lineTo(.35,.6);shipShape.lineTo(0,.95);shipShape.lineTo(-.35,.6);shipShape.lineTo(-1.15,.85);shipShape.lineTo(-.38,-.3);shipShape.closePath();const shipGeo=new T.ExtrudeGeometry(shipShape,{depth:.2,bevelEnabled:true,bevelThickness:.06,bevelSize:.05,bevelSegments:1,steps:1});shipGeo.rotateX(Math.PI/2);mesh(shipGeo,silver,player);
 const canopy=mesh(new T.SphereGeometry(.34,12,8),metal('#173c59','#267e9b'),player);canopy.scale.set(.65,.6,1.35);canopy.position.set(0,.3,0);
 const barrel=mesh(new T.BoxGeometry(.17,.18,.9),navy,player);barrel.position.set(0,.1,-.85);
 for(const x of [-.62,.62]){const strip=mesh(new T.BoxGeometry(.11,.06,.6),cyan,player);strip.position.set(x,.12,.43);}
 const exhaust=mesh(new T.ConeGeometry(.22,.9,10),cyan,player);exhaust.rotation.x=Math.PI/2;exhaust.position.set(0,0,1.15);
 const shieldRing=mesh(new T.TorusGeometry(1.4,.035,5,40),cyan,player);shieldRing.rotation.x=Math.PI/2;shieldRing.position.y=.1;
 const ufo=new T.Group();board.add(ufo);const disc=mesh(new T.SphereGeometry(1,20,10),rows[0],ufo);disc.scale.set(1.5,.3,.8);const dome=mesh(new T.SphereGeometry(.5,12,8),silver,ufo);dome.position.y=.3;const ufoRing=mesh(new T.TorusGeometry(.8,.05,5,28),gold,ufo);ufoRing.rotation.x=Math.PI/2;ufoRing.scale.x=1.5;
 const covers=new T.InstancedMesh(new T.BoxGeometry(.4,.9,.4),metal('#416e78','#1b555d'),216),bolts=new T.InstancedMesh(new T.BoxGeometry(.12,.15,.85),new T.MeshBasicMaterial({color:'white',toneMapped:false}),20),sparks=new T.InstancedMesh(new T.OctahedronGeometry(.13),new T.MeshBasicMaterial({color:'white',toneMapped:false}),160);for(const o of [covers,bolts,sparks]){o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.setColorAt(0,new T.Color('#ffffff'));o.frustumCulled=false;board.add(o);}
 // Camera-space armour is a separate depth pass, never allowed to clip the battle scene.
 const cockpit=new T.Scene(),eye=new T.PerspectiveCamera(62,1,.05,30);cockpit.add(new T.HemisphereLight('#b9efff','#18233a',3));
 const armor=metal('#253a50'),black=metal('#070e1a');
 const part=(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number)=>{const o=mesh(g,m,cockpit);o.position.set(x,y,z);return o;};
 part(new T.BoxGeometry(3.9,.45,1.3),armor,0,-1.23,-1.8);
 part(new T.BoxGeometry(1.05,.36,.15),black,0,-.96,-1.16);
 for(let i=0;i<9;i++)part(new T.BoxGeometry(.055,.04,.025),i<6?cyan:gold,(i-4)*.085,-.92,-1.07);
 // One central defence cannon, seated inside a solid turret tub.
 const gun=new T.Group();cockpit.add(gun);gun.position.set(0,-.95,-2.5);gun.scale.setScalar(.65);gun.rotation.x=.18;
 const housing=mesh(new T.BoxGeometry(.48,.4,1.05),armor,gun);housing.position.z=.2;
 const cradle=mesh(new T.CylinderGeometry(.4,.48,.3,16),silver,gun);cradle.position.set(0,-.23,.48);
 for(const z of [-.1,-.28,-.46]){const rib=mesh(new T.BoxGeometry(.52,.08,.07),silver,gun);rib.position.set(0,.18,z);}
 const tube=mesh(new T.CylinderGeometry(.1,.14,1.5,16),black,gun);tube.rotation.x=Math.PI/2;tube.position.z=-.85;
 const collar=mesh(new T.CylinderGeometry(.16,.16,.22,16),silver,gun);collar.rotation.x=Math.PI/2;collar.position.z=-1.52;
 const muzzle=mesh(new T.TorusGeometry(.105,.026,8,24),cyan,gun);muzzle.position.z=-1.64;
 for(const side of [-1,1]){
  const trim=mesh(new T.BoxGeometry(.025,.025,.75),cyan,gun);trim.position.set(side*.25,.13,.1);
  const sill=part(new T.BoxGeometry(.28,.65,2.4),armor,side*1.35,-1.1,-1.6);sill.rotation.z=side*-.12;
  const brace=part(new T.BoxGeometry(.1,2.7,.12),armor,side*1.65,.1,-2.6);brace.rotation.z=side*-.18;
  part(new T.BoxGeometry(.022,2.5,.025),cyan,side*1.62,.1,-2.51).rotation.z=side*-.18;
  part(new T.BoxGeometry(.22,.38,.35),black,side*.6,-.99,-1.05).rotation.z=side*-.2;
 }
 const space=createClassicSpace();
 const reticle=stage.querySelector<HTMLElement>('.classic-reticle')!,aim=new T.Vector3(),viewDirection=new T.Vector3();
 const dummy=new T.Object3D(),color=new T.Color();let last:ClassicRun|undefined,lastShieldKey='';const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function draw(s:ClassicRun){
  if(last!==s){for(const o of enemies)o.id=-1;lastShieldKey='';}last=s;const shieldKey=s.shields.map(c=>c.hp).join('');if(shieldKey!==lastShieldKey){lastShieldKey=shieldKey;let i=0;for(const cell of s.shields)if(cell.hp>0){dummy.position.set(cell.x,.28,cell.z);dummy.rotation.set(0,0,0);dummy.scale.set(1,cell.hp<2?.65:1,1);dummy.updateMatrix();covers.setMatrixAt(i,dummy.matrix);covers.setColorAt(i++,color.set(cell.hp<2?'#b99967':'#75c4c6'));}covers.count=i;covers.instanceMatrix.needsUpdate=true;if(covers.instanceColor)covers.instanceColor.needsUpdate=true;}
  for(let i=0;i<enemies.length;i++){const o=enemies[i],a=s.aliens[i];o.group.visible=!!a;if(!a)continue;
   if(o.id!==a.id||s.time<o.at){o.id=a.id;o.x=o.toX=a.x;o.z=o.toZ=a.z;o.at=s.time;}else if(o.toX!==a.x||o.toZ!==a.z){o.x=o.group.position.x;o.z=o.group.position.z;o.toX=a.x;o.toZ=a.z;o.at=s.time;}
   const t=reduced.matches?1:Math.min(1,(s.time-o.at)/.065);o.group.position.set(o.x+(o.toX-o.x)*t,.65,o.z+(o.toZ-o.z)*t);o.wing.material=rows[a.row];o.group.scale.setScalar(a.hp>1?1.12:1);for(let j=0;j<2;j++)o.legs[j].rotation.y=reduced.matches?0:((s.beat+j)%2?.3:-.3);
  }
  player.position.set(s.x,.6,PLAYER_Z);player.rotation.z=reduced.matches?0:-s.vx*.012;player.visible=s.phase!=='gameover'||s.reason==='invasion';shieldRing.visible=s.invulnerable>0;exhaust.scale.y=reduced.matches?1:.75+.2*Math.sin(s.time*35);ufo.visible=!!s.ufo;if(s.ufo)ufo.position.set(s.ufo.x,.85,BONUS_Z);
  bolts.count=s.bolts.length;for(let i=0;i<bolts.count;i++){const b=s.bolts[i];dummy.position.set(b.x,.75,b.z);dummy.rotation.set(0,0,b.friendly?0:Math.sin(s.time*18)*.15);dummy.scale.set(b.friendly?1:1.6,1,b.friendly?1:1.3);dummy.updateMatrix();bolts.setMatrixAt(i,dummy.matrix);bolts.setColorAt(i,color.set(b.friendly?'#8affff':'#ff699f'));}bolts.instanceMatrix.needsUpdate=true;if(bolts.instanceColor)bolts.instanceColor.needsUpdate=true;
  sparks.count=Math.min(reduced.matches?18:160,s.fragments.length);for(let i=0;i<sparks.count;i++){const f=s.fragments[i];dummy.position.set(f.x,.6+f.life*.8,f.z);dummy.rotation.set(s.time*3,i,s.time*2);dummy.scale.setScalar(Math.min(1,f.life*3));dummy.updateMatrix();sparks.setMatrixAt(i,dummy.matrix);sparks.setColorAt(i,color.set(f.color==='cyan'?'#86f9ff':f.color==='pink'?'#ff88d1':'#ffd78b'));}sparks.instanceMatrix.needsUpdate=true;if(sparks.instanceColor)sparks.instanceColor.needsUpdate=true;
  // Pure camera follow: no aiming, banking or simulation changes.
  positionClassicCockpit(camera,s.x,CLASSIC_SPACE_LATERAL_SCALE);
  // Reticle follows the actual firing column at the leading enemy row, not a free aim axis.
  const front=s.aliens.length?Math.max(...s.aliens.map(a=>a.z)):-8.7;
  const depth=space.draw(s,reduced.matches);
  classicStackPoint(s.x,front,s.x,depth.progress,aim).applyMatrix4(space.root.matrixWorld).project(camera);
  reticle.style.top=((1-aim.y)*50)+'%';
  gun.position.z=-2.5+(!reduced.matches&&s.cooldown>.17?.06:0);
  renderer.setScissorTest(false);renderer.setViewport(0,0,width,height);renderer.autoClear=true;
  renderer.render(space.scene,camera);
  renderer.autoClear=false;renderer.clearDepth();renderer.render(cockpit,eye);
  player.visible=s.phase!=='gameover'||s.reason==='invasion';
  renderer.setScissorTest(true);renderer.setScissor(mapRect.x,mapRect.y,mapRect.w,mapRect.h);renderer.setViewport(mapRect.x,mapRect.y,mapRect.w,mapRect.h);
  renderer.autoClear=true;renderer.render(scene,mapCamera);renderer.setScissorTest(false);renderer.setViewport(0,0,width,height);
  canvas.dataset.view='cockpit';canvas.dataset.cannons='1';canvas.dataset.eyeBelowField='true';camera.getWorldDirection(viewDirection);canvas.dataset.lookDirection=viewDirection.toArray().map(v=>Math.round(v*1e6)/1e6).join(',');canvas.dataset.cameraX=String(camera.position.x);canvas.dataset.space='volumetric';canvas.dataset.nearestEnemy=String(depth.nearest);canvas.dataset.farthestEnemy=String(depth.farthest);canvas.dataset.rockChunks=String(depth.rocks);

 }
 function resize(){width=Math.max(1,stage.clientWidth);height=Math.max(1,stage.clientHeight);renderer.setSize(width,height,false);camera.aspect=eye.aspect=width/height;camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(36))*Math.max(1,.72/camera.aspect)));cockpit.scale.set(.5*Math.min(1,camera.aspect/.85),.5,.5);camera.updateProjectionMatrix();eye.updateProjectionMatrix();
  const r=mapSlot.getBoundingClientRect(),base=stage.getBoundingClientRect();mapRect={x:r.left-base.left,y:height-(r.bottom-base.top),w:Math.max(1,r.width),h:Math.max(1,r.height)};
  const aspect=mapRect.w/mapRect.h,extent=Math.max(47,(FIELD_HALF*2+5)/aspect);mapCamera.left=-extent*aspect/2;mapCamera.right=extent*aspect/2;mapCamera.top=extent/2;mapCamera.bottom=-extent/2;mapCamera.updateProjectionMatrix();if(last)draw(last);
 }
 const observer=new ResizeObserver(resize);observer.observe(stage);resize();
 return {renderer,draw,dispose(){observer.disconnect();renderer.setAnimationLoop(null);const geos=new Set<T.BufferGeometry>(),mats=new Set<T.Material>();for(const root of [scene,cockpit,space.scene])root.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();if(o instanceof T.Mesh||o instanceof T.Points||o instanceof T.LineSegments){geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m);}});for(const g of geos)g.dispose();for(const m of mats)m.dispose();renderer.dispose();}};
}
