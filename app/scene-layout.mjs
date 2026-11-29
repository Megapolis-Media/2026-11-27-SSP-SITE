import {Box3,MathUtils,PerspectiveCamera,Vector3} from 'three';
export const KEY_LABELS=['↑','↑','↓','↓','←','→','←','→','B','A'];
export const ENTER_POSITION=[3.66,0,.06];
export const CAP={height:.10,radius:.04,y:.365,legendY:.424};
export const HERO_BOUNDS=new Box3(new Vector3(-4.7,-.56,-3.18),new Vector3(4.7,3.55,1.42));
export const ENTER_BOUNDS=new Box3(new Vector3(2.73,-.18,-.83),new Vector3(4.59,.52,.95));
export function corners(box){const out=[];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])out.push(new Vector3(x,y,z));return out;}
// Fit the full composition to the actual canvas viewport, including narrow phones.
export function fitCamera(bounds,aspect,direction,target,margin=.88){
 const camera=new PerspectiveCamera(38,Math.max(.2,aspect),.1,100),center=new Vector3(...target),axis=new Vector3(...direction).normalize(),points=corners(bounds);let distance=2;
 for(;distance<80;distance+=.08){camera.position.copy(center).addScaledVector(axis,distance);camera.lookAt(center);camera.updateMatrixWorld();if(points.every(p=>{const q=p.clone().project(camera);return Math.abs(q.x)<margin&&Math.abs(q.y)<margin&&q.z<1}))break;}
 return {position:camera.position.clone(),target:center};
}
export function cameraStops(aspect){return {hero:fitCamera(HERO_BOUNDS,aspect,[.34,.68,1],[0,1,0]),enter:fitCamera(ENTER_BOUNDS,aspect,[.14,1.1,1],[3.66,.2,.06],.72)};}
export function storyProgress(rectTop,storyHeight,viewportHeight){return MathUtils.clamp(-rectTop/Math.max(1,storyHeight-viewportHeight),0,1);}
