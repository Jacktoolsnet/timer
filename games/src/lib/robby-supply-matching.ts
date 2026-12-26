export type RobbySupplyRequirements=readonly (readonly (readonly number[])[])[];

/** Each circuit offers alternatives: all of its plates, or a load occupying
 * one of its terminal doors. Alternatives of different circuits combine. */
export function robbySupplyChoices(requirements:RobbySupplyRequirements):number[][]{
 let choices:number[][]=[[]];
 for(const options of requirements)choices=choices.flatMap(before=>options.map(option=>[...before,...option]));
 return choices;
}

/** Joint allocation across channels, not a separate matching per circuit.
 * One real weight can fill only one slot, even if its relaxed future positions
 * reach several plates in several different circuits. */
export function robbySupplyMatches(choices:readonly (readonly number[])[],weightCount:number,canSupply:(weight:number,target:number)=>boolean):boolean{
 return choices.some(targets=>{
  if(targets.length>weightCount)return false;
  const assigned=new Map<number,number>();
  const match=(target:number,seen:Set<number>):boolean=>{
   for(let i=0;i<weightCount;i++){
    if(seen.has(i)||!canSupply(i,targets[target]))continue;
    seen.add(i);const old=assigned.get(i);
    if(old===undefined||match(old,seen)){assigned.set(i,target);return true;}
   }return false;
  };
  return targets.every((_,i)=>match(i,new Set()));
 });
}
