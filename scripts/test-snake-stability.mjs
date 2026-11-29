import assert from 'node:assert/strict';
import {Game,cells,key,DIRS} from '../public/game/engine.mjs';
const board=new Set(cells.map(key)),directions=Object.keys(DIRS);
let updates=0,rounds=0;
for(let seed=1;seed<=100;seed++){
 let value=seed;const random=()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/2**32};
 const game=new Game(random);game.start();
 for(let frame=0;frame<1500;frame++){
  if(random()<.15)game.turn(directions[Math.floor(random()*4)]);
  if(random()<.02)game.ability(['bark','magnet','freeze'][Math.floor(random()*3)]);
  if(frame%43===0){game.pause();const before=JSON.stringify(game);game.update(.1);assert.equal(JSON.stringify(game),before,'Pause freezes all engine state');game.resume()}
  game.update(random()<.02?10:random()*.1);updates++;
  for(const p of game.snake)assert(board.has(key(p)),'Snake remains on a valid 3D cell');
  assert.equal(new Set(game.snake.map(key)).size,game.snake.length,'No self overlap after collision handling');
  assert(game.energy>=0&&game.energy<=100);assert(Number.isFinite(game.score)&&Number.isFinite(game.progress));
  assert.equal(new Set(game.food.map(key)).size,game.food.length,'No duplicate fruit');
  game.drain();
  if(['lost','won'].includes(game.status)){rounds++;game.reset();game.start()}
 }
}
console.log(`PASS: ${updates} seeded engine updates / ${rounds} rounds — collisions, 3D cell bounds, repeat starts, pause invariance, lag spikes and bonus combinations`);
