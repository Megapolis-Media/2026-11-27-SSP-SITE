import {cells,GOAL,DIRS} from './engine.mjs';
import {scoreDots} from './score-dots.mjs';
import {worldPoint,projectWorld,fitField,DOG_HOME} from './view-layout.mjs';
export function createLite(canvas,game,reduced){
 const ctx=canvas.getContext('2d'),dog=new Image();dog.src='/assets/softik-gift.png';let w=800,h=470,scale=45,lastEvent=null;
 const art={};for(const name of ['snake-head','mandarin','ice','gift-prop']){const image=new Image();image.src='/media/seedance/'+name+'.png';art[name]=image}
 const loaded=name=>art[name].complete&&art[name].naturalWidth>0;
 function illustrated(name,p,size,lift=0){if(!loaded(name))return false;const q=project(p.x,p.z,p.l),side=size*scale;ctx.drawImage(art[name],q.x-side/2,q.y-side*.75-lift*scale,side,side);return true}
 let fit=fitField(w,h);
 const project=(x,z,l=0)=>{const p=projectWorld(worldPoint({x,z,l}));return {x:fit.originX+p.x*scale,y:fit.originY+p.y*scale}};
 function poly(points,color){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=color;ctx.fill()}
 function box(x,z,l,color,depth=.25,size=.94,sizeZ=size){const a=project(x-size/2,z-sizeZ/2,l),b=project(x+size/2,z-sizeZ/2,l),c=project(x+size/2,z+sizeZ/2,l),d=project(x-size/2,z+sizeZ/2,l),drop=depth*scale;poly([d,c,{x:c.x,y:c.y+drop},{x:d.x,y:d.y+drop}],'#07295b');poly([b,c,{x:c.x,y:c.y+drop},{x:b.x,y:b.y+drop}],'#0a3b7c');poly([a,b,c,d],color);ctx.strokeStyle='#77beff38';ctx.lineWidth=1;ctx.stroke()}
 function ball(p,r,color){const q=project(p.x,p.z,p.l);q.y-=r*scale;const radius=r*scale,g=ctx.createRadialGradient(q.x-radius*.3,q.y-radius*.5,0,q.x,q.y,radius);g.addColorStop(0,'#f4ffd5');g.addColorStop(.2,color);g.addColorStop(1,color==='#c3f92c'?'#478e16':'#d65b07');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(q.x,q.y,radius,radius*.9,0,0,Math.PI*2);ctx.fill();return q}
 function fruit(p){if(illustrated('mandarin',p,.88))return;const q=ball(p,.22,'#ffb21e');ctx.fillStyle='#8ecd30';ctx.beginPath();ctx.ellipse(q.x+4,q.y-.21*scale,6,3,-.5,0,Math.PI*2);ctx.fill()}
 return {setReduced(value){reduced=value},dispose(){},resize(width,height){w=width;h=height;const d=Math.min(devicePixelRatio,1.5);canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);fit=fitField(w,h);scale=fit.scale},event(e){lastEvent={...e,real:performance.now()/1000}},draw(dt,now){
 ctx.clearRect(0,0,w,h);box(5.5,4.5,-.3,'#0b244e',.35,12.7,10.7);
 for(const p of cells.filter(p=>p.l===0).sort((a,b)=>a.z-b.z||a.x-b.x))box(p.x,p.z,0,(p.x+p.z)%2?'#1957aa':'#205fc0',.16,.91);
 const a=game.status==='playing'?game.progress:1;
 const body=game.snake.map((p,i)=>{const old=game.previous[i]||p;return {x:old.x+(p.x-old.x)*a,z:old.z+(p.z-old.z)*a,l:old.l+(p.l-old.l)*a}});
 function snake(level){ctx.lineCap='round';ctx.lineJoin='round';for(let i=body.length-1;i>0;i--){if((body[i].l>.5)!==level)continue;const p=project(body[i].x,body[i].z,body[i].l),q=project(body[i-1].x,body[i-1].z,body[i-1].l);ctx.strokeStyle='#91c71a';ctx.lineWidth=scale*.29;ctx.beginPath();ctx.moveTo(p.x,p.y-scale*.19);ctx.lineTo(q.x,q.y-scale*.19);ctx.stroke();ball(body[i],.21,'#c3f92c')}}
 snake(false);
 const under=game.snake[0].l===0&&Math.abs(game.snake[0].z-3)<1;ctx.globalAlpha=under?.3:1;
 for(const x of [2,9]){const t=project(x,3,2),b=project(x,3,0);ctx.strokeStyle='#184787';ctx.lineWidth=scale*.25;ctx.beginPath();ctx.moveTo(t.x,t.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
 const ramp=(a,b)=>poly([project(a.x,a.z-.44,a.l),project(b.x,b.z-.44,b.l),project(b.x,b.z+.44,b.l),project(a.x,a.z+.44,a.l)],'#4484ce');ramp({x:0,z:3,l:0},{x:2,z:3,l:2});ramp({x:10,z:3,l:2},{x:11,z:3,l:1});
 poly([project(10.56,3,1),project(11.44,3,1),project(11.44,4,0),project(10.56,4,0)],'#4484ce');
 for(let x=2;x<=10;x++)box(x,3,2,x===10?'#c7f528':'#3676d0',.2,.91);ctx.globalAlpha=1;
 const end=project(10,3,2);ctx.fillStyle='#17360c';ctx.font=`bold ${Math.max(9,scale*.18)}px Arial`;ctx.textAlign='center';ctx.fillText('ENTER',end.x,end.y+2);
 snake(true);
 if(game.gift&&!illustrated('gift-prop',game.gift,1.05))box(game.gift.x,game.gift.z,game.gift.l+.5,'#e6b33f',.4,.6);
 for(const p of game.ice)if(!illustrated('ice',p,.98))box(p.x,p.z,p.l+.7,'#9edfffbb',.6,.6);
 for(const p of game.food){if(game.status==='intro'&&p===game.food[0]){const t=1-game.hold/1.1;fruit({x:-1.2+(p.x+1.2)*t,z:p.z,l:Math.sin(t*Math.PI)})}else fruit(p)}
 let head;if(illustrated('snake-head',body[0],1.13)){head=project(body[0].x,body[0].z,body[0].l);head.y-=.3*scale}else{head=ball(body[0],.3,'#c3f92c');const [dx,dz]=DIRS[game.dir];for(const s of [-1,1]){ctx.fillStyle='#06162d';ctx.beginPath();ctx.ellipse(head.x+s*scale*.12+dx*scale*.06,head.y-scale*.08+dz*scale*.02,scale*.038,scale*.05,0,0,Math.PI*2);ctx.fill()}}
 const eventAge=lastEvent?now-lastEvent.real:99,help=eventAge<1.2&&['rescue','bark','magnet'].includes(lastEvent?.type);
 const dogPoint=projectWorld(DOG_HOME),dp=help?project(body[0].x-1.3,body[0].z+.6,body[0].l):{x:fit.originX+dogPoint.x*scale,y:fit.originY+dogPoint.y*scale};const ds=scale*1.6;
 if(dog.complete&&dog.naturalWidth){ctx.save();ctx.translate(dp.x,dp.y);if(!reduced)ctx.rotate(Math.sin(now*2)*.035);ctx.drawImage(dog,-ds/2,-ds*.85,ds,ds*.75);ctx.restore()}
 if(game.magnet>0||eventAge<1.1&&['bark','rescue','win'].includes(lastEvent?.type)){const p=game.status==='won'?end:head;ctx.strokeStyle=game.magnet>0?'#6be5ff':'#dbff88';ctx.globalAlpha=game.magnet>0?.7:Math.max(0,1-eventAge/1.1);ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,scale*(game.magnet>0?2:1+eventAge*4),scale*(game.magnet>0?1:.5+eventAge*2),0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1}
 if(game.status==='won'){const t=Math.min(1,eventAge/1.2);ctx.fillStyle='#ffb324';for(const p of scoreDots(game.score)){ctx.beginPath();ctx.arc(w*.53+p.x*scale*.25,h*.3-p.y*scale*.25,Math.max(2.5,scale*.085)*t,0,Math.PI*2);ctx.fill()}}
 }};
}
