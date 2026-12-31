// Preserve the interactive left-hand camera's magnification and centre while
// the renderer extends to the real viewport edges. Three.js view offsets are
// expressed in pixels of the full virtual frame.
export function bambooPlayProjection(width:number,height:number,leftWidth:number,leftHeight:number,offsetX:number,offsetY:number){
 return {
  zoom:leftHeight/height,
  x:width/2-(offsetX+leftWidth/2),
  y:height/2-(offsetY+leftHeight/2)
 };
}
export function bambooPlayFrost(radius:number){
 const q=Math.max(0,Math.min(1,(radius-5.3)/3.8));
 return .44+.56*(1-q*q*(3-2*q));
}
