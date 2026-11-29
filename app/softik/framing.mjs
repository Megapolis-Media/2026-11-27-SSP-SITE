import {Box3,Matrix4,Vector3} from 'three';
import {ENTER_BOUNDS,corners} from '../scene-layout.mjs';
import {ease,keyboardPose,FULL_REVEAL,ENTER_ARRIVAL,mix} from './motion.mjs';

// Body framing is used after the portrait reveal, not at the opening.
// Normalised rig bounds, including all five clips and extreme cursor gaze.
// Rotate these local bounds with the dog instead of fitting a large empty cube.
export const SOFTIK_ENVELOPE=new Box3(new Vector3(-.50,-.06,-.85),new Vector3(.50,1.95,.82));

// A continuous perspective fit avoids the small jumps of a stepped distance search.
function frameBounds(points,aspect,axis,target,margin){
 const right=new Vector3().crossVectors(new Vector3(0,1,0),axis).normalize();
 const up=new Vector3().crossVectors(axis,right).normalize();
 const tanY=Math.tan(38*Math.PI/360)*margin,tanX=tanY*Math.max(.2,aspect);
 let distance=0;
 for(const point of points){
  const offset=point.sub(target),depth=offset.dot(axis);
  distance=Math.max(distance,depth+Math.abs(offset.dot(right))/tanX,depth+Math.abs(offset.dot(up))/tanY,depth+.1);
 }
 return {position:target.clone().addScaledVector(axis,distance),target};
}

export function softikFraming(progress,aspect){
 const pose=keyboardPose(progress),position=new Vector3(pose.x,pose.y,pose.z);
 const actor=SOFTIK_ENVELOPE.clone().applyMatrix4(new Matrix4().makeRotationY(pose.yaw)).translate(position);
 const reveal=ease(0,FULL_REVEAL,progress);
 const bounds=actor.clone();
 const destination=actor.clone().union(ENTER_BOUNDS);
 const settle=ease(.48,ENTER_ARRIVAL,progress);
 bounds.min.lerp(destination.min,settle);bounds.max.lerp(destination.max,settle);
 const target=position.clone().add(new Vector3(0,1.43,.12)).lerp(bounds.getCenter(new Vector3()),reveal);
 // Front portrait -> three-quarter orbit -> a gentle return toward Enter.
 const azimuth=mix(.16,.89,pose.orbit)-.65*settle;
 const elevation=mix(.025,.32,reveal)+.12*settle;
 const axis=new Vector3(Math.sin(azimuth)*Math.cos(elevation),Math.sin(elevation),Math.cos(azimuth)*Math.cos(elevation));
 // Fit two real objects, not the empty corners of their enclosing union box.
 const frame=frameBounds(corners(actor),aspect,axis,target,mix(.89,.90,reveal));
 const destinationFrame=frameBounds([...corners(actor),...corners(ENTER_BOUNDS)],aspect,axis,target,.90);
 frame.position.lerp(destinationFrame.position,settle);
 // Keep the previous portrait lens/distance, with a small allowance for gaze.
 // The body can intentionally extend below the opening frame.
 const distance=mix(2.32/Math.min(1,aspect),frame.position.distanceTo(target),reveal);
 frame.position.copy(target).addScaledVector(axis,distance);
 return {...frame,bounds,actor,azimuth,reveal};
}
