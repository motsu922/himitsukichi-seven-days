'use strict'
// Cave gems, river gold and shelf displays (provisional numbers).
const assert=require('node:assert/strict')
const Field=require('../field'),Game=require('../game'),Comfort=require('../comfort'),Layout=require('../layout')
Field.configure(0)
const s=Game.start(0,Field.survey(0,210,0))
s.turn=1
assert.equal(Game.act(structuredClone(s),'mine',0),false,'Digging needs a pickaxe')
assert.equal(Game.act(structuredClone(s),'pan',0),false,'Panning needs a pan')
s.bag.push(15,16)
assert(Game.caveSpot(s).distance>0)
const night=structuredClone(s);night.turn=3
assert.equal(Game.act(night,'mine',0),false,'No digging at night')
const found={},stones=[]
for(let k=0;k<2000;k++){
 const t=structuredClone(s);t.clockMinutes=k*11;t.eventSeed=k*17
 const before=t.stones.length
 assert.notEqual(Game.act(t,'mine',0),false)
 stones.push(t.stones.length-before)
 for(const [a,b] of Object.entries(t.gems||{}))found[a]=(found[a]||0)+b
}
assert(stones.every(n=>n===1),'Every dig also gives a stone')
assert(found.crystal>200&&found.crystal<400,'Crystal about 15%: '+found.crystal)
assert(found.amethyst>40&&found.amethyst<130,'Amethyst about 4%: '+found.amethyst)
assert(found.ruby>5&&found.ruby<45,'Ruby about 1%: '+found.ruby)
let grains=0
for(let k=0;k<2000;k++){
 const t=structuredClone(s);t.clockMinutes=k*7;t.eventSeed=k*29
 assert.notEqual(Game.act(t,'pan',0),false);grains+=t.gems?.gold||0
}
assert(grains>140&&grains<260,'Gold about 10%: '+grains)
const ten=structuredClone(s);ten.gems={gold:9}
for(let k=0;ten.gems.gold===9&&k<200;k++){ten.turn=1;ten.clockMinutes=k*13;ten.eventSeed=k;Game.act(ten,"pan",0)}
assert.deepEqual([ten.gems.gold,ten.gems.goldFigure],[0,1],'Ten grains become a gold figure')
// Displays have no upper limit and need shelves.
const home=structuredClone(s);home.layout=Layout.initial(home)
home.gems={ruby:3,crystal:2,gold:4}
const bare=Comfort.inspect(home).factors.find(f=>f.label==='飾り')
assert.equal(bare.points,0,'Nothing is shown without a shelf')
for(let n=0;n<2;n++)home.layout.push(Layout.free(home.layout,'jarShelf',0,{},home.site))
const shown=Comfort.inspect(home).factors.find(f=>f.label==='飾り')
assert.equal(shown.points,3*40+30+2*5+12,'Three rubies make a set, the jar holds the dust')
assert(Comfort.inspect(home).score>0)
console.log('gems ok',JSON.stringify({found,grains}))
