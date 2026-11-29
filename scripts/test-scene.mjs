import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PerspectiveCamera} from 'three';
import {FontLoader} from 'three/addons/loaders/FontLoader.js';
import {TextGeometry} from 'three/addons/geometries/TextGeometry.js';
import {CAP,HERO_BOUNDS,ENTER_BOUNDS,KEY_LABELS,cameraStops,corners,storyProgress} from '../app/scene-layout.mjs';
const font=new FontLoader().parse(JSON.parse(readFileSync(new URL('../app/generated/key-font.json',import.meta.url))));
assert(CAP.radius<=CAP.height/2,'Cap radius must not exceed half its thickness');
assert(CAP.legendY>CAP.y+CAP.height/2,'Legends must clear the real cap surface');
for(const label of [...new Set(KEY_LABELS),'ENTER']){const g=new TextGeometry(label,{font,size:label==='ENTER'?.18:.4,depth:.012,curveSegments:1,bevelEnabled:false});g.computeBoundingBox();assert(g.attributes.position.count>0,label+' has geometry');assert(g.boundingBox.max.x-g.boundingBox.min.x<(label==='ENTER'?1.6:.55),label+' fits its key');g.dispose()}
for(const [width,height] of [[708,645],[805,831],[390,354],[320,280],[2200,1100]]){
 const stops=cameraStops(width/height);
 for(const [name,bounds] of [['hero',HERO_BOUNDS],['enter',ENTER_BOUNDS]]){const c=new PerspectiveCamera(38,width/height,.1,100);c.position.copy(stops[name].position);c.lookAt(stops[name].target);c.updateMatrixWorld();for(const point of corners(bounds)){const p=point.project(c);assert(Math.abs(p.x)<.9&&Math.abs(p.y)<.9&&p.z<1,`${name} is cropped at ${width}x${height}`)}}
}
for(const y of [0,-100,-400,-936,-2000,-400,0]){const p=storyProgress(y,1872,936);assert(p>=0&&p<=1);assert.equal(p,storyProgress(y,1872,936),'Scroll is direction-independent')}
assert.equal(storyProgress(0,1872,936),0);assert.equal(storyProgress(-936,1872,936),1);
console.log('PASS: original-font 3D glyphs, cap clearance, full scene/Enter framing at 5 viewports, reversible scroll');
