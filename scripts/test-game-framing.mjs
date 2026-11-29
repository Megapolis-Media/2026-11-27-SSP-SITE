import assert from 'node:assert/strict';
import {OrthographicCamera,Vector3} from 'three';
import {frameCamera,fitField,worldPoint,projectWorld} from '../public/game/view-layout.mjs';
import {directionForKey} from '../public/game/controls.mjs';
import {Game,DIRS} from '../public/game/engine.mjs';

const viewports=[[1860,860],[1100,640],[980,560],[355,310],[300,290],[680,320],[1640,980]];
const asVector=p=>new Vector3(p.x,p.y,p.z);
for(const [width,height] of viewports){
  const camera=new OrthographicCamera(-8,8,8,-8,.1,80),fit=frameCamera(camera,width,height);
  const screen=p=>{const v=asVector(worldPoint(p)).project(camera);return {x:(v.x+1)*width/2,y:(1-v.y)*height/2}};
  const center=screen({x:5,z:6});
  for(const [direction,[dx,dz]] of Object.entries(DIRS)){
    const next=screen({x:5+dx,z:6+dz});
    if(dx){assert(Math.abs(next.y-center.y)<1e-7,'A/D must be perfectly horizontal');assert(Math.sign(next.x-center.x)===dx);}
    else {assert(Math.abs(next.x-center.x)<1e-7,'W/S must be perfectly vertical');assert(Math.sign(next.y-center.y)===dz);}
  }
  for(const x of [0,11])for(const z of [0,9])for(const l of [0,2]){
    const point={x,z,l},actual=screen(point),flat=projectWorld(worldPoint(point));
    assert(Math.abs(actual.x-(fit.originX+flat.x*fit.scale))<1e-6,'Both renderers agree on horizontal position');
    assert(Math.abs(actual.y-(fit.originY+flat.y*fit.scale))<1e-6,'Both renderers agree on vertical position');
    if(l===0)assert(actual.x>fit.padding&&actual.x<width-fit.padding&&actual.y>0&&actual.y<height,'All playable edge cells fit');
  }
  const {bounds,padding,scale}=fit;
  const occupiedX=(bounds.right-bounds.left)*scale,occupiedY=(bounds.bottom-bounds.top)*scale;
  assert(Math.abs(occupiedX-(width-2*padding))<1e-6||Math.abs(occupiedY-(height-2*padding))<1e-6,'Fill the limiting dimension without clipping or arbitrary zoom-out');
  assert(scale>Math.min(width/17.7,height/11.4)*1.25,'At least 25% larger software view than old diagonal framing');
}

for(const [code,key,expected] of [['KeyW','ц','up'],['KeyA','ф','left'],['KeyS','ы','down'],['KeyD','в','right'],['KeyW','z','up'],['ArrowLeft','ArrowLeft','left'],['','W','up'],['','в','right']]){
  assert.equal(directionForKey({code,key}),expected,'Physical WASD keys work independently of keyboard language');
}
assert.equal(directionForKey({code:'KeyW',key:'w',ctrlKey:true}),null);
assert.equal(directionForKey({code:'KeyW',key:'w',target:{tagName:'INPUT'}}),null);
const game=new Game();game.start();for(let i=0;i<12;i++)game.update(.1);
const start={...game.snake[0]};game.turn(directionForKey({code:'KeyW',key:'ц'}));game.step();
assert.equal(game.snake[0].x,start.x);assert.equal(game.snake[0].z,start.z-1);
game.turn(directionForKey({code:'KeyA',key:'ф'}));game.step();assert.equal(game.snake[0].x,start.x-1);
game.turn(directionForKey({code:'KeyS',key:'ы'}));game.step();assert.equal(game.snake[0].z,start.z);
game.turn(directionForKey({code:'KeyD',key:'в'}));game.step();assert.equal(game.snake[0].x,start.x);
console.log('PASS front camera at 7 sizes: screen-aligned WASD, enlarged fit, shared 3D/software projection, physical/Cyrillic keys and a complete four-turn route');
