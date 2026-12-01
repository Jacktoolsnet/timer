import * as THREE from 'three';
/** Slow travelling colour waves, not flashing lights. One shader/uniform for the
 * whole instanced grove; phase is anchored to the lot, never the recycled index. */
export function createEnergyColumnMaterial(){
 return new THREE.ShaderMaterial({fog:true,uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),elapsed:{value:0}},
  vertexShader:`attribute float energyPhase;varying float vPhase;varying vec2 vUv;
   #include <fog_pars_vertex>
   void main(){vPhase=energyPhase;vUv=uv;vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`uniform float elapsed;varying float vPhase;varying vec2 vUv;
   #include <fog_pars_fragment>
   void main(){
    float wave=vPhase+vUv.y*2.7+elapsed*.18;
    vec3 cyan=vec3(.015,.95,.8),violet=vec3(.35,.015,1.),pink=vec3(1.,.015,.3),gold=vec3(1.,.42,.015);
    float phase=fract(wave/6.283185)*4.,blend=smoothstep(0.,1.,fract(phase));
    vec3 colour=phase<1.?mix(cyan,violet,blend):phase<2.?mix(violet,pink,blend):phase<3.?mix(pink,gold,blend):mix(gold,cyan,blend);
    float pulse=.88+.12*sin(elapsed*.85+vPhase+vUv.y*1.4);
    float rim=.72+.28*pow(abs(sin(vUv.x*6.283185)),3.);
    gl_FragColor=vec4(colour*pulse*(.65+rim*.6),1.);
    #include <fog_fragment>
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
 });
}
