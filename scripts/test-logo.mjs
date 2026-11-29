import assert from 'node:assert/strict';
import {logoPose} from '../app/softik/logo-motion.mjs';
import score from '../app/softik/audio-logo.json' with {type:'json'};
const neutral={yaw:0,pitch:0,roll:0};
assert.deepEqual(logoPose(0),neutral);
assert.deepEqual(logoPose(score.duration),neutral);
assert.deepEqual(logoPose(NaN),neutral);
const position=logoPose(2.1);
assert(Math.abs(position.yaw)>.1);
assert.deepEqual(position,logoPose(2.1),'Pause/resume must sample the same pose');
for(const cue of score.cues){
 assert(logoPose(cue.time+.09).pitch>0,'Each audible accent must produce a nod');
}
let previous=neutral;
for(let t=0;t<score.duration+.1;t+=.001){
 const pose=logoPose(t);
 assert(Math.abs(pose.yaw)<=.24 && Math.abs(pose.pitch)<.15,'Head must remain in portrait framing');
 assert(Math.abs(pose.yaw-previous.yaw)<.01,'Continuous head turns');
 previous=pose;
}
console.log('PASS audio-clock sampling, every accent, continuous turns, neutral start and finish');
