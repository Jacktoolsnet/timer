import {test} from 'node:test';
import assert from 'node:assert/strict';
import {robbyBoardFrame} from '../src/lib/robby-board-view.ts';

for(const [width,height] of [[1150,718.75],[1920,1080],[2560,720],[3440,1000]]){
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

for(const [width,height] of [[320,460],[390,312],[390,720],[568,260],[844,330],[1024,500]]){
 test(`compact workshop prioritizes the full square-cell board at ${width}×${height}`,()=>{
  const f=robbyBoardFrame(width,height,{width:16,height:11});
  const rim=Math.min(4,width/200,height/200);
  const px=width/(f.right-f.left),py=height/(f.top-f.bottom);
  assert.ok(Math.abs(px-py)<1e-8,'cells must never be stretched');
  const left=(-7-f.left)*px,right=(7-f.left)*px;
  const top=(f.top-4.5)*py,bottom=(f.top+4.5)*py;
  assert.ok(left>=rim-1e-8&&right<=width-rim+1e-8&&top>=rim-1e-8&&bottom<=height-rim+1e-8,'keep every outer playable cell and a small visible rim');
  assert.ok(Math.abs(left-(width-right))<1e-8&&Math.abs(top-(height-bottom))<1e-8,'center the playable area, not the decorative illustration');
  assert.ok(Math.min(left,top)<=rim+1e-8,'use all available space apart from the thin rim');
  const oldScale=Math.min(width/1272,height/992),oldPixelsPerCell=(804/9)*oldScale;
  assert.ok(px>=oldPixelsPerCell,'compact framing must never shrink the board');
  if(width/height>=1.6)assert.ok(px/oldPixelsPerCell>1.18,'height-limited landscape cells should be meaningfully larger');
  const [offsetX,offsetY]=f.backgroundPosition.split(',')[0].split(' ').map(parseFloat),scale=f.backgroundWidth/1586;
  assert.ok(Math.abs(offsetX+(170+1248/2)*scale-width/2)<1e-8,'background bay stays registered horizontally');
  assert.ok(Math.abs(offsetY+(110+804/2)*scale-height/2)<1e-8,'background bay stays registered vertically');
 });
}
