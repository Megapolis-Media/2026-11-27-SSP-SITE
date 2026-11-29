import assert from 'node:assert/strict';
import {createLogoPlayback} from '../app/softik/logo-playback.mjs';
import {enterImpact,crossesEnter,ENTER_CONTACT} from '../app/softik/enter-impact.mjs';
import {clockLogoPose, startLogoMotion, stopLogoMotion} from '../app/softik/logo-motion.mjs';
const makeMedia=()=>({loop:false,muted:false,paused:true,plays:0,pauses:0,currentTime:2.1,play(){this.plays++;this.paused=false;return Promise.resolve()},pause(){this.pauses++;this.paused=true}});
function setup(song=makeMedia()){const fx=makeMedia(),events=[];const session=createLogoPlayback(song,fx,{onState:s=>events.push(s),onActive:a=>events.push(a)});return {song,fx,events,session}}
const a=setup();
await a.session.start();assert(!a.song.loop);assert(!a.song.paused);
for(let cycle=0;cycle<5;cycle++){a.song.currentTime=.2;a.session.playing();assert(!a.song.paused,'Repeating the hook must not finish the journey')}
assert(a.session.stop());assert(a.song.paused);assert.equal(a.fx.plays,1);assert.equal(a.events.at(-1),'done');
assert(!a.session.stop());await a.session.start();a.session.playing();assert(a.song.paused);assert.equal(a.fx.plays,1,'One Enter break per visit');
let release;const late=makeMedia();late.play=()=>new Promise(resolve=>{release=()=>{late.paused=false;resolve()}});
const b=setup(late);const pending=b.session.start();b.session.stop();release();await pending;assert(b.song.paused,'Late play promise cannot restart after Enter');
const c=setup();c.song.muted=true;c.session.stop();assert.equal(c.fx.plays,0,'Silent mode must silence Enter too');
const d=setup();d.session.stop({effect:false});assert.equal(d.fx.plays,0,'Deep links must stay quiet');
const e=setup();e.song.play=()=>Promise.reject(Object.assign(new Error(),{name:'NotAllowedError'}));await e.session.start();assert.equal(e.events.at(-1),'waiting');e.song.play=makeMedia().play;await e.session.start();assert(!e.song.paused,'A user gesture can start blocked autoplay');
assert(!crossesEnter(NaN,1));assert(!crossesEnter(.9,.6));assert(crossesEnter(.2,.95));assert(!crossesEnter(.85,.9));assert(crossesEnter(ENTER_CONTACT-.001,ENTER_CONTACT));
assert(enterImpact(.055).depth>.2);assert(enterImpact(.2).ring>1);assert.equal(enterImpact(.73).alpha,0);
for(let t=0;t<1;t+=.001){const p=enterImpact(t);assert(p.depth<.23&&p.depth>-.07);assert(p.alpha>=0&&p.alpha<=1)}
const clock={media:{currentTime:2.1,paused:false,ended:false,readyState:4}};startLogoMotion(clock,500);clockLogoPose(clock,500);const initial=clockLogoPose(clock,1000);stopLogoMotion(clock,1000);
assert.equal(clockLogoPose(clock,1000).yaw,initial.yaw);assert.equal(clockLogoPose(clock,1220).weight,0);
console.log('PASS repeat playback, Enter stop, late-play race, silent mode, deep links, autoplay retry, scroll crossing, impact and head release');
