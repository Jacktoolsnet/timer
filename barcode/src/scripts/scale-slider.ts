/** Native range owns keyboard/touch interaction and supplies the existing FormData value. */
export function enhanceScaleSlider(form:HTMLFormElement){
 const field=form.querySelector<HTMLElement>('[data-scale-slider]');
 if(!field||field.dataset.enhanced)return;
 const range=field.querySelector<HTMLInputElement>('input[type=range]')!;
 const output=field.querySelector<HTMLOutputElement>('output')!;
 const stops=field.querySelectorAll<HTMLElement>('[data-scale-stop]');
 function sync(){
  const value=range.valueAsNumber;
  output.value=`${value}×`;
  range.setAttribute('aria-valuetext',output.value);
  range.style.setProperty('--scale-progress',`${(value-Number(range.min))/(Number(range.max)-Number(range.min))*100}%`);
  for(const stop of stops)stop.toggleAttribute('data-selected',Number(stop.dataset.scaleStop)===value);
 }
 range.addEventListener('input',sync);
 range.addEventListener('change',sync);
 form.addEventListener('reset',()=>queueMicrotask(sync));
 sync();output.hidden=false;field.dataset.enhanced='true';
}
