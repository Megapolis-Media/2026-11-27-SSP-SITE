import assert from 'node:assert/strict';
import {Game,cell,neighbor,same,GOAL,TARGET,DIRS,cells,key} from '../public/game/engine.mjs';
const running=()=>{const g=new Game(()=>.42);g.start();for(let i=0;i<12;i++)g.update(.1);assert.equal(g.status,'playing');return g};
// Every raised path is reachable and reversibly connected, including both ramps.
const seen=new Set([key(cell(0,0))]),todo=[cell(0,0)];while(todo.length){const p=todo.shift();for(const d of Object.keys(DIRS)){const q=neighbor(p,d);if(q&&!seen.has(key(q))){seen.add(key(q));todo.push(q)}}}assert.equal(seen.size,cells.length);assert(seen.has(key(GOAL)));
assert.equal(neighbor(cell(0,3),'right').l,1);assert.equal(neighbor(cell(1,3,1),'right').l,2);assert.equal(neighbor(cell(11,3,1),'down').l,0);assert(!neighbor(cell(6,3,2),'up'));
let g=running();assert(!g.turn('left'));assert(g.turn('up'));assert(!g.turn('down'));assert(g.turn('left'));assert(!g.turn('down'),'Only two buffered turns');g.step();assert.equal(g.dir,'up');g.step();assert.equal(g.dir,'left');
g=running();g.food=[cell(3,7)];g.step();assert.equal(g.collected,1);assert.equal(g.score,10);assert.equal(g.snake.length,4);assert(!g.food.some(p=>g.snake.some(q=>same(p,q))));
g=running();g.ice=[cell(3,7),cell(11,0)];assert(g.ability('bark'));assert.equal(g.ice.length,1);assert.equal(g.energy,0);assert(!g.ability('magnet'));assert(g.events.some(e=>e.type==='bark'&&e.removed.length===1));
g=running();g.food=[cell(4,7),cell(11,0)];assert(g.ability('magnet'));g.update(.1);assert.equal(g.collected,1);assert(g.magnet>4.8);g.pause();const frozen=JSON.stringify([g.snake,g.magnet,g.time]);g.update(.1);assert.equal(JSON.stringify([g.snake,g.magnet,g.time]),frozen);g.resume();assert.equal(g.status,'playing');
g=running();g.ice=[cell(3,7)];g.step();assert.equal(g.status,'rescuing');assert.equal(g.rescue,0);assert(!same(g.snake[0],cell(3,7)));for(let i=0;i<9;i++)g.update(.1);assert.equal(g.status,'playing');g.ice.push(neighbor(g.snake[0],g.dir));g.step();assert.equal(g.status,'lost');
g=running();g.snake=[cell(6,2),cell(6,3,2),cell(5,3,2)];g.dir='down';g.ice=[];g.step();assert.equal(g.status,'playing','Can pass under own tail');assert(same(g.snake[0],cell(6,3)));
g=running();g.snake=[cell(9,3,2),cell(8,3,2),cell(7,3,2)];g.dir='right';g.collected=TARGET;g.step();assert.equal(g.status,'won');assert.equal(g.score,50);assert(g.events.some(e=>e.type==='win'));g.reset();assert.equal(g.status,'ready');assert.equal(g.rescue,1);assert.equal(g.energy,100);
// A deterministic route collects five real spawns and reaches Enter without mutating score.
g=running();g.ice=[];let safety=0;while(g.collected<TARGET&&safety++<500){const head=g.snake[0],queue=[[head,[]]],visited=new Set([key(head)]);let path;while(queue.length){const [p,route]=queue.shift();if(g.food.some(f=>same(f,p))){path=route;break}for(const d of Object.keys(DIRS)){const q=neighbor(p,d);if(q&&!visited.has(key(q))&&!g.snake.slice(1).some(s=>same(s,q))){visited.add(key(q));queue.push([q,[...route,d]])}}}if(!path?.length)break;const d=path[0];if(d!==g.dir)g.turn(d);g.step();if(g.status==='rescuing'){for(let i=0;i<9;i++)g.update(.1)}if(g.status==='lost')break;}
assert(g.collected>=TARGET,'Five fruits must be reachable in real movement');
for(let attempt=0;attempt<150&&g.status!=='won';attempt++){
 const queue=[[g.snake[0],[]]],seen=new Set([key(g.snake[0])]);let path;
 while(queue.length){const[p,route]=queue.shift();if(same(p,GOAL)){path=route;break}for(const d of Object.keys(DIRS)){const q=neighbor(p,d);if(q&&!seen.has(key(q))&&!g.blocked(q)){seen.add(key(q));queue.push([q,[...route,d]])}}}
 assert(path?.length,'Enter remains reachable');if(path[0]!==g.dir)assert(g.turn(path[0]));g.step();
}
assert.equal(g.status,'won','End-to-end round must reach the elevated Enter');

console.log('PASS connected 3D topology, ramps/tunnel, turn buffering, growth, bark, magnet timer/pause, one rescue, vertical self-crossing, Enter win, restart and five-fruit route');
