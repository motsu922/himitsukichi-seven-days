'use strict'
const assert=require('node:assert/strict')
const Game=require('../game.js'),Field=require('../field.js')
const Clock=require('../camp-clock.js')
const jobs=[['wood',0],['stone',0],['mixed',0],['bamboo',0],['get',0],['get',1],['worms',0]]
assert.deepEqual(Game.shortJobs,jobs)
Field.configure(0)
function camp(turn=0,map=0){
 const site=Field.survey(map,470,430)
 assert(!site.err)
 const s=Game.start(map,site)
 return Object.assign(s,{eventSeed:1,turn,stress:60,skills:{5:190}})
}
function blocked(s,id,reason){
 const before=structuredClone(s)
 assert.equal(Game.quickReason(s,id),reason)
 assert.equal(Game.act(s,'quick',id),false)
 assert.deepEqual(s,before,'Rejected jobs must not spend the day or grant XP')
}

// A short job takes 60% of the normal work and haul. Food is limited to
// one main ingredient. Depletion, tool bonuses and roads still apply.
for(const [id,[op,i]] of jobs.entries()){
 const s=camp()
 Object.assign(s,{ate:true,washed:true,fetched:true,heat:true,embers:1})
 s.bag.push(3)
 s.food[4]=1;s.fresh[4]=[1]
 // Compare the same destination. A regular outing can otherwise end at
 // a nearby edible plant, whereas the short job follows the pin.
 if(op==='get')s.picked=Object.fromEntries(require('../resources').foods(s).map(p=>[p.key,9]))
 const forecast=Game.quickYield(s,id),food=s.food.slice()
 if(op==='get'){
  const main=i===0?0:2
  assert.deepEqual(forecast,{food:{[main]:1}})
  food[main]++
 }
 const normal=structuredClone(s)
 const plan=Game.timing(s,'quick',id)
 assert.equal(plan.work,Math.ceil(Game.timing(normal,op,i).work*.6))
 assert(Game.act(normal,op,i))
 assert.equal(Game.quickReason(s,id),'')
 assert(Game.act(s,'quick',id))
 assert.equal(Clock.offset(s),plan.minutes)
 assert.equal(s.hp,100-plan.walkHp-Game.baseCost(normal,'quick',id).hp)
 assert(Clock.offset(s)<Clock.offset(normal))
 assert.equal(s.turn,0)
 assert.equal(s.quickDay,0)
 assert.equal(s.full,74)
 assert.equal(s.hydration,92)
 assert(s.ate&&s.washed&&s.fetched&&s.putOut&&!s.heat&&!s.embers)
 assert.deepEqual(s.fresh[4],[1])
 assert.equal(s.food[4],1)
 assert.deepEqual(s.skills,{5:200})
 assert.equal(normal.turn,0)
 assert.deepEqual(s.fresh[4],normal.fresh[4])
 for(const key of ['wood','bamboo','stone','worms']){
  const expected=normal[key]?Math.max(1,Math.round(normal[key]*.6)):0
  assert.equal(forecast[key]??0,expected,op+' forecast '+key)
  assert.equal(s[key],expected,op+' yield '+key)
 }
 assert.deepEqual(s.food,food)
 assert.deepEqual(s.stones,normal.stones.slice(0,s.stone))
 assert.equal(s.serial,1+s.stone)
 for(const key of ['picked','traffic'])assert.deepEqual(s[key],normal[key],op+' '+key)
 assert.equal(s.log.length,2)
 assert.match(s.log[0],/ひと仕事.*採集 XP＋10/)
 for(const second of jobs.keys())blocked(s,second,'今日は実行済み')
}

// The same day spans all three daylight slots and survives a save round trip.
{
 let s=camp()
 assert(Game.act(s,'quick',0))
 for(const op of ['rest','rest','rest','sleep']){
  const turn=s.turn
  if(op==='rest')Clock.advance(s,Clock.remaining(s)-45)
  const at=Clock.minutes(s)
  assert(Game.act(s,op))
  assert.equal(Clock.minutes(s)-at,op==='rest'?45:480)
  assert.equal(s.turn,turn+1)
  s=JSON.parse(JSON.stringify(s))
  if(s.turn<4)blocked(s,1,'今日は実行済み')
 }
 assert.equal(s.turn,4)
 assert(Game.act(s,'quick',1))
 assert.equal(s.quickDay,1)
 assert.equal(s.turn,4)
 assert.equal(s.skills[5],210)
}
for(const id of jobs.keys()){
 const night=camp(3)
 assert.equal(Game.quickReason(night,id),'')
 blocked({...night,bag:night.bag.filter(k=>k!==5)},id,'夜間はランタンが必要')
 blocked(camp(5),id,'雨天休止')
 blocked({...camp(),hp:2},id,'体力不足')
 blocked({...camp(),end:'lost'},id,'行動できません')
}
for(const id of [-1,7,1.5,'3',undefined])blocked(camp(),id,'行動できません')
{
 const s=camp(),before=structuredClone(s)
 assert(!Game.act(s,'quick',0,true))
 assert.deepEqual(s,before)
}
// Select the other river bank, then take the same trip by boat. The route
// history must use the selected destination, not a separate quick-job key.
for(const id of [4,5]){
 const s=camp(2),i=jobs[id][1],k=i+2
 assert(Field.choose(0,s.site,k,1))
 assert(Game.needsBoat(s,'get',i))
 blocked(s,id,'要ボート')
 s.bag.push(9)
 assert(Game.act(s,'quick',id))
 assert.deepEqual(s.traffic,{['get'+i+'@1']:1})
 assert.equal(s.turn,2)
 assert.equal(s.quickDay,0)
}
// A short trip never adds an extra period to the shelf life of fresh produce.
for(const shelf of [false,true]){
 const s=camp(1,1)
 if(shelf)s.layout=[{type:'chest'}]
 assert.deepEqual(Game.quickYield(s,5),{food:{34:1}})
 assert(Game.act(s,'quick',5))
 assert.equal(s.food[34],1)
 assert.equal(s.food[3],0)
 assert.deepEqual(s.fresh[34],[1+3+(shelf?2:0)])
}

// Full shelter keeps the Japanese reference camp at a comfortable temperature
// in both weather conditions, so only the rain sound changes the stress delta.
function sheltered(turn,map=0){
 const s=camp(turn,map)
 s.built.push(0,1,2);s.bag.push(2)
 assert.equal(Game.climate(s).rain,0)
 return s
}
for(const [turn,op,base,bonus] of [[0,'rest',26,0],[3,'sleep',6,0],[5,'rest',26,6],
                                  [15,'sleep',6,6],[5,'study',4,6]]){
 const s=sheltered(turn)
 s.wood=10 // morning upkeep
 const at=Clock.minutes(s)
 assert.equal(Game.rainRelief(s,op),bonus)
 assert(Game.act(s,op,6))
 const eased=Game.settle(Game.settle(60,-base),bonus?-bonus:0),slip=op==='sleep'?Game.weary(eased):0
 assert.equal(s.stress,eased+slip)
 assert.equal(s.log[0].includes('雨音'),bonus>0)
 assert.equal(Clock.minutes(s)-at,{rest:45,sleep:480,study:60}[op])
 assert.equal(s.turn,turn+Number(op==='sleep'))
 if(op==='study')assert.equal(s.skills[6],10)
}
for(const op of ['wood','stone','get','quick','worms','fetch','bamboo','mixed','build','cook'])
 assert.equal(Game.rainRelief(sheltered(5),op),0)
for(const turn of [8,15]){
 const s=sheltered(turn,2)
 assert(Game.weather(s).rain>0) // snow and blizzards share the precipitation field
 for(const op of ['rest','sleep','study'])assert.equal(Game.rainRelief(s,op),0)
 assert(!Game.act(s,'study',6))
 assert(Game.act(s,turn===8?'rest':'sleep'))
 assert(!s.log[0].includes('雨音'))
}
assert(Game.act(camp(8,2),'quick',0))
console.log('Daily OK: 7 short jobs, calendar limit, rewards, boat and weather rules, rain relief')
