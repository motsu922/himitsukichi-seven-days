'use strict'
const assert=require('node:assert/strict')
const Field=require('../field'),Game=require('../game'),Skills=require('../skills')
const Clock=require('../camp-clock')
const camp=()=>{
 const s=Game.start(0,Field.closestSpots(0,Field.survey(0,212,114)))
 Object.assign(s,{eventSeed:82,hp:73,stress:40,hygiene:58,wood:40,water:5,raw:2,worms:4,stone:2,stones:[1,2],serial:3})
 s.food.fill(3);s.bag.push(9)
 return s
}
let checked=0
function verify(s,op,i,local=false){
 const before=structuredClone(s)
 const expected=Game.estimate(s,op,i,local)
 assert.deepEqual(s,before,'Preview changed '+op)
 assert.deepEqual(Game.estimate(s,op,i,local),expected)
 assert(Game.act(before,op,i,local),op+' '+i)
 assert.equal(Clock.minutes(before)-Clock.minutes(s),expected.minutes,op+' elapsed')
 assert.equal(expected.minutes,expected.work+expected.travel,op+' duration')
 assert.deepEqual([expected.hp,expected.stress,expected.slots],[before.hp-s.hp,before.stress-s.stress,before.turn-s.turn],op)
 assert.equal(expected.hygiene,Game.hygiene(before)-Game.hygiene(s),op)
 assert.equal(expected.injuryRisk,Game.injuryRisk(s,op,i),op)
 assert.equal(expected.time,Game.timeLabel(s,op,i,local))
 assert.match(expected.time,/^約?([0-9]+時間)?([0-9]+分)?$/)
 checked++
}
Field.configure(8154)
for(const op of ['wood','mixed','stone','drift','bamboo','worms','rest','build','cook','pack','fetch','wash','rinse','heat'])verify(camp(),op,0)
const lit=camp()
const table=camp()
assert(Game.act(table,'cook',0))
verify(table,'eat',0)
assert(Game.act(table,'heat')&&Game.act(table,'savor',1))
verify(table,'eat',1)
verify(table,'eat',-1)
verify(camp(),'bathe',0)
verify(camp(),'bathe',1)
assert(Game.act(lit,'heat'))
verify(lit,'boil',0)
verify({...lit,scraps:1},'tidy',0)
for(const [op,i] of [['gear',7],['fetch',1],['wood',1],['stone',1],['bamboo',1]])verify(camp(),op,i)
for(const i of [0,1,2,3])verify(camp(),'get',i)
Game.shortJobs.forEach((_,i)=>verify(camp(),'quick',i))
for(const i of Game.inSeason(camp()))verify(camp(),'forage',i)
verify(camp(),'forage',27,true)
verify(camp(),'relocate',559,true)
for(const weather of [4,5,6,14]){
 for(const op of ['rest','study']){
  const s=camp();s.turn=weather
  if(op==='study'&&!Skills.raining(s))continue
  verify(s,op,6)
 }
}
for(const turn of [3,7,15])verify({...camp(),turn},'sleep',0)
verify({...camp(),full:14,portable:[0]},'wood',0)
verify({...camp(),skills:{6:900},meals:[0,1]},'cook',0)
const close=camp()
close.site.water[0]=63
verify(close,'fetch',0)
const fetch=Game.timing(close,'fetch',0)
assert.equal(fetch.work,10)
assert.equal(fetch.travel,Math.ceil(fetch.meters/75))
assert(fetch.travel>0)
assert.equal(Game.timeLabel(close,'fetch',0),'約'+(10+fetch.travel)+'分')
assert.equal(Game.timeLabel(close,'build',0),'約2時間30分')
assert.equal(Game.timeLabel({...close,turn:3},'sleep',0),'約8時間')
assert.equal(Game.timeLabel({...close,turn:3,clockMinutes:180},'sleep',0),'約5時間')
const t=camp()
t.guide={open:true,night:true,chair:true,table:true,bait:true,rod:true}
for(let eventSeed=0;eventSeed<150;eventSeed++){
 const copy=structuredClone(t)
 copy.eventSeed=eventSeed
 assert(Game.act(copy,'get',2))
 assert(copy.tutorialCatch&&copy.lastAttempt.success&&copy.lastAttempt.chance===100)
 assert.equal(copy.worms,3)
 assert(Skills.chance(copy,2)<100)
}
console.log(checked+' isolated projections agree with actual HP, stress and time. Guaranteed tutorial catch for 150 rolls.')
