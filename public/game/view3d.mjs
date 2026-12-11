import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {flatCells,key,DIRS} from './engine.mjs';
import {scoreDots} from './score-dots.mjs';
import {worldPoint,frameCamera,DOG_HOME} from './view-layout.mjs';
export const point=p=>{const q=worldPoint(p);return new T.Vector3(q.x,q.y,q.z)};
const smooth=t=>t*t*(3-2*t);
export function create3D(canvas,game,reduced){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
 let disposed=false;const resources=new Set(),assetMaterials={},assetReady={};
 function collect(root){root.traverse(o=>{if(o.geometry)resources.add(o.geometry);for(const material of (Array.isArray(o.material)?o.material:[o.material]).filter(Boolean)){resources.add(material);for(const value of Object.values(material))if(value?.isTexture)resources.add(value)}})}
 function release(root){collect(root);for(const resource of resources)resource.dispose();resources.clear()}
 for(const name of ['mandarin','ice','gift-prop']){const material=new T.SpriteMaterial({transparent:true,alphaTest:.08,depthWrite:false,toneMapped:false});assetMaterials[name]=material;new T.TextureLoader().load('/media/seedance/'+name+'.png',texture=>{if(disposed){texture.dispose();return}texture.colorSpace=T.SRGBColorSpace;material.map=texture;material.needsUpdate=true;assetReady[name]=true},undefined,()=>{})}
 let spriteSlots=[];function remove(group){scene.remove(group);spriteSlots=spriteSlots.filter(slot=>slot.group!==group)}function illustrated(group,name,size,offset=0){const fallback=[...group.children],sprite=new T.Sprite(assetMaterials[name]);sprite.scale.set(size,size,1);sprite.position.y=offset;sprite.visible=false;group.add(sprite);spriteSlots.push({group,name,fallback,sprite});return sprite}
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-8,8,6,-6,.1,80);
 scene.add(new T.HemisphereLight(0xc0eaff,0x12255a,2.8));
 const sun=new T.DirectionalLight(0xe7f5ff,4.2);sun.position.set(-5,12,6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9});sun.shadow.normalBias=.03;scene.add(sun);
 const rim=new T.DirectionalLight(0x4f8dff,3);rim.position.set(6,4,-5);scene.add(rim);
 const mat=(color,extra={})=>new T.MeshPhysicalMaterial({color,roughness:.25,metalness:.25,clearcoat:1,...extra});
 const blue=mat(0x1254c5),lime=mat(0xbaf327,{roughness:.18,metalness:.08}),orange=mat(0xff920e,{roughness:.38,metalness:0}),navy=mat(0x051b42);
 function mesh(geo,material,parent=scene){const m=new T.Mesh(geo,material);m.castShadow=true;m.receiveShadow=true;parent.add(m);collect(m);return m}
 function rounded(w,h,d,r=.08){const s=new T.Shape();s.moveTo(-w/2+r,-d/2);s.lineTo(w/2-r,-d/2);s.quadraticCurveTo(w/2,-d/2,w/2,-d/2+r);s.lineTo(w/2,d/2-r);s.quadraticCurveTo(w/2,d/2,w/2-r,d/2);s.lineTo(-w/2+r,d/2);s.quadraticCurveTo(-w/2,d/2,-w/2,d/2-r);s.lineTo(-w/2,-d/2+r);s.quadraticCurveTo(-w/2,-d/2,-w/2+r,-d/2);const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2,steps:1,curveSegments:4});g.rotateX(-Math.PI/2);g.translate(0,-h,0);return g}
 scene.fog=new T.FogExp2(0x07182d,.012);
 const slab=mesh(rounded(10.9,.48,9.3,.3),navy);slab.position.y=-.22;
 const keyGeo=rounded(.78,.19,.78),ground=flatCells,keys=new T.InstancedMesh(keyGeo,blue,ground.length),dummy=new T.Object3D();keys.castShadow=true;keys.receiveShadow=true;scene.add(keys);
 ground.forEach((p,i)=>{dummy.position.copy(point(p));dummy.updateMatrix();keys.setMatrixAt(i,dummy.matrix);keys.setColorAt(i,new T.Color((p.x+p.z)%2?0x2872cc:0x164f9d))});
 const snow=mat(0xe3f8ff,{roughness:.8});
 const sphere=new T.SphereGeometry(1,20,12),segments=new T.InstancedMesh(rounded(.68,.34,.68,.10),mat(0xffc239,{roughness:.27,metalness:.10}),120);segments.castShadow=true;scene.add(segments);
 const head=new T.Group();scene.add(head);
 mesh(rounded(.75,.42,.76,.14),lime,head).position.y=.12;
 mesh(rounded(.58,.14,.59,.12),mat(0x102e55),head).position.y=.25;
 const railMaterial=mat(0x67d7f0,{emissive:0x20a4d2,emissiveIntensity:.8});
 for(const z of [-4.5,4.5]){const rail=mesh(new T.BoxGeometry(10.5,.045,.045),railMaterial);rail.position.set(0,-.13,z)}
 for(const x of [-5.25,5.25]){const rail=mesh(new T.BoxGeometry(.045,.045,9),railMaterial);rail.position.set(x,-.13,0)}
 const flakes=new T.InstancedMesh(new T.SphereGeometry(.025,5,4),snow,48);scene.add(flakes);
 const flakeSeeds=Array.from({length:48},(_,i)=>({x:Math.sin(i*12.9898)*5.5,z:Math.cos(i*7.63)*4.8,y:(i*.618%1)*4}));

 for(const x of [-.19,.19]){const eye=mesh(sphere,mat(0xf6ffff,{metalness:0}),head);eye.scale.set(.085,.085,.09);eye.position.set(x,.28,.22);const pupil=mesh(sphere,mat(0x06182a),head);pupil.scale.set(.045,.052,.05);pupil.position.set(x,.29,.285)}

 const fruits=new Map(),ice=new Map(),leafMat=mat(0x7cce23,{roughness:.6}),iceGeo=rounded(.58,.55,.58,.06);
 function fruit(p){const g=new T.Group();g.position.copy(point(p)).add(new T.Vector3(0,.25,0));const m=mesh(sphere,orange,g);m.scale.set(.23,.21,.23);const leaf=mesh(sphere,leafMat,g);leaf.scale.set(.14,.035,.065);leaf.position.set(.07,.23,0);leaf.rotation.z=.4;illustrated(g,'mandarin',.83,.08);scene.add(g);return g}
 const iceMat=mat(0x8edfff,{transparent:true,opacity:.7,roughness:.12,metalness:.2});
 const gift=new T.Group();const giftBox=mesh(rounded(.56,.56,.56),mat(0xe8b537),gift);illustrated(gift,'gift-prop',.98,.16);scene.add(gift);
 const dog=new T.Group();scene.add(dog);const home=new T.Vector3(DOG_HOME.x,DOG_HOME.y,DOG_HOME.z);dog.position.copy(home);let mixer=null,actions={},current='Idle';
 function act(name){if(!actions[name]||current===name)return;actions[current]?.fadeOut(.15);actions[name].reset().fadeIn(.15).play();current=name}
 new GLTFLoader().load('/models/softik.glb',g=>{if(disposed){g.scene.traverse(o=>{o.geometry?.dispose();for(const m of (Array.isArray(o.material)?o.material:[o.material]).filter(Boolean)){for(const value of Object.values(m))if(value?.isTexture)value.dispose();m.dispose()}});return}const b=new T.Box3().setFromObject(g.scene),size=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());g.scene.position.sub(new T.Vector3(c.x,b.min.y,c.z));const holder=new T.Group();holder.add(g.scene);holder.scale.setScalar(1.8/size.y);dog.add(holder);g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});mixer=new T.AnimationMixer(g.scene);g.animations.forEach(a=>actions[a.name]=mixer.clipAction(a));actions.Idle?.play()},undefined,()=>{if(disposed)return;new T.TextureLoader().load('/assets/softik-gift.png',texture=>{if(disposed){texture.dispose();return}texture.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({map:texture}));s.scale.set(2.6,2.1,1);s.position.y=1;dog.add(s)})});
 const ring=mesh(new T.RingGeometry(.95,1.04,64),new T.MeshBasicMaterial({color:0xcfff68,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;
 const glow=new T.PointLight(0xb7f948,0,8);scene.add(glow);let effects=[],dogEvent=null;
 const scoreFruit=new T.InstancedMesh(sphere,orange,160);scoreFruit.visible=false;scene.add(scoreFruit);
 function event(e){if(['bark','magnet','freeze','rescue','win','start','lost','gift'].includes(e.type)){dogEvent={...e,real:performance.now()/1000};act(e.type==='gift'?'Celebrate':e.type==='win'?'Celebrate':e.type==='rescue'?'PressEnter':e.type==='lost'?'Idle':e.type==='start'?'PressEnter':'Listen')}
  if(e.type==='fruit'){const f=fruit(e.position);effects.push({mesh:f,from:f.position.clone(),start:performance.now()/1000})}
 }
 function resize(w,h){renderer.setSize(w,h,false);frameCamera(camera,w,h)}
 function draw(dt,now){
  for(let i=spriteSlots.length-1;i>=0;i--){const slot=spriteSlots[i];if(!slot.group.parent){spriteSlots.splice(i,1);continue}const ready=!!assetReady[slot.name];slot.sprite.visible=ready;for(const object of slot.fallback)object.visible=!ready}

  flakeSeeds.forEach((p,i)=>{dummy.position.set(p.x+Math.sin(now*.3+i)*.15,reduced?p.y:((p.y-now*.16)%4+4)%4,p.z);dummy.scale.setScalar(1);dummy.quaternion.identity();dummy.updateMatrix();flakes.setMatrixAt(i,dummy.matrix)});flakes.instanceMatrix.needsUpdate=true;
  railMaterial.emissiveIntensity=game.freeze>0?1.7:.7;

  const alpha=game.status==='playing'?smooth(game.progress):game.status==='rescuing'?smooth(1-game.hold/.85):1;
  const positions=game.snake.map((p,i)=>point(game.previous[i]||p).lerp(point(p),alpha).add(new T.Vector3(0,.23+(game.status==='rescuing'?Math.sin(alpha*Math.PI)*.6:0),0)));
  segments.count=Math.max(0,positions.length-1);
  for(let i=1;i<positions.length;i++){dummy.position.copy(positions[i]);dummy.quaternion.identity();dummy.scale.setScalar(1);dummy.updateMatrix();segments.setMatrixAt(i-1,dummy.matrix)}
  segments.instanceMatrix.needsUpdate=true;
  head.position.copy(positions[0]);const [dx,dz]=DIRS[game.dir];head.rotation.y=Math.atan2(dx,dz);if(!reduced&&game.status==='ready')head.position.y+=Math.sin(now*2)*.035;

  const wanted=new Set(game.food.map(key));for(const[k,m]of fruits)if(!wanted.has(k)){remove(m);fruits.delete(k)}for(const p of game.food){if(!fruits.has(key(p)))fruits.set(key(p),fruit(p));const f=fruits.get(key(p));f.position.copy(point(p));f.position.y+=.27+(!reduced?Math.sin(now*2+p.x)*.035:0);if(game.status==='intro'&&p===game.food[0]){const t=smooth(1-game.hold/1.1);const target=f.position.clone();f.position.copy(home).add(new T.Vector3(.5,.9,0)).lerp(target,t);f.position.y+=Math.sin(t*Math.PI)*.65}}
  const frozen=new Set(game.ice.map(key));for(const[k,m]of ice)if(!frozen.has(k)){remove(m);ice.delete(k)}for(const p of game.ice)if(!ice.has(key(p))){const m=new T.Group();mesh(iceGeo,iceMat,m);illustrated(m,'ice',.94,-.12);scene.add(m);m.position.copy(point(p)).add(new T.Vector3(0,.55,0));ice.set(key(p),m)}
  gift.visible=!!game.gift;if(game.gift){gift.position.copy(point(game.gift));gift.position.y+=.38+(reduced?0:Math.sin(now*2.1)*.06)}
  const age=dogEvent?now-dogEvent.real:99;const assisting=age<1.4&&['bark','magnet','freeze','rescue','start'].includes(dogEvent?.type);const target=assisting?positions[0].clone().add(new T.Vector3(-1.3,-.4,.5)):home;
  dog.position.lerp(target,1-Math.exp(-dt*6));dog.rotation.y=T.MathUtils.lerp(dog.rotation.y,assisting?1.5:.65,1-Math.exp(-dt*8));if(!reduced)mixer?.update(Math.min(dt,.05));if(game.status==='won'&&age>.8&&age<2.5)act('Celebrate');else if(age>2.5&&current!=='Idle')act('Idle');
  const burst=age<1.1&&['bark','win','rescue'].includes(dogEvent?.type);ring.visible=burst||game.magnet>0;ring.position.copy(positions[0]);ring.position.y+=.05;ring.scale.setScalar(burst?1+age*4.5:1.9);ring.material.color.set(game.magnet>0?0x6ddfff:0xcfff68);ring.material.opacity=burst?(1-age/1.1)*.8:.25+Math.sin(now*4)*.1;glow.position.copy(ring.position).add(new T.Vector3(0,1,0));glow.intensity=ring.visible?2:0;
  effects=effects.filter(e=>{const t=(now-e.start)/.45;if(t>=1){remove(e.mesh);return false}e.mesh.position.copy(e.from).lerp(positions[0],smooth(t));e.mesh.position.y+=Math.sin(t*Math.PI)*.8;e.mesh.scale.setScalar(1-t*.7);return true});
  scoreFruit.visible=game.status==='won';
  if(scoreFruit.visible){const dots=scoreDots(game.score).slice(0,160);scoreFruit.count=dots.length;const t=smooth(Math.min(1,Math.max(0,(age-.25)/1.1))),right=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion),up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);dots.forEach((dot,i)=>{const target=new T.Vector3(0,2.6,0).addScaledVector(right,dot.x*.25).addScaledVector(up,dot.y*.25);dummy.position.copy(positions[i%positions.length]).lerp(target,t);dummy.scale.setScalar(.085);dummy.quaternion.identity();dummy.updateMatrix();scoreFruit.setMatrixAt(i,dummy.matrix)});scoreFruit.instanceMatrix.needsUpdate=true}
  renderer.render(scene,camera);
 }
 return {draw,resize,event,setReduced(value){reduced=value},dispose(){if(disposed)return;disposed=true;mixer?.stopAllAction();if(mixer)mixer.uncacheRoot(mixer.getRoot());for(const material of Object.values(assetMaterials)){resources.add(material);if(material.map)resources.add(material.map)}release(scene);sun.shadow.dispose();renderer.dispose()}};
}
