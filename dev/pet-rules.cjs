'use strict'
const assert=require('node:assert/strict'),Rules=require('../pets.js')
const Game=require('../game.js'),Field=require('../field.js')
const kinds=new Set()
for(let map=0;map<4;map++){
 const state=Game.start(map,Field.survey(map,210,0))
 assert(!Rules.meet(state,'camper',1))
 assert(!Rules.meet(state,'trip',2))
 for(const type of Rules.types){
  kinds.add(Rules.label(state,type))
  assert(!Rules.select(state,type))
  assert(!Rules.attempt(state,type))
  assert(Rules.meet(state,type,3))
  assert(Rules.attempt(state,type))
  const reloaded=JSON.parse(JSON.stringify(state))
  assert(!Rules.meet(reloaded,type,3))
  assert(!Rules.attempt(reloaded,type))
  assert(!Rules.select(reloaded,type))
  assert(Rules.meet(state,type,4))
  assert(Rules.attempt(state,type))
  state.petBook[type].friend=true
  assert(Rules.select(state,type))
  assert(!Rules.meet(state,type,5))
  state.stress=7
  assert(Rules.play(state))
  assert.equal(state.stress,6)
  assert(!Rules.play(state))
  state.turn++
  assert(Rules.play(state))
  assert.equal(state.stress,5)
  for(let i=0;i<9;i++){state.turn++;Rules.play(state)}
  assert.equal(state.petBook[type].bond,5)
 }
}
assert.equal(kinds.size,8)
let last=Infinity
for(let n=0;n<3;n++){
 const r=Rules.round(n)
 const window=r.leg*r.width
 assert(window<last&&window>85)
 last=window
 assert(!Rules.hit(r,Rules.cursor(r,0)))
 for(const reverse of [true,false]){
  r.reverse=reverse
  const center=r.leg*(reverse?1-r.center:r.center)
  for(const t of [center,2*r.leg-center,2*r.leg+center]){
   assert(Rules.hit(r,Rules.cursor(r,t)))
   assert(!Rules.hit(r,Rules.cursor(r,t+.55*window)))
   assert(!Rules.hit(r,Rules.cursor(r,t-.55*window)))
  }
 }
}
console.log('Eight species, persistent single chances, per-period play and three shrinking timing windows OK')
