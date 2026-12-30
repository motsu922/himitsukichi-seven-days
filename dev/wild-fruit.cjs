'use strict'
const assert=require('node:assert/strict')
const Game=require('../game.js'),Field=require('../field.js'),Fruit=require('../wild-fruit.js')
assert.equal(Fruit.catalog.length,20)
assert.equal(new Set(Fruit.catalog.map(t=>t.id)).size,20)
assert.equal(new Set(Fruit.catalog.map(t=>t.name)).size,20)
Field.configure(1987)
for(let map=0;map<4;map++){
 const site=Field.survey(map,210,0)
 const kinds=Fruit.catalog.filter(t=>t.map===map)
 assert.equal(kinds.length,5)
 for(const item of kinds){
  const state=Game.start(map,site)
  state.eventSeed=25
  const n=Game.sources(state)[0][0]
  assert(Game.act(state,'get',0,true,'hearth',item.index))
  assert.equal(state.food[0],n)
  assert.equal(state.lastFruit,item.index)
  assert.equal(state.wildFruit[item.index],n)
  assert(state.log[0].includes(item.name))
  state.food[1]=4
  assert(Game.act(state,'cook',0))
  assert.equal(state.food[0],n-1)
  assert.equal(state.wildFruit[item.index],n)
  assert(Game.pickAlong(state,0,'test-fruit',state,item.index))
  assert(!Game.pickAlong(state,0,'test-fruit',state,item.index))
  assert.equal(state.wildFruit[item.index],state.food[0]+1)
 }
 const s=Game.start(map,site)
 const pick=Fruit.pick(s)
 assert.equal(pick.map,map)
 assert(Game.act(s,'get',0,true))
 assert.equal(s.lastFruit,pick.index)
}
console.log('20 distinct fruits, shared cooking ingredient, field name, detour and saved totals passed')
