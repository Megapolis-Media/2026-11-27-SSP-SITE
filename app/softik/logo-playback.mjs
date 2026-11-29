// One soundtrack session per page. Enter is final, even if play() is still pending.
export function createLogoPlayback(media, impact, {onState, onActive}) {
  let completed = false;
  media.loop = false;
  const playing = () => {
    if (completed) {media.pause(); return}
    onActive(true);
    onState('playing');
  };
  const start = async () => {
    if (completed) return false;
    try {
      await media.play();
      if (completed) {media.pause(); return false}
      playing();
      return true;
    } catch (error) {
      if (!completed) onState(error.name === 'NotAllowedError' ? 'waiting' : 'unavailable');
      return false;
    }
  };
  const stop = ({effect = true} = {}) => {
    if (completed) return false;
    completed = true;
    media.pause();
    onActive(false);
    onState('done');
    if (effect && !media.muted && impact) {
      impact.muted = false;
      impact.currentTime = 0;
      impact.play()?.catch(() => {});
    }
    return true;
  };
  return {start, stop, playing, get completed() {return completed}};
}
