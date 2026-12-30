const owners=new Set<string>();
/** Called by real tool controllers; clocks/animation frames never count visits. */
export function setSupportBusy(owner:string,busy:boolean){
 const before=owners.size;if(busy)owners.add(owner);else owners.delete(owner);
 if(Boolean(before)!==Boolean(owners.size)){
  document.documentElement.toggleAttribute('data-support-busy',owners.size>0);
 }
}
