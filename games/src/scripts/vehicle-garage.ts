import {DEFAULT_VEHICLE,type GarageVehicleId} from '../lib/vehicle-catalog';
const dialog=document.querySelector<HTMLDialogElement>('#vehicle-dialog');
if(dialog){
 const stage=dialog.querySelector<HTMLElement>('#vehicle-stage')!,canvas=dialog.querySelector<HTMLCanvasElement>('#vehicle-canvas')!,status=dialog.querySelector<HTMLElement>('#vehicle-status')!;
 const life=new AbortController(),options={signal:life.signal};
 let viewer:ReturnType<typeof import('../lib/vehicle-viewer').createVehicleViewer>|undefined,opener:HTMLElement|undefined,generation=0,frame=0,last=0;
 let previewId:GarageVehicleId=DEFAULT_VEHICLE.id;
 const brakeButton=dialog.querySelector<HTMLButtonElement>('[data-garage-brake]')!;
 const vehicleButtons=Array.from(dialog.querySelectorAll<HTMLButtonElement>('[data-vehicle-id]')),confirm=dialog.querySelector<HTMLButtonElement>('[data-garage-confirm]')!;
 function showVehicle(id:GarageVehicleId){
  const button=vehicleButtons.find(b=>b.dataset.vehicleId===id);if(!button)return;previewId=id;stop();
  for(const item of vehicleButtons){const active=item===button;item.setAttribute('aria-pressed',String(active));item.querySelector('[data-vehicle-label]')!.textContent=active?item.dataset.activeLabel!:item.dataset.idleLabel!;}
  dialog!.querySelector('[data-vehicle-description]')!.textContent=button.dataset.description!;
  const preview=button.dataset.previewOnly==='true';dialog!.querySelector<HTMLElement>('[data-vehicle-preview]')!.hidden=!preview;confirm.textContent=preview?confirm.dataset.returnLabel!:confirm.dataset.driveLabel!;
  brakeButton.hidden=id!=='future-bike';brakeButton.disabled=!viewer;brakeButton.setAttribute('aria-pressed','false');
  canvas.setAttribute('aria-label',button.dataset.vehicleName+' · 3D');viewer?.select(id);
 }
 const held=new Set<string>();let drag:{x:number;y:number;id:number}|undefined;
 const directions:Record<string,[number,number]>={left:[-1,0],right:[1,0],up:[0,1],down:[0,-1]};
 const stop=()=>{held.clear();cancelAnimationFrame(frame);frame=0;last=0;drag=undefined;};
 function tick(now:number){
  frame=0;if(!dialog!.open||document.hidden||!viewer||!held.size){last=0;return;}
  const dt=last?Math.min(.05,(now-last)/1000):1/60;last=now;let yaw=0,pitch=0;
  for(const direction of held){yaw+=directions[direction][0];pitch+=directions[direction][1];}viewer.move(yaw*dt*1.6,pitch*dt*1.1);
  frame=requestAnimationFrame(tick);
 }
 function hold(direction:string){held.add(direction);if(!frame)frame=requestAnimationFrame(tick);}
 document.querySelectorAll<HTMLButtonElement>('.garage-launch').forEach(button=>button.addEventListener('click',async()=>{
  if(dialog!.open)return;showVehicle(DEFAULT_VEHICLE.id);opener=button;dialog!.showModal();stage.focus({preventScroll:true});status.textContent=dialog!.dataset.loading!;status.hidden=false;canvas.hidden=false;
  const current=++generation;
  try{const {createVehicleViewer}=await import('../lib/vehicle-viewer');if(current!==generation||!dialog!.open)return;viewer=createVehicleViewer(stage,canvas,previewId);status.hidden=true;brakeButton.disabled=false;}
  catch{if(current===generation&&dialog!.open){canvas.hidden=true;status.textContent=dialog!.dataset.error!;status.hidden=false;}}
 },options));
 brakeButton.addEventListener('click',()=>{if(!viewer||previewId!=='future-bike')return;stop();const active=brakeButton.getAttribute('aria-pressed')!=='true';brakeButton.setAttribute('aria-pressed',String(active));viewer.brakePreview(active);},options);
 vehicleButtons.forEach(button=>button.addEventListener('click',()=>showVehicle(button.dataset.vehicleId as GarageVehicleId),options));
 confirm.addEventListener('click',()=>{if(previewId!==DEFAULT_VEHICLE.id)showVehicle(DEFAULT_VEHICLE.id);else dialog!.close();},options);
 dialog.querySelectorAll<HTMLButtonElement>('[data-garage-close]').forEach(button=>button.addEventListener('click',()=>dialog!.close(),options));
 dialog.addEventListener('close',()=>{generation++;stop();viewer?.dispose();viewer=undefined;opener?.focus({preventScroll:true});},options);
 dialog.querySelectorAll<HTMLButtonElement>('[data-garage-view]').forEach(button=>button.addEventListener('click',()=>{viewer?.view(button.dataset.garageView!);stage.focus({preventScroll:true});},options));
 dialog.querySelectorAll<HTMLButtonElement>('[data-garage-turn]').forEach(button=>{
  const direction=button.dataset.garageTurn!;
  button.addEventListener('pointerdown',e=>{button.setPointerCapture(e.pointerId);hold(direction);},options);
  for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,()=>held.delete(direction),options);
  button.addEventListener('click',()=>{const [yaw,pitch]=directions[direction];viewer?.move(yaw*.13,pitch*.1);},options);
 });
 dialog.addEventListener('keydown',e=>{
  const direction=e.key.startsWith('Arrow')?e.key.slice(5).toLowerCase():'';
  if(directions[direction]){e.preventDefault();e.stopPropagation();hold(direction);}
  else if(e.code==='Space'&&e.target===stage){e.preventDefault();e.stopPropagation();}
 },options);
 dialog.addEventListener('keyup',e=>{const direction=e.key.slice(5).toLowerCase();if(e.key.startsWith('Arrow')){held.delete(direction);e.preventDefault();e.stopPropagation();}},options);
 stage.addEventListener('pointerdown',e=>{if(e.button!==0)return;stage.focus({preventScroll:true});stage.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId};},options);
 stage.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;viewer?.move((e.clientX-drag.x)*.009,(drag.y-e.clientY)*.007);drag={x:e.clientX,y:e.clientY,id:e.pointerId};},options);
 for(const event of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(event,()=>{drag=undefined;},options);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(dialog!.open){stop();status.textContent=dialog!.dataset.error!;status.hidden=false;}},options);
 window.addEventListener('blur',stop,options);document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();},options);
 window.addEventListener('pagehide',event=>{generation++;stop();viewer?.dispose();viewer=undefined;if(dialog!.open)dialog!.close();if(!event.persisted)life.abort();},options);
}
