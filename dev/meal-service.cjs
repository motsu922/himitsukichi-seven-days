'use strict'
const assert=require('node:assert/strict')
const Game=require('../game'),Clock=require('../camp-clock'),Field=require('../field'),BBQ=require('../barbecue')
Field.configure(0)
function camp(){
 const s=Object.assign(Game.start(0,Field.survey(0,210,0)),{pit:[1,2],heat:true,wood:10,water:8,full:0,stress:40,eventSeed:1})
 s.food.fill(5)
 s.layout=[{type:'table',x:-3,z:2.25,r:0}]
 return s
}
// A typical day's three plates are worth about a full meter, without
// counting hunger from work, sleep or weather between meals.
{
 const s=camp()
 for(const i of [0,1,5])assert(Game.act(s,'cook',i))
 assert.equal(s.full,0)
 assert.equal(Game.dirty(s),0)
 assert.deepEqual(s.meals,[])
 assert.deepEqual(Game.mealChoices(s),[-1,0,1,5])
 for(const i of [0,1,5]){
  s.ate=false
  assert(Game.act(s,'eat',i))
  assert(!Game.act(s,'eat',i))
 }
 assert(s.full>=96&&s.full<=100)
 assert.equal(Game.dirty(s),3)
 assert.equal(s.prepared.length,0)
 assert(!Game.act(s,'eat',-1))
}
{
 const s=camp()
 s.ate=true
 assert(Game.act(s,'savor',0))
 const done=Clock.minutes(s)
 assert.equal(s.prepared[0].cookedAt,done)
 assert(!Game.act(s,'eat',0))
 assert(Game.act(s,'cook',1))
 const second=s.prepared[1].cookedAt
 assert(second>done+20)
 s.turn+=4;s.clockMinutes-=second-done+1
 assert.equal(Clock.minutes(s),done+1439)
 assert.equal(Game.flies(s),0)
 const p=JSON.parse(JSON.stringify(s))
 Clock.advance(p,1)
 assert.equal(Game.stale(p).length,1)
 assert(Game.flies(p)>0)
 assert.equal(Game.plateFlies(p,p.prepared[1]),0)
 assert(!Game.act(p,'tidy',0))
 const start=p.stress
 Clock.advance(p,20)
 assert.equal(p.stress,start+1)
 const before=structuredClone(p)
 assert(!Game.estimate(p,'tidy',1).unavailable)
 assert.deepEqual(p,before)
 assert(Game.act(p,'tidy',1))
 assert.equal(Game.flies(p),0)
 assert.equal(p.water,before.water-1)
 assert.deepEqual(p.prepared.map(x=>x.id),[1])
 assert.equal(p.prepared[0].cookedAt,second)
 assert(!Game.act(p,'tidy',1))
}
{
 const s=camp()
 s.ate=true
 assert(BBQ.plate(s,[4,5,2],'perfect'))
 assert.equal(s.full,0)
 assert.equal(s.prepared[0].cookedAt,Clock.minutes(s))
 s.ate=false
 assert(Game.act(s,'eat',s.prepared[0].id))
 assert(s.full>30&&s.full<=38)
 assert.match(s.meals[0],/^bbq:/)
 assert.equal(Game.dirty(s),1)
}
console.log('Meal balance, late serving, BBQ, ageing at 24h and selective cleanup passed')
