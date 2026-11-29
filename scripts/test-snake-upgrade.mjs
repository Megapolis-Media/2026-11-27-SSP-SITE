import assert from 'node:assert/strict';
import {Game} from '../public/game/engine.mjs';
const g=new Game(()=>.5);g.status='playing';const speed=g.stepTime;
g.accumulator=speed*.5;const phase=g.progress;assert(g.ability('freeze'));assert.equal(g.progress,phase,'Slowdown preserves animation phase');assert.equal(g.energy,0);assert.equal(g.freeze,6);assert(g.stepTime>speed*1.5);
g.pause();g.update(.1);assert.equal(g.freeze,6,'Pause freezes the bonus timer');g.resume();g.update(.1);assert(g.freeze<6);
assert(!g.ability('freeze'),'Cannot reuse bonus without energy');g.reset();assert.equal(g.freeze,0);assert.equal(g.stepTime,speed);
g.status='playing';g.ability('freeze');g.freeze=.01;g.update(.02);assert.equal(g.freeze,0);assert.equal(g.stepTime,speed);
console.log('PASS snowball slowdown, pause, energy cost, expiry and restart');
