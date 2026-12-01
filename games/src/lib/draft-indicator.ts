import {draftGain,type Draft} from './race-draft';
/** Both modes display the same real, fading aero allowance, not a stale charge. */
export function updateDraftIndicator(root:HTMLElement,prefix:'race'|'circuit',draft?:Draft){
 const status=root.querySelector<HTMLElement>('#'+prefix+'-draft-status')!;
 status.hidden=!draft||draftGain(draft)<.002;
 root.querySelector('#'+prefix+'-draft-value')!.textContent='+'+(draftGain(draft)*100).toFixed(1)+' %';
 root.dataset.draft=String(draft?.charge??0);
 root.dataset.draftActive=String((draft?.remaining??0)>0);
}
