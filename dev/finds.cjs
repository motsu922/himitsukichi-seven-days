const assert=require('node:assert/strict')
const Salvage=require('../salvage.js'),F=require('../field.js'),Game=require('../game.js')
const state=Game.start(0,F.survey(0,210,0))
const types=Object.keys(Salvage.catalog)
assert.equal(types.length,80)
assert.equal(types.filter(k=>k.startsWith('RF')).length,40)
assert.equal(types[49],'RFparasol')
assert.equal(Salvage.odds(state),20)
assert.equal(Salvage.odds({...state,layout:[{type:'tv'}]}),200)
assert.equal(Salvage.odds({...state,salvage:{RFsofa:1}}),200)
for(const [collection,odds] of [[{},20],[{radio:1},200]]){
 state.collection=collection
 assert.equal(Salvage.odds(state),odds)
 const seen=new Set()
 let finds=0
 const tries=200000
 for(state.turn=0;state.turn<tries;state.turn++){
  const found=Salvage.pick(state,'get')
  assert.equal(Salvage.pick(state,'rest'),null)
  if(!found)continue
  assert.equal(found,Salvage.pick(state,'wood'))
  assert(!collection[found])
  seen.add(found);finds++
 }
 assert(Math.abs(finds-tries/odds)<5*Math.sqrt(tries/odds))
 assert.equal(seen.size,80-Object.keys(collection).length)
 console.log({odds,finds,tries,unique:seen.size})
}
