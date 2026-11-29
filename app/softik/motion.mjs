export const requiredClips = ['Idle', 'Walk', 'PressEnter', 'Listen', 'Celebrate'];
export const clamp = n => Math.max(0, Math.min(1, n));
export const mix = (a,b,t) => a+(b-a)*t;
// Finish the entire introduction before the fortune controls enter the story.
export const FULL_REVEAL = .28;
export const ENTER_ARRIVAL = .72;
export function ease(from,to,value) {
  const t=clamp((value-from)/(to-from));
  return t*t*(3-2*t);
}
// Model floor is at y=0, the head faces +Z. Scene units are metres.
export function keyboardPose(progress) {
  const p=clamp(progress);
  const walk=ease(FULL_REVEAL,ENTER_ARRIVAL,p);
  return {x:mix(-.80,3.11,walk), y:.43, z:-.09, walk,
    yaw:mix(.16,1.40,ease(.03,.34,p))-.92*ease(.58,ENTER_ARRIVAL,p),
    orbit:ease(0,.34,p), enter:ease(.48,ENTER_ARRIVAL,p)};
}
export function nextGaze(x,y) {
  return [Math.max(-1,Math.min(1,x))*.24,Math.max(-1,Math.min(1,y))*.12];
}
export const selectors = {
  radio: '.story-visual', enter: '.story-visual', activities: '[data-softik-slot="activities"]',
  quiz: '.quiz-art', snake:'[data-softik-slot="snake"]', chat: '.chat-mascot'
};
