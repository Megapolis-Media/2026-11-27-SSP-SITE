// The board faces the player: x is screen-right, +z is screen-down.
// Shared projection keeps keyboard/touch directions identical in both renderers.
export const ELEVATION = Math.PI / 3;
export const DOG_HOME = {x:-6.1,y:.05,z:1.5};
export const worldPoint = p => ({x:(p.x-5.5)*.85,y:(p.l||0)*.66+.25,z:(p.z-4.5)*.85});
export const projectWorld = p => ({x:p.x,y:p.z*Math.sin(ELEVATION)-p.y*Math.cos(ELEVATION)});

export function fieldBounds() {
  const points=[];
  // Fit actual keyboard edges and sprites; don't reserve tall empty air above it.
  for(const x of [-5.5,5.5])for(const y of [-.75,.3])for(const z of [-4.7,4.7])points.push(projectWorld({x,y,z}));
  for(const x of [0,11])for(const z of [0,9]){
    const p=projectWorld(worldPoint({x,z}));
    points.push({x:p.x-.6,y:p.y-.85},{x:p.x+.6,y:p.y+.2});
  }
  const dog=projectWorld(DOG_HOME);
  points.push({x:dog.x-.85,y:dog.y-1.4},{x:dog.x+.85,y:dog.y+.35});
  return {left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.min(...points.map(p=>p.y)),bottom:Math.max(...points.map(p=>p.y))};
}

export function fitField(width,height) {
  width=Math.max(1,width);height=Math.max(1,height);
  const bounds=fieldBounds(),padding=Math.min(14,Math.max(6,Math.min(width,height)*.018));
  const scale=Math.max(.01,Math.min((width-padding*2)/(bounds.right-bounds.left),(height-padding*2)/(bounds.bottom-bounds.top)));
  const centerX=(bounds.left+bounds.right)/2,centerY=(bounds.top+bounds.bottom)/2;
  return {width,height,scale,centerX,centerY,padding,bounds,originX:width/2-centerX*scale,originY:height/2-centerY*scale};
}

export function frameCamera(camera,width,height) {
  const fit=fitField(width,height),targetZ=fit.centerY/Math.sin(ELEVATION);
  camera.position.set(fit.centerX,20,targetZ+20/Math.tan(ELEVATION));
  camera.lookAt(fit.centerX,0,targetZ);
  camera.left=-fit.width/(fit.scale*2);camera.right=-camera.left;
  camera.top=fit.height/(fit.scale*2);camera.bottom=-camera.top;
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  return fit;
}
