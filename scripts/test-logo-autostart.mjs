import assert from 'node:assert/strict';
import {clockLogoPose, logoPose, startLogoMotion, stopLogoMotion} from '../app/softik/logo-motion.mjs';

function advance(clock, from, to) {
  let pose;
  for (let t = from; t <= to; t += 16) pose = clockLogoPose(clock, t);
  return pose;
}
const clock = {media:{paused:true, ended:false, readyState:0, currentTime:0}};
assert.equal(clockLogoPose(clock,0).weight,0);
assert(startLogoMotion(clock,0));
advance(clock,0,600);
assert.equal(clock.motion.source,'silent');
assert(Math.abs(clock.motion.pose.yaw)>.05,'Unloaded / autoplay-blocked audio must not freeze the opening');
const time=clock.motion.time;
assert(!startLogoMotion(clock,700),'Scene rerenders must not restart the dance');
assert.equal(clock.motion.time,time);

// Unlock sound after an arbitrary time: preserve the current pose, then align.
const previous=clock.motion.pose;
Object.assign(clock.media,{paused:false,readyState:4,currentTime:2.1});
const first=clockLogoPose(clock,700);
assert.equal(first.yaw,previous.yaw,'Audio activation must not snap the head');
advance(clock,716,1004);
assert.equal(clock.motion.pose.yaw,logoPose(2.1).yaw,'Follow the actual soundtrack after blending');

// Buffering and a finished 30-second track both retain a moving, silent hero.
clock.media.readyState=2;
advance(clock,1020,1404);
assert.equal(clock.motion.source,'silent');
assert(clock.motion.time>2.4);
Object.assign(clock.media,{ended:true,paused:true,readyState:4,currentTime:29.6});
advance(clock,1420,2000);
assert(clock.active,'Natural soundtrack end is not Enter');
assert(clock.motion.time>2.9);

// All seams stay within the portrait envelope across several silent cycles.
const silent={};startLogoMotion(silent,0);let last=clockLogoPose(silent,0);
for(let t=8;t<=30000;t+=8){
  const pose=clockLogoPose(silent,t);
  assert(Math.abs(pose.yaw)<=.24&&Math.abs(pose.pitch)<.15);
  assert(Math.abs(pose.yaw-last.yaw)<.065,'Loop seam must remain smooth');
  last=pose;
}
const stopped=clockLogoPose(silent,30000);
assert(stopLogoMotion(silent,30000));
assert.equal(clockLogoPose(silent,30000).yaw,stopped.yaw);
assert.equal(clockLogoPose(silent,30220).weight,0);
assert(!startLogoMotion(silent,31000),'Enter remains final even if audio becomes ready later');
const skip={};stopLogoMotion(skip,0);assert(!startLogoMotion(skip,100));
assert.equal(clockLogoPose(skip,100).yaw,0,'Skipped intro remains neutral');
assert(!startLogoMotion({entered:true},0),'Restored / entered scenes must stay finished');
console.log('PASS silent desktop autostart, late audio sync, buffering, natural audio end, smooth loops and final Enter stop');
