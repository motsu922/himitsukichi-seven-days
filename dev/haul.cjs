'use strict'
const assert=require('node:assert/strict')
const Game=require('../game'),Field=require('../field'),Roads=require('../roads'),Clock=require('../camp-clock')
const Health=require('../health')
Field.configure(8154)
const camp=()=>Object.assign(Game.start(0,Field.closestSpots(0,Field.survey(0,212,114))),{eventSeed:1,lastIncident:0})
function project(s,op,i){
 const copy=structuredClone(s)
 const estimate=Game.estimate(s,op,i),expected=Game.harvest(s,op,i)[op]
 assert.deepEqual(s,copy)
 const next=structuredClone(s)
 assert(Game.act(next,op,i))
 assert.equal(next[op]-s[op],expected)
 assert.equal(next.stones.length,next.stone)
 assert.equal(new Set(next.stones).size,next.stone)
 assert.equal(next.hp-s.hp,estimate.hp)
 assert.equal(next.stress-s.stress,estimate.stress)
 assert.equal(Clock.minutes(next)-Clock.minutes(s),estimate.minutes)
 return next
}
for(const [k,op] of ['wood','stone'].entries()){
 const s=camp(),baseline=Game.harvest(s,op,1)[op]
 const normal=Game.timing(s,op,1)
 assert(Game.materials(s,op,0)[op])
 assert(!Game.act(s,op,3))
 assert(Game.estimate(s,op,3).unavailable)
 s.plantRope=1
 for(const mode of [1,2,3]){
  const t=Game.timing(s,op,mode)
  assert.equal(t.meters,normal.meters)
  assert.equal(t.work,normal.work+[0,10,15][mode-1])
  assert.equal(Game.harvest(s,op,mode)[op],baseline+[0,4,6][mode-1])
  assert.equal(Game.injuryRisk(s,op,mode),mode===2?14:2)
  const next=project(s,op,mode)
  assert.equal(next.plantRope,mode===3?0:1)
  if(mode===3){
   assert(!Game.act(next,op,3))
   assert.equal(next.plantRope,0)
   assert(next.log[0].includes('植物のロープ −1'))
  }
  assert.equal(next.traffic[op+'@2'],1)
  assert(!next.longWalkUntil)
  assert(!next.picked||Object.keys(next.picked).length===0)
  if(mode!==1)assert(!Game.act(s,op,mode,true))
 }
 // A load is not a way around a missing boat or blocked work.
 Field.choose(0,s.site,k,1)
 for(const i of [1,2,3]){
  assert(Game.needsBoat(s,op,i))
  assert(!Game.act(s,op,i))
  assert.equal(s.plantRope,1)
 }
 s.bag.push(9)
 assert(!Roads.track(s,op,2))
 const distant=project(s,op,3)
 assert.equal(distant.longWalkUntil,Clock.minutes(distant)+180)
 const night={...structuredClone(s),turn:3}
 assert(!Game.act({...night,bag:night.bag.filter(id=>id!==5)},op,2))
 assert(Game.act(night,op,2))
 assert(!Game.act({...s,bruisedUntil:3},op,2))
 Field.choose(0,s.site,k,0)
 const hit=structuredClone(s)
 for(let seed=1;seed<1000&&!Health.roll(hit,op,2);seed++)hit.eventSeed=seed
 assert(project(hit,op,2).bruisedUntil>hit.turn)
 assert.equal(Game.injuryRisk({...s,skills:{5:900}},op,2),2)
 // A trail is tied to the chosen pin. The time cache must react even if
 // only traffic changed. Nearby resources never use a distant trail.
 const base=Game.timing(s,op,1),local=Game.timing(s,op,0)
 const first=project(s,op,1)
 assert.equal(Roads.track(first,op,1).pace,1)
 const second=project(first,op,1)
 assert(second.log.some(x=>x.includes('獣道を発見')))
 s.traffic=JSON.parse(JSON.stringify(second.traffic))
 const faster=Game.timing(s,op,1)
 assert(faster.travel<base.travel)
 assert.equal(faster.meters,base.meters)
 const breaks=Math.floor(faster.meters/400),walking=Math.floor(faster.meters/100)
 assert.equal(faster.travel,Math.ceil(faster.meters/(75*1.18))+5*breaks)
 assert.equal(faster.walkHp,walking)
 assert.deepEqual(Game.timing(s,op,0),local)
 s.roads={[op]:{level:2}}
 assert(!Roads.track(s,op,2))
 assert.equal(Game.injuryRisk(s,op,2),8)
 const rail=Game.timing(s,op,2)
 assert.equal(rail.travel,Math.ceil(rail.meters/112.5)+5*Math.floor(rail.meters/400))
 assert.equal(rail.walkHp,Math.floor(rail.meters/200))
}
console.log('Hauling: yields, tools, costs, skill, risk, crossings, injury, trail discovery and timing agree.')
