import assert from 'node:assert/strict';
import {Game,CLASSIC_RULES,CLASSIC_MIN,CLASSIC_START,CLASSIC_DELTA,flatCells,cell,key,W,H} from '../public/game/engine.mjs';
import {seeded,storedSeed,rulesForSeed,replay,STEP,MAX_TICKS} from '../public/game/replay.mjs';
const classic=new Game(seeded(12),CLASSIC_RULES);
assert.equal(flatCells.length,W*H);
assert.equal(classic.ice.length,3);
assert.equal(classic.food.length,1);
assert.equal(classic.gift,null);
for(let x=0;x<W-1;x++)assert.deepEqual(classic.next(cell(x,3),'right'),cell(x+1,3));
for(let x=1;x<W;x++)assert.deepEqual(classic.next(cell(x,H-1),'left'),cell(x-1,H-1));
assert.equal(classic.next(cell(W-1,3),'right'),null);
assert.equal(classic.stepTime,CLASSIC_START);
classic.start();
while(classic.status==='intro')classic.update(STEP);
assert.equal(classic.ability('magnet'),false);
for(let i=1;i<=12;i++){
  const p=classic.food[0];
  classic.collect(p);
  assert.equal(classic.score,i*10);
  assert.equal(classic.stepTime,Math.max(CLASSIC_MIN,CLASSIC_START-CLASSIC_DELTA*i));
  assert.equal(classic.food.length,1);
  assert.equal(classic.food[0].l,0);
  assert.ok(!classic.ice.some(q=>key(q)===key(classic.food[0])));
}
assert.equal(classic.drain().some(e=>e.type==='gate'),false);
for(const rules of [1,CLASSIC_RULES])for(const raw of [0,12,2**32-1]){
 const seed=storedSeed(raw,rules);assert.equal(rulesForSeed(seed),rules);assert.equal(seed>>>0,raw);
 const game=new Game(seeded(seed),rules);game.start();let ticks=0;
 while(!['won','lost'].includes(game.status)&&ticks<MAX_TICKS){game.update(STEP);ticks++}
 assert.equal(game.status,'lost');
 assert.deepEqual(replay(seed,ticks,[]),{score:game.score,status:'lost'});
 if(rules===CLASSIC_RULES)assert.ok(game.score>=10,'a straight start picks up the first mandarin');
}
console.log('PASS arcade: flat edge routes, three obstacles, per-fruit speed cap and compatible replay rules');
