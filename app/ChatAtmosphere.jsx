'use client';
import {Component,useEffect,useMemo,useRef,useState} from 'react';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {CanvasTexture,CatmullRomCurve3,ExtrudeGeometry,Shape,Vector3} from 'three';

const colors=['#d3ff64','#ff64bb','#78d8ff','#ffd784'];
const bulbs=Array.from({length:17},(_,i)=>({color:colors[i%4],u:i/16*2-1,drop:.24+(i%3)*.1}));
function starShape(){const s=new Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5+Math.PI/2,r=i%2?.44:1;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y)}s.closePath();return s}
function Lights({celebrate,reduced}){
 const {viewport,clock}=useThree();const row=useRef(),stars=useRef(),burst=useRef(-100);
 const width=viewport.width*.47;
 const wire=useMemo(()=>new CatmullRomCurve3(Array.from({length:41},(_,i)=>{const u=i/20-1;return new Vector3(u*width,1.25-.75*(1-u*u),Math.sin(u*Math.PI)*.13)})),[width]);
 const star=useMemo(()=>new ExtrudeGeometry(starShape(),{depth:.24,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.08,bevelThickness:.08}),[]);
 const glow=useMemo(()=>{const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#ffffffbb');g.addColorStop(.25,'#ffffff44');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);return new CanvasTexture(c)},[]);
 useEffect(()=>{if(celebrate)burst.current=clock.elapsedTime},[celebrate,clock]);
 useEffect(()=>()=>{star.dispose();glow.dispose()},[star,glow]);
 useFrame(({clock},dt)=>{if(reduced||document.hidden)return;const t=clock.elapsedTime,age=t-burst.current;
  row.current?.children.forEach((group,i)=>{const wave=age>0&&age<2.8?Math.max(0,1-Math.abs(age*8-i)*.75):0;group.rotation.z=Math.sin(t*.65+i*.43)*.055;const lamp=group.children[2];const pulse=Math.pow((Math.sin(t*1.5-i*.65)+1)/2,3);lamp.material.emissiveIntensity=.18+pulse*2.6+wave*1.7;group.children[3].material.opacity=.08+pulse*.65+wave*.2;});
  stars.current?.children.forEach((group,i)=>{group.rotation.y+=Math.min(dt,.05)*.16;group.rotation.z=Math.sin(t*.55+i)*.09;});
 });
 return <><ambientLight intensity={1.7}/><directionalLight position={[2,4,5]} intensity={3.4}/><directionalLight position={[-5,0,3]} color="#7aaeff" intensity={2}/>
  <mesh><tubeGeometry args={[wire,80,.025,8,false]}/><meshStandardMaterial color="#315b75" metalness={.7} roughness={.3}/></mesh>
  <group ref={row}>{bulbs.map((b,i)=><group key={i} position={[b.u*width,1.25-.75*(1-b.u*b.u),Math.sin(b.u*Math.PI)*.13]}>
   <mesh position={[0,-b.drop/2,0]}><cylinderGeometry args={[.014,.014,b.drop,8]}/><meshStandardMaterial color="#45627f" metalness={.6} roughness={.3}/></mesh>
   <mesh position={[0,-b.drop-.035,0]}><cylinderGeometry args={[.083,.078,.11,16]}/><meshStandardMaterial color="#aac7d9" roughness={.2} metalness={.85}/></mesh>
   <mesh position={[0,-b.drop-.2,0]} scale={[.13,.21,.13]}><sphereGeometry args={[1,20,16]}/><meshPhysicalMaterial color={b.color} emissive={b.color} emissiveIntensity={1} metalness={.12} roughness={.18} clearcoat={1}/></mesh>
   <sprite position={[0,-b.drop-.2,-.04]} scale={[1.25,1.25,1]}><spriteMaterial map={glow} color={b.color} transparent opacity={.3} depthWrite={false}/></sprite>
  </group>)}</group>
  <group ref={stars}>{[-1,1].map((s,i)=><group key={s} position={[s*width*.71,-.7,i*.25]} rotation={[.1,s*.3,.1]}>
   <mesh position={[0,.56,0]}><cylinderGeometry args={[.012,.012,.8,8]}/><meshStandardMaterial color="#86a9c2" metalness={.6}/></mesh>
   <mesh geometry={star} scale={.34}><meshPhysicalMaterial color={i?'#8fd8ff':'#d7ff68'} metalness={.6} roughness={.22} clearcoat={1}/></mesh>
  </group>)}</group>
 </>;
}
function GarlandFallback(){return <div className="chat-garland-css"><div className="garland-wire"/>{bulbs.map((b,i)=><i key={i} className="garland-bulb" style={{'--lamp':b.color,'--delay':`${-i*.4}s`,left:`${3+i*94/16}%`,top:`${24+34*(1-b.u*b.u)}px`}}/>)}</div>}
class Guard extends Component{state={failed:false};static getDerivedStateFromError(){return {failed:true}}componentDidCatch(){this.props.onFail()}render(){return this.state.failed?null:this.props.children}}
export default function ChatAtmosphere({celebrate=0}){
 const host=useRef();const [visible,setVisible]=useState(false),[mounted,setMounted]=useState(false),[hidden,setHidden]=useState(false),[reduced,setReduced]=useState(false),[ready,setReady]=useState(false),[failed,setFailed]=useState(false);
 useEffect(()=>{const media=matchMedia('(prefers-reduced-motion: reduce)'),motion=()=>setReduced(media.matches),visibility=()=>setHidden(document.hidden);motion();visibility();media.addEventListener('change',motion);document.addEventListener('visibilitychange',visibility);const observer=new IntersectionObserver(entries=>{const yes=entries.some(e=>e.isIntersecting);setVisible(yes);if(yes)setMounted(true)},{rootMargin:'80px'});if(host.current)observer.observe(host.current.closest('section'));return()=>{observer.disconnect();media.removeEventListener('change',motion);document.removeEventListener('visibilitychange',visibility)}},[]);
 return <div ref={host} className="chat-atmosphere" data-active={visible&&!hidden} data-renderer={ready&&!failed?'webgl':'css'} aria-hidden="true">
  {(!ready||failed)&&<GarlandFallback/>}
  {mounted&&!failed&&<Guard onFail={()=>setFailed(true)}><Canvas orthographic dpr={[1,1.5]} frameloop={!visible||hidden?'never':reduced?'demand':'always'} camera={{position:[0,0,8],zoom:55,near:.1,far:30}} gl={{alpha:true,antialias:true,powerPreference:'low-power'}} fallback={null} onCreated={({gl})=>{setReady(true);gl.setClearColor(0,0);gl.domElement.addEventListener('webglcontextlost',()=>setFailed(true),{once:true})}}><Lights celebrate={celebrate} reduced={reduced}/></Canvas></Guard>}
  {celebrate>0&&<div key={celebrate} className="chat-sparkles">{Array.from({length:22},(_,i)=><i key={i} style={{left:`${15+i*70/21}%`,'--lamp':colors[i%4],'--dx':`${Math.sin(i*2.4)*110}px`,'--dy':`${-45-(i%5)*28}px`,'--delay':`${(i%6)*.07}s`}}/>)}</div>}
 </div>;
}
