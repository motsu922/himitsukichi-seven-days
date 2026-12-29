const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const Salvage=require('../salvage.js')
const saved=new Map()
const localStorage={
 getItem:key=>saved.get(key)??null,
 setItem:(key,value)=>saved.set(key,value),
 removeItem:key=>saved.delete(key)
}
const source=['farm','souvenirs'].map(file=>fs.readFileSync(path.join(__dirname,'..',file+'.js'),'utf8')).join('\n')
const gifts=vm.runInNewContext(source+';Souvenirs',{localStorage,Salvage})
const camp=()=>({log:[],collection:{},seeds:{},salvage:{}})
const host={layout:[19,19,26,0].map((crop,i)=>({type:'farm',crop,growth:i===2?3:0}))}
const before=JSON.stringify(host)
const roll=(...draws)=>()=>{assert(draws.length);return draws.shift()}
const visitor=camp()
for(let i=0;i<20;i++){
 // Repeating a crop in two plots must not overweight that seed.
 gifts.collect(host,visitor,roll(i%2?.5:.499,.1))
}
assert.deepEqual(visitor.seeds,{19:10,26:10})
assert.deepEqual(visitor.salvage,{})
assert.deepEqual(visitor.collection,{})
assert.equal(JSON.stringify(host),before)
const wild={layout:[0,1,2,10].map(crop=>({type:'farm',crop}))}
for(let i=0;i<2;i++)assert.match(gifts.collect(wild,visitor,roll(.099999,0)),/帰り道/)
assert.deepEqual(visitor.seeds,{19:10,26:10})
assert.equal(Object.keys(visitor.collection).length,2)
assert.deepEqual(visitor.salvage,visitor.collection)
for(const [index,kind] of Salvage.types.entries()){
 const guest=camp()
 gifts.collect({},guest,roll(0,(index+.5)/Salvage.types.length))
 assert.deepEqual(guest.collection,{[kind]:1})
 assert.deepEqual(guest.salvage,Salvage.sprays[kind]?{}:{[kind]:1})
}
// Landing on a link before a first camp (or after a loss) queues rewards.
const ended={...camp(),end:'lost'}
gifts.collect(host,null,roll(.99,.05,.99999))
gifts.collect(host,ended,roll(.1,.04,0))
assert.deepEqual(ended,{...camp(),end:'lost'})
const started=camp()
assert(gifts.deliver(started))
gifts.clear()
assert(!gifts.deliver(started))
assert.deepEqual(started.seeds,{19:1,26:1})
assert.deepEqual(started.collection,{sprayWhite:1,tv:1})
assert.deepEqual(started.salvage,{tv:1})
assert.equal(saved.size,0)
console.log('Souvenir vegetables, 10% per return, all 82 finds, sprays and pending delivery OK')
