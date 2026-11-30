export const bindingActions=['gas','brake','left','right','pause'] as const;
export type BindingAction=typeof bindingActions[number];
export type KeyBindings=Record<BindingAction,string>;
export const DEFAULT_BINDINGS:Readonly<KeyBindings>=Object.freeze({gas:'ArrowUp',brake:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',pause:'Space'});
export function allowedKey(code:string){return /^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right)|Backspace|Comma|Period|Slash|Semicolon|Quote|Bracket(Left|Right)|Backslash|Minus|Equal|IntlBackslash|Numpad(Add|Subtract|Multiply|Divide|Decimal))$/.test(code);}
export function assignKey(bindings:KeyBindings,action:BindingAction,code:string):'ok'|'duplicate'|'reserved'{
 if(!allowedKey(code))return 'reserved';
 if(bindingActions.some(other=>other!==action&&bindings[other]===code))return 'duplicate';
 bindings[action]=code;return 'ok';
}
export function boundAction(bindings:KeyBindings,code:string){return bindingActions.find(action=>bindings[action]===code);}
export function keyLabel(code:string,space='Space'){
 const labels:Record<string,string>={ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Space:space,ShiftLeft:'⇧ L',ShiftRight:'⇧ R',Backspace:'⌫',Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:'\'',BracketLeft:'[',BracketRight:']',Backslash:'\\',Minus:'−',Equal:'=',IntlBackslash:'<>',NumpadAdd:'Num +',NumpadSubtract:'Num −',NumpadMultiply:'Num ×',NumpadDivide:'Num /',NumpadDecimal:'Num .'};
 return labels[code]??code.replace(/^Key|^Digit/,'').replace(/^Numpad/,'Num ');
}
