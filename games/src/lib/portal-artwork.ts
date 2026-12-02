/** Only repository-owned SVG artwork is accepted here, never user markup.
 * Preserve the approved vehicle geometry while letting inline illustrations
 * inherit the portal's live appearance settings. In-game assets stay unchanged. */
export function portalArtwork(svg:string){
 return svg.replace(/#[0-9a-f]{6}/gi,color=>{
  if(/^#(?:ff|35ef|3cef|48f4|42ec)/i.test(color))return 'var(--accent)';
  if(['#080f1d','#0a1525','#0b1728','#172436','#18283d','#1d2b40','#263349'].includes(color.toLowerCase()))return 'var(--text)';
  if(/^#(?:b2|b9|9b|a6|7f|87)/i.test(color))return 'var(--track)';
  if(/^#(?:d5|e1)/i.test(color))return 'var(--surface)';
  return 'var(--muted)';
 });
}
