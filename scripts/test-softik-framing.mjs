import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {AnimationMixer,Box3,Group,PerspectiveCamera,Vector3,Texture} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {corners,cameraStops,ENTER_BOUNDS} from '../app/scene-layout.mjs';
import {softikFraming} from '../app/softik/framing.mjs';
import {keyboardPose,FULL_REVEAL,ENTER_ARRIVAL} from '../app/softik/motion.mjs';
const bytes=readFileSync('public/models/softik.glb');
// Framing tests need geometry, not a browser image decoder. Texture integrity is checked separately.
const loader=new GLTFLoader().register(()=>({name:'FramingTextureStub',loadTexture:async()=>new Texture()}));
const gltf=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const root=gltf.scene,bounds=new Box3().setFromObject(root),center=bounds.getCenter(new Vector3()),height=bounds.max.y-bounds.min.y;
root.position.sub(new Vector3(center.x,bounds.min.y,center.z));
const inner=new Group();inner.add(root);inner.scale.setScalar(1.86/height);const actor=new Group();actor.add(inner);
const head=root.getObjectByName('HeadAim'),neutral=head.quaternion.clone();
function headVertices(){
 const points=[];
 head.traverse(node=>{const p=node.geometry?.attributes.position;if(p)for(let i=0;i<p.count;i++)points.push(new Vector3().fromBufferAttribute(p,i).applyMatrix4(node.matrixWorld))});
 return points;
}
const mixer=new AnimationMixer(root);let count=0,legacyCropped=false;
for(const [w,h] of [[390,354],[375,320],[320,250],[708,645],[805,831],[2200,1100]]){
 const aspect=w/h,camera=new PerspectiveCamera(38,aspect,.05,100);
 const aim=frame=>{camera.position.copy(frame.position);camera.lookAt(frame.target);camera.updateMatrixWorld()};
 const heightOnScreen=box=>{const points=corners(box).map(p=>p.project(camera).y);return Math.max(...points)-Math.min(...points)};
 for(const clip of gltf.animations){mixer.stopAllAction();mixer.clipAction(clip).reset().play();
  for(let step=0;step<=100;step++){
   const progress=step/100,pose=keyboardPose(progress),frame=softikFraming(progress,aspect);
   actor.position.set(pose.x,pose.y,pose.z);actor.rotation.y=pose.yaw;
   head.quaternion.copy(neutral);mixer.setTime((step%13)/13*clip.duration);
   // Include both extreme cursor gazes, not only the neutral still model.
   head.rotateY(step%2?.24:-.24);head.rotateX(step%3?.12:-.12);actor.updateMatrixWorld(true);
   const actual=new Box3().setFromObject(actor,true),face=new Box3().setFromObject(head,true);
   aim(frame);
   // A close portrait needs actual ears/muzzle vertices. An AABB puts phantom
   // corners at the near nose depth and falsely reports a cut at the chin.
   const visible=progress<FULL_REVEAL?headVertices():corners(actual);
   for(const p of visible){const q=p.project(camera);assert(Math.abs(q.x)<.97&&Math.abs(q.y)<.97&&q.z>-1&&q.z<1,`Clipped ${progress<FULL_REVEAL?'head':'rig'} ${w}x${h} ${clip.name} progress=${progress}: ${q.toArray()}`)}
   if(progress>=ENTER_ARRIVAL)for(const p of corners(ENTER_BOUNDS)){const q=p.project(camera);assert(Math.abs(q.x)<.94&&Math.abs(q.y)<.94,'Enter must stay in the final frame')}
   if(step===0&&clip.name==='Idle'){
    const portraitSize=heightOnScreen(face);
    assert(portraitSize>.9,`Opening is not a close-up at ${w}x${h}: ${portraitSize}`);
    const closing=softikFraming(1,aspect),offset=new Vector3(keyboardPose(1).x-pose.x,0,0);
    aim(closing);const closingSize=heightOnScreen(face.clone().translate(offset));
    assert(portraitSize/closingSize>1.7,'Head must become substantially smaller during the pullback');
   }
   if(step===100&&clip.name==='Idle'){
    const old=cameraStops(aspect),portrait=1/Math.min(1,aspect);
    camera.position.set(pose.x+3.1,2.25,3.1*portrait).lerp(old.enter.position,.74);
    camera.lookAt(new Vector3(pose.x+.35,1.19,0).lerp(old.enter.target,.66));camera.updateMatrixWorld();
    if(corners(actual).some(p=>Math.abs(p.project(camera).y)>1))legacyCropped=true;
   }
   count++;
  }
 }
 const stopped=softikFraming(ENTER_ARRIVAL,aspect),end=softikFraming(1,aspect);
 assert(stopped.position.distanceTo(end.position)<1e-10,'Camera moves after arrival');
 assert.deepEqual(keyboardPose(ENTER_ARRIVAL),keyboardPose(1),'Dog moves after arrival');
 assert.equal(keyboardPose(FULL_REVEAL).walk,0,'Walking begins before the full-body reveal');
 assert(softikFraming(.34,aspect).azimuth-softikFraming(0,aspect).azimuth>.65,'Missing camera orbit');
 let prev=softikFraming(0,aspect);
 for(let step=1;step<=1000;step++){
  const f=softikFraming(step/1000,aspect);
  assert(f.position.distanceTo(prev.position)<.09,'Camera jumps between adjacent scroll positions');
  assert(f.target.distanceTo(prev.target)<.025,'Camera target jumps');prev=f;
 }
}
assert(legacyCropped,'Regression must reproduce the old cropped-head camera');
console.log(`PASS ${count} actual GLB/clip/viewport samples including extreme gaze; opening close-up, full-body reveal, orbit, continuous path, complete stop at Enter, old crop reproduced.`);
