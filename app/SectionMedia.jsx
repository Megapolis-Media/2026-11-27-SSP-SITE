'use client';
import {useEffect,useRef,useState} from 'react';
import dynamic from 'next/dynamic';
import {useStaticMode} from './DisplayMode';
import {startIconPlayback} from './icon-playback.mjs';
const LiveObject=dynamic(()=>import('./SectionObject'),{ssr:false});
const names={radio:'Новогодний радиоприёмник',phone:'Телефон прямого эфира',message:'Праздничные поздравления',quiz:'Новогодний игровой контроллер',gift:'Новогодний подарок'};
export default function SectionMedia({kind,className=''}){
 const still=useStaticMode();const video=useRef();const [failed,setFailed]=useState(false);
 useEffect(()=>{if(still||!names[kind]||failed||!video.current)return;return startIconPlayback(video.current,{document,window,motion:matchMedia('(prefers-reduced-motion: reduce)')})},[kind,failed,still]);
 if(still)return <div className={'section-object seedance-object '+className}><img src={names[kind]?'/media/seedance/'+kind+'.webp':'/assets/softik-gift.png'} alt={names[kind]||'Софтик'} loading="lazy"/></div>;
 if(!names[kind]||failed)return <LiveObject kind={kind} className={className}/>;
 return <div className={'section-object seedance-object '+className} role="img" aria-label={names[kind]}><video key={kind} ref={video} muted playsInline loop preload="auto" poster={'/media/seedance/'+kind+'.webp'} src={'/media/seedance/'+kind+'.mp4'} onError={()=>setFailed(true)} aria-hidden="true"/></div>;
}
