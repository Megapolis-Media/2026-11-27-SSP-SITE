import score from './audio-logo.json' with {type:'json'};
const smooth = value => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};

// Accents shared by the soundtrack and the silent opening animation.
export function logoPose(time) {
  const duration = score.duration;
  if (!Number.isFinite(time) || time <= 0 || time >= duration) return {yaw:0, pitch:0, roll:0};
  let yaw = 0, pitch = 0, roll = 0;
  for (const cue of score.cues) {
    const age = time - cue.time;
    if (age < 0) break;
    const attack = smooth(age / .09);
    yaw += (cue.yaw - yaw) * attack;
    const pulse = Math.sin(Math.PI * Math.min(1, age / cue.duration));
    pitch += pulse * (cue.kind === 'response' ? .12 : .055);
    roll += pulse * (cue.yaw < 0 ? -.035 : .035);
  }
  const settle = 1 - smooth((time - score.settleAt) / (duration - score.settleAt));
  return {yaw:yaw * settle, pitch:pitch * settle, roll:roll * settle};
}

const period = 60 / 129 * 8;
const neutral = () => ({yaw:0, pitch:0, roll:0});
const blend = (a, b, amount) => Object.fromEntries(['yaw','pitch','roll'].map(key => [key, a[key] + (b[key] - a[key]) * amount]));
function loopPose(time) {
  const phase = time % period;
  // The original score is longer than eight beats; settle before wrapping it.
  return blend(logoPose(phase), neutral(), smooth((phase - (period - .16)) / .16));
}

export function startLogoMotion(clock, now) {
  if (clock.active || clock.entered || clock.motionFinished) return false;
  clock.active = true;
  clock.motion = {time:0, lastNow:now, source:'silent', pose:neutral()};
  return true;
}

export function stopLogoMotion(clock, now) {
  if (clock.motionFinished) return false;
  clock.stopPose = clockLogoPose(clock, now);
  clock.active = false;
  clock.motionFinished = true;
  clock.stoppedAt = now;
  return true;
}

// Visual time starts with the scene, independently of audio readiness/autoplay.
// Actual playback supplies the beat; blocked, buffering or ended audio uses the
// visual clock. Only Enter (or a skipped intro) ends the head track.
export function clockLogoPose(clock, now) {
  let pose = clock.stopPose ?? neutral();
  const weight = clock.active ? 1 : clock.stoppedAt === undefined ? 0 : 1-smooth((now-clock.stoppedAt)/220);
  if (clock.active) {
    const state = clock.motion;
    const media = clock.media;
    const source = media && !media.paused && !media.ended && media.readyState >= 3 && Number.isFinite(media.currentTime) ? 'audio' : 'silent';
    const elapsed = Math.max(0, Math.min(.1, (now - state.lastNow) / 1000));
    state.time = source === 'audio' ? media.currentTime : state.time + elapsed;
    state.lastNow = now;
    if (state.source !== source) {
      state.blendFrom = state.pose;
      state.blendAt = now;
      state.source = source;
    }
    const target = loopPose(state.time);
    pose = state.blendFrom ? blend(state.blendFrom, target, smooth((now - state.blendAt) / 180)) : target;
    if (state.blendFrom && now - state.blendAt >= 180) state.blendFrom = null;
    state.pose = pose;
  }
  return {yaw:pose.yaw*weight,pitch:pose.pitch*weight,roll:pose.roll*weight,weight};
}
