import assert from 'node:assert/strict';
import {startIconPlayback} from '../app/icon-playback.mjs';

class Video extends EventTarget {
  readyState = 0; paused = true; calls = 0;
  play() { this.calls++; this.paused = false; return Promise.resolve(); }
  pause() { this.paused = true; }
}
function fixture({ready=0, reduced=false, hidden=false}={}) {
  const video=new Video(), page=new EventTarget(), motion=new EventTarget(), browser=new EventTarget();
  video.readyState=ready; page.hidden=hidden; motion.matches=reduced;
  browser.IntersectionObserver=class {constructor(callback){browser.observerCallback=callback}observe(target){browser.observed=target}disconnect(){browser.disconnected=true}};
  const stop=startIconPlayback(video,{document:page,motion,window:browser});
  return {video,page,motion,browser,stop};
}
const fire=(target,name)=>target.dispatchEvent(new Event(name));
const flush=()=>new Promise(resolve=>setImmediate(resolve));

// No intersection, pointer or scroll event is needed, even if loading is delayed.
const fresh=fixture();
assert.equal(fresh.video.calls,0);
fresh.video.readyState=2; fire(fresh.video,'loadeddata');
assert.equal(fresh.video.calls,1); assert.equal(fresh.video.paused,false);
assert.ok(fresh.video.muted&&fresh.video.defaultMuted&&fresh.video.playsInline&&fresh.video.loop);
fire(fresh.video,'canplay'); assert.equal(fresh.video.calls,1);
await flush();
fresh.page.hidden=true; fire(fresh.page,'visibilitychange');
assert.equal(fresh.video.paused,true); assert.equal(fresh.video.autoplay,false);
fresh.page.hidden=false; fire(fresh.page,'visibilitychange');
assert.equal(fresh.video.paused,false); await flush();
fresh.motion.matches=true; fire(fresh.motion,'change');
assert.equal(fresh.video.paused,true);
fresh.motion.matches=false; fire(fresh.motion,'change');
assert.equal(fresh.video.paused,false); await flush();
fresh.stop(); const calls=fresh.video.calls;
fire(fresh.page,'pointerdown'); fire(fresh.video,'canplay');
assert.equal(fresh.video.calls,calls); assert.equal(fresh.video.paused,true);

const cached=fixture({ready:4}); assert.equal(cached.video.calls,1); cached.stop();
await flush(); assert.equal(cached.video.paused,true,'unmount must also stop a pending play promise');
for(const options of [{ready:4,reduced:true},{ready:4,hidden:true}]) {
  const f=fixture(options); assert.equal(f.video.calls,0); assert.equal(f.video.autoplay,false); f.stop();
}
const retry=fixture(); retry.video.readyState=4;
retry.video.play=function(){this.calls++;return Promise.reject(new Error('Autoplay suspended'))};
fire(retry.video,'loadeddata'); await flush(); assert.equal(retry.video.calls,1);
retry.video.play=Video.prototype.play; fire(retry.video,'canplay'); await flush();
assert.equal(retry.video.paused,false); assert.equal(retry.video.calls,2); await flush(); retry.video.pause(); retry.browser.observerCallback([{isIntersecting:true}]); await flush(); assert.equal(retry.video.paused,false,'scrolling into view resumes a suspended icon'); retry.stop(); assert.equal(retry.browser.disconnected,true);
console.log('PASS: icons autoplay on load/cache, background resume, reduced motion, retries and cleanup');
