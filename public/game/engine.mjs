export const W=12,H=10,TARGET=5;
export const CLASSIC_RULES=2, CLASSIC_START=.50, CLASSIC_DELTA=.035, CLASSIC_MIN=.25;
export const CLASSIC_ICE=[{x:5,z:5,l:0},{x:8,z:2,l:0},{x:3,z:8,l:0}];
export const flatCells=Array.from({length:W*H},(_,i)=>({x:i%W,z:Math.floor(i/W),l:0}));
export const DIRS={up:[0,-1],right:[1,0],down:[0,1],left:[-1,0]};
export const key=p=>`${p.x},${p.z},${p.l||0}`;
export const same=(a,b)=>!!a&&!!b&&key(a)===key(b);
export const cell=(x,z,l=0)=>({x,z,l});
export const GOAL=cell(10,3,2);
export const INITIAL_ICE=[cell(5,5),cell(7,6),cell(4,1),cell(9,2),cell(3,8)];
export const cells=[];
for(let z=0;z<H;z++)for(let x=0;x<W;x++)if(!(z===3&&(x===1||x===11)))cells.push(cell(x,z));
for(let x=2;x<=10;x++)cells.push(cell(x,3,2));
cells.push(cell(1,3,1),cell(11,3,1));
export function neighbor(p,dir){
 const [dx,dz]=DIRS[dir]||[0,0];
 if(!dx&&!dz)return null;
 if(p.l===2){if(dz)return null;const x=p.x+dx;if(x===1||x===11)return cell(x,3,1);return x>=2&&x<=10?cell(x,3,2):null}
 if(p.l===1){if(p.x===1){if(dir==='right')return cell(2,3,2);if(dir==='left')return cell(0,3)}else {if(dir==='left')return cell(10,3,2);if(dir==='down')return cell(11,4)}return null}
 if(p.x===0&&p.z===3&&dir==='right')return cell(1,3,1);
 if(p.x===11&&p.z===4&&dir==='up')return cell(11,3,1);
 const q=cell(p.x+dx,p.z+dz);
 return q.x>=0&&q.x<W&&q.z>=0&&q.z<H&&!(q.z===3&&(q.x===1||q.x===11))?q:null;
}
const opposite=(a,b)=>DIRS[a][0]+DIRS[b][0]===0&&DIRS[a][1]+DIRS[b][1]===0;
export class Game{
 constructor(random=Math.random,rules=1){this.random=random;this.classic=rules===CLASSIC_RULES;this.reset()}
 reset(){Object.assign(this,{snake:[cell(2,7),cell(1,7),cell(0,7)],previous:[],dir:'right',queue:[],food:[cell(5,7),cell(9,6),cell(4,3,2)],gift:cell(8,7),ice:INITIAL_ICE.map(p=>({...p})),score:0,collected:0,energy:100,rescue:1,magnet:0,freeze:0,time:0,status:'ready',resumeStatus:'playing',events:[],growth:0,hold:0,accumulator:0});if(this.classic){this.food=[cell(4,7)];this.gift=null;this.ice=CLASSIC_ICE.map(p=>({...p}))}this.previous=this.snake.map(p=>({...p}));}
 get stepTime(){return (this.classic?Math.max(CLASSIC_MIN,CLASSIC_START-this.collected*CLASSIC_DELTA):Math.max(.21,.34-Math.floor(this.collected/5)*.018))*(this.freeze>0?1.65:1)}
 get progress(){return Math.min(1,this.accumulator/this.stepTime)}
 start(){if(this.status!=='ready')return;this.status='intro';this.hold=1.1;this.emit('start')}
 emit(type,extra={}){this.events.push({type,at:this.time,...extra})}
 pause(){if(['playing','intro','rescuing'].includes(this.status)){this.resumeStatus=this.status;this.status='paused'}}
 resume(){if(this.status==='paused')this.status=this.resumeStatus}
 turn(dir){if(!DIRS[dir]||!['playing','intro','rescuing'].includes(this.status)||this.queue.length>=2)return false;const prior=this.queue.at(-1)||this.dir;if(prior===dir||opposite(prior,dir))return false;this.queue.push(dir);return true}
 blocked(p,body=this.snake){return !p||this.ice.some(q=>same(p,q))||body.some(q=>same(p,q))}
 next(p,dir){if(!this.classic)return neighbor(p,dir);const [dx,dz]=DIRS[dir]||[0,0],x=p.x+dx,z=p.z+dz;return (dx||dz)&&x>=0&&x<W&&z>=0&&z<H?cell(x,z):null}
 spawn(){let options=(this.classic?flatCells:cells).filter(p=>(this.classic||!same(p,GOAL))&&!same(p,this.gift)&&!this.blocked(p)&&!this.food.some(q=>same(p,q)));if(this.magnet>0){const h=this.snake[0];const outside=options.filter(p=>Math.hypot(p.x-h.x,p.z-h.z,(p.l-h.l)*2)>3.4);if(outside.length)options=outside}if(options.length)this.food.push({...options[Math.min(options.length-1,Math.floor(this.random()*options.length))]})}
 collect(p){const i=this.food.findIndex(q=>same(p,q));if(i<0)return;this.food.splice(i,1);this.collected++;this.score+=10;this.energy=Math.min(100,this.energy+34);this.growth++;this.emit('fruit',{position:{...p}});if(this.collected===TARGET&&!this.classic)this.emit('gate');this.spawn()}
 ability(kind){if(this.status!=='playing'||(this.classic&&kind!=='bark')||this.energy<100||!['bark','magnet','freeze'].includes(kind))return false;this.energy=0;
  if(kind==='freeze'){const phase=this.progress;this.freeze=6;this.accumulator=phase*this.stepTime;this.emit('freeze')}else if(kind==='magnet'){this.magnet=5;this.emit('magnet')}else {const h=this.snake[0];const removed=this.ice.filter(p=>Math.hypot(p.x-h.x,p.z-h.z,(p.l-h.l)*2)<=4);this.ice=this.ice.filter(p=>!removed.includes(p));this.emit('bark',{removed})}return true;
 }
 step(){
  if(this.status!=='playing')return;
  if(this.queue.length)this.dir=this.queue.shift();
  let next=this.next(this.snake[0],this.dir);
  let eats=next&&this.food.some(p=>same(next,p));
  let body=eats||this.growth>0?this.snake:this.snake.slice(0,-1);
  if(this.blocked(next,body)){
   const routes=Object.keys(DIRS).map(dir=>({dir,p:this.next(this.snake[0],dir)})).filter(q=>!this.blocked(q.p,this.snake)&&!opposite(this.dir,q.dir));
   if(this.rescue&&routes.length){const route=routes[0];this.rescue=0;this.dir=route.dir;next=route.p;this.queue=[];this.status='rescuing';this.hold=.85;this.emit('rescue',{position:{...next}})}
   else {this.status='lost';this.emit('lost');return}
  }
  this.previous=this.snake.map(p=>({...p}));
  this.snake.unshift({...next});
  this.collect(next);
  if(same(next,this.gift)){const position={...this.gift};this.gift=null;this.score+=30;this.energy=100;this.emit('gift',{position})}
  if(this.growth>0)this.growth--;else this.snake.pop();
  if((this.classic&&this.snake.length+this.ice.length===flatCells.length)||(!this.classic&&same(next,GOAL)&&this.collected>=TARGET)){this.status='won';this.score+=50;this.emit('win')}
 }
 update(dt){
  if(!['playing','intro','rescuing'].includes(this.status))return;
  dt=Math.max(0,Math.min(.1,dt));this.time+=dt;
  if(this.status==='intro'||this.status==='rescuing'){this.hold-=dt;if(this.hold<=0){this.status='playing';this.accumulator=0}return}
  if(this.magnet>0){this.magnet=Math.max(0,this.magnet-dt);const h=this.snake[0];const near=this.food.filter(p=>Math.hypot(p.x-h.x,p.z-h.z,(p.l-h.l)*2)<=2.65);for(const p of near)this.collect(p)}
  const beforeStep=this.stepTime;this.freeze=Math.max(0,this.freeze-dt);if(beforeStep!==this.stepTime)this.accumulator*=this.stepTime/beforeStep;
  this.accumulator+=dt;
  while(this.accumulator>=this.stepTime&&this.status==='playing'){this.accumulator-=this.stepTime;this.step()}
 }
 drain(){return this.events.splice(0)}
}
