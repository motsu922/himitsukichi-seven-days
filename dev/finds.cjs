const assert=require('node:assert/strict')
const Salvage=require('../salvage.js'),F=require('../field.js'),Game=require('../game.js')
const state=Game.start(0,F.survey(0,210,0))
const types=Salvage.types,placeable=Object.keys(Salvage.catalog)
assert.equal(placeable.length,80)
assert.deepEqual(types,[...placeable,'sprayBlack','sprayWhite'])
assert.deepEqual(types,Object.keys(Salvage.names))
assert.deepEqual(require('../layout.js').recovered,placeable)
assert.equal(types.filter(k=>k.startsWith('RF')).length,40)
assert.equal(types[49],'RFparasol')
assert.equal(Salvage.odds(state),20)
// One selectable item in the first game. Restarts (including old saves)
// cannot add another. The first field find keeps its usual 1 in 20 odds.
for(const key of types){
 const first=structuredClone(state)
 Salvage.pack(first,null,key)
 Salvage.pack(first,null,'radio')
 assert.deepEqual(first.collection,{[key]:1})
 assert.deepEqual(first.salvage,Salvage.sprays[key]?{}:{[key]:1})
 assert.equal(Salvage.odds(first),20)
 const next={...structuredClone(state),salvage:Game.heirlooms(first,true),collection:{...first.collection}}
 Salvage.pack(next,first,'camera')
 assert.deepEqual(next.salvage,first.salvage)
 assert.deepEqual(next.collection,first.collection)
 assert.equal(next.packedFind,key)
 assert.equal(Salvage.odds(next),20)
 Salvage.receive(next,key)
 assert.equal(Salvage.odds(next),200)
}
for(const [prior,k] of [[state,'radio'],[null,'__proto__'],[null,['tv','radio']]]){
 const next=structuredClone(state)
 Salvage.pack(next,prior,k)
 assert.deepEqual(next.collection,{})
 assert.deepEqual(next.salvage,{})
}
assert.equal(Salvage.odds({...state,layout:[{type:'tv'}]}),200)
assert.equal(Salvage.odds({...state,salvage:{RFsofa:1}}),200)
for(const [collection,odds] of [[{},20],[{radio:1},200],[{sprayWhite:1},200]]){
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
 assert.equal(seen.size,types.length-Object.keys(collection).length)
 console.log({odds,finds,tries,unique:seen.size})
}
// Both paints can be a camp's first find. They unlock a colour without
// taking up a slot among the furniture that can be placed and recovered.
for(const [key,colour] of Object.entries(Salvage.sprays)){
 assert.equal(Salvage.names[key],'スプレー'+colour)
 let discovered
 for(let z=0;z<470&&!discovered;z++)for(let x=130;x<460;x++){
  if(Salvage.pick({map:0,site:{x,z},turn:0},'get')!==key)continue
  const site=F.survey(0,x,z)
  if(site.err)continue
  const game=Game.start(0,site)
  if(Game.act(game,'get',0)!==true)continue
  discovered=game
  break
 }
 assert.equal(discovered?.lastFind,key)
 assert.equal(discovered.collection[key],1)
 assert(!Object.hasOwn(discovered.salvage,key))
 assert.equal(Salvage.odds(discovered),200)
}
state.collection=Object.fromEntries(types.map(k=>[k,1]))
for(state.turn=0;state.turn<20000;state.turn++){
 const found=Salvage.pick(state,'get')
 if(found)assert(placeable.includes(found))
}
