import {test,expect} from '@playwright/test';

// Exercise the real renderer and its material instances, not just DOM counters.
// This isolated visual fixture never modifies production game/controller state.
test('plate lights follow cargo and Robby independently and survive repeated transport fades',async({page},info)=>{
 test.setTimeout(120000);
 if(info.project.name==='desktop')await page.setViewportSize({width:800,height:600});
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.75}));
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/robots.txt');
 const result=await page.evaluate(async()=>{
  const scenePath='/src/lib/robby-scene.ts',enginePath='/src/lib/robby-engine.ts';
  const [{createRobbyScene},{newRobby,robbySnapshot}]=await Promise.all([import(scenePath),import(enginePath)]);
  document.body.replaceChildren();document.body.style.margin='0';
  const host=document.createElement('div'),canvas=document.createElement('canvas');
  host.style.cssText='position:fixed;inset:0;background:#10252d';host.append(canvas);document.body.append(host);
  const rows:string[][]=Array.from({length:11},(_,y)=>Array.from({length:16},(_,x)=>!x||x===15||!y||y===10?'#':'m'));
  rows[9][1]='R';rows[1][14]='E';
  for(const [x,p,g] of [[3,'1','I'],[7,'2','J'],[11,'3','K']] as const){rows[5][x]=p;rows[8][x]=g;}
  for(const [x,p] of [[11,'1'],[12,'2'],[13,'3']] as const)rows[3][x]=p;
  const state=newRobby(rows.map(r=>r.join('')));
  state.objects=[{id:0,kind:'crate',x:3,y:5,moving:false},{id:1,kind:'rock',x:7,y:5,moving:false},{id:2,kind:'crate',x:11,y:5,moving:false},{id:3,kind:'rock',x:7,y:3,moving:false},{id:4,kind:'crate',x:3,y:3,moving:false}];
  const pristine=robbySnapshot(state),view=createRobbyScene(canvas,host,state);
  const render=view.renderer.render.bind(view.renderer);let rendered:any;
  view.renderer.render=(scene:any,camera:any)=>{rendered=scene;render(scene,camera);};
  const snapshot=()=>state.objects.map((o:{id:number})=>{
   const root=rendered.getObjectByName('cargo-'+o.id),body=root.getObjectByName('cargo-body'),indicator=root.getObjectByName('plate-indicator');
   const panel=root.getObjectByName('cargo-panel')?.material,trim=root.getObjectByName('cargo-trim')?.material;
   return {id:o.id,visible:root.visible,lit:indicator.visible,color:body.material.emissive.getHexString(),paint:body.material.color.getHexString(),intensity:body.material.emissiveIntensity,rim:indicator.children[1].material.color.getHexString(),brace:root.getObjectByName('cargo-brace')?.material.emissive.getHexString(),panel:panel?.emissive.getHexString(),panelPaint:panel?.color.getHexString(),trim:trim?.emissive.getHexString(),trimPaint:trim?.color.getHexString()};
  });
  const plateSnapshot=()=>[3,7,11].map(x=>{
   const root=rendered.getObjectByName(`pressure-plate-${5*state.width+x}`),tread=root.getObjectByName('pressure-tread'),spring=root.getObjectByName('pressure-suspension');
   const deck=tread.children[0];deck.geometry.computeBoundingBox();
   return {z:tread.position.z,deckZ:deck.position.z+tread.position.z,depth:deck.geometry.parameters.options.depth,compression:spring.scale.z,coils:spring.children.length,markClearance:tread.getObjectByName('pressure-mark').position.z-deck.position.z-deck.geometry.boundingBox.max.z};
  });
  const draw=()=>{view.draw(state,0,false);return snapshot();};
  const initial=draw(),platesPressed=plateSnapshot();
  state.objects[0].x=4;const off=draw(),platesReleased=plateSnapshot();
  state.objects[1].x=8;state.objects[0].x=7;const changed=draw();
  const warp=(x:number,y:number)=>{
   const ob=state.objects[0],from={x:ob.x,y:ob.y};ob.x=x;ob.y=y;state.tick++;
   state.warps=[{entity:0,from,to:{x,y},tick:state.tick}];
   view.draw(state,state.tick*180,false,1,.54);return snapshot()[0];
  };
  // Reuse already-created fade clones with different plate colours, then none.
  const fadeII=warp(7,5),fadeI=warp(3,5),fadeOff=warp(4,5);
  state.warps=[];state.objects=state.objects.filter((o:{id:number})=>o.id!==1);draw();
  const removedVisible=rendered.getObjectByName('cargo-1').visible;
  const robotSnapshot=()=>{
   const root=rendered.getObjectByName('robby'),body=root.getObjectByName('robby-body'),led=root.getObjectByName('robby-led'),halo=root.getObjectByName('robby-plate-halo');
   const arm=root.getObjectByName('robby-arm').material;
   return {color:body.material.emissive.getHexString(),paint:body.material.color.getHexString(),intensity:body.material.emissiveIntensity,led:led.material.color.getHexString(),ledEmission:led.material.emissive.getHexString(),ledIntensity:led.material.emissiveIntensity,halo:halo.visible,haloColor:halo.material.color.getHexString(),arm:arm.emissive.getHexString(),armPaint:arm.color.getHexString(),eyes:root.getObjectByName('robby-eye-glow').visible};
  };
  const robotOff=robotSnapshot(),robotColors=[];
  // Repeat actual robot transport fading, changing the private materials each time.
  state.objects=[];
  for(const x of [3,7,11,4]){
   const from={...state.player};state.player={x,y:5};state.tick++;
   state.warps=[{entity:'robot',from,to:{...state.player},tick:state.tick}];
   view.draw(state,state.tick*180,false,1,.54);robotColors.push(robotSnapshot());
  }
  state.objects=pristine.objects;view.draw(pristine);const restored=snapshot();
  // Show Robby standing on III alongside the two remaining coloured weights.
  pristine.objects=pristine.objects.filter((o:{id:number})=>o.id!==2);pristine.player={x:11,y:5};view.draw(pristine);
  return {initial,off,changed,fadeII,fadeI,fadeOff,removedVisible,robotOff,robotColors,restored,platesPressed,platesReleased,robotSize:{x:view.robotSize.x,y:view.robotSize.y}};
 });
 const colors=['45e7f2','f073b5','ffc762'];
 for(let i=0;i<3;i++){expect(result.initial[i].lit).toBe(true);expect(result.initial[i].color).toBe(colors[i]);expect(result.initial[i].paint).toBe(colors[i]);expect(result.initial[i].rim).toBe(colors[i]);expect(result.initial[i].intensity).toBe(2.4);}
 for(const i of [0,2])expect(result.initial[i]).toMatchObject({panel:colors[i],panelPaint:colors[i],trim:colors[i],trimPaint:colors[i]});
 expect(result.initial[0].brace).toBe(colors[0]);expect(result.initial[2].brace).toBe(colors[2]);expect(result.initial[4].brace).toBe('000000');
 for(const i of [3,4]){expect(result.initial[i].lit).toBe(false);expect(result.initial[i].intensity).toBe(0);}
 expect(result.off[0].lit).toBe(false);expect(result.off[0].color).toBe('000000');expect(result.off[0].brace).toBe('000000');expect(result.off[1].color).toBe(colors[1]);
 expect(result.off[0]).toMatchObject({paint:'e3dfc5',panel:'000000',panelPaint:'18303b',trim:'000000',trimPaint:'a9b5b4'});
 expect(result.changed[1].paint).toBe('a9b5b4');
 expect(result.changed[0].color).toBe(colors[1]);expect(result.changed[1].lit).toBe(false);expect(result.changed[4].intensity).toBe(0);
 expect(result.fadeII.color).toBe(colors[1]);expect(result.fadeII.rim).toBe(colors[1]);
 expect(result.fadeI.color).toBe(colors[0]);expect(result.fadeI.rim).toBe(colors[0]);
 expect(result.fadeOff.lit).toBe(false);expect(result.fadeOff.intensity).toBe(0);expect(result.removedVisible).toBe(false);
 expect(result.robotOff).toMatchObject({color:'000000',paint:'e3dfc5',intensity:0,led:'71f5ff',ledEmission:'15bacd',ledIntensity:1.4,halo:false,arm:'000000',armPaint:'626e71',eyes:false});
 for(let i=0;i<3;i++)expect(result.robotColors[i]).toMatchObject({color:colors[i],paint:colors[i],intensity:3.2,led:colors[i],ledEmission:colors[i],ledIntensity:5.5,halo:true,haloColor:colors[i],arm:colors[i],armPaint:colors[i],eyes:true});
 expect(result.robotColors[3]).toMatchObject({color:'000000',paint:'e3dfc5',intensity:0,led:'71f5ff',ledEmission:'15bacd',ledIntensity:1.4,halo:false,arm:'000000',armPaint:'626e71',eyes:false});
 for(let i=0;i<3;i++)expect(result.restored[i].color).toBe(colors[i]);
 for(const plate of result.platesPressed){expect(plate.z).toBeCloseTo(-.105);expect(plate.compression).toBeCloseTo(.4);expect(plate.coils).toBe(12);expect(plate.depth).toBeGreaterThan(.1);expect(plate.markClearance).toBeGreaterThan(0);}
 expect(result.platesReleased[0].z).toBe(0);expect(result.platesReleased[0].compression).toBe(1);
 expect(result.platesReleased[0].deckZ).toBeGreaterThan(result.platesPressed[0].deckZ);
 expect(result.platesReleased[1].z).toBeCloseTo(-.105);
 expect(result.robotSize.x).toBeLessThan(.9);expect(result.robotSize.y).toBeLessThan(.94);
 await page.screenshot({path:info.outputPath('cargo-pressure-plate-colours.png')});expect(errors).toEqual([]);
});
