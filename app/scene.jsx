'use client';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {Billboard,Environment,Lightformer,RoundedBox,Sparkles,useTexture} from '@react-three/drei';
import {Component,Suspense,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {FontLoader} from 'three/addons/loaders/FontLoader.js';
import {TextGeometry} from 'three/addons/geometries/TextGeometry.js';
import * as THREE from 'three';
import fontData from './generated/key-font.json';
import {enterImpact} from './softik/enter-impact.mjs';
import {CAP,ENTER_POSITION,KEY_LABELS,cameraStops,storyProgress} from './scene-layout.mjs';
const font=new FontLoader().parse(fontData);
function Legend({label,lime}){
 const geometry=useMemo(()=>{const g=new TextGeometry(label,{font,size:label==='ENTER'?.18:.40,depth:.012,curveSegments:1,bevelEnabled:false});g.computeBoundingBox();const b=g.boundingBox;g.translate(-(b.max.x+b.min.x)/2,-(b.max.y+b.min.y)/2,0);return g},[label]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);
 return <mesh geometry={geometry} rotation={[-Math.PI/2,0,0]} position={[0,CAP.legendY,lime?.26:0]}><meshStandardMaterial color={lime?'#15300a':'#f4fcff'} emissive={lime?'#15300a':'#c3edff'} emissiveIntensity={lime?0:.75} roughness={.25}/></mesh>;
}
function ReturnArrow(){return <group position={[.12,CAP.legendY,-.26]}>{[[.24,0,.085,.5],[0,.20,.5,.085],[-.25,.12,.085,.24],[-.33,.20,.085,.085],[-.25,.28,.085,.24]].map(([x,z,w,d],i)=><mesh key={i} position={[x,0,z]}><boxGeometry args={[w,.016,d]}/><meshStandardMaterial color="#183707" roughness={.3}/></mesh>)}</group>}
function Key({position,label,lime=false,onPress,pulse,keyDepth}){
 const ref=useRef(), glow=useRef(), rings=useRef(), sparks=useRef(), flashLight=useRef(), impactAt=useRef(-Infinity);const [hover,setHover]=useState(false);const w=lime?1.72:.61,d=lime?1.70:.81;
 useEffect(()=>{if(lime&&pulse)impactAt.current=performance.now()},[lime,pulse]);
 useFrame((_,dt)=>{
   const age=(performance.now()-impactAt.current)/1000;
   const impact=enterImpact(age);
   const travel=Math.max(.13*(keyDepth?.current??0),hover ? .045 : 0) + (lime?impact.depth:0);
   ref.current.position.y=THREE.MathUtils.damp(ref.current.position.y,position[1]-travel,36,Math.min(dt,.08));
   if(lime){
     glow.current.emissiveIntensity=(hover?.32:.09)+impact.flash*2.4;
     flashLight.current.intensity=impact.flash*7;
     rings.current.visible=impact.alpha>0;
     rings.current.children.forEach((ring,i)=>{ring.scale.setScalar(impact.ring+i*.18);ring.material.opacity=impact.alpha*(i?.4:.8)});
     sparks.current.visible=impact.alpha>0;
     if(impact.alpha>0)sparks.current.children.forEach((spark,i)=>{const angle=i*Math.PI/4;const reach=.8+age*2; spark.position.set(Math.cos(angle)*reach,.55+Math.sin(Math.min(1,age/.72)*Math.PI)*.75,Math.sin(angle)*reach);spark.scale.setScalar(.045*impact.alpha);spark.rotation.set(age*5+i,age*3,age*4);spark.material.opacity=impact.alpha});
   }
 });
 return <group ref={ref} position={position} name={lime?'fortune-enter':'key-'+label} onPointerOver={e=>{if(lime){e.stopPropagation();setHover(true);document.body.style.cursor='pointer'}}} onPointerOut={()=>{setHover(false);if(lime)document.body.style.cursor=''}} onClick={e=>{if(lime){e.stopPropagation();onPress()}}}>
 <RoundedBox args={[w+.035,.16,d+.035]} radius={.055} position={[0,-.12,0]}><meshStandardMaterial color={lime?'#446e05':'#05244c'} metalness={.7} roughness={.18}/></RoundedBox>
 <RoundedBox args={[w,.44,d]} radius={.075} position={[0,.12,0]}><meshPhysicalMaterial ref={glow} color={lime?'#9fe900':'#075cd9'} metalness={.28} roughness={.16} clearcoat={1} clearcoatRoughness={.10} emissive={lime?'#99e300':'#006dff'} emissiveIntensity={hover?.32:.09}/></RoundedBox>
 <RoundedBox args={[w-.09,CAP.height,d-.09]} radius={CAP.radius} position={[0,CAP.y,0]}><meshPhysicalMaterial color={lime?'#bcf522':'#21478b'} metalness={.35} roughness={.12} clearcoat={1} clearcoatRoughness={.22}/></RoundedBox>
 <RoundedBox args={[w-.025,.025,d-.025]} radius={.011} position={[0,.345,0]}><meshBasicMaterial color={lime?'#d4ff7a':'#62dbff'} toneMapped={false}/></RoundedBox>
 {label&&<Legend label={label} lime={lime}/>} {lime&&<><ReturnArrow/><pointLight ref={flashLight} position={[0,1,0]} intensity={0} color="#d4ff74" distance={4}/><group ref={rings} visible={false} position={[0,.47,0]}>{[0,1].map(i=><mesh key={i} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[1,1.025,64]}/><meshBasicMaterial color={i?'#6cddff':'#d7ff85'} transparent opacity={0} depthWrite={false} toneMapped={false} side={THREE.DoubleSide}/></mesh>)}</group><group ref={sparks} visible={false}>{Array.from({length:8},(_,i)=><mesh key={i}><boxGeometry args={[1,1,1]}/><meshBasicMaterial color={i%2?'#a5f9ff':'#d7ff85'} transparent depthWrite={false} toneMapped={false}/></mesh>)}</group></>}</group>;
}
function Tree(){
 const instances=useRef();
 const blocks=useMemo(()=>{const list=[];for(let y=0;y<9;y++){const radius=Math.max(0,4-Math.floor(y/2));for(let x=-radius;x<=radius;x++)for(let z=-radius;z<=radius;z++)if(Math.abs(x)+Math.abs(z)<=radius+1)list.push([x*.18,y*.23,z*.18]);}return list},[]);
 useLayoutEffect(()=>{const object=new THREE.Object3D();blocks.forEach((p,i)=>{object.position.set(...p);object.updateMatrix();instances.current.setMatrixAt(i,object.matrix);instances.current.setColorAt(i,new THREE.Color(i%7===0?'#a9df52':i%3?'#16764c':'#23a85c'))});instances.current.instanceMatrix.needsUpdate=true;instances.current.instanceColor.needsUpdate=true},[blocks]);
 const star=useMemo(()=>{const s=new THREE.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.11:.25;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y)}s.closePath();return s},[]);
 return <group position={[3.53,.16,-2.35]} name="voxel-tree"><mesh position={[0,-.40,0]} rotation={[-Math.PI/2,0,0]}><torusGeometry args={[.87,.012,6,64]}/><meshBasicMaterial color="#b1ee39" transparent opacity={.45}/></mesh><mesh position={[0,-.2,0]}><boxGeometry args={[.16,.4,.16]}/><meshStandardMaterial color="#a8873c"/></mesh><instancedMesh ref={instances} args={[null,null,blocks.length]}><boxGeometry args={[.176,.223,.176]}/><meshPhysicalMaterial metalness={.22} roughness={.28} clearcoat={1}/></instancedMesh>{[[0,.65,.62],[.42,.85,.35],[-.35,1.05,.32],[.22,1.46,.2],[-.12,1.79,.19]].map((p,i)=><mesh key={i} position={p}><sphereGeometry args={[.11,16,12]}/><meshStandardMaterial color="#ffd85c" metalness={.75} roughness={.16}/></mesh>)}<mesh position={[0,2.15,0]}><extrudeGeometry args={[star,{depth:.07,bevelEnabled:true,bevelThickness:.015,bevelSize:.015,bevelSegments:1}]}/><meshStandardMaterial color="#ffe593" emissive="#e7ae20" emissiveIntensity={.45} metalness={.55} roughness={.2}/></mesh></group>;
}
function Softik(){
 const texture=useTexture('/assets/softik-gift.png');texture.colorSpace=THREE.SRGBColorSpace;
 // Original approved cutout anchored on the keyboard; this is not a replacement 3D model.
 return <group position={[.95,0,-.77]} name="original-softik"><RoundedBox args={[2.32,.12,.65]} radius={.05} position={[0,.37,0]}><meshPhysicalMaterial color="#093984" metalness={.6} roughness={.24}/></RoundedBox><mesh rotation={[-Math.PI/2,0,0]} position={[.18,.437,.08]} scale={[.82,.23,1]}><circleGeometry args={[1,32]}/><meshBasicMaterial color="#021329" transparent opacity={.55} depthWrite={false}/></mesh><Billboard position={[0,1.99,0]} lockX lockZ><mesh><planeGeometry args={[4.02,3.015]}/><meshBasicMaterial map={texture} transparent alphaTest={.04} depthWrite={false} toneMapped={false}/></mesh></Billboard></group>;
}
export function StudioLights(){
 return <><ambientLight intensity={.9}/><directionalLight position={[-3,8,5]} intensity={3} color="#d0e9ff"/><pointLight position={[-4,1.5,2]} intensity={22} color="#008fff"/><pointLight position={[4,2,2]} intensity={16} color="#c5ff65"/>
 <Environment resolution={64}><Lightformer form="rect" intensity={4} color="#c5eaff" scale={[10,3,1]} position={[-2,5,3]} rotation={[-Math.PI/3,0,0]}/><Lightformer intensity={3} color="#286bff" scale={[8,2,1]} position={[1,3,-5]}/><Lightformer intensity={2} color="#e4ffb1" scale={[2,5,1]} position={[6,2,2]} rotation={[0,-Math.PI/2,0]}/></Environment></>;
}
export function KeyboardSet({showSoftik,onPress,pulse,keyDepth}){
 return (<group name="continuous-keyboard"><RoundedBox args={[9.35,.29,2.12]} radius={.12} position={[0,-.36,0]}><meshPhysicalMaterial color="#082a61" roughness={.2} metalness={.68} clearcoat={1}/></RoundedBox><RoundedBox args={[9.14,.024,1.94]} radius={.011} position={[0,-.202,0]}><meshStandardMaterial color="#071f49" roughness={.25} metalness={.4}/></RoundedBox>
 {KEY_LABELS.map((label,i)=><Key key={i} position={[-4.11+i*.68,0,.51]} label={label}/>)}{KEY_LABELS.map((_,i)=><Key key={'back'+i} position={[-4.11+i*.68,0,-.40]} label=""/>)}<Key position={ENTER_POSITION} label="ENTER" lime keyDepth={keyDepth} onPress={onPress} pulse={pulse}/>{showSoftik&&<Softik/>}<Tree/></group>);
}
function World({progress,reduced,onPress,pulse}){
 const {size}=useThree();const stops=useMemo(()=>cameraStops(size.width/size.height),[size.width,size.height]);const target=useRef(stops.hero.target.clone());const initialized=useRef(false);const pRef=useRef(0);
 useFrame(({camera},dt)=>{const raw=progress.current,desired=reduced?(raw>.55?1:0):THREE.MathUtils.smoothstep(raw,.05,.92);pRef.current=reduced||!initialized.current?desired:THREE.MathUtils.damp(pRef.current,desired,7,dt);camera.position.copy(stops.hero.position).lerp(stops.enter.position,pRef.current);target.current.copy(stops.hero.target).lerp(stops.enter.target,pRef.current);camera.lookAt(target.current);initialized.current=true});
 return <><StudioLights/><KeyboardSet showSoftik={true} onPress={onPress} pulse={pulse}/>

 {!reduced&&<Sparkles count={24} scale={[10,4,3]} position={[0,1,0]} size={1.8} speed={.12} color="#b9fb70"/>}</>;
}
function Fallback({progress,onPress,pulse,reduced}){
 const ref=useRef();useEffect(()=>{let id;const tick=()=>{const p=reduced?(progress.current>.55?1:0):progress.current;ref.current?.style.setProperty('--story-progress',p.toFixed(4));id=requestAnimationFrame(tick)};tick();return()=>cancelAnimationFrame(id)},[progress,reduced]);
 return <div className="keyboard-fallback" ref={ref}><div className="fallback-world"><img src="/assets/softik-gift.png" alt="Софтик с новогодним подарком" className="fallback-softik"/><div className="fallback-tree" aria-hidden="true"><b>★</b><i/><i/><i/></div><div className="fallback-board" aria-label="Клавиатура с секретной комбинацией"><div className="fallback-keys">{KEY_LABELS.map((t,i)=><span key={i}>{t}</span>)}</div><button className={'fallback-enter '+(pulse?'pressed':'')} onClick={onPress} aria-label="Enter — получить чит-код"><span>ENTER</span><b>↵</b></button></div></div></div>;
}
class Boundary extends Component{state={error:false};static getDerivedStateFromError(){return {error:true}}componentDidCatch(){this.props.fail()}render(){return this.state.error?null:this.props.children}}
export default function Scene({onPress,pulse,storyRef}){
 const [supported,setSupported]=useState(null),[reduced,setReduced]=useState(false);const progress=useRef(0);
 useEffect(()=>{const c=document.createElement('canvas');const gl=c.getContext('webgl2');setSupported(!!gl);gl?.getExtension('WEBGL_lose_context')?.loseContext();const media=matchMedia('(prefers-reduced-motion: reduce)');setReduced(media.matches);const change=()=>setReduced(media.matches);media.addEventListener('change',change);const scroll=()=>{const el=storyRef.current;if(el)progress.current=storyProgress(el.getBoundingClientRect().top,el.offsetHeight,innerHeight)};scroll();const observer=new ResizeObserver(scroll);if(storyRef.current)observer.observe(storyRef.current);addEventListener('scroll',scroll,{passive:true});addEventListener('resize',scroll);return()=>{observer.disconnect();removeEventListener('scroll',scroll);removeEventListener('resize',scroll);media.removeEventListener('change',change);document.body.style.cursor=''}},[storyRef]);
 return <div className="scene-stage" data-renderer={supported?'webgl':'fallback'}>{!supported&&<Fallback progress={progress} onPress={onPress} pulse={pulse} reduced={reduced}/>} {supported&&<Boundary fail={()=>setSupported(false)}><Canvas dpr={[1,1.5]} camera={{position:[4,8,14],fov:38}} gl={{antialias:true,alpha:true}} onCreated={({gl})=>gl.setClearColor(0x000000,0)}><Suspense fallback={null}><World progress={progress} reduced={reduced} onPress={onPress} pulse={pulse}/></Suspense></Canvas></Boundary>}</div>;
}
