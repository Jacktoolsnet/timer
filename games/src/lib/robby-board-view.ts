/** The outside cell ring is a collision boundary, not a second visual frame.
 * The workshop illustration supplies the visible border. Interior obstacles
 * remain visible and keep their original grid coordinates. */
export function robbyInterior(board:{width:number;height:number},x:number,y:number){
 return x>0&&y>0&&x<board.width-1&&y<board.height-1;
}

/** Register the square grid with the empty bay in the workshop artwork.
 * Fit the full illustration vertically, including the bottom sill, rather than
 * only fitting the playable bay and cropping the frame next to the controls.
 * Narrow displays may crop the side decoration, but never playable cells. */
export function robbyBoardFrame(width:number,height:number,board:{width:number;height:number}){
 const imageWidth=1586,imageHeight=992;
 const bay={left:170,top:110,width:1248,height:804};
 const scale=Math.min(width/(bay.width+24),height/imageHeight);
 const pixelsPerCell=Math.max(bay.width/(board.width-2),bay.height/(board.height-2))*scale;
 const centerX=-(bay.left+bay.width/2-imageWidth/2)*scale/pixelsPerCell;
 const centerY=(bay.top+bay.height/2-imageHeight/2)*scale/pixelsPerCell;
 return {
  backgroundWidth:imageWidth*scale,backgroundHeight:imageHeight*scale,
  // Keep the registered board frame sharp; a tiled maintenance-panel layer fills any
  // remaining wide/tall fullscreen margins without stretching puzzle cells.
  backgroundSize:`${imageWidth*scale}px ${imageHeight*scale}px, 240px 300px`,
  left:centerX-width/(2*pixelsPerCell),right:centerX+width/(2*pixelsPerCell),
  top:centerY+height/(2*pixelsPerCell),bottom:centerY-height/(2*pixelsPerCell),
 };
}
