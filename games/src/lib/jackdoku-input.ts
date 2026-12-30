/** Activate touch/pen taps on release, without waiting for a compatibility click.
 * Keep native mouse/keyboard clicks, scrolling and pinch gestures intact. */
export function bindDokuTap(root:HTMLElement,selector:string,activate:(button:HTMLButtonElement)=>void){
 type Gesture={id:number;button:HTMLButtonElement;x:number;y:number;cancelled:boolean};
 let gesture:Gesture|null=null,lastTap:{button:HTMLButtonElement;time:number}|null=null;
 const target=(event:Event)=>{
  const button=event.target instanceof Element?event.target.closest<HTMLButtonElement>(selector):null;
  return button&&root.contains(button)&&!button.disabled?button:null;
 };
 const remember=(button:HTMLButtonElement)=>{lastTap={button,time:performance.now()};};
 root.addEventListener('pointerdown',event=>{
  if(event.pointerType==='mouse'){lastTap=null;gesture=null;return;}
  if(!event.isPrimary){if(gesture)gesture.cancelled=true;return;}
  gesture=null;
  if(event.button!==0)return;
  const button=target(event);
  if(button)gesture={id:event.pointerId,button,x:event.clientX,y:event.clientY,cancelled:false};
 });
 root.addEventListener('pointermove',event=>{
  if(gesture?.id===event.pointerId&&Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)>14)gesture.cancelled=true;
 },{passive:true});
 root.addEventListener('pointercancel',event=>{
  if(gesture?.id===event.pointerId){remember(gesture.button);gesture=null;}
 });
 root.addEventListener('pointerup',event=>{
  if(!gesture||gesture.id!==event.pointerId)return;
  const tap=gesture;gesture=null;remember(tap.button);
  const box=tap.button.getBoundingClientRect();
  if(tap.cancelled||Math.hypot(event.clientX-tap.x,event.clientY-tap.y)>14||tap.button.disabled||event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)return;
  event.preventDefault();
  tap.button.focus({preventScroll:true});
  activate(tap.button);
 });
 root.addEventListener('click',event=>{
  const button=target(event);if(!button)return;
  // A rendered stone may change between pointerup and the emulated click.
  // Match its stable button, not the replaceable decorative child.
  if(event.detail>0&&lastTap?.button===button&&performance.now()-lastTap.time<800){event.preventDefault();return;}
  activate(button);
 });
}
