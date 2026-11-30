/** Independent seeded pace profiles. Speeds are m/s; timers are simulation seconds. */
export type TrafficDriver={
 style:'steady'|'sporty'|'fast';cruise:number;target:number;changeIn:number;
 acceleration:number;deceleration:number;seed:number;
};
function random(driver:TrafficDriver){
 driver.seed=(Math.imul(driver.seed,1664525)+1013904223)>>>0;
 return driver.seed/4294967296;
}
export function createTrafficDriver(seed:number,id:number):TrafficDriver{
 const category=(id+Math.floor(id/3))%3;
 const driver:TrafficDriver={
  style:(['steady','sporty','fast'] as const)[category],cruise:0,target:0,changeIn:0,
  acceleration:[2.2,4.2,6][category],deceleration:[3.5,4.8,6.2][category],
  seed:(seed^Math.imul(id+1,0x9e3779b9))>>>0,
 };
 const [min,max]=[[110,165],[205,270],[290,335]][category];
 driver.cruise=(min+(max-min)*random(driver))/3.6;
 driver.target=driver.cruise;driver.changeIn=1.5+random(driver)*4;
 return driver;
}
export function stepTrafficDriver(driver:TrafficDriver,speed:number,dt:number){
 if(dt<=0)return speed;
 driver.changeIn-=dt;
 if(driver.changeIn<=0){
  // Asynchronous surges and lifts; never a fresh random speed every frame.
  const surge=driver.style==='fast'?25:driver.style==='sporty'?34:40;
  driver.target=Math.max(90/3.6,Math.min(350/3.6,driver.cruise+(random(driver)*2-1)*surge/3.6));
  driver.changeIn=4+random(driver)*5;
 }
 const delta=driver.target-speed,rate=delta>=0?driver.acceleration:driver.deceleration;
 return speed+Math.sign(delta)*Math.min(Math.abs(delta),rate*dt);
}
