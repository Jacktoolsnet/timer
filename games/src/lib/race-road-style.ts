import * as THREE from 'three';
/** One visual specification for endless roads and closed circuits. */
export function createRoadMaterials(){
 const metal=new THREE.MeshStandardMaterial({color:'#526984',metalness:.65,roughness:.37,side:THREE.DoubleSide});
 const recess=new THREE.MeshStandardMaterial({color:'#101d32',metalness:.5,roughness:.5,side:THREE.DoubleSide});
 const cap=new THREE.MeshStandardMaterial({color:'#8ba6bf',metalness:.65,roughness:.3,side:THREE.DoubleSide});
 const cyan=new THREE.MeshBasicMaterial({color:new THREE.Color('#00c3ef').multiplyScalar(1.6),toneMapped:false,side:THREE.DoubleSide});
 const lamp=new THREE.MeshBasicMaterial({color:new THREE.Color('#a0faff').multiplyScalar(2)});
 const violet=new THREE.MeshBasicMaterial({color:'#862cb6',side:THREE.DoubleSide});
 const curb=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.05,roughness:.7,side:THREE.DoubleSide});
 const red=new THREE.Color('#c51c34'),white=new THREE.Color('#aab7cc');
 const pixels=new Uint8Array(64*4);
 for(let i=0;i<64;i++){const a=i*4;pixels[a]=12;pixels[a+1]=205;pixels[a+2]=240;pixels[a+3]=Math.round(70*Math.pow(i/63,3));}
 const glowTexture=new THREE.DataTexture(pixels,64,1);glowTexture.colorSpace=THREE.SRGBColorSpace;glowTexture.needsUpdate=true;
 const wash=new THREE.MeshBasicMaterial({map:glowTexture,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending});
 return {metal,recess,cap,cyan,lamp,violet,curb,red,white,wash};
}
export type RoadMaterial=Exclude<keyof ReturnType<typeof createRoadMaterials>,'red'|'white'>;
export const ROAD_EDGE_PROFILE:readonly {name:string;ends:readonly number[];material:RoadMaterial;step?:number;colored?:boolean}[]=[
 {name:'red-white-kerb',ends:[9.02,.045,10.1,.045],material:'curb',step:2,colored:true},
 {name:'kerb-lip',ends:[9.02,.005,9.02,.045],material:'curb',step:2,colored:true},
 {name:'barrier-face',ends:[10.12,.08,10.12,.87],material:'metal'},
 {name:'barrier-top',ends:[10.12,.87,10.62,.87],material:'cap'},
 {name:'barrier-back',ends:[10.62,.08,10.62,.87],material:'recess'},
 {name:'lower-light',ends:[10.105,.1,10.105,.23],material:'cyan'},
 {name:'panel-seam',ends:[10.10,.45,10.10,.49],material:'recess'},
 {name:'cap-light',ends:[10.10,.82,10.10,.855],material:'cyan'},
 {name:'track-edge-light',ends:[8.92,.022,9.015,.022],material:'cyan'},
 {name:'outer-light',ends:[10.62,.875,10.72,.875],material:'violet'},
];
export function mirroredRoadEdge(ends:readonly number[],side:number){return [side*ends[0],ends[1],side*ends[2],ends[3]];}
