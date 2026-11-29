import assert from 'node:assert/strict';
import {createCinema} from '../public/game/cinema.mjs';
const listeners=new Map(),scene={hidden:true,dataset:{}},video={dataset:{src:'/media/seedance/game-hd.mp4'},src:'',plays:0,pauses:0,
 getAttribute(){return this.src},addEventListener(k,v){listeners.set(k,v)},removeEventListener(k){listeners.delete(k)},
 play(){this.plays++;return Promise.reject(new Error('Autoplay unavailable'))},pause(){this.pauses++}};
const c=createCinema(scene,video),flush=()=>new Promise(r=>setTimeout(r,0));
c.update(true,true);await flush();assert.equal(scene.hidden,false);assert(video.src.endsWith('game-hd.mp4'));assert.equal(video.plays,1);
for(let i=0;i<60;i++)c.update(true,true);assert.equal(video.plays,1,'A blocked autoplay must not be retried every frame');
listeners.get('canplay')();await flush();assert.equal(video.plays,2);assert.equal(scene.hidden,false,'Rejected playback retains the poster');
c.update(true,false);assert.equal(scene.hidden,false,'Reduced motion retains the illustrated introduction');
c.update(false,false);assert.equal(scene.hidden,true,'Starting or hiding the game removes the cinematic layer');
c.update(true,true);await flush();assert.equal(video.plays,3,'Returning to a visible section retries playback');
listeners.get('error')();c.update(false,true);c.update(true,true);await flush();assert.equal(video.plays,3);assert.equal(scene.dataset.video,'unavailable');assert.equal(scene.hidden,false,'Missing video never removes the image');
c.dispose();assert.equal(listeners.size,0);
console.log('PASS cinematic initial display, blocked autoplay, reduced motion, game transition, re-entry and failed-video fallback');
