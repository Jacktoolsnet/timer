import {test} from 'node:test';
import assert from 'node:assert/strict';
import {backgroundStyle,canvasResolution,drawBackground} from '../../shared/background-scene.ts';

test('shared background scenes draw distinct bounded local primitives in the selected palette',()=>{
 for(const style of ['warm','minimal','technical','soft'] as const){
  const calls:Array<{kind:string;args:unknown[]}>=[];
  const context:Record<string,unknown>={globalAlpha:1};
  for(const kind of ['clearRect','beginPath','arc','fill','moveTo','lineTo','stroke','fillText','fillRect'])context[kind]=(...args:unknown[])=>calls.push({kind,args});
  context.createRadialGradient=(...args:unknown[])=>{calls.push({kind:'gradient',args});return {addColorStop:(...args:unknown[])=>calls.push({kind:'color',args})};};
  const scene={style,accent:'#123456',width:1440,height:1000};
  drawBackground(context as unknown as CanvasRenderingContext2D,scene,1);
  assert.deepEqual(calls[0],{kind:'clearRect',args:[0,0,1440,1000]});
  assert.equal(context.globalAlpha,1);assert.equal(context.strokeStyle,scene.accent);
  assert.ok(calls.some(call=>call.kind===({warm:'arc',minimal:'stroke',technical:'fillText',soft:'gradient'}[style])));
  if(style==='soft')assert.ok(calls.some(call=>call.kind==='color'&&call.args.includes(scene.accent)));
  else assert.equal(context.fillStyle,scene.accent);
  assert.ok(calls.length<2000,'Scene work must stay bounded');
  const first=JSON.stringify(calls);calls.length=0;drawBackground(context as unknown as CanvasRenderingContext2D,scene,2);
  assert.notEqual(JSON.stringify(calls),first,'Each style must animate over time');
 }
 assert.equal(backgroundStyle('unknown'),'warm');assert.equal(backgroundStyle(undefined),'warm');
});

test('background canvas resolution caps pixel density and memory for mobile and large screens',()=>{
 for(const [width,height,ratio] of [[390,844,3],[1440,1000,1],[3840,2160,2],[8000,4000,4],[0,-3,NaN],[NaN,Infinity,-2]]){
  const result=canvasResolution(width,height,ratio);
  assert.ok(Number.isInteger(result.width)&&result.width>=1);assert.ok(Number.isInteger(result.height)&&result.height>=1);
  assert.ok(result.scale>0&&result.scale<=1.5);assert.ok(result.width*result.height<=2_200_000);
 }
});
