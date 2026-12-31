import {robbyEnergyPose,robbyEnergySegments,robbyEnergyMote,ROBBY_ENERGY_COLOR,ROBBY_ENERGY_PICKUP_SECONDS} from './robby-energy-view';
import {robbyExitBeamPose,ROBBY_EXIT_BEAM_SECONDS} from './robby-exit-beam';
import {robbyTransportPose,ROBBY_TRANSPORT_SECONDS} from './robby-transport-view';
import {robbyFlowerState} from './robby-flowers';
import * as THREE from 'three';
import {robbyBarrierAppearance} from './robby-barrier-view';
import {robbyCircuitInputs,robbyCargoPlateColor,robbyPlateColor,ROBBY_CIRCUIT_COLORS} from './robby-circuit-view';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {robbyInterior,robbyBoardFrame} from './robby-board-view';
import {robbyFloorPose} from './robby-floor';
import {robbyImpactPose,ROBBY_IMPACT_SECONDS} from './robby-impact';
import {ROBBY_TICK,ROBBY_BELT_TICKS,robbyGateOpen,robbyPlatePressed,robbyBeltDirection,robbyTransportTarget,robbyBarrierState,robbyMagnetActive,ROBBY_MAGNET_RANGE,type RobbySnapshot} from './robby-engine';
/** A frontal cutaway: XY is the puzzle, Z is decorative depth only. */
export function createRobbyScene(canvas:HTMLCanvasElement,host:HTMLElement,initial:RobbySnapshot){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.88;
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));renderer.outputColorSpace=THREE.SRGBColorSpace;
 const scene=new THREE.Scene();renderer.setClearColor('#07151d',0);
 const room=new RoomEnvironment(),pmrem=new THREE.PMREMGenerator(renderer),environment=pmrem.fromScene(room,.06,.1,100);
 scene.environment=environment.texture;scene.environmentIntensity=.4;room.dispose();pmrem.dispose();
 const camera=new THREE.OrthographicCamera(-9,9,6.2,-6.2,.1,80);camera.position.set(0,0,25);camera.lookAt(0,0,0);
 scene.add(new THREE.AmbientLight('#bdcfd7',.35));
 const key=new THREE.DirectionalLight('#ffe3bb',2.8);key.position.set(-5,8,12);scene.add(key);
 const fill=new THREE.DirectionalLight('#87c9e6',.7);fill.position.set(8,-2,7);scene.add(fill);
 const world=new THREE.Group();scene.add(world);
 const materials=new Set<THREE.Material>(),geometries=new Set<THREE.BufferGeometry>();
 function mat(color:string,metalness=.1,roughness=.65,emissive?:string){const m=new THREE.MeshStandardMaterial({color,metalness,roughness,emissive:emissive??'#000000',emissiveIntensity:emissive?.length?1.4:0});materials.add(m);return m;}
 const metal=mat('#626e71',.57,.48),dark=mat('#18303b',.4,.62),silver=mat('#a9b5b4',.68,.3),amber=mat('#ffbb50',.15,.3,'#ff9d27'),cyan=mat('#71f5ff',.1,.2,'#15bacd'),ivory=mat('#e3dfc5',.45,.38),visor=mat('#082a3a',.6,.15);
 function geo<G extends THREE.BufferGeometry>(g:G):G{geometries.add(g);return g;}
 const unitBox=geo(new THREE.BoxGeometry(1,1,1)),sphere=geo(new THREE.SphereGeometry(1,28,20));
 function bevel(w:number,h:number,depth:number,r=.06){
  const s=new THREE.Shape(),x=-w/2,y=-h/2;
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  const g=geo(new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:2,curveSegments:5}));g.translate(0,0,-depth/2);return g;
 }
 const tileGeo=bevel(.92,.92,.46),mossGeo=bevel(.92,.92,.52,.025),panelGeo=bevel(.97,.97,.08,.04),lumpGeo=geo(new THREE.SphereGeometry(.085,8,6));
 for(const geometry of [tileGeo,mossGeo]){const uv=geometry.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)+.5),uv.getY(i)+.5);}
 function mesh(g:THREE.BufferGeometry,m:THREE.Material,parent:THREE.Object3D,x=0,y=0,z=0){const object=new THREE.Mesh(g,m);object.position.set(x,y,z);parent.add(object);return object;}
 function box(parent:THREE.Object3D,m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number){const o=mesh(unitBox,m,parent,x,y,z);o.scale.set(w,h,d);return o;}
 const pos=(x:number,y:number)=>[x-(initial.width-1)/2,(initial.height-1)/2-y] as const;
 const dummy=new THREE.Object3D(),tileCount=initial.tiles.length;
 const wallPanelGeo=bevel(.71,.61,.07,.045);
 const panels=new THREE.InstancedMesh(panelGeo,dark,(initial.width-2)*(initial.height-2));world.add(panels);
 const mossMaterial=mat('#b6c096',0,.95),lumpMaterial=mat('#8ba93b',0,.9);
 const textures=new Set<THREE.Texture>();let disposed=false;
 const hash=(n:number)=>{let v=(n+1)*374761393;v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295;};
 function canvasTexture(size:number,paint:(ctx:CanvasRenderingContext2D)=>void,color=true){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;paint(canvas.getContext('2d')!);
  const t=new THREE.CanvasTexture(canvas);if(color)t.colorSpace=THREE.SRGBColorSpace;textures.add(t);return t;
 }
 // Fine organic albedo + actual bump relief, rather than a few large polygons.
 const mossTexture=canvasTexture(256,ctx=>{
  ctx.fillStyle='#455a1f';ctx.fillRect(0,0,256,256);
  for(let i=0;i<7500;i++){
   const x=hash(i*3)*256,y=hash(i*3+1)*256,r=.6+hash(i+81)*3.1;
   ctx.fillStyle=`hsl(${73+hash(i+2)*22} 48% ${22+hash(i+91)*27}%)`;
   ctx.beginPath();ctx.ellipse(x,y,r,r*.75,hash(i+19)*Math.PI,0,Math.PI*2);ctx.fill();
  }
 });
 const mossBump=canvasTexture(256,ctx=>{
  ctx.fillStyle='#555';ctx.fillRect(0,0,256,256);
  for(let i=0;i<4600;i++){const value=Math.floor(65+hash(i+32)*180);ctx.fillStyle=`rgb(${value},${value},${value})`;ctx.beginPath();ctx.arc(hash(i*3)*256,hash(i*3+1)*256,1+hash(i+81)*3,0,Math.PI*2);ctx.fill();}
 },false);mossMaterial.map=mossTexture;mossMaterial.bumpMap=mossBump;mossMaterial.bumpScale=.065;
 const steelTexture=canvasTexture(128,ctx=>{
  ctx.fillStyle='#c9c7bc';ctx.fillRect(0,0,128,128);
  for(let i=0;i<500;i++){ctx.strokeStyle=`rgba(50,44,31,${.015+hash(i)*.08})`;ctx.lineWidth=.4+hash(i+7)*.7;ctx.beginPath();const y=hash(i+8)*128;ctx.moveTo(hash(i+3)*128,y);ctx.lineTo(hash(i+5)*128,y+.4);ctx.stroke();}
 });metal.map=steelTexture;
 // Decorative albedo is local; procedural detail remains a network/error fallback.
 const mossArt=new THREE.TextureLoader().load('/images/robby-moss.webp',texture=>{
  if(disposed){texture.dispose();return;}texture.colorSpace=THREE.SRGBColorSpace;
  mossMaterial.map=texture;mossMaterial.needsUpdate=true;host.dataset.mossTexture='loaded';renderer.render(scene,camera);
 },undefined,()=>{host.dataset.mossTexture='fallback';});mossArt.colorSpace=THREE.SRGBColorSpace;textures.add(mossArt);
 const moss=new THREE.InstancedMesh(mossGeo,mossMaterial,tileCount),tufts=18,lumps=new THREE.InstancedMesh(lumpGeo,lumpMaterial,tileCount*tufts);world.add(moss,lumps);
 const breakableWalls=new Map<number,THREE.Group>(),brickMaterial=mat('#a59b79',.15,.88);
 const timedBarriers=new Map<number,{field:THREE.Group;lamps:THREE.MeshBasicMaterial;halos:THREE.MeshBasicMaterial}>();
 const laserCore=new THREE.MeshBasicMaterial({color:'#fff4ee',toneMapped:false});materials.add(laserCore);
 const laserLight=new THREE.MeshBasicMaterial({color:'#ff2646',toneMapped:false});materials.add(laserLight);
 const laserGlow=new THREE.MeshBasicMaterial({color:'#ff1838',transparent:true,opacity:.18,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});materials.add(laserGlow);
 const magneticEmitters=new Map<number,{light:THREE.MeshStandardMaterial;field:THREE.Group;status:THREE.Mesh}>();
 const transportPads=new Map<number,{spin:THREE.Group;light:THREE.MeshStandardMaterial;busy:THREE.Mesh}>();
 const transportColors=['#5edaff','#b98aff','#ffca70'];
 const transportMarks=transportColors.map((color,i)=>{
  const texture=canvasTexture(128,ctx=>{ctx.clearRect(0,0,128,128);ctx.fillStyle=color;ctx.font='bold 86px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('ABC'[i],64,67);});
  const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false});materials.add(material);return material;
 });
 const switches=new Map<number,{lever:THREE.Group;light:THREE.MeshStandardMaterial;indicator:THREE.Mesh;channel:number}>();
 const belts:{index:number;arrows:THREE.Group[];rollers:THREE.Mesh[]}[]=[];
 const beltRubber=mat('#254e59',.15,.8),beltLight=mat('#68e7de',.2,.35,'#30b9ad');beltLight.emissiveIntensity=.7;
 const fragileFloors=new Map<number,{root:THREE.Group;pieces:THREE.Group[];cracks:THREE.Group[];leds:THREE.Mesh[];mark:THREE.Group;light:THREE.MeshStandardMaterial}>();
 const floorPieceGeo=bevel(.345,.345,.11,.025),ceramic=mat('#b0a68d',.25,.78);
 const pressurePlates=new Map<number,{face:THREE.Group;suspension:THREE.Group;light:THREE.MeshStandardMaterial}>();
 const plateBaseGeo=bevel(.86,.86,.10,.045),plateDeckGeo=bevel(.60,.60,.105,.065),plateRailGeo=bevel(.075,.67,.085,.025),plateSpringGeo=geo(new THREE.TorusGeometry(.026,.008,5,12));
 const energyGates=new Map<number,{doors:THREE.Mesh[];beams:THREE.Group;light:THREE.MeshStandardMaterial;open:number;channel:number;inputs:THREE.MeshStandardMaterial[]}>();
 const circuitColors=ROBBY_CIRCUIT_COLORS;
 const circuitMarks=circuitColors.map((color,i)=>{
  const texture=canvasTexture(128,ctx=>{ctx.clearRect(0,0,128,128);ctx.fillStyle=color;ctx.font='bold 76px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('I'.repeat(i+1),64,67);});
  const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false});materials.add(material);return material;
 });
 const scratch=new THREE.Color();let panelIndex=0;
 initial.tiles.forEach((tile,index)=>{
  const x=index%initial.width,y=Math.floor(index/initial.width),[wx,wy]=pos(x,y);
  if(!robbyInterior(initial,x,y))return;
  dummy.position.set(wx,wy,-.35);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();panels.setMatrixAt(panelIndex++,dummy.matrix);
  if(tile==='wall'||tile==='brick'){
   const wall=new THREE.Group();wall.position.set(wx,wy,0);world.add(wall);
   const face=tile==='brick'?brickMaterial:metal;
   mesh(tileGeo,face,wall,0,0,.03);box(wall,dark,0,0,.285,.78,.70,.025);mesh(wallPanelGeo,face,wall,0,0,.31);
   if(tile==='brick'){
    breakableWalls.set(index,wall);
    for(const [x,y,angle] of [[-.08,.2,.4],[.01,.02,-.5],[-.04,-.17,.3],[.13,.14,1.1]]){
     const crack=box(wall,dark,x,y,.39,.035,.25,.018);crack.rotation.z=angle;
    }
    for(const x of [-.3,.3])box(wall,amber,x,-.22,.39,.08,.04,.025);
   }else{
    if((x+y)%3===0)box(wall,amber,0,-.20,.37,.31,.043,.04);
    for(const dx of [-.32,.32])box(wall,silver,dx,.31,.38,.045,.045,.04);
   }
  }
  if(tile==='fragile'){
   const root=new THREE.Group();root.position.set(wx,wy,0);world.add(root);
   const light=mat('#ffc480',.12,.4,'#e89c42');light.emissiveIntensity=.2;
   const pieces=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([sx,sy])=>{
    const p=new THREE.Group();root.add(p);p.position.set(sx*.215,sy*.215,.04);
    mesh(floorPieceGeo,ceramic,p);box(p,dark,0,0,.105,.30,.015,.018).rotation.z=sx*sy*.7;
    box(p,silver,sx*.135,sy*.135,.115,.035,.035,.025);return p;
   });
   const cracks=[0,1,2].map(n=>{
    const g=new THREE.Group();root.add(g);
    for(const [i,[x,y,angle]] of [[-.20,.23,.55],[.13,.14,-.65],[-.12,-.17,.85],[.22,-.23,-.4]].entries()){
     const stroke=box(g,light,x+(n-1)*.025,y-(n-1)*.055,.17,.025,.13+n*.035,.015);stroke.rotation.z=angle+n*.55+i*.1;
    }
    return g;
   });
   const mark=new THREE.Group();root.add(mark);
   for(const side of [-1,1]){
    box(mark,metal,side*.44,0,.045,.045,.82,.08);box(mark,metal,0,side*.44,.045,.82,.045,.08);
    const slash=box(mark,light,side*.30,.37,.17,.08,.026,.02);slash.rotation.z=-.65;
   }
   const leds=Array.from({length:8},(_,i)=>box(root,light,-.30+i*.085,-.37,.17,.055,.028,.02));
   fragileFloors.set(index,{root,pieces,cracks,leds,mark,light});
  }
  if(tile==='belt-left'||tile==='belt-right'){
   const direction=tile==='belt-left'?-1:1,g=new THREE.Group();g.position.set(wx,wy,0);world.add(g);
   box(g,metal,0,0,-.04,.94,.87,.13);box(g,beltRubber,0,0,.045,.85,.66,.07);
   const rollers=[-.35,-.175,0,.175,.35].map(x=>box(g,dark,x,0,.086,.055,.61,.025));
   for(const side of [-1,1]){
    box(g,metal,0,side*.37,.07,.94,.075,.09);
    box(g,beltLight,0,side*.375,.12,.66,.023,.02);
    for(const x of [-.40,.40])box(g,amber,x,side*.37,.125,.045,.047,.025);
   }
   const arrows=Array.from({length:3},()=>{
    const a=new THREE.Group();g.add(a);a.rotation.z=direction<0?Math.PI:0;
    for(const side of [-1,1]){const stroke=box(a,beltLight,-.02,side*.045,.12,.15,.035,.025);stroke.rotation.z=-side*.65;}
    return a;
   });belts.push({index,arrows,rollers});
   const circuit=initial.circuits?.find(c=>c.belts?.some(b=>b.x===x&&b.y===y));
   if(circuit){
    const light=mat(circuitColors[circuit.channel-1],.2,.3,circuitColors[circuit.channel-1]);light.emissiveIntensity=.7;
    box(g,light,0,-.375,.14,.36,.065,.025);
    mesh(geo(new THREE.PlaneGeometry(.18,.18)),circuitMarks[circuit.channel-1],g,0,.26,.14);
   }
  }
  if(tile==='magnet'){
   const magnet=initial.magnets!.find(m=>m.x===x&&m.y===y)!;
   const g=new THREE.Group();g.position.set(wx,wy,0);world.add(g);
   const light=mat('#cb91ff',.2,.35,'#9b4cff');light.emissiveIntensity=.65;
   // Circular induction generator: concentric machined rims, a recessed lens,
   // radial cooling ribs and an energized core instead of a horseshoe magnet.
   mesh(sphere,dark,g,0,0,.10).scale.set(.46,.46,.15);
   mesh(geo(new THREE.TorusGeometry(.395,.045,10,48)),metal,g,0,0,.22);
   mesh(geo(new THREE.TorusGeometry(.345,.018,8,48)),silver,g,0,0,.29);
   mesh(sphere,visor,g,0,0,.26).scale.set(.325,.325,.075);
   mesh(geo(new THREE.TorusGeometry(.282,.024,8,48)),light,g,0,0,.335);
   mesh(geo(new THREE.TorusGeometry(.18,.014,8,40)),light,g,0,0,.36);
   for(let i=0;i<12;i++){
    const angle=i*Math.PI/6,x=Math.cos(angle),y=Math.sin(angle);
    const rib=box(g,silver,x*.398,y*.398,.275,.065,.028,.045);rib.rotation.z=angle;
    const segment=box(g,light,x*.357,y*.357,.315,.040,.024,.022);segment.rotation.z=angle;
   }
   for(const side of [-1,1]){
    box(g,metal,side*.425,0,.15,.10,.18,.12);
    box(g,light,side*.455,0,.23,.025,.11,.025);
   }
   mesh(sphere,dark,g,0,0,.36).scale.set(.135,.135,.055);
   const status=mesh(sphere,light,g,0,0,.40);status.scale.set(.10,.10,.055);
   // Keep the channel badge clear of the core and raised above the lens.
   box(g,dark,0,-.225,.38,.16,.17,.035);
   mesh(geo(new THREE.PlaneGeometry(.14,.14)),circuitMarks[magnet.channel-1],g,0,-.225,.41);
   const field=new THREE.Group();g.add(field);
   // Four discrete chevrons per side mark the maximum reach and pull direction.
   // Guides stay below characters/cargo and disappear when switched off.
   for(const side of [-1,1])for(let n=1;n<=ROBBY_MAGNET_RANGE;n++){
    if(x+side*n<=0||x+side*n>=initial.width-1)continue;
    for(const dy of [-1,1]){
     const arrow=box(field,light,side*n,dy*.06,.035,.16,.025,.018);arrow.rotation.z=side*dy*.72;
    }
   }
   magneticEmitters.set(index,{light,field,status});
  }
  if(tile==='barrier'){
   const g=new THREE.Group();g.position.set(wx,wy,0);world.add(g);
   const lamps=new THREE.MeshBasicMaterial({color:'#ff3049',toneMapped:false});materials.add(lamps);
   const halos=new THREE.MeshBasicMaterial({color:'#ff3049',transparent:true,opacity:.18,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});materials.add(halos);
   // Two independent emitter pillars, with no central panel obscuring the gap.
   for(const side of [-1,1]){
    box(g,dark,side*.405,0,.10,.17,.88,.25);
    box(g,metal,side*.405,0,.24,.13,.73,.10);
    for(const dy of [-.40,.40])box(g,silver,side*.405,dy,.25,.19,.09,.13);
    for(const dy of [-.29,0,.29]){
     mesh(sphere,visor,g,side*.405,dy,.31).scale.set(.073,.073,.035);
     mesh(sphere,lamps,g,side*.405,dy,.35).scale.set(.052,.052,.025);
     mesh(sphere,halos,g,side*.405,dy,.34).scale.set(.10,.10,.025);
    }
    for(const dy of [-.30,-.10,.10,.30])box(g,silver,side*.32,dy,.23,.055,.07,.07);
   }
   const field=new THREE.Group();g.add(field);
   // Straight bright cores with wider red light envelopes, rather than shutters.
   for(const dy of [-.30,-.10,.10,.30]){
    box(field,laserGlow,0,dy,.22,.66,.085,.025);
    box(field,laserLight,0,dy,.25,.66,.032,.025);
    box(field,laserCore,0,dy,.27,.66,.010,.018);
   }
   timedBarriers.set(index,{field,lamps,halos});
  }
  if(tile==='transport'){
   const pair=initial.portals!.find(p=>p.ends.some(e=>e.x===x&&e.y===y))!,color=transportColors[pair.channel-1];
   const light=mat(color,.35,.22,color);light.emissiveIntensity=.7;
   const g=new THREE.Group();g.position.set(wx,wy,0);world.add(g);
   mesh(bevel(.81,.81,.12,.12),metal,g,0,0,.01);
   mesh(sphere,visor,g,0,0,.10).scale.set(.36,.36,.065);
   mesh(geo(new THREE.TorusGeometry(.355,.028,8,40)),silver,g,0,0,.15);
   mesh(geo(new THREE.TorusGeometry(.28,.016,8,40)),light,g,0,0,.16);
   const spin=new THREE.Group();g.add(spin);
   for(let i=0;i<4;i++){
    const angle=i*Math.PI/2,mark=box(spin,light,Math.cos(angle)*.325,Math.sin(angle)*.325,.18,.11,.035,.035);mark.rotation.z=angle+Math.PI/2;
   }
   mesh(geo(new THREE.PlaneGeometry(.31,.31)),transportMarks[pair.channel-1],g,0,0,.185);
   for(const side of [-1,1])box(g,light,side*.35,-.34,.14,.08,.026,.025);
   const busy=mesh(sphere,amber,g,0,-.35,.17);busy.scale.set(.035,.035,.02);busy.visible=false;
   transportPads.set(index,{spin,light,busy});
  }
  if(tile==='switch'){
   const circuit=initial.circuits!.find(c=>c.switches?.some(p=>p.x===x&&p.y===y))!,color=circuitColors[circuit.channel-1];
   const light=mat(color,.18,.28,color);light.emissiveIntensity=.45;
   const g=new THREE.Group();g.position.set(wx,wy,0);world.add(g);
   mesh(bevel(.78,.78,.13,.08),metal,g,0,0,.04);box(g,visor,0,0,.14,.67,.64,.06);
   for(const side of [-1,1]){
    box(g,light,side*.35,0,.17,.028,.48,.025);
    for(const dy of [-.30,.30])mesh(sphere,silver,g,side*.30,dy,.17).scale.setScalar(.025);
   }
   // Recessed mechanical toggle, not another weight-sensitive pressure plate.
   box(g,dark,0,.02,.19,.16,.38,.07);
   const lever=new THREE.Group();g.add(lever);lever.position.set(0,.01,.23);
   box(lever,silver,0,.105,0,.055,.26,.07);box(lever,light,0,.22,.025,.23,.10,.08);
   mesh(sphere,metal,g,0,.01,.25).scale.set(.085,.085,.055);
   mesh(geo(new THREE.PlaneGeometry(.21,.21)),circuitMarks[circuit.channel-1],g,-.21,-.19,.19);
   // Empty ring / solid lamp distinguish off / on without relying on color.
   mesh(geo(new THREE.TorusGeometry(.045,.012,6,16)),silver,g,.20,-.20,.20);
   const indicator=mesh(sphere,light,g,.20,-.20,.20);indicator.scale.set(.034,.034,.018);
   if(circuit.belts?.length){
    for(const side of [-1,1]){const arrow=box(g,light,side*.21,.19,.20,.09,.025,.025);arrow.rotation.z=side*.65;}
   }
   switches.set(index,{lever,light,indicator,channel:circuit.channel});
  }
  if(tile==='plate'||tile==='gate'){
   const circuit=initial.circuits!.find(c=>(tile==='plate'?c.plates:c.gates).some(p=>p.x===x&&p.y===y))!,channel=circuit.channel;
   const color=circuitColors[channel-1],light=mat(color,.2,.3,color);light.emissiveIntensity=.45;
   const g=new THREE.Group();g.position.set(wx,wy,0);world.add(g);
   if(tile==='plate'){
    // A raised, spring-loaded tread in a recessed mechanical housing, rather
    // than another painted floor tile. All relief stays inside its own cell.
    g.name=`pressure-plate-${index}`;
    mesh(plateBaseGeo,metal,g,0,0,.015);box(g,visor,0,0,.085,.76,.76,.045);
    for(const side of [-1,1]){
     mesh(plateRailGeo,silver,g,side*.397,0,.12);
     mesh(plateRailGeo,silver,g,0,side*.397,.12).rotation.z=Math.PI/2;
     box(g,light,side*.405,0,.205,.018,.35,.018);
    }
    const suspension=new THREE.Group();suspension.name='pressure-suspension';suspension.position.z=.09;g.add(suspension);
    for(const dx of [-.33,.33])for(const dy of [-.33,.33]){
     box(g,dark,dx,dy,.115,.07,.07,.035);
     for(let i=0;i<3;i++)mesh(plateSpringGeo,silver,suspension,dx,dy,.03+i*.035);
    }
    const face=new THREE.Group();face.name='pressure-tread';g.add(face);
    mesh(plateDeckGeo,silver,face,0,0,.23);
    box(face,dark,0,0,.329,.34,.32,.018);
    mesh(geo(new THREE.PlaneGeometry(.29,.29)),circuitMarks[channel-1],face,0,0,.341).name='pressure-mark';
    for(const side of [-1,1]){
     box(face,light,side*.267,0,.337,.018,.36,.015);
     // Recessed anti-slip ribs make the weight-bearing surface readable head-on.
     for(const y of [.205,.25])box(face,dark,0,side*y,.337,.33,.014,.012);
    }
    for(const dx of [-.39,.39])for(const dy of [-.39,.39]){
     mesh(sphere,metal,g,dx,dy,.17).scale.set(.032,.032,.018);
     box(g,dark,dx,dy,.19,.035,.008,.005);
    }
    pressurePlates.set(index,{face,suspension,light});
   }else{
    for(const side of [-1,1]){
     box(g,metal,side*.42,0,.18,.13,.94,.4);box(g,light,side*.425,0,.40,.035,.69,.035);
     box(g,dark,0,side*.43,.10,.75,.09,.19);
    }
    const doors=[-1,1].map(side=>box(g,metal,side*.19,0,.20,.37,.77,.25));
    const beams=new THREE.Group();g.add(beams);
    for(const y of [-.25,0,.25])box(beams,light,0,y,.365,.71,.035,.035);
    mesh(geo(new THREE.PlaneGeometry(.28,.28)),circuitMarks[channel-1],beams,0,0,.39);
    // One persistent lamp per required plate, outside the moving door leaves.
    // A single loaded plate must look different from zero inputs even though
    // the shared gate remains shut until every input has weight.
    const inputs=circuit.plates.length>1?circuit.plates.map((_,i)=>{
     const lamp=mat(color,.15,.35,color);lamp.emissiveIntensity=.03;
     const spacing=Math.min(.18,.65/circuit.plates.length),x=(i-(circuit.plates.length-1)/2)*spacing;
     box(g,dark,x,.43,.42,spacing*.85,.12,.045);
     box(g,lamp,x,.43,.46,spacing*.65,.07,.025);return lamp;
    }):[];
    energyGates.set(index,{doors,beams,light,open:0,channel,inputs});
   }
  }
  moss.setColorAt(index,scratch.setHSL(.17,.12,.78+hash(index)*.16));
  for(let j=0;j<tufts;j++)lumps.setColorAt(index*tufts+j,scratch.setHSL(.19+hash(index+j)*.04,.42,.25+hash(index*tufts+j)*.18));
 });panels.instanceMatrix.needsUpdate=true;
 let lastTiles:readonly string[]=[];
 function updateMoss(state:RobbySnapshot){
  if(state.tiles.every((tile,i)=>tile===lastTiles[i]))return;
  state.tiles.forEach((tile,index)=>{
   const alive=tile==='moss'||tile==='heart',[wx,wy]=pos(index%state.width,Math.floor(index/state.width));
   dummy.rotation.set(0,0,0);dummy.position.set(wx,wy,.02);dummy.scale.setScalar(alive?1:0);dummy.updateMatrix();moss.setMatrixAt(index,dummy.matrix);
   for(let j=0;j<tufts;j++){
    const seed=index*13+j*31;dummy.position.set(wx+(hash(seed)-.5)*.86,wy+(hash(seed+23)-.5)*.86,.335);dummy.rotation.set(seed%5,seed%7,seed%3);dummy.scale.set(alive?.4+hash(seed+5)*.6:0,alive?.4+hash(seed+6)*.6:0,alive?.65:0);dummy.updateMatrix();lumps.setMatrixAt(index*tufts+j,dummy.matrix);
   }
  });moss.instanceMatrix.needsUpdate=true;lumps.instanceMatrix.needsUpdate=true;lastTiles=[...state.tiles];
 }
 const glowTexture=canvasTexture(128,ctx=>{const g=ctx.createRadialGradient(64,64,5,64,64,64);g.addColorStop(0,'rgba(255,255,255,.7)');g.addColorStop(.3,'rgba(255,255,255,.3)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);});
 const haloGeo=geo(new THREE.PlaneGeometry(1.35,1.35));
 // A machined battery silhouette stays distinct from the round floating capsules.
 // No real lights or transparent shells: bounded meshes and additive floor halos.
 const cellBodyGeo=bevel(.48,.57,.18,.065),cellFaceGeo=bevel(.35,.40,.03,.035);
 const cellBarGeo=bevel(.265,.075,.025,.018),cellTerminalGeo=bevel(.19,.07,.10,.018);
 const energyCells=new Map<number,{root:THREE.Group;body:THREE.Group;core:THREE.MeshStandardMaterial;segments:THREE.MeshStandardMaterial[];halo:THREE.MeshBasicMaterial}>();
 initial.tiles.forEach((tile,index)=>{if(tile!=='heart')return;
  const [x,y]=pos(index%initial.width,Math.floor(index/initial.width));
  const root=new THREE.Group(),body=new THREE.Group();root.name='energy-cell-'+index;body.name='energy-cell-body';root.position.set(x,y,0);root.add(body);world.add(root);
  const core=mat(ROBBY_ENERGY_COLOR,.12,.28,'#20bfd2');core.emissiveIntensity=1.05;
  const halo=new THREE.MeshBasicMaterial({map:glowTexture,color:ROBBY_ENERGY_COLOR,transparent:true,opacity:.30,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});materials.add(halo);
  const floorGlow=mesh(haloGeo,halo,root,0,0,.37);floorGlow.name='energy-cell-halo';floorGlow.scale.set(.73,.73,1);
  mesh(cellBodyGeo,silver,body);mesh(cellFaceGeo,visor,body,0,0,.12);
  mesh(cellTerminalGeo,silver,body,0,.33,0);box(body,core,0,.337,.057,.12,.035,.015);
  // Three charge segments, recessed face, corner fasteners and dark end caps.
  // Private segment paints: the running light must not light all three together.
  const segments=[-.12,0,.12].map(y=>{
   const paint=mat(ROBBY_ENERGY_COLOR,.12,.4,'#20bfd2');
   mesh(cellBarGeo,paint,body,0,y,.15).name='energy-cell-charge';return paint;
  });
  for(const y of [-.245,.245])box(body,dark,0,y,.112,.34,.035,.035);
  for(const x of [-.195,.195])for(const y of [-.22,.22]){const bolt=mesh(sphere,metal,body,x,y,.12);bolt.scale.set(.018,.018,.012);}
  energyCells.set(index,{root,body,core,segments,halo});
 });
 const bonusFlowers=new Map<number,{root:THREE.Group;petals:THREE.Mesh[];stem:THREE.Group;core:THREE.Mesh;paint:THREE.MeshStandardMaterial;special:THREE.Group;badge?:THREE.Mesh}>();
 const flowerGreen=mat('#57a86b',0,.75),flowerGold=mat('#ffd36e',.1,.4,'#a16a18');flowerGold.emissiveIntensity=.25;
 for(const f of initial.flowers??[]){
  const [x,y]=pos(f.x,f.y),root=new THREE.Group(),stem=new THREE.Group();root.position.set(x,y,0);world.add(root);root.add(stem);
  box(stem,f.kind==='mushroom'?ivory:flowerGreen,0,-.17,.43,f.kind==='mushroom'?.08:.035,.28,.035);
  for(const side of f.kind==='mushroom'?[]:[-1,1]){const leaf=mesh(sphere,flowerGreen,stem,side*.09,-.19,.44);leaf.scale.set(.12,.045,.02);leaf.rotation.z=side*.45;}
  const paint=mat('#d6b7ff',.05,.55,'#7353a3');paint.emissiveIntensity=.15;
  const petals=Array.from({length:6},()=>mesh(sphere,paint,root));
  const core=mesh(sphere,flowerGold,root,0,.03,.62);core.scale.set(.09,.09,.04);
  const special=new THREE.Group();root.add(special);let badge:THREE.Mesh|undefined;
  if(f.kind==='mushroom'){
   const cap=new THREE.Shape();cap.moveTo(.29,0);cap.absarc(0,0,.29,0,Math.PI,false);cap.lineTo(.29,0);
   mesh(geo(new THREE.ExtrudeGeometry(cap,{depth:.07,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2,steps:1})),paint,special,0,.01,.58);
   for(const [x,y] of [[-.16,.08],[0,.18],[.15,.09]]){const dot=mesh(sphere,flowerGold,special,x,y,.69);dot.scale.set(.035,.035,.02);}
  }
  if(f.kind==='gold'){
   const star=new THREE.Shape();for(let i=0;i<16;i++){const a=i*Math.PI/8,r=i%2?.15:.31,x=Math.sin(a)*r,y=Math.cos(a)*r;i?star.lineTo(x,y):star.moveTo(x,y);}star.closePath();
   mesh(geo(new THREE.ExtrudeGeometry(star,{depth:.045,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:2,steps:1})),paint,special,0,.03,.59);
  }
  if(f.group){
   const texture=canvasTexture(128,ctx=>{ctx.clearRect(0,0,128,128);ctx.fillStyle='#142332';ctx.beginPath();ctx.arc(64,64,57,0,Math.PI*2);ctx.fill();ctx.strokeStyle=f.group===1?'#d8c6ff':'#8cfff0';ctx.lineWidth=10;ctx.beginPath();ctx.arc(64,64,55,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#ffffff';ctx.font='bold 78px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(f.group===1?'I':'II',64,66);});
   const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false});materials.add(material);
   badge=mesh(geo(new THREE.PlaneGeometry(.36,.36)),material,root,.23,-.27,.72);
  }
  bonusFlowers.set(f.id,{root,petals,stem,core,paint,special,badge});
 }
 const dynamic=new Map<number,THREE.Group>(),objectPose=new Map<number,{x:number;angle:number}>();
 const cargoFeedback=new Map<number,{paints:{material:THREE.MeshStandardMaterial;base:THREE.Color}[];indicator:THREE.Group;light:THREE.MeshBasicMaterial;halo:THREE.MeshBasicMaterial}>();
 function addCargoFeedback(id:number,root:THREE.Group,paints:THREE.MeshStandardMaterial[],round:boolean){
  // Private materials: one loaded crate must never tint other cargo or walls.
  const light=new THREE.MeshBasicMaterial({color:'#ffffff',toneMapped:false});materials.add(light);
  const halo=new THREE.MeshBasicMaterial({map:glowTexture,color:'#ffffff',transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});materials.add(halo);
  const indicator=new THREE.Group();indicator.name='plate-indicator';indicator.visible=false;root.add(indicator);
  mesh(haloGeo,halo,indicator,0,0,-.015).scale.setScalar(.85);
  if(round)mesh(geo(new THREE.TorusGeometry(.426,.016,6,40)),light,indicator,0,0,.045);
  else for(const side of [-1,1]){
   box(indicator,light,side*.35,0,.39,.027,.58,.025);
   box(indicator,light,0,side*.35,.39,.58,.027,.025);
  }
  cargoFeedback.set(id,{paints:paints.map(material=>({material,base:material.color.clone()})),indicator,light,halo});
 }
 const bombs=new Map<number,{material:THREE.MeshStandardMaterial;labels:THREE.Mesh[];warning:THREE.Group}>();
 const timerMaterials=[1,2,3].map(n=>{const texture=canvasTexture(128,ctx=>{ctx.clearRect(0,0,128,128);ctx.fillStyle='#ffdc91';ctx.font='bold 100px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(n),64,67);});const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false});materials.add(material);return material;});
 const warningMaterial=new THREE.MeshBasicMaterial({color:'#ff9c36',transparent:true,opacity:.16,depthWrite:false,toneMapped:false});materials.add(warningMaterial);
 const ringGeo=geo(new THREE.TorusGeometry(.401,.009,6,40));
 for(const object of initial.objects){
  const g=new THREE.Group();g.name='cargo-'+object.id;world.add(g);dynamic.set(object.id,g);
  if(object.kind==='rock'){
   const paint=mat('#a9b5b4',.68,.3),rock=mesh(sphere,paint,g);rock.name='cargo-body';rock.scale.setScalar(.405);
   addCargoFeedback(object.id,g,[paint],true);
   for(const angle of [0,Math.PI/2]){const ring=mesh(ringGeo,dark,g);ring.rotation.y=angle+.35;ring.rotation.x=.45;ring.scale.setScalar(1);}
   for(const [x,y,z] of [[-.19,.18,.312],[.24,-.12,.307],[.04,.34,.21]]){const rivet=mesh(sphere,metal,g,x,y,z);rivet.scale.setScalar(.018);}
  }else if(object.kind==='crate'){
   const paint=mat('#e3dfc5',.45,.38),body=mesh(bevel(.73,.73,.52,.06),paint,g);body.name='cargo-body';
   const bracePaint=metal.clone(),panelPaint=dark.clone(),trimPaint=silver.clone();for(const m of [bracePaint,panelPaint,trimPaint])materials.add(m);
   addCargoFeedback(object.id,g,[paint,bracePaint,panelPaint,trimPaint],false);box(g,panelPaint,0,0,.29,.58,.58,.045).name='cargo-panel';
   for(const angle of [-Math.PI/4,Math.PI/4]){const brace=box(g,bracePaint,0,0,.34,.07,.63,.055);brace.name='cargo-brace';brace.rotation.z=angle;}
   for(const side of [-1,1]){
    box(g,amber,side*.26,0,.36,.025,.27,.03);box(g,trimPaint,0,side*.29,.34,.42,.045,.045).name='cargo-trim';
    for(const y of [-.29,.29])box(g,bracePaint,side*.29,y,.30,.13,.13,.09);
   }
   box(g,cyan,0,0,.39,.09,.09,.035);
  }else if(object.kind==='bomb'){
   mesh(sphere,dark,g).scale.setScalar(.36);
   const coreMaterial=mat('#ff9c32',.3,.32,'#ec5d0c');mesh(sphere,coreMaterial,g,0,0,.29).scale.set(.24,.25,.10);
   mesh(ringGeo,metal,g,0,0,.22).scale.set(.82,.82,1);
   for(const side of [-1,1]){box(g,metal,side*.26,0,.29,.08,.35,.12);box(g,amber,side*.27,0,.36,.025,.17,.025);}
   box(g,metal,0,.34,0,.18,.12,.17);box(g,amber,0,.4,.06,.07,.07,.07);
   const labels=timerMaterials.map(material=>mesh(geo(new THREE.PlaneGeometry(.31,.31)),material,g,0,0,.44));labels.forEach(p=>p.visible=false);
   const warning=new THREE.Group();g.add(warning);warning.visible=false;
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)mesh(geo(new THREE.PlaneGeometry(.94,.94)),warningMaterial,warning,dx,dy,-.04);
   bombs.set(object.id,{material:coreMaterial,labels,warning});
  }else{
   const balloon=mesh(sphere,mat('#48cbd8',.45,.25,'#14626c'),g);balloon.scale.set(.32,.36,.25);
   mesh(ringGeo,cyan,g,0,0,.04).scale.set(.8,.88,1);
   box(g,amber,0,-.36,0,.12,.12,.15);box(g,cyan,0,-.46,0,.05,.08,.05);
   const shine=mesh(sphere,cyan,g,-.12,.15,.21);shine.scale.set(.055,.1,.025);
  }
 }
 // Autonomous garden helper: low angular chassis, protected wheels, cutting
 // light and a large directional arrow, distinct from Robby's upright body.
 const mowerModels=new Map<number,{root:THREE.Group;sparks:THREE.Mesh[]}>();
 const mowerPaint=mat('#80b87f',.35,.48),mowerLight=mat('#83ffd1',.1,.3,'#25bd89');
 mowerLight.emissiveIntensity=.65;
 for(const mower of initial.mowers??[]){
  const root=new THREE.Group();world.add(root);
  mesh(bevel(.73,.65,.18,.035),dark,root,0,0,.13);
  // Segmented cutting light follows the rectangular skirt rather than a ring.
  for(const side of [-1,1]){
   box(root,mowerLight,side*.33,0,.22,.025,.46,.025);
   box(root,mowerLight,0,side*.29,.22,.52,.025,.025);
  }
  mesh(bevel(.62,.54,.19,.025),mowerPaint,root,0,0,.265);
  for(const side of [-1,1]){
   box(root,dark,side*.335,0,.17,.15,.39,.19);
   for(const dy of [-.14,-.07,0,.07,.14])box(root,metal,side*.335,dy,.285,.145,.024,.035);
   // Sloped bumper cheeks give the nose a purposeful utility-robot silhouette.
   const cheek=box(root,metal,side*.27,.245,.31,.16,.07,.10);cheek.rotation.z=-side*.55;
  }
  mesh(bevel(.39,.27,.045,.02),visor,root,0,.035,.395);
  // Arrow points along local +Y. The whole chassis follows its grid heading.
  box(root,mowerLight,0,.04,.45,.032,.17,.02);
  for(const side of [-1,1]){const arrow=box(root,mowerLight,side*.045,.10,.45,.12,.028,.025);arrow.rotation.z=-side*.7;}
  box(root,mowerLight,0,.27,.395,.23,.045,.04);
  for(const dy of [-.16,-.205,-.25])box(root,dark,0,dy,.385,.22,.018,.02);
  for(const dx of [-.24,.24])mesh(sphere,silver,root,dx,-.22,.39).scale.setScalar(.022);
  const sparks=Array.from({length:8},()=>{const p=mesh(unitBox,amber,root);p.visible=false;return p;});
  mowerModels.set(mower.id,{root,sparks});
 }
 // Entire robot including hands, feet and antenna fits in < .9 x .94 cells.
 const robot=new THREE.Group();robot.name='robby';world.add(robot);
 // Private paints: the shared ivory/cyan also belong to scenery and cargo.
 const robotPaint=ivory.clone(),robotMetal=metal.clone(),robotLED=cyan.clone();for(const m of [robotPaint,robotMetal,robotLED])materials.add(m);
 const robotShells=[{paint:robotPaint,base:ivory},{paint:robotMetal,base:metal}];
 const headGeo=bevel(.51,.32,.28,.08),bodyGeo=bevel(.34,.30,.23,.06),visorGeo=bevel(.40,.21,.045,.065);
 mesh(headGeo,robotPaint,robot,0,.20,.27);mesh(visorGeo,visor,robot,0,.20,.44);
 for(const x of [-.105,.105])box(robot,robotLED,x,.205,.53,.05,.105,.025).name='robby-led';
 mesh(bodyGeo,robotPaint,robot,0,-.14,.24).name='robby-body';box(robot,dark,0,-.13,.405,.22,.15,.025);box(robot,amber,0,-.10,.43,.09,.03,.025);
 for(const y of [-.15,-.19])box(robot,robotMetal,0,y,.435,.12,.012,.02);
 for(const side of [-1,1]){
  const ear=mesh(sphere,robotMetal,robot,side*.285,.2,.26);ear.scale.set(.055,.09,.075);
  box(robot,robotLED,side*.31,.2,.32,.025,.09,.04);
  const shoulder=mesh(sphere,robotMetal,robot,side*.225,-.065,.27);shoulder.scale.setScalar(.055);
  box(robot,robotMetal,side*.245,-.145,.27,.055,.14,.065).name='robby-arm';const hand=mesh(sphere,robotPaint,robot,side*.29,-.225,.29);hand.scale.set(.05,.045,.05);
  box(robot,dark,side*.10,-.335,.24,.085,.10,.10);box(robot,robotPaint,side*.105,-.40,.29,.14,.08,.19);
 }
 box(robot,robotMetal,0,.41,.26,.025,.07,.025);mesh(sphere,robotLED,robot,0,.46,.26).scale.setScalar(.025);
 const robotSize=new THREE.Box3().setFromObject(robot).getSize(new THREE.Vector3());
 const robotHaloPaint=new THREE.MeshBasicMaterial({map:glowTexture,color:'#ffffff',transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});materials.add(robotHaloPaint);
 const robotHalo=mesh(haloGeo,robotHaloPaint,robot,0,0,.18);robotHalo.name='robby-plate-halo';robotHalo.scale.setScalar(.86);robotHalo.visible=false;
 const robotEyePaint=new THREE.MeshBasicMaterial({map:glowTexture,color:'#ffffff',transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});materials.add(robotEyePaint);
 const robotEyeGlow=new THREE.Group();robotEyeGlow.name='robby-eye-glow';robotEyeGlow.visible=false;robot.add(robotEyeGlow);
 for(const x of [-.105,.105])mesh(haloGeo,robotEyePaint,robotEyeGlow,x,.205,.56).scale.set(.07,.13,1);
 const exitCell=initial.tiles.indexOf('exit'),[ex,ey]=pos(exitCell%initial.width,Math.floor(exitCell/initial.width)),exitGroup=new THREE.Group();exitGroup.position.set(ex,ey,.1);world.add(exitGroup);
 const portalFallback=new THREE.Group();exitGroup.add(portalFallback);
 mesh(tileGeo,metal,portalFallback);box(portalFallback,visor,0,0,.24,.73,.77,.08);
 const portalMaterial=mat('#87df72',.25,.25,'#368e29'),portal=new THREE.Group();portalFallback.add(portal);
 for(const x of [-.30,.30])box(portal,portalMaterial,x,0,.32,.055,.65,.055);
 for(const y of [-.30,.30])box(portal,portalMaterial,0,y,.32,.60,.055,.055);
 for(const side of [-1,1]){const bar=box(portal,portalMaterial,side*.09,.02,.34,.06,.25,.04);bar.rotation.z=side*.75;}
 // A local illustrated face preserves the tiny machined details at cell size.
 // The original geometry stays available when the decorative asset cannot load.
 const portalFaceMaterial=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false});materials.add(portalFaceMaterial);
 const portalFace=mesh(geo(new THREE.PlaneGeometry(1,1)),portalFaceMaterial,exitGroup,0,0,.44);portalFace.visible=false;
 const portalArt=new THREE.TextureLoader().load('/images/robby-exit-portal.webp',texture=>{
  if(disposed){texture.dispose();return;}texture.colorSpace=THREE.SRGBColorSpace;
  portalFaceMaterial.map=texture;portalFaceMaterial.needsUpdate=true;
  portalFace.visible=true;portalFallback.visible=false;host.dataset.portalTexture='loaded';renderer.render(scene,camera);
 },undefined,()=>{host.dataset.portalTexture='fallback';});portalArt.colorSpace=THREE.SRGBColorSpace;textures.add(portalArt);
 const portalHaloMaterial=new THREE.MeshBasicMaterial({map:glowTexture,color:'#42ffb2',transparent:true,opacity:.35,depthWrite:false,toneMapped:false});materials.add(portalHaloMaterial);
 const portalHalo=mesh(haloGeo,portalHaloMaterial,exitGroup,0,0,.42);
 const portalLock=new THREE.Group();exitGroup.add(portalLock);
 mesh(geo(new THREE.TorusGeometry(.075,.018,8,24)),amber,portalLock,0,.065,.51);
 box(portalLock,amber,0,-.045,.54,.24,.18,.035);box(portalLock,visor,0,-.045,.565,.025,.065,.01);
 // The background illustration is the only outer frame; no extra rails,
 // boundary blocks or floating vegetation cover its machined border.
 const particles=Array.from({length:24},()=>{const p=mesh(lumpGeo,lumpMaterial,world);p.visible=false;return {mesh:p,life:0,vx:0,vy:0};});let particleIndex=0,lastMoves=-1,lastHearts=-1;
 // Fixed-size pool: collecting a cell draws its charge into Robby, never the moss debris colour.
 const energyMoteMaterial=mat(ROBBY_ENERGY_COLOR,.05,.22,'#20bfd2');
 const energyMotes=Array.from({length:24},()=>{const p=mesh(unitBox,energyMoteMaterial,world);p.visible=false;p.name='energy-pickup-mote';return {mesh:p,age:ROBBY_ENERGY_PICKUP_SECONDS,from:{x:0,y:0},seed:0};});let energyMoteIndex=0;
 const impactSparks=Array.from({length:14},()=>{const p=mesh(unitBox,amber,world);p.visible=false;return p;});
 const bursts=Array.from({length:8},()=>{const blastMaterial=new THREE.MeshBasicMaterial({map:glowTexture,color:'#ffb34e',transparent:true,opacity:.45,depthWrite:false,toneMapped:false});materials.add(blastMaterial);const group=new THREE.Group();world.add(group);group.visible=false;mesh(haloGeo,blastMaterial,group,0,0,.7).scale.set(2.2,2.2,1);const bits=Array.from({length:10},()=>mesh(unitBox,amber,group));return {group,bits,material:blastMaterial};});
 // Private fade materials: shared body paints must never fade the workshop.
 const transportFades=new Map<THREE.Group,{mesh:THREE.Mesh;original:THREE.Material|THREE.Material[];faded:THREE.Material|THREE.Material[]}[]>();
 function fadeTransport(group:THREE.Group,opacity:number){
  let links=transportFades.get(group);
  if(!links){
   links=[];const copies=new Map<THREE.Material,THREE.Material>();
   const copy=(source:THREE.Material)=>{
    let m=copies.get(source);if(m)return m;
    m=source.clone();m.transparent=true;m.depthWrite=false;materials.add(m);copies.set(source,m);return m;
   };
   group.traverse(object=>{if(object instanceof THREE.Mesh){const original=object.material;links!.push({mesh:object,original,faded:Array.isArray(original)?original.map(copy):copy(original)});}});
   transportFades.set(group,links);
  }
  for(const link of links){
   link.mesh.material=link.faded;
   const faded=Array.isArray(link.faded)?link.faded:[link.faded],original=Array.isArray(link.original)?link.original:[link.original];
   faded.forEach((m,i)=>{
    const source=original[i];m.opacity=source.opacity*opacity;
    // Retained fade copies must follow live plate colours on later transports.
    if((m instanceof THREE.MeshBasicMaterial||m instanceof THREE.MeshStandardMaterial)&&(source instanceof THREE.MeshBasicMaterial||source instanceof THREE.MeshStandardMaterial))m.color.copy(source.color);
    if(m instanceof THREE.MeshStandardMaterial&&source instanceof THREE.MeshStandardMaterial){m.emissive.copy(source.emissive);m.emissiveIntensity=source.emissiveIntensity;}
   });
  }
 }
 const transportBeams=Array.from({length:transportPads.size},()=>{
  const paint=new THREE.MeshBasicMaterial({color:'#78eaff',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});materials.add(paint);
  const root=new THREE.Group();world.add(root);root.visible=false;
  const column=mesh(haloGeo,paint,root,0,0,.9);column.scale.set(.7,1.35,1);
  const scan=mesh(unitBox,paint,root,0,0,1.05);scan.scale.set(.82,.025,.02);
  const particles=Array.from({length:20},()=>mesh(unitBox,paint,root));
  return {root,paint,scan,particles};
 });
 // The exit uses an inward iris, not a second transporter column.
 const exitBeamPaint=new THREE.MeshBasicMaterial({color:'#86ffb2',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});materials.add(exitBeamPaint);
 const exitGoldPaint=new THREE.MeshBasicMaterial({color:'#ffdf8a',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});materials.add(exitGoldPaint);
 const exitBeam=new THREE.Group();exitBeam.position.set(ex,ey,0);world.add(exitBeam);exitBeam.visible=false;
 const exitHaloPaint=new THREE.MeshBasicMaterial({map:glowTexture,color:'#86ffb2',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});materials.add(exitHaloPaint);
 const exitBeamHalo=mesh(haloGeo,exitHaloPaint,exitBeam,0,0,.98);
 const exitIris=mesh(geo(new THREE.TorusGeometry(1,.035,6,40)),exitBeamPaint,exitBeam,0,0,1.05);
 const exitIrisInner=mesh(geo(new THREE.TorusGeometry(1,.018,6,40)),exitGoldPaint,exitBeam,0,0,1.08);
 const exitMotes=Array.from({length:24},(_,i)=>mesh(unitBox,i%3===0?exitGoldPaint:exitBeamPaint,exitBeam));
 let lastTick=-1,subTick=0;
 let initialized=false,lastTime=0;const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function draw(state:RobbySnapshot,now=0,animate=false,impactSeconds=ROBBY_IMPACT_SECONDS,transportSeconds=ROBBY_TRANSPORT_SECONDS,exitSeconds=ROBBY_EXIT_BEAM_SECONDS){
  const dt=lastTime?Math.min(.05,Math.max(0,(now-lastTime)/1000)):0;lastTime=now;updateMoss(state);
  if(lastTick!==state.tick)subTick=0;else if(animate)subTick=Math.min(ROBBY_TICK,subTick+dt);lastTick=state.tick;
  // Restore opaque originals immediately on completion, pause or restart.
  for(const links of transportFades.values())for(const link of links)link.mesh.material=link.original;
  for(const beam of transportBeams)beam.root.visible=false;
  exitBeam.visible=false;
  for(const [index,wall] of breakableWalls)wall.visible=state.tiles[index]==='brick';
  const speed=!initialized||!animate||reduced.matches?1:1-Math.exp(-dt*30);
  const beltPhase=reduced.matches?0:((state.tick%ROBBY_BELT_TICKS)+subTick/ROBBY_TICK)/ROBBY_BELT_TICKS;
  host.dataset.magnets=String(magneticEmitters.size);let activeMagnets=0;
  for(const [index,m] of magneticEmitters){
   const source=state.magnets?.find(m=>m.x===index%state.width&&m.y===Math.floor(index/state.width));
   const active=!!source&&robbyMagnetActive(state,source);if(active)activeMagnets++;
   m.field.visible=active;m.status.visible=active;m.light.emissiveIntensity=active?.8:0;
   m.light.color.set(active?'#cb91ff':'#665477');
  }
  host.dataset.activeMagnets=String(activeMagnets);
  host.dataset.timedBarriers=String(timedBarriers.size);
  for(const [index,b] of timedBarriers){
   const stateOfBarrier=robbyBarrierState(state,index%state.width,Math.floor(index/state.width));if(!stateOfBarrier)continue;
   const appearance=robbyBarrierAppearance(stateOfBarrier.phase,state.tick*ROBBY_TICK+subTick,reduced.matches);
   b.field.visible=appearance.lasers;b.lamps.color.set(appearance.color).multiplyScalar(appearance.brightness);
   b.halos.color.set(appearance.color);b.halos.opacity=.09+.17*appearance.brightness;
  }
  host.dataset.conveyors=String(belts.length);
  for(const belt of belts){
   const direction=robbyBeltDirection(state,belt.index%state.width,Math.floor(belt.index/state.width));
   belt.arrows.forEach((arrow,i)=>{arrow.rotation.z=direction<0?Math.PI:0;arrow.position.x=direction*((i/3+beltPhase/3)%1-.5)*.72;});
   belt.rollers.forEach((roller,i)=>roller.scale.x=.045+(reduced.matches?0:Math.sin((beltPhase+i/5)*Math.PI*2)*.008));
  }
  host.dataset.transportPads=String(transportPads.size);
  for(const [index,pad] of transportPads){
   const x=index%state.width,y=Math.floor(index/state.width),target=robbyTransportTarget(state,x,y);
   pad.busy.visible=!!target&&(state.objects.some(o=>o.x===target.x&&o.y===target.y)||state.player.x===target.x&&state.player.y===target.y);
   const used=state.warps?.findLast(w=>w.from.x===x&&w.from.y===y||w.to.x===x&&w.to.y===y);
   const age=used?(state.tick-used.tick)*ROBBY_TICK+subTick:1;
   pad.light.emissiveIntensity=.65+(reduced.matches?0:Math.max(0,1-age/.65)*.85);
   pad.spin.rotation.z=reduced.matches?0:(state.tick*ROBBY_TICK+subTick)*.65;
  }
  host.dataset.switches=String(switches.size);
  for(const control of switches.values()){
   const on=!!state.circuits?.find(c=>c.channel===control.channel)?.latched;
   control.lever.rotation.z+=((on?-.6:.6)-control.lever.rotation.z)*speed;
   control.light.emissiveIntensity=on?1.6:.3;control.indicator.visible=on;
  }
  host.dataset.fragileFloors=String(fragileFloors.size);
  for(const [index,floor] of fragileFloors){
   const status=state.floors?.find(f=>f.y*state.width+f.x===index);
   if(!status){floor.root.visible=false;continue;}
   const pose=robbyFloorPose(status,state.tick,animate?subTick:0,reduced.matches);
   floor.root.visible=pose.visible&&(state.tiles[index]==='fragile'||pose.broken);
   floor.mark.visible=!pose.broken;
   floor.light.emissiveIntensity=status.breakAt===undefined?.2:reduced.matches?.6:.3+pose.progress*.8;
   floor.cracks.forEach((g,i)=>g.visible=!pose.broken&&i<pose.stage);
   floor.leds.forEach((led,i)=>led.visible=!pose.broken&&i<Math.ceil((1-pose.progress)*8));
   floor.pieces.forEach((p,i)=>{
    const sx=i%2===0?-1:1,sy=i<2?-1:1,t=pose.broken?pose.collapse:0;
    p.position.set(sx*(.215+t*.12),sy*.215-t*.18,.04-t*.65);
    p.rotation.z=sx*t*.3;p.scale.setScalar(1-t);
   });
  }
  for(const [index,plate] of pressurePlates){
   const pressed=robbyPlatePressed(state,index%state.width,Math.floor(index/state.width));
   plate.face.position.z+=((pressed?-.105:0)-plate.face.position.z)*speed;
   plate.suspension.scale.z=1+plate.face.position.z/.175;plate.light.emissiveIntensity=pressed?2:.4;
  }
  const circuitInputs=new Map((state.circuits??[]).map(c=>[c.channel,robbyCircuitInputs(state,c.channel)]));
  host.dataset.circuitInputs=[...circuitInputs].filter(([,v])=>v.required>1).map(([channel,v])=>`${channel}:${v.active}/${v.required}`).join(',');
  host.dataset.circuitInputLights=String([...energyGates.values()].reduce((n,g)=>n+g.inputs.length,0));
  for(const [index,gate] of energyGates){
   const inputs=circuitInputs.get(gate.channel);
   gate.inputs.forEach((lamp,i)=>{
    const pressed=inputs?.pressed[i]??false;
    lamp.color.set(pressed?circuitColors[gate.channel-1]:'#203039');lamp.emissiveIntensity=pressed?2.8:.03;
   });
   const open=robbyGateOpen(state,index%state.width,Math.floor(index/state.width));gate.open+=((open?1:0)-gate.open)*speed;
   gate.doors.forEach((door,i)=>{door.position.x=(i===0?-1:1)*(.19+gate.open*.20);door.scale.x=.37*(1-gate.open*.85);});
   gate.beams.visible=!open;gate.light.emissiveIntensity=open?1.8:.6;
  }
  const robotPlate=robbyPlateColor(state,state.player);robotHalo.visible=!!robotPlate;
  for(const {paint,base} of robotShells){paint.color.set(robotPlate??base.color);paint.emissive.set(robotPlate??'#000000');paint.emissiveIntensity=robotPlate ? 3.2 : 0;}
  robotLED.color.set(robotPlate??cyan.color);robotLED.emissive.set(robotPlate??cyan.emissive);robotLED.emissiveIntensity=robotPlate ? 5.5 : cyan.emissiveIntensity;
  robotEyeGlow.visible=!!robotPlate;
  if(robotPlate){robotHaloPaint.color.set(robotPlate);robotEyePaint.color.set(robotPlate);}
  const [rx,ry]=pos(state.player.x,state.player.y);if(state.warps?.some(w=>w.entity==='robot'&&w.tick===state.tick))robot.position.set(rx,ry,0);robot.position.x+=(rx-robot.position.x)*speed;robot.position.y+=(ry-robot.position.y)*speed;
  const impact=state.phase==='lost'?robbyImpactPose(impactSeconds,reduced.matches,state.beltImpact?.direction??0):null;
  robot.visible=true;robot.rotation.z=impact?.tilt??0;robot.scale.set(impact?.scaleX??1,impact?.scaleY??1,1);
  if(impact){robot.position.set(rx+(state.beltImpact?.direction??0)*.32*(1-impact.scaleX),state.beltImpact?ry:ry-.44*(1-impact.scaleY),0);}
  if(impact&&state.death==='blast'){robot.scale.set(.85,.85,1);robot.rotation.z=-impact.drop*.5;robot.position.set(rx,ry-impact.drop*.12,0);}
  world.position.set(impact?.shakeX??0,impact?.shakeY??0,0);
  host.dataset.impactPose=impact?'crushed':'normal';
  const hitter=impact?state.objects.find(ob=>state.beltImpact?ob.id===state.beltImpact.objectId:(ob.kind==='rock'||ob.kind==='crate')&&ob.x===state.player.x&&ob.y===state.player.y-1):undefined;
  for(const g of dynamic.values())g.visible=false;
  for(const ob of state.objects){
   const g=dynamic.get(ob.id)!;g.visible=true;const old=objectPose.get(ob.id),[x,y]=pos(ob.x,ob.y);
   const feedback=cargoFeedback.get(ob.id);
   if(feedback){
    const color=robbyCargoPlateColor(state,ob);feedback.indicator.visible=!!color;
    for(const {material,base} of feedback.paints){material.color.set(color??base);material.emissive.set(color??'#000000');material.emissiveIntensity=color ? 2.4 : 0;}
    if(color){feedback.light.color.set(color);feedback.halo.color.set(color);}
   }
   const warped=state.warps?.some(w=>w.entity===ob.id&&w.tick===state.tick);if(warped)g.position.set(x,y,.39);
   let angle=old?.angle??0;if(warped||!animate||reduced.matches)angle=0;else if(ob.kind==='rock'&&old&&old.x!==ob.x)angle-=(ob.x-old.x)*Math.PI*.7;
   objectPose.set(ob.id,{x:ob.x,angle});g.position.x+=(x-g.position.x)*speed;g.position.y+=(y-g.position.y)*speed;g.position.z=.39;g.rotation.z+=(angle-g.rotation.z)*speed;
   const bomb=bombs.get(ob.id);if(bomb){
    const armed=ob.fuse!==undefined,number=Math.ceil((ob.fuse??0)*ROBBY_TICK);bomb.warning.visible=armed;for(const cell of bomb.warning.children)cell.visible=robbyInterior(state,ob.x+cell.position.x,ob.y-cell.position.y);
    bomb.labels.forEach((label,i)=>label.visible=armed&&number===i+1);
    bomb.material.emissiveIntensity=armed&&!reduced.matches?1.4+Math.sin(now*.008)*.5:.9;
   }
   if(impact&&ob.id===hitter?.id){
    if(state.beltImpact)g.position.set(x+(rx-state.beltImpact.direction*.12-x)*impact.drop,ry,.39);
    else g.position.set(rx,y+(ry+.12-y)*impact.drop,.39+impact.drop*.3);
   }
  }
  host.dataset.flowers=String(bonusFlowers.size);
  for(const f of state.flowers??[]){
   const model=bonusFlowers.get(f.id);if(!model)continue;const phase=robbyFlowerState(f,state.tick),{root,petals,stem,core,paint,special,badge}=model;
   const collected=f.collectedAt!==undefined,age=collected?(state.tick-f.collectedAt!)*ROBBY_TICK+subTick:0;
   root.visible=phase.points>0||phase.phase==='sprout'||collected&&age<.55&&!reduced.matches;
   stem.visible=!collected;core.visible=!collected;
   const bud=phase.phase==='bud'||phase.phase==='sprout',wilt=phase.phase==='wilt',decay=wilt?phase.progress:0;
   paint.color.set(wilt?'#a38c64':bud?'#b0d7c6':f.kind==='mushroom'?'#65f6dc':f.kind==='gold'?'#ffe77d':f.group===2?'#91e9ef':'#d6b7ff');paint.emissiveIntensity=wilt?0:bud?.06:f.kind==='mushroom'?.65:.3;
   special.visible=!bud&&!collected;special.scale.setScalar(wilt?1-decay*.4:1);
   if(badge)badge.visible=!collected;
   if(f.kind==='mushroom')core.visible=false;
   core.scale.setScalar(bud?.055:.09);core.scale.z=.035;
   for(const [i,p] of petals.entries()){
    const angle=i*Math.PI/3,radius=collected?.18+age*.6:bud?.035+phase.progress*.025:.18;
    p.visible=(bud||!['mushroom','gold'].includes(f.kind??''))&&(!wilt||i<Math.ceil((1-decay)*5)+1);
    p.position.set(Math.sin(angle)*radius,.03+Math.cos(angle)*radius-decay*.14,.57-i*.002);
    p.rotation.z=-angle+decay*.5;p.scale.set(bud?.055:.105,collected?.16*(1-age/.6):bud?.11:.165*(1-decay*.65),.035);
   }
  }
  host.dataset.mowers=String(state.mowers?.length??0);
  for(const [id,{root,sparks}] of mowerModels){
   const mower=state.mowers?.find(m=>m.id===id),wreck=state.wrecks?.find(w=>w.id===id);
   const age=wreck?(state.tick-wreck.tick)*ROBBY_TICK+subTick:0;
   root.visible=!!mower||!!wreck&&age<1.25;if(!mower&&!wreck)continue;
   const source=mower??wreck!,[x,y]=pos(source.x,source.y);
   root.position.x+=(x-root.position.x)*speed;root.position.y+=(y-root.position.y)*speed;
   root.scale.set(1,wreck ? .28 : 1,1);root.rotation.z=mower?({up:0,right:-Math.PI/2,down:Math.PI,left:Math.PI/2}[mower.direction]):.45;
   for(const [i,p] of sparks.entries()){
    p.visible=!!wreck&&age<.8&&!reduced.matches;const angle=i*Math.PI/4;
    p.position.set(Math.cos(angle)*(.2+age*.6),Math.sin(angle)*(.2+age*.6),.5);
    p.scale.set(.07,.035,.025);p.rotation.z=angle;
   }
  }
  bursts.forEach(({group,bits,material},i)=>{
   const blast=state.blasts?.slice(-8)[i];
   const age=blast?(state.tick-blast.tick)*ROBBY_TICK+(state.phase==='lost'?impactSeconds:subTick):1;
   group.visible=!!blast&&age<.85;material.opacity=.45*Math.max(0,1-age/.85);if(!blast)return;
   const [x,y]=pos(blast.x,blast.y);group.position.set(x,y,0);
   const expansion=reduced.matches?.8:Math.min(1,age/.6);group.scale.setScalar((blast.kind==='laser'?.42:1)*(.65+expansion*.4));
   for(const [j,bit] of bits.entries()){const a=j*Math.PI/5;bit.visible=!reduced.matches;bit.position.set(Math.cos(a)*(.2+expansion),Math.sin(a)*(.2+expansion),.8);bit.rotation.z=a+age*2;bit.scale.set(.06*(1-expansion*.7),.025,.025);}
  });
  for(const [i,spark] of impactSparks.entries()){
   spark.visible=!!impact?.showSparks;if(!impact)continue;
   const angle=i*Math.PI*2/impactSparks.length,distance=.2+impact.sparks*.7;
   spark.position.set(rx+Math.cos(angle)*distance,ry-.12+Math.sin(angle)*distance*.5,.85);
   spark.rotation.z=angle;spark.scale.set(.07*(1-impact.sparks),.018,.018);
  }
  for(const [index,cell] of energyCells){
   const present=state.tiles[index]==='heart';
   if(cell.root.visible&&!present&&initialized&&animate&&!reduced.matches&&state.hearts>lastHearts){
    for(let i=0;i<8;i++){const mote=energyMotes[energyMoteIndex++%energyMotes.length];mote.age=0;mote.from={x:cell.root.position.x+(i%3-1)*.07,y:cell.root.position.y};mote.seed=i;mote.mesh.visible=true;}
   }
   cell.root.visible=present;
   const pose=robbyEnergyPose(animate?now*.001:0,index,reduced.matches);
   cell.body.position.z=pose.lift;cell.body.rotation.y=pose.turn;cell.core.emissiveIntensity=pose.intensity;cell.halo.opacity=pose.halo;
   const charges=robbyEnergySegments(now*.001,index,reduced.matches||!animate);
   cell.segments.forEach((paint,i)=>{
    const charge=charges[i];paint.color.set(ROBBY_ENERGY_COLOR).multiplyScalar(.12+charge*.88);
    paint.emissiveIntensity=.05+charge*2.7;
   });
  }
  host.dataset.energyCells=String([...energyCells.values()].filter(c=>c.root.visible).length);
  for(const mote of energyMotes){
   if(!animate||reduced.matches){mote.age=ROBBY_ENERGY_PICKUP_SECONDS;mote.mesh.visible=false;continue;}
   mote.age+=dt;const progress=mote.age/ROBBY_ENERGY_PICKUP_SECONDS;mote.mesh.visible=progress<1;
   if(!mote.mesh.visible)continue;
   const pose=robbyEnergyMote(progress,mote.from,{x:rx,y:ry+.13},mote.seed);
   mote.mesh.position.set(pose.x,pose.y,.85);mote.mesh.scale.setScalar(pose.scale);mote.mesh.rotation.z=progress*3+mote.seed;
  }
  const beamPose=robbyTransportPose(transportSeconds,reduced.matches);
  const activeWarps=beamPose.done?[]:(state.warps??[]).filter(w=>w.tick===state.tick);
  host.dataset.transportPhase=activeWarps.length?(beamPose.opacity===0?'transit':beamPose.side==='from'?'departing':'arriving'):'idle';
  for(const [i,warp] of activeWarps.entries()){
   const group=warp.entity==='robot'?robot:dynamic.get(warp.entity);
   if(!group)continue;
   const point=warp[beamPose.side],[x,y]=pos(point.x,point.y);
   group.position.set(x,y,warp.entity==='robot'?0:.39);fadeTransport(group,beamPose.opacity);
   for(const [sideIndex,side] of (['from','to'] as const).entries()){
    const beam=transportBeams[i*2+sideIndex];if(!beam)continue;
    const [bx,by]=pos(warp[side].x,warp[side].y);beam.root.position.set(bx,by,0);
    beam.root.visible=side===beamPose.side&&beamPose.energy>0;
    const channel=state.portals?.find(p=>p.ends.some(e=>e.x===warp.from.x&&e.y===warp.from.y))?.channel??1;
    beam.paint.color.set(transportColors[channel-1]);beam.paint.opacity=beamPose.energy*.65;
    beam.scan.position.y=-.5+beamPose.progress;
    beam.particles.forEach((particle,j)=>{
     const phase=(j*.61803398875+beamPose.progress*.75)%1;
     particle.position.set(Math.sin(j*2.4)*(.16+(j%3)*.07),-.55+phase*1.1,1.05+(j%2)*.02);
     particle.scale.set(.016+(j%3)*.006,.035+.07*beamPose.energy,.018);
    });
   }
  }
  const exitPose=state.phase==='won'?robbyExitBeamPose(exitSeconds,reduced.matches):null;
  host.dataset.exitBeam=exitPose?exitPose.done?'complete':'dissolving':'idle';
  host.dataset.exitBeamProgress=String(exitPose?.progress??0);
  if(exitPose){
   robot.position.set(ex,ey,.65+exitPose.depth);robot.scale.setScalar(exitPose.scale);robot.rotation.z=exitPose.turn;
   robot.visible=!exitPose.done;fadeTransport(robot,exitPose.opacity);
   exitBeam.visible=exitPose.energy>0;
   exitBeamPaint.opacity=exitPose.energy*.65;exitGoldPaint.opacity=exitPose.energy*.7;exitHaloPaint.opacity=exitPose.energy*.5;
   exitBeamHalo.scale.setScalar(.9+exitPose.energy*.45);
   exitIris.scale.setScalar(exitPose.radius);exitIrisInner.scale.setScalar(exitPose.radius*.78);
   for(const [j,mote] of exitMotes.entries()){
    const angle=j*Math.PI/12+exitPose.progress*2.6,radius=(.3+(j%4)*.11)*(1-exitPose.progress);
    mote.position.set(Math.cos(angle)*radius,Math.sin(angle)*radius,1.1);
    mote.rotation.z=angle;mote.scale.set(.018,.04+exitPose.energy*.025,.02);
   }
  }
  const unlocked=state.hearts===state.total;portalMaterial.color.set(unlocked?'#aeff8c':'#82bd69');portalMaterial.emissive.set(unlocked?'#45c531':'#25591b');portalMaterial.emissiveIntensity=unlocked?1.1:.35;
  portalLock.visible=!unlocked;portalHalo.visible=unlocked;host.dataset.portalState=unlocked?'unlocked':'locked';
  portalFaceMaterial.color.set(unlocked?'#ffffff':'#687776');
  portalHaloMaterial.opacity=unlocked&&animate&&!reduced.matches?.32+Math.sin(now*.002)*.07:.35;
  if(animate&&!reduced.matches&&initialized&&state.moves!==lastMoves&&state.hearts===lastHearts){
   const color=lumpMaterial;
   for(let i=0;i<6;i++){const p=particles[particleIndex++%particles.length];p.mesh.material=color;p.mesh.position.set(rx+(i%3-.9)*.13,ry,.55);p.mesh.scale.setScalar(.22+(i%2)*.10);p.life=.35;p.vx=(i-2.5)*.65;p.vy=.8+(i%3)*.25;p.mesh.visible=true;}
  }
  for(const p of particles){if(!animate||reduced.matches){p.life=0;p.mesh.visible=false;continue;}p.life-=dt;p.mesh.visible=p.life>0;if(p.life>0){p.mesh.position.x+=p.vx*dt;p.mesh.position.y+=p.vy*dt;p.vy-=5*dt;}}
  lastMoves=state.moves;lastHearts=state.hearts;initialized=true;renderer.render(scene,camera);
 }
 function resize(){
  const {width,height}=host.getBoundingClientRect();if(!width||!height)return;
  renderer.setSize(width,height,false);
  const frame=robbyBoardFrame(width,height,initial);
  host.style.backgroundSize=frame.backgroundSize;
  host.style.backgroundPosition=frame.backgroundPosition;
  camera.left=frame.left;camera.right=frame.right;camera.top=frame.top;camera.bottom=frame.bottom;
  camera.updateProjectionMatrix();renderer.render(scene,camera);
 }
 const observer=new ResizeObserver(resize);observer.observe(host);resize();draw(initial);
 return {renderer,draw,robotSize,dispose(){disposed=true;observer.disconnect();renderer.setAnimationLoop(null);for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();environment.dispose();renderer.dispose();}};
}
