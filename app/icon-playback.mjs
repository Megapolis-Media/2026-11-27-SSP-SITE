// Small silent loops start as soon as their media is ready, independent of scroll.
export function startIconPlayback(video, {document: page, motion, window: browser}) {
  let disposed = false;
  let pending = false;
  const allowed = () => !disposed && !page.hidden && !motion.matches;
  const update = () => {
    video.autoplay = allowed();
    if (!allowed()) {
      video.pause();
      return;
    }
    if (pending || !video.paused || video.readyState < 2) return;
    pending = true;
    Promise.resolve(video.play()).catch(() => {
      // A browser may suspend autoplay; readiness/visibility/user input retries it.
    }).finally(() => {
      pending = false;
      if (!allowed()) video.pause();
    });
  };
  // Set both properties before playback, including Safari's default mute state.
  video.muted = video.defaultMuted = true;
  video.playsInline = video.loop = true;
  const bindings = [
    [video, 'loadeddata'], [video, 'canplay'],
    [page, 'visibilitychange'], [motion, 'change'], [browser, 'pageshow'],
    [page, 'pointerdown'], [page, 'keydown'],
  ];
  for (const [target, event] of bindings) target.addEventListener(event, update);
  update();
  return () => {
    disposed = true;
    for (const [target, event] of bindings) target.removeEventListener(event, update);
    video.autoplay = false;
    video.pause();
  };
}
