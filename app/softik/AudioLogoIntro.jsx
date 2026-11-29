'use client';
import {useCallback, useEffect, useRef, useState} from 'react';
import {createLogoPlayback} from './logo-playback.mjs';
import {startLogoMotion, stopLogoMotion} from './logo-motion.mjs';

export default function AudioLogoIntro({clock, sceneReady, radioPlaying}) {
  const media = useRef(null), impact = useRef(null), playback = useRef(null);
  const attempted = useRef(false), suspended = useRef(false);
  const [status, setStatus] = useState('loading');
  const [soundReady, setSoundReady] = useState(false);
  const [muted, setMuted] = useState(false);
  const play = useCallback(() => {
    // Unlock this media element in the same gesture on iOS, before scroll hits Enter.
    const fx=impact.current, session=playback.current;
    if(!session || session.completed)return;
    if(fx){
      const previousMute=fx.muted;fx.muted=true;
      fx.play()?.then(()=>{if(!session.completed){fx.pause();fx.currentTime=0;fx.muted=previousMute}})
        .catch(()=>{if(!session.completed)fx.muted=previousMute});
    }
    return session.start();
  }, []);

  useEffect(() => {
    const song = media.current, fx = impact.current;
    Object.assign(clock.current, {active:false, motionFinished:false, motion:null, stopPose:null, stoppedAt:undefined});
    song.volume = .75;
    fx.volume = .65;
    const session = createLogoPlayback(song, fx, {
      onState: setStatus,
      onActive: active => {
        if (!active) stopLogoMotion(clock.current, performance.now());
      }
    });
    playback.current = session;
    clock.current.media = song;
    clock.current.hitEnter = session.stop;
    if (song.readyState >= 3) setSoundReady(true);
    const story = document.querySelector('.story');
    // Direct links and restored positions below the scene remain quiet.
    if (clock.current.entered || (location.hash && location.hash !== '#') ||
        (story && window.scrollY >= story.offsetTop + (story.offsetHeight - innerHeight) * .84)) {
      session.stop({effect:false});
    }
    const visibility = () => {
      if (document.hidden) {
        suspended.current = !song.paused && !session.completed;
        if (suspended.current) {song.pause(); setStatus('paused')}
      } else if (suspended.current && !session.completed) {
        suspended.current = false;
        session.start();
      }
    };
    document.addEventListener('visibilitychange', visibility);
    return () => {
      document.removeEventListener('visibilitychange', visibility);
      song.pause(); fx.pause();
      clock.current.active = false;
      clock.current.media = null;
      clock.current.hitEnter = null;
      playback.current = null;
    };
  }, [clock]);

  useEffect(() => {
    if (media.current) media.current.muted = muted || radioPlaying;
    if (impact.current) impact.current.muted = muted;
  }, [muted, radioPlaying]);

  useEffect(() => {
    if (sceneReady) startLogoMotion(clock.current, performance.now());
  }, [clock, sceneReady]);

  useEffect(() => {
    if (!sceneReady || !soundReady || attempted.current) return;
    attempted.current = true;
    play();
  }, [sceneReady, soundReady, play]);

  const quiet = () => {
    setMuted(true);
    media.current.muted = true;
    impact.current.muted = true;
    play();
  };
  return <>
    <audio ref={media} data-softik-logo preload="auto" playsInline
      src="/audio/softik-song-30s.mp3"
      onCanPlay={() => setSoundReady(true)}
      onEnded={() => setStatus('done')}
      onError={() => setStatus('unavailable')}
      onPlaying={() => playback.current?.playing()}
      onWaiting={() => {if (!playback.current?.completed) setStatus('buffering')}}
    />
    <audio ref={impact} data-softik-enter-sound preload="auto" playsInline src="/audio/softik-enter-break.mp3"/>
    {status !== 'done' && status !== 'unavailable' && <div className="audio-logo-controls" data-intro-state={status}>
      {(status === 'waiting' || status === 'paused') ? <>
        <button className="button lime" onClick={play}>Включить музыку</button>
        <button className="text-button" onClick={quiet}>Без звука</button>
      </> : <>
        <span className={'logo-equalizer '+(status === 'playing' && !muted && !radioPlaying ? 'active' : '')} aria-hidden="true"><i/><i/><i/></span>
        <button className="text-button logo-mute" onClick={() => setMuted(value => !value)} aria-pressed={!muted} aria-label={muted ? 'Включить звук' : 'Выключить звук'}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Z"/>{muted?<path d="m16 9 5 6m0-6-5 6"/>:<path d="M16 8c3 2 3 6 0 8M19 5c5 4 5 10 0 14"/>}</svg>
          <span className="logo-control-label">{muted ? 'Включить звук' : 'Выключить звук'}</span>
        </button>
        <span className="logo-hint">До встречи с Enter</span>
      </>}
    </div>}
  </>;
}
