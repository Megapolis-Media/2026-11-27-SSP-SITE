'use client';
import {Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {RoundedBox} from '@react-three/drei';
import {Canvas, useFrame, useThree} from '@react-three/fiber';
import {AnimationMixer, Box3, Group, LoopOnce, MathUtils, Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ENTER_POSITION, KEY_LABELS, storyProgress} from '../scene-layout.mjs';
import {KeyboardSet, StudioLights} from '../scene';
import {ease, keyboardPose, mix, nextGaze, requiredClips,ENTER_ARRIVAL} from './motion.mjs';
import {softikFraming} from './framing.mjs';
import {clockLogoPose} from './logo-motion.mjs';
import {crossesEnter, ENTER_CONTACT} from './enter-impact.mjs';

function prepare(gltf) {
  const root=gltf.scene;
  const bounds=new Box3().setFromObject(root);
  const height=bounds.max.y-bounds.min.y;
  if (!Number.isFinite(height)||height<=0) throw Error('Empty Softik geometry');
  const clips=new Map(gltf.animations.map(a=>[a.name,a]));
  if (requiredClips.some(name=>!clips.has(name))||!root.getObjectByName('HeadAim')) throw Error('Softik rig contract');
  const inner=new Group(); inner.add(root);
  const center=bounds.getCenter(new Vector3());
  root.position.sub(new Vector3(center.x,bounds.min.y,center.z));
  inner.scale.setScalar(1.86/height);
  return {inner,root,clips};
}

function Gift(){
  return <group name="new-year-gift" position={[-1.65,.71,-.14]}>
    <RoundedBox args={[.48,.50,.43]} radius={.052}><meshPhysicalMaterial color="#f932ad" roughness={.25} clearcoat={1}/></RoundedBox>
    <RoundedBox args={[.50,.12,.45]} radius={.026} position={[0,.19,0]}><meshPhysicalMaterial color="#ff56c4" roughness={.2}/></RoundedBox>
    <mesh><boxGeometry args={[.085,.506,.455]}/><meshStandardMaterial color="#ffcb35" roughness={.32} metalness={.2}/></mesh>
    {[-1,1].map(s=><mesh key={s} position={[s*.085,.296,.01]} rotation={[.32,s*.30,s*.51]} scale={[1.5,.70,1]}><torusGeometry args={[.067,.019,7,18]}/><meshStandardMaterial color="#ffd54a" roughness={.28}/></mesh>)}
  </group>;
}

function Portrait({asset,live,enterButton,onFrame,pulse,intro}) {
  const {camera,size,gl}=useThree();
  const actor=useRef(), board=useRef(), keyDepth=useRef(0);
  const runtime=useMemo(()=>{
    const mixer=new AnimationMixer(asset.root);
    const actions=new Map([...asset.clips].map(([name,clip])=>[name,mixer.clipAction(clip)]));
    actions.get('Idle').play();
    for(const name of ['PressEnter','Celebrate']) actions.get(name).setLoop(LoopOnce,1);
    const head=asset.root.getObjectByName('HeadAim');
    const eyes=['EyeL','EyeR'].map(name=>asset.root.getObjectByName(name)).filter(Boolean).map(node=>({node,neutral:node.quaternion.clone()}));
    return {mixer,actions,head,eyes,neutral:head.quaternion.clone(),previousWalk:0,walking:0,gazeX:0,gazeY:0,
      current:'Idle',lastReaction:-1,screen:new Vector3(),eye:new Vector3(),aim:new Vector3(),look:new Vector3()};
  },[asset]);

  useEffect(()=>()=>{runtime.mixer.stopAllAction();runtime.mixer.uncacheRoot(asset.root)},[runtime,asset]);
  useEffect(()=>{
    const canvas=gl.domElement;
    const lost=e=>{e.preventDefault();onFrame(false)};
    canvas.addEventListener('webglcontextlost',lost);
    return ()=>canvas.removeEventListener('webglcontextlost',lost);
  },[gl,onFrame]);
  useFrame((_,dt)=>{
    const v=live.current, r=runtime;
    if (document.hidden||!v.visible) return;
    const handoff=v.handoff??0;
    const onKeys=handoff<.999;
    const pose=keyboardPose(v.progress);
    const elapsed=Math.min(dt,.08);
    board.current.visible=onKeys;
    const side=v.chapter==='chat'?-.45:v.chapter==='snake'?.68:.24;
    actor.current.position.set(mix(pose.x,0,handoff),mix(pose.y,0,handoff),mix(pose.z,0,handoff));
    actor.current.rotation.y=mix(pose.yaw,side,handoff);
    const walking=onKeys&&Math.abs(pose.walk-r.previousWalk)>.00006;
    r.previousWalk=pose.walk;
    r.walking=MathUtils.damp(r.walking,walking?1:0,walking?30:12,elapsed);
    const time=performance.now();
    const host=gl.domElement.closest('[data-softik-director]');
    const event=v.reaction;
    const contact=ease(ENTER_ARRIVAL,ENTER_CONTACT,v.progress);
    keyDepth.current=ease(.8,1,contact)*.6;
    let scrubPress=false;
    let name='Idle';
    if (event && time-event.at < (r.actions.get(event.name)?.getClip().duration??0)*1000) name=event.name;
    else if(contact>0){name='PressEnter';scrubPress=true}
    else if(r.walking>.13) name='Walk';
    else if(v.playing && (v.chapter==='radio'||v.chapter==='activities')) name='Listen';
    if(r.current!==name || (event&&name===event.name&&r.lastReaction!==event.at)) {
      const prev=r.actions.get(r.current), next=r.actions.get(name);
      if(next!==prev) prev.fadeOut(.12);
      next.reset().fadeIn(.12).play(); r.current=name;
      if(event&&name===event.name) r.lastReaction=event.at;
    }
    const stride=r.actions.get('Walk');
    stride.paused=true; stride.time=((pose.walk*3.91/.72)%1)*stride.getClip().duration;
    if(host && host.dataset.clip!==name)host.dataset.clip=name;
    r.head.quaternion.copy(r.neutral);
    for(const eye of r.eyes)eye.node.quaternion.copy(eye.neutral);
    const press=r.actions.get('PressEnter');
    press.paused=scrubPress;
    if(scrubPress) press.time=press.getClip().duration*.48*contact;
    r.mixer.update(elapsed);
    r.gazeX=MathUtils.damp(r.gazeX,v.gaze[0],8,elapsed);
    r.gazeY=MathUtils.damp(r.gazeY,v.gaze[1],8,elapsed);
    for(const eye of r.eyes){eye.node.rotateY(v.gaze[0]*.65);eye.node.rotateX(v.gaze[1]*.6)}
    const musicPose = clockLogoPose(intro.current, time);
    if (musicPose.weight > 0) {
      const pose = musicPose;
      r.head.quaternion.copy(r.neutral);
      r.head.rotateY(pose.yaw + r.gazeX*(1-pose.weight)); r.head.rotateX(pose.pitch + r.gazeY*(1-pose.weight)); r.head.rotateZ(pose.roll);
    } else {
      r.head.rotateY(r.gazeX); r.head.rotateX(r.gazeY);
    }
    if (!r.ready) {r.ready = true; onFrame(true)}
    const aspect=size.width/Math.max(1,size.height);
    if(r.framingProgress!==v.progress||r.framingAspect!==aspect){
      r.framing=softikFraming(v.progress,aspect);r.framingProgress=v.progress;r.framingAspect=aspect;
    }
    r.eye.copy(r.framing.position);r.aim.copy(r.framing.target);
    camera.position.copy(r.eye); camera.lookAt(r.aim); camera.updateMatrixWorld();
    const btn=enterButton.current;
    if(btn){
      const p=r.screen.set(ENTER_POSITION[0],.45,ENTER_POSITION[2]).project(camera);
      const inside=handoff<.05&&onKeys&&v.progress>=ENTER_ARRIVAL&&Math.abs(p.x)<.94&&Math.abs(p.y)<.94;
      btn.hidden=!inside;
      if(inside){
        // Project the whole key volume, not only its label or centre.
        const corners=[];
        for(const x of [-.90,.90])for(const y of [-.20,.46])for(const z of [-.89,.89]){
          const q=new Vector3(ENTER_POSITION[0]+x,y-.13*keyDepth.current,ENTER_POSITION[2]+z).project(camera);
          corners.push([(q.x+1)*size.width/2,(1-q.y)*size.height/2]);
        }
        const left=Math.min(...corners.map(p=>p[0]))-4,top=Math.min(...corners.map(p=>p[1]))-4;
        const width=Math.max(44,Math.max(...corners.map(p=>p[0]))-left+4),height=Math.max(44,Math.max(...corners.map(p=>p[1]))-top+4);
        Object.assign(btn.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
      }
    }
  });
  return <><StudioLights/><group ref={board}><KeyboardSet showSoftik={false} keyDepth={keyDepth} pulse={pulse} onPress={()=>{}}/><Gift/></group><group ref={actor}><primitive object={asset.inner}/></group></>;
}

class Boundary extends Component {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true}}
  componentDidCatch(){this.props.onFail()}
  render(){return this.state.failed?null:this.props.children}
}

function release(asset){
  const geometries=new Set(),materials=new Set(),textures=new Set();
  asset.root.traverse(n=>{
    if(n.geometry) geometries.add(n.geometry);
    for(const m of [].concat(n.material||[])){materials.add(m);for(const t of Object.values(m)) if(t?.isTexture)textures.add(t)}
  });
  for(const set of [geometries,textures,materials]) for(const item of set)item.dispose();
}

function IllustratedScene({onPress,pulse,playing,intro}){
  const hero=useRef(null);
  useEffect(()=>{
    const react=e=>{
      const frames={
        PressEnter:[{transform:'translateY(-5%)'},{transform:'translateY(3%) rotate(4deg)'},{transform:'none'}],
        Celebrate:[{transform:'none'},{transform:'translateY(-10%) rotate(-5deg)'},{transform:'none'}],
        Listen:[{transform:'none'},{transform:'rotate(-5deg)'},{transform:'none'}]
      }[e.detail];
      if(frames)hero.current?.animate(frames,{duration:480,easing:'ease-out'});
    };
    addEventListener('softik:action',react);
    return ()=>removeEventListener('softik:action',react);
  },[]);
  useEffect(() => {
    let frame;
    const tick = () => {
      const pose = clockLogoPose(intro.current, performance.now());
      if (hero.current) hero.current.style.transform = `rotate(${pose.yaw*18}deg) translateY(${pose.pitch*30}px)`;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [intro]);
  return <>
    <div className="illustrated-keyboard">
      <div className="fallback-keys" aria-hidden="true">{KEY_LABELS.map((label,i)=><span key={i}>{label}</span>)}</div>
      <button type="button" className={'fallback-enter '+(pulse?'pressed':'')} onClick={onPress} aria-label="Enter — получить чит-код"><span>ENTER</span><b>↵</b>{pulse&&<span className="enter-key-burst" aria-hidden="true"><i/><i/><i/><i/><i/><i/></span>}</button>
    </div>
    <div className="illustrated-actor"><div ref={hero}><img data-listen={playing||undefined} draggable="false" alt="Софтик с подарком" src="/assets/softik-gift.png"/></div></div>
  </>;
}

function Layer({asset,storyRef,live,onFail,onPress,pulse,playing,intro,onReady}){
  const host=useRef(), enterButton=useRef(),[visible,setVisible]=useState(true);
  const pressRef=useRef(onPress);pressRef.current=onPress;
  useLayoutEffect(()=>{
    const node=host.current, page=storyRef.current;
    if(!page||!node)return;
    document.documentElement.dataset.softikReady='true';
    const region=page.querySelector('.story-visual');
    const fortune=page.querySelector('.fortune-copy');
    function measure(fromScroll=false){
      const height=innerHeight,state=live.current,a=page.getBoundingClientRect();
      const previous=state.measured?state.progress:NaN;state.measured=true;
      state.progress=storyProgress(a.top,page.offsetHeight,height);
      state.handoff=0; // Softik lives on Enter; no transfers to activities, games or chat.
      state.chapter=state.progress>.45?'enter':'radio';
      const rect=region.getBoundingClientRect();
      state.visible=!document.hidden&&rect.bottom>0&&rect.top<height&&a.bottom>0;
      node.hidden=!state.visible;setVisible(prev=>prev===state.visible?prev:state.visible);
      Object.assign(node.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
      node.dataset.chapter=state.chapter;
      node.dataset.progress=state.progress.toFixed(4);
      const arrived=state.progress>=ENTER_ARRIVAL;
      page.dataset.softikArrived=String(arrived);
      if(fortune)fortune.inert=!arrived;
      const fallbackKey=node.querySelector('.fallback-enter');
      if(fallbackKey)fallbackKey.disabled=!arrived;
      page.style.setProperty('--fortune-alpha',String(ease(ENTER_ARRIVAL,.84,state.progress)));
      page.style.setProperty('--scroll-hint-alpha',String(1-ease(.01,.18,state.progress)));
      if(!asset){node.style.setProperty('--walk',String(keyboardPose(state.progress).walk));node.style.setProperty('--dock','0')}
      if(fromScroll && crossesEnter(previous,state.progress) && !intro.current.entered){
        intro.current.entered=true;intro.current.hitEnter?.({effect:state.visible});
      }
    }
    const point=e=>{if(e.pointerType==='touch')return;
      live.current.gaze=nextGaze(2*e.clientX/innerWidth-1,2*e.clientY/innerHeight-1);
      if(!asset)node.style.setProperty('--look',live.current.gaze[0]*12+'deg');
    };
    const leave=()=>{live.current.gaze=[0,0];if(!asset)node.style.setProperty('--look','0deg')};
    const scroll=()=>measure(true);
    const resize=()=>measure(false);
    const enter=e=>{if(e.key==='Enter'&&!e.repeat&&[document.body,document.documentElement].includes(e.target)&&live.current.visible&&live.current.progress>=ENTER_ARRIVAL){e.preventDefault();pressRef.current()}};
    const observer=new ResizeObserver(resize);
    [page,region].filter(Boolean).forEach(el=>observer.observe(el));
    addEventListener('scroll',scroll,{passive:true});addEventListener('resize',resize);document.addEventListener('keydown',enter);
    addEventListener('pointermove',point,{passive:true}); document.addEventListener('pointerleave',leave);
    document.addEventListener('visibilitychange',resize);
    measure();return()=>{delete document.documentElement.dataset.softikReady;if(fortune)fortune.inert=false;observer.disconnect();
      removeEventListener('scroll',scroll);removeEventListener('resize',resize);document.removeEventListener('keydown',enter);removeEventListener('pointermove',point);
      document.removeEventListener('pointerleave',leave);document.removeEventListener('visibilitychange',resize)};
  },[storyRef,live,asset,intro]);
  useEffect(() => {if (!asset) onReady(true)}, [asset, onReady]);
  const onFrame=useMemo(()=>ok=>{if(!ok)onFail();else onReady(true)},[onFail,onReady]);
  return createPortal(<div className="softik-director" ref={host} data-softik-director="" data-renderer={asset?'webgl':'illustration'} data-enter-impact={pulse?'active':undefined}>
    {asset?<><Canvas frameloop={visible?'always':'never'} dpr={[1,1.5]} camera={{fov:38,near:.05,far:100}}
      gl={{antialias:true,alpha:true}} onCreated={({gl})=>gl.setClearColor(0x000000,0)}>
      <Suspense fallback={null}><Portrait intro={intro} asset={asset} live={live} enterButton={enterButton} onFrame={onFrame} pulse={pulse}/></Suspense>
    </Canvas><button className="softik-key-hit" type="button" ref={enterButton} hidden aria-label="Enter — получить чит-код" onClick={onPress}/></>:<IllustratedScene intro={intro} onPress={onPress} pulse={pulse} playing={playing}/>}</div>,document.body);
}

export default function SoftikDirector({modelUrl,storyRef,playing,pulse,onPress,children,intro,onReady}){
  const [asset,setAsset]=useState(null),[failed,setFailed]=useState(false);
  const fail=useMemo(()=>()=>setFailed(true),[]);
  const live=useRef({progress:0,chapter:'radio',gaze:[0,0],visible:true,reaction:null});
  useEffect(()=>{live.current.playing=playing;live.current.pulse=pulse},[playing,pulse]);
  useEffect(()=>{
    if(!modelUrl)return;
    let loaded=null,generation=0,disposed=false;
    async function configure(){
      const token=++generation;setAsset(null);setFailed(false);
      if(loaded){release(loaded);loaded=null}
      // Keep the requested 3D hero on desktop, including Windows reduced-motion settings.
      // Fall back only when rendering or model loading actually fails.
      const probe=document.createElement('canvas').getContext('webgl2');
      if(!probe){setFailed(true);return}
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      try{
        const raw=await new GLTFLoader().loadAsync(modelUrl);
        if(disposed||token!==generation){release({root:raw.scene});return}
        try{loaded=prepare(raw)}catch(error){release({root:raw.scene});throw error}
        setAsset(loaded);
      }catch{if(!disposed && token===generation)setFailed(true)}
    }
    const react=e=>{const name=e.detail;if(requiredClips.includes(name))live.current.reaction={name,at:performance.now()}};
    window.addEventListener('softik:action',react);configure();
    return()=>{disposed=true;generation++;window.removeEventListener('softik:action',react);if(loaded)release(loaded)};
  },[modelUrl]);
  if(!asset&&!failed)return <div className="scene-stage scene-loading" aria-label="Загружаем Софтика"/>;
  if(failed)return <Layer intro={intro} onReady={onReady} asset={null} storyRef={storyRef} live={live} onFail={fail} onPress={onPress} pulse={pulse} playing={playing}/>;
  return <Boundary onFail={fail}><Layer intro={intro} onReady={onReady} asset={asset} storyRef={storyRef} live={live} onFail={fail} onPress={onPress} pulse={pulse}/></Boundary>;
}
