import {test} from 'node:test';
import assert from 'node:assert/strict';
import {robbyBoardFrame} from '../src/lib/robby-board-view.ts';

for(const [width,height] of [[1150,718.75],[390,312],[1920,1080],[844,390],[390,844],[2560,720],[3440,1000]]){
 test(`workshop bay is filled with square, fully visible cells at ${width}×${height}`,()=>{
  const f=robbyBoardFrame(width,height,{width:16,height:11});
  assert.ok(f.backgroundSize.endsWith(', 240px 300px'),'the outer artwork must fill fullscreen margins');
  assert.ok(f.backgroundHeight<=height+1e-8,'the full lower illustrated frame must fit above the footer');
  const px=width/(f.right-f.left),py=height/(f.top-f.bottom);
  assert.ok(Math.abs(px-py)<1e-8,'cells must not be stretched');
  const scale=f.backgroundWidth/1586;
  const bayLeft=(width-f.backgroundWidth)/2+170*scale;
  const bayTop=(height-f.backgroundHeight)/2+110*scale;
  const left=(-7-f.left)*px,right=(7-f.left)*px;
  const top=(f.top-4.5)*py,bottom=(f.top+4.5)*py;
  assert.ok(left<=bayLeft+1e-8&&right>=bayLeft+1248*scale-1e-8);
  assert.ok(top<=bayTop+1e-8&&bottom>=bayTop+804*scale-1e-8);
  assert.ok(left>=0&&right<=width&&top>=0&&bottom<=height,'all playable cells remain on screen');
  assert.ok(height-bottom>=78*scale-1e-8,'reserve the complete illustrated bottom sill, not only the puzzle cells');
 });
}
