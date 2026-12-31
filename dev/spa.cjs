const assert=require('node:assert/strict'),Game=require('../game'),Field=require('../field'),Skills=require('../skills')
const s=Game.start(0,Field.survey(0,210,0))
s.eventSeed=1
function rejects(s,op,i){
 const old=structuredClone(s)
 assert(!Game.act(s,op,i),op+' '+i)
 assert.deepEqual(old,s)
}
for(let i=0;i<6;i++)rejects(s,'spa',i)
s.layout=['sauna','coldBath','goemon','hammock','vineChair','vineShelf','vineBed'].map(type=>({type}))
for(const k of ['bed','chair','shelf'])assert(Game.equipped(s,k))
Object.assign(s,{hp:40,stress:80,wet:44,lumber:100,raw:9})
rejects(s,'spa',3)
s.wood=15;s.raw=0
rejects(s,'spa',3)
s.raw=9
const rain=structuredClone(s)
while(!Skills.raining(rain))rain.turn++
rejects(rain,'spa',3)
rejects(s,'spa',2)
rejects({...s,hydration:7},'spa',0)
const combo=structuredClone(s)
const predicted=Game.estimate(s,'spa',3)
assert.equal(predicted.hp,23)
assert.equal(predicted.stress,Game.settle(80,-48)-80)
assert(Game.act(combo,'spa',3))
assert.equal(combo.raw,3);assert.equal(combo.wood,11);assert.equal(combo.wet,0)
for(const i of [0,1,2]){assert(Game.act(s,'spa',i));rejects(s,'spa',i)}
for(const k of ['wood','raw','hp','hydration','turn','wet','spa'])assert.deepEqual(combo[k],s[k])
assert.deepEqual([0,1,2,3,4,5].map(i=>Game.workMinutes(s,'spa',i)),[40,5,15,60,35,25])
const other={...s,spa:null}
for(const i of [0,2])assert(Game.act(other,'spa',i))
rejects(other,'spa',1)
rejects(s,'spa',4)
s.raw=6
assert(Game.act(s,'spa',4))
assert(Game.act(s,'spa',5))
assert.equal(s.raw,0);assert.equal(s.wood,8)
assert.equal(s.lumber,100,'only raw logs fuel the bath')
rejects(s,'spa',5)
do{s.turn++}while(Skills.raining(s))
assert(Game.act(s,'spa',5))
const stock=Game.start(0,s.site)
stock.eventSeed=1
for(const i of Game.processes.keys())rejects(stock,'process',i)
stock.vine=11;stock.wood=12
const jobs=[0,0,0,1,1,2,2]
for(const i of jobs){
 const original=structuredClone(stock)
 Game.estimate(stock,'process',i)
 assert.deepEqual(stock,original)
 assert(Game.act(stock,'process',i))
}
assert.deepEqual([stock.vine,stock.wood,stock.plantRope,stock.weave,stock.staves],[0,0,3,2,2])
assert.equal(stock.lumber,0,'barrel staves are separate from planks')
const mill=Game.start(0,s.site)
mill.wood=17;mill.eventSeed=1
// Plank batches share one setup. Savings round to whole minutes before
// subtraction. Repetition costs one, then two HP, with a higher injury risk.
for(const [id,amount,base,repeat,risk] of [[3,1,15,0,2],[4,4,55,1,4],[5,12,150,2,7]]){
 const before=structuredClone(mill)
 rejects({...before,wood:amount-1},'process',id)
 assert.equal(Game.processes[id].key,'lumber')
 const minutes=base-Math.round(base*repeat/10)
 const estimate=Game.estimate(mill,'process',id)
 assert.equal(estimate.minutes,minutes)
 assert.equal(estimate.hp,0-repeat)
 assert.equal(estimate.injuryRisk,risk)
 assert.deepEqual(mill,before)
 assert(Game.act(mill,'process',id))
 assert.equal(mill.clockMinutes-(before.clockMinutes||0),minutes)
 assert.equal(mill.hp,before.hp-repeat)
 assert.equal(mill.wood,before.wood-amount)
 assert.equal(mill.lumber,before.lumber+amount)
 assert.equal(mill.staves,0)
}
assert.deepEqual([mill.wood,mill.lumber,mill.clockMinutes],[0,17,15+49+120])
rejects(mill,'process',2)
console.log('Hot and cold baths, rest, hammock, staged materials, weather and estimates passed.')
