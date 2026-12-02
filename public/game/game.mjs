import {RoundSession} from './round-session.mjs';
import {seeded,STEP,MAX_TICKS} from './replay.mjs';
import {request,goal,trackSite} from '../telemetry.mjs';
import {Game,TARGET} from './engine.mjs';
import {createLite} from './view-lite.mjs';
import {createCinema} from './cinema.mjs';
import {directionForKey} from './controls.mjs';
const $=id=>document.getElementById(id),host=document.querySelector('.game'),arena=$('arena');
const embedded=window.self!==window.top;if(embedded)host.classList.add('embedded');
const preview=new URLSearchParams(location.search).has('editor');let cfg={};try{cfg=await fetch('/api/config').then(r=>{if(!r.ok)throw Error();return r.json()})}catch{}
if(!embedded&&!preview)trackSite(null);
const game=new Game(),motion=matchMedia('(prefers-reduced-motion: reduce)');
let reduced=motion.matches||cfg.lightMode||cfg.animationsEnabled===false;
motion.addEventListener('change',e=>{reduced=e.matches||cfg.lightMode||cfg.animationsEnabled===false;view?.setReduced(reduced);cinema.update(cinematicActive,!reduced)});
let cinematicActive=false;
const cinema=createCinema($('cinema-scene'),$('cinema'));
cinema.update(!document.hidden,!reduced);
let view,visible=true,selected='bark',sound=false,audioContext=null,last=performance.now(),toastUntil=0,endAt=Infinity,lastStatus='',record=0;
try{record=Number(localStorage.getItem('ssp-mandarin-3d-best')||0)}catch{}
$('best').textContent=record?`Твой рекорд: ${record} очков`:'Первый рекорд — за тобой';
const bark=new Audio('/audio/softik-game-bark.mp3');bark.preload='none';bark.volume=.45;
const endSound=new Audio('/audio/softik-enter-break.mp3');endSound.preload='none';endSound.volume=.5;
function ping(f=660){if(!sound||!audioContext)return;try{const t=audioContext.currentTime,o=audioContext.createOscillator(),g=audioContext.createGain();o.type='sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*1.5,t+.1);g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.001,t+.16);o.connect(g).connect(audioContext.destination);o.start(t);o.stop(t+.17)}catch{}}
function notify(text,duration=2){$('toast').textContent=text;toastUntil=performance.now()/1000+duration;$('toast').classList.add('show')}
function message(reaction){if(embedded)parent.postMessage({type:'ssp-snake-action',reaction},location.origin)}
function measure(){if(embedded)parent.postMessage({type:'ssp-snake-height',height:Math.ceil(host.getBoundingClientRect().height)+6},location.origin);view?.resize(arena.clientWidth,arena.clientHeight)}
try{if(cfg.lightMode)throw Error('light mode');const{create3D}=await import('./view3d.mjs');view=create3D($('world'),game,reduced);host.dataset.renderer='webgl'}catch(error){$('world').hidden=true;$('lite').hidden=false;$('graphics').hidden=false;view=createLite($('lite'),game,reduced);host.dataset.renderer='software'}
new ResizeObserver(measure).observe(arena);measure();
$('world').addEventListener('webglcontextlost',e=>{e.preventDefault();game.pause();view?.dispose?.();$('world').hidden=true;$('lite').hidden=false;$('graphics').hidden=false;view=createLite($('lite'),game,reduced);host.dataset.renderer='software';measure();notify('Игра сохранена. Можно продолжить с упрощённой графикой.',4)});
let round=null,ticks=0,actions=[],stepBank=0,starting=false;const session=new RoundSession();
const rawTurn=game.turn.bind(game),rawAbility=game.ability.bind(game);
game.turn=dir=>{const ok=rawTurn(dir);if(ok&&round)actions.push([ticks,'turn',dir]);return ok};
game.ability=kind=>{const ok=rawAbility(kind);if(ok&&round)actions.push([ticks,'ability',kind]);return ok};
function applyConfig(){const title=document.querySelector('.game-header h1');if(cfg.snakeTitle!==undefined)title.textContent=cfg.snakeTitle;if(game.status==='ready'){if(cfg.snakeIntroTitle!==undefined)$('overlay-title').textContent=cfg.snakeIntroTitle;if(cfg.snakeIntroText!==undefined)$('overlay-text').textContent=cfg.snakeIntroText;$('start').textContent=cfg.gameEnabled===false?'Игра пока закрыта':cfg.snakeStartLabel??'Играть'}$('start').disabled=cfg.gameEnabled===false;$('player-field').hidden=!['ready','won','lost'].includes(game.status)}
async function primary(){if(starting)return;if(game.status==='paused'){game.resume();arena.focus({preventScroll:true});updateUI(performance.now()/1000);return}const name=$('player-name').value.trim();if(!name){$('player-name').focus();$('round-status').textContent='Введите имя, которое увидят в рейтинге.';return}const generation=session.begin();starting=true;$('start').disabled=true;$('round-status').textContent='Готовим раунд…';try{const id=crypto.randomUUID();const data=preview?{id,seed:1234}:await request('/api/rounds/start',{id,name});if(!session.current(generation)){abandonRound(data);return}round={...data,finished:false};ticks=0;actions=[];stepBank=0;game.random=seeded(data.seed);game.reset();game.start();endAt=Infinity;try{localStorage.setItem('ssp-player-name',name)}catch{}$('round-status').textContent=preview?'Предпросмотр: результат не сохраняется.':'Результат появится в рейтинге после завершения.';goal('game_start');message('Listen');arena.focus({preventScroll:true});updateUI(performance.now()/1000)}catch(e){if(session.current(generation))$('round-status').textContent=e.message}finally{if(session.current(generation)){starting=false;$('start').disabled=cfg.gameEnabled===false}}}
async function finishRound(){if(!round||round.finished)return;round.finished=true;const finishedRound=round;const payload={id:round.id,ticks,actions,score:game.score,status:game.status};if(preview)return;goal('game_finish');if(game.status==='won')goal('game_win');for(let attempt=0;attempt<3;attempt++){try{const saved=await request('/api/rounds/finish',payload,true);if(round!==finishedRound)return;$('round-status').textContent=saved.verified?'Результат проверен и сохранён в рейтинге.':'Раунд закрыт.';return}catch(e){if(round!==finishedRound)return;$('round-status').textContent='Сохраняем результат…';if(attempt<2)await new Promise(r=>setTimeout(r,1000*(attempt+1)));else $('round-status').textContent='Не удалось сохранить результат: '+e.message}}}
function abandonRound(value){if(value&&!value.finished&&!preview){const body=new Blob([JSON.stringify({id:value.id,abandoned:true})],{type:'application/json'});if(!navigator.sendBeacon('/api/rounds/finish',body))fetch('/api/rounds/finish',{method:'POST',body,keepalive:true}).catch(()=>{})}}
addEventListener('pagehide',()=>abandonRound(round));
function closeGame(){
 session.close();abandonRound(round);round=null;starting=false;ticks=0;actions=[];stepBank=0;touch=null;
 game.reset();endAt=Infinity;lastStatus='';toastUntil=0;selected='bark';
 for(const a of [bark,endSound]){a.pause();a.currentTime=0}
 for(const b of document.querySelectorAll('[data-ability]')){const active=b.dataset.ability===selected;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active))}
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});setExpanded(false);
 $('round-status').textContent='';$('toast').classList.remove('show');applyConfig();updateUI(performance.now()/1000);message('Idle');$('start').focus({preventScroll:true});
}
$('close').addEventListener('click',closeGame);
try{$('player-name').value=localStorage.getItem('ssp-player-name')||''}catch{}
$('start').addEventListener('click',primary);
$('pause').addEventListener('click',()=>{if(game.status==='paused')game.resume();else game.pause();arena.focus({preventScroll:true});updateUI(performance.now()/1000)});
$('sound').addEventListener('click',()=>{sound=!sound;if(sound){try{audioContext??=new(window.AudioContext||window.webkitAudioContext)();audioContext.resume();ping()}catch{}for(const a of[bark,endSound]){a.muted=true;a.play().then(()=>{a.pause();a.currentTime=0;a.muted=false}).catch(()=>{a.muted=false})}}else {bark.pause();endSound.pause()}$('sound').textContent=sound?'♫':'♪';$('sound').setAttribute('aria-pressed',String(sound));$('sound').setAttribute('aria-label',sound?'Выключить звуки игры':'Включить звуки игры')});
let expanded=false,nativeExpanded=false;
function setExpanded(value){expanded=value;host.classList.toggle('expanded',value);$('expand').textContent=value?'×':'⛶';$('expand').setAttribute('aria-label',value?'Выйти из полного экрана':'На весь экран');if(embedded)parent.postMessage({type:'ssp-snake-fullscreen',active:value},location.origin);measure()}
$('expand').addEventListener('click',async()=>{if(expanded){if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{});setExpanded(false);return}setExpanded(true);if(host.requestFullscreen&&(!embedded||!matchMedia('(pointer:coarse)').matches)){try{await host.requestFullscreen();nativeExpanded=true}catch{}}});
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&nativeExpanded){nativeExpanded=false;setExpanded(false)}measure()});
addEventListener('resize',measure);
for(const b of document.querySelectorAll('[data-ability]'))b.addEventListener('click',()=>{selected=b.dataset.ability;for(const button of document.querySelectorAll('[data-ability]')){const yes=button===b;button.classList.toggle('selected',yes);button.setAttribute('aria-pressed',String(yes))}arena.focus({preventScroll:true})});
function help(){if(game.ability(selected)){arena.focus({preventScroll:true});updateUI(performance.now()/1000)}}
$('help').addEventListener('click',help);
for(const button of document.querySelectorAll('[data-dir]')){const turn=()=>{game.turn(button.dataset.dir);arena.focus({preventScroll:true})};button.addEventListener('pointerdown',e=>{e.preventDefault();turn()});button.addEventListener('click',e=>{if(e.detail===0)turn()})}
addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeGame();return}if(e.target.closest?.('input,textarea,select'))return;if(e.ctrlKey||e.metaKey||e.altKey)return;const dir=directionForKey(e);if(dir&&['playing','intro','rescuing'].includes(game.status)){e.preventDefault();if(!e.repeat)game.turn(dir)}else if(e.code==='Space'&&game.status==='playing'&&e.target===arena){e.preventDefault();if(!e.repeat)help()}});
let touch=null;
arena.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&game.status==='playing'){touch={x:e.clientX,y:e.clientY};arena.setPointerCapture(e.pointerId)}});
arena.addEventListener('pointermove',e=>{if(!touch)return;const dx=e.clientX-touch.x,dy=e.clientY-touch.y;if(Math.max(Math.abs(dx),Math.abs(dy))<22)return;game.turn(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');touch={x:e.clientX,y:e.clientY}});
arena.addEventListener('pointerup',e=>{if(!touch)return;const dx=e.clientX-touch.x,dy=e.clientY-touch.y;touch=null;if(Math.max(Math.abs(dx),Math.abs(dy))<16)return;game.turn(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up')});
arena.addEventListener('pointercancel',()=>{touch=null});
addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==parent)return;if(e.data?.type==='ssp-snake-config'&&e.data.config){cfg={...cfg,...e.data.config};reduced=motion.matches||cfg.lightMode||cfg.animationsEnabled===false;view?.setReduced(reduced);if(cfg.lightMode&&host.dataset.renderer==='webgl'){view?.dispose?.();$('world').hidden=true;$('lite').hidden=false;$('graphics').hidden=false;view=createLite($('lite'),game,reduced);host.dataset.renderer='software'}applyConfig();cinema.update(cinematicActive,!reduced)}if(e.data?.type==='ssp-snake-close')closeGame();if(e.data?.type==='ssp-snake-fullscreen-exit'){if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});setExpanded(false)}if(e.data?.type==='ssp-snake-measure')measure();if(e.data?.type==='ssp-snake-fullscreen-state'){expanded=!!e.data.active;host.classList.toggle('expanded',expanded);$('expand').textContent=expanded?'×':'⛶';measure()}if(e.data?.type==='ssp-snake-visible'){visible=expanded||!!e.data.visible;if(!visible)game.pause();last=performance.now();updateUI(last/1000)}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)game.pause();last=performance.now();updateUI(last/1000)});
addEventListener('blur',()=>{game.pause();updateUI(performance.now()/1000)});
function text(id,value){const node=$(id),next=String(value);if(node.textContent!==next)node.textContent=next}
function updateUI(now){
 $('player-field').hidden=!['ready','won','lost'].includes(game.status);
 const showFilm=visible&&!document.hidden&&(game.status==='ready'||game.status==='won'&&now>=endAt);
 cinematicActive=showFilm;host.classList.toggle('cinematic',showFilm);cinema.update(showFilm,!reduced);

 for(const[k,v]of Object.entries({state:game.status,direction:game.dir,head:`${game.snake[0].x},${game.snake[0].z},${game.snake[0].l}`,length:game.snake.length,energy:game.energy,rescues:game.rescue})){if(host.dataset[k]!==String(v))host.dataset[k]=v}
 text('score',game.score);text('mission',game.collected>=TARGET?'ENTER открыт — поднимись на мост':`${game.collected} / ${TARGET} 🍊`);
 text('rescue',game.rescue?'Лапа ×1':'Лапа использована');$('rescue').classList.toggle('used',!game.rescue);$('energy').style.width=game.energy+'%';
 $('help').disabled=game.energy<100||game.status!=='playing';text('help-label',game.freeze>0?`Снежок: ${Math.ceil(game.freeze)} с`:game.magnet>0?`Магнит: ${Math.ceil(game.magnet)} с`:game.energy<100?`Заряд помощи: ${game.energy}%`:(cfg.snakeHelpLabel??'Софтик, помоги!'));
 $('pause').disabled=['ready','won','lost'].includes(game.status);$('pause').textContent=game.status==='paused'?'▷':'Ⅱ';$('pause').setAttribute('aria-label',game.status==='paused'?'Продолжить игру':'Пауза игры');arena.classList.toggle('running',game.status==='playing');
 if(now>toastUntil)$('toast').classList.remove('show');
 const overlay=game.status==='ready'||game.status==='paused'||(['won','lost'].includes(game.status)&&now>=endAt);
 $('overlay').hidden=!overlay;
 if(lastStatus!==game.status){lastStatus=game.status;if(game.status==='ready'){$('chip').textContent='ТВОЙ НАПАРНИК — СОФТИК';$('overlay-title').textContent=cfg.snakeIntroTitle??'Забери мандарины. Доберись до Enter.';$('overlay-text').textContent=cfg.snakeIntroText??'Соберите 5 мандаринов и доберитесь до Enter. Золотой подарок полностью заряжает помощь Софтика.';applyConfig()}else if(game.status==='paused'){$('chip').textContent='ВЫДОХНИ. СОФТИК ПОДОЖДЁТ.';$('overlay-title').textContent='Игра на паузе';$('overlay-text').textContent='Змейка и таймер бонуса остановлены. Продолжай, когда будешь готов.';$('start').textContent='Продолжить'}else if(['won','lost'].includes(game.status)){$('chip').textContent=game.status==='won'?'ENTER АКТИВИРОВАН':'ЕЩЁ ОДИН МАНДАРИН?';$('overlay-title').textContent=game.status==='won'?`${cfg.snakeWinTitle??'Отличная команда!'} ${game.score} очков`:(cfg.snakeLoseTitle??'Софтик рядом. Попробуем ещё?');$('overlay-text').textContent=game.status==='won'?(cfg.snakeWinText??'Мандарины собраны!'):(cfg.snakeLoseText??'Попробуйте ещё раз.');$('start').textContent=cfg.snakeRetryLabel??'Ещё раунд';if(game.score>record){record=game.score;try{localStorage.setItem('ssp-mandarin-3d-best',String(record))}catch{}}$('best').textContent=`Твой рекорд: ${record} очков`;}}
}
function events(now){for(const e of game.drain()){view.event(e);if(e.type==='start')notify('Софтик запускает игру. Вперёд за мандаринами!',2);if(e.type==='fruit')ping(650+game.collected*35);if(e.type==='gift'){notify('Подарок! +30 очков и полный заряд помощи Софтика',3);ping(980)}if(e.type==='gate'){notify('Мост справа ведёт к Enter. Можно завершать!',3);message('Celebrate')}if(e.type==='bark'){notify(e.removed.length?`Гав! Убрано льдин: ${e.removed.length}`:'Гав! Пространство рядом свободно');if(sound){bark.currentTime=0;bark.play().catch(()=>{})}}if(e.type==='freeze'){notify('Снежок! Время замедлено на 6 секунд');ping(420)}if(e.type==='magnet'){notify('Мандариновый магнит — 5 секунд');ping(350)}if(e.type==='rescue'){notify('Лапа помощи! Софтик отвёл от столкновения.',3);ping(260)}if(e.type==='win'){finishRound();endAt=now+1.8;notify('Софтик нажимает Enter. +50 очков!',2);message('Celebrate');if(sound){endSound.currentTime=0;endSound.play().catch(()=>{})}}if(e.type==='lost'){finishRound();endAt=now+.45;message('Idle')}}}
function frame(now){const dt=Math.min(.1,(now-last)/1000);last=now;if(visible&&!document.hidden){if(['playing','intro','rescuing'].includes(game.status)){stepBank+=dt;while(stepBank>=STEP&&['playing','intro','rescuing'].includes(game.status)){game.update(STEP);ticks++;stepBank-=STEP;events(now/1000);if(ticks>=MAX_TICKS||actions.length>3400){game.pause();notify('Раунд слишком длинный. Обновите игру для нового раунда.',10);break}}}else stepBank=0;updateUI(now/1000);if(!cinematicActive)view.draw(dt,now/1000)}requestAnimationFrame(frame)}
applyConfig();updateUI(performance.now()/1000);requestAnimationFrame(frame);
