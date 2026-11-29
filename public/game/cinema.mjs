// Poster is plain HTML, so the introduction remains visible if video or WebGL is unavailable.
export function createCinema(scene,video){
 let active=false,motion=true,attempted=false,pending=false,failed=false;
 function play(){
  if(!active||!motion||failed||pending||attempted)return;
  attempted=true;pending=true;
  Promise.resolve(video.play()).catch(()=>{}).finally(()=>{pending=false;if(!active||!motion)video.pause()});
 }
 function canplay(){attempted=false;play()}
 function error(){failed=true;scene.dataset.video='unavailable'}
 video.addEventListener('canplay',canplay);video.addEventListener('error',error);
 return {update(show,animate){const changed=active!==show||motion!==animate;active=show;motion=animate;scene.hidden=!show;
  if(!show||!animate){video.pause();return}
  if(!video.getAttribute('src'))video.src=video.dataset.src;
  if(changed)attempted=false;play();
 },dispose(){video.pause();video.removeEventListener('canplay',canplay);video.removeEventListener('error',error)}};
}
