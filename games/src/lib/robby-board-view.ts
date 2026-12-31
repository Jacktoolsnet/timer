/** The outside cell ring is a collision boundary, not a second visual frame.
 * The workshop illustration supplies the visible border. Interior obstacles
 * remain visible and keep their original grid coordinates. */
export function robbyInterior(board:{width:number;height:number},x:number,y:number){
 return x>0&&y>0&&x<board.width-1&&y<board.height-1;
}

/** Register the square grid with the empty bay in the workshop artwork.
 * Large views retain the full illustration. Small/short views prioritize the
 * complete playable grid and a thin rim, cropping only decorative artwork.
 * Rendering, tap picking and target markers all use this same registration. */
export function robbyBoardFrame(width:number,height:number,board:{width:number;height:number}){
 const imageWidth=1586,imageHeight=992;
 const bay={left:170,top:110,width:1248,height:804};
 const columns=board.width-2,rows=board.height-2;
 const artworkCell=Math.max(bay.width/columns,bay.height/rows);
 const compact=Math.min(width,height)<=600;
 // Half a percent, capped at 4px: even a 320px portrait view keeps its cell size.
 const rim=Math.min(4,width/200,height/200);
 const pixelsPerCell=compact
  ?Math.min((width-2*rim)/columns,(height-2*rim)/rows)
  :artworkCell*Math.min(width/(bay.width+24),height/imageHeight);
 const scale=pixelsPerCell/artworkCell;
 const centerX=compact?0:-(bay.left+bay.width/2-imageWidth/2)/artworkCell;
 const centerY=compact?0:(bay.top+bay.height/2-imageHeight/2)/artworkCell;
 return {
  backgroundWidth:imageWidth*scale,backgroundHeight:imageHeight*scale,
  // Keep the registered board frame sharp; a tiled maintenance-panel layer fills any
  // remaining wide/tall fullscreen margins without stretching puzzle cells.
  backgroundSize:`${imageWidth*scale}px ${imageHeight*scale}px, 240px 300px`,
  backgroundPosition:compact
   ?`${width/2-(bay.left+bay.width/2)*scale}px ${height/2-(bay.top+bay.height/2)*scale}px, center`
   :'center, center',
  left:centerX-width/(2*pixelsPerCell),right:centerX+width/(2*pixelsPerCell),
  top:centerY+height/(2*pixelsPerCell),bottom:centerY-height/(2*pixelsPerCell),
 };
}
