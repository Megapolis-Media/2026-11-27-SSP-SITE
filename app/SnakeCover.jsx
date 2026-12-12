'use client';
import {useEffect,useRef,useState} from 'react';
import {useStaticMode} from './DisplayMode';
import {startIconPlayback} from './icon-playback.mjs';

export default function SnakeCover({paused=false}) {
 const still=useStaticMode();
 const video=useRef(null);
 const [failed,setFailed]=useState(false);
 useEffect(()=>{
  if(still||paused||failed||!video.current)return;
  return startIconPlayback(video.current,{document,window,motion:matchMedia('(prefers-reduced-motion: reduce)')});
 },[still,paused,failed]);
 return <div className="snake-cover" aria-hidden="true">
  <img src="/media/seedance/game-poster.webp" alt="" loading="lazy"/>
  {!still&&!failed&&<video ref={video} muted playsInline loop preload="auto" poster="/media/seedance/game-poster.webp" src="/media/seedance/game-hd.mp4" onError={()=>setFailed(true)}/>}
 </div>;
}
