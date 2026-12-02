import * as THREE from 'three';
import {createCarWorkshop} from './race-car';
import {createFutureBike,setFutureBikeBrake} from './future-bike';
import {bikeLean,trafficVehicle} from './race-vehicle';
import type {TrafficBrake} from './traffic-brakes';
/** Ground-frame wrapper keeps bike banking separate from road banking. */
export function createRaceWorkshop(){
 const cars=createCarWorkshop();
 return {cockpit:cars.cockpit,
  traffic(index:number){
   if(trafficVehicle(index)!=='future-bike')return cars.traffic(index);
   const root=new THREE.Group();root.userData.vehicleId='future-bike';root.add(createFutureBike({traffic:true}));return root;
  },
  updateTrafficBrake(root:THREE.Group,brake:TrafficBrake|undefined,time:number,reduced=false,lean=0){
   if(root.userData.vehicleId==='future-bike'){
    const bike=root.children[0] as THREE.Group;setFutureBikeBrake(bike,brake,time,reduced);bike.rotation.z=lean;
   }else cars.updateTrafficBrake(root,brake,time,reduced);
  }
 };
}
export {bikeLean};
