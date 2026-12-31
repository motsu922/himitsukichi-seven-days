'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const Field=require('../field'),Game=require('../game'),Trail=require('../route')
const Clock=require('../camp-clock')
const Roads=require('../roads'),Resources=require('../resources'),{trip}=require('../travel-time')
const camp=(m=0)=>Game.start(m,Field.survey(m,210,0))
const none={meters:0,minutes:0,road:false}
Field.configure(0)
const s=camp()
for(const op of ['cook','build','craft','sleep','chop','idle'])assert.deepEqual(trip(s,op,0),none)
for(const op of ['wood','stone','mixed','get','fetch','bathe','forage','worms','drift','quick'])
 assert.deepEqual(trip(s,op,0,true),none)
for(const meters of [1,75,76,150,151,559])for(const local of [false,true]){
 assert.deepEqual(trip(s,'relocate',meters,local),{meters,minutes:Math.ceil(meters/75),road:false})
}
for(const d of [0,-10,NaN,Infinity])assert.deepEqual(trip(s,'relocate',d,true),none)

// The UI's travel estimate must charge the clock exactly once. Start just
// before noon to catch any extra time that might slip in at a period change.
for(const [op,i] of [['wood',0],['stone',1],['mixed',1],['fetch',0],['quick',0],['quick',4],['relocate',350]]){
 const run=structuredClone(s),local=op==='relocate'
 run.clockMinutes=359
 const start=Clock.minutes(run),route=trip(run,op,i,local),timing=Game.timing(run,op,i,local)
 // Route measurements count walking. The action also includes a five-minute
 // breather per 400 metres for a rested camper, including on a one-way move.
 const breaks=Math.floor(route.meters/400)
 assert.equal(timing.trailBreaks,breaks)
 assert.equal(timing.travel,route.minutes+5*breaks)
 assert.equal(timing.walkHp,Math.floor(route.meters/100))
 assert.equal(timing.meters,route.meters)
 assert.equal(timing.minutes,timing.work+timing.travel)
 assert(Game.act(run,op,i,local))
 assert.equal(Clock.minutes(run)-start,timing.minutes,op)
}

// Independently total the path points that Expedition will actually walk,
// including the leg between wood and stone on a mixed outing.
let checked=0
function verify(state,op,i=0){
 const before=structuredClone(state)
 const kind=op==='get'?['berry','roots','fish','hunt'][i]:op==='bathe'?'fetch':op
 const sources=Game.materials(state,kind,i)
 const road=!sources[kind]&&!!Roads.level(state,op==='bathe'?'fetch':op,i)
 const trees=Resources.nearby(state).filter(t=>Math.hypot(t.x,t.z)<14).map(t=>[t.x,t.z])
 const {stops,home}=Trail.plan(state,kind,i,Trail.idle(state),road?[]:trees,sources)
 let length=0
 for(const stop of stops){
  const points=stop.path
  for(let j=1;j<points.length;j++)length+=Math.hypot(points[j][0]-points[j-1][0],points[j][1]-points[j-1][1])
 }
 const back=home?home.reduce((n,p,i)=>i?n+Math.hypot(p[0]-home[i-1][0],p[1]-home[i-1][1]):0,0):length
 const meters=Math.round(length+back)
 const result=trip(state,op,i)
 assert.deepEqual(result,{meters,minutes:Math.ceil(meters/75/(road?1.5:1)),road},op+' '+i)
 assert.deepEqual(state,before,'Preview must not affect camp state')
 assert.deepEqual(trip(before,op,i),result)
 checked++
 return result
}
for(const op of ['wood','stone','mixed','bamboo']){
 const near=verify(s,op),far=verify(s,op,1)
 assert.equal(near.minutes,1)
 assert(near.meters<far.meters)
}
for(let i=0;i<Game.shortJobs.length;i++)assert.deepEqual(trip(s,'quick',i),trip(s,...Game.shortJobs[i]))
// A mixed outing can start with stone. Its second stop is measured from
// the first, and looking it up must not change an ordinary single order.
{
 const camp=structuredClone(s)
 for(let n=0;n<4;n++){
  const single=Game.materials(camp,'wood',0)
  const first=single.stone.meters<single.wood.meters?'stone':'wood'
  const second=first==='wood'?'stone':'wood'
  const both=Game.materials(camp,'mixed',0)
  const [x,z]=single[first].stand
  const near=Resources.nearby(camp,39).filter(p=>p.key!==single[first].key)
  const next=Trail.closest(camp,near,[x-camp.site.x,z-camp.site.z],second)[second]
  const {stops}=Trail.plan(camp,'mixed',0,Trail.idle(camp),[],both)
  assert.deepEqual(stops.map(p=>p.kind),[first,second])
  assert.equal(both[second].key,next.key)
  assert.equal(Game.materials(camp,second,0)[second].key,single[second].key)
  assert.deepEqual(stops[1].path[0],stops[0].path.at(-1))
  verify(camp,'mixed')
  for(const k of [first,second])(camp.picked??={})[both[k].key]=camp.turn+9
 }
}
const wood=Game.materials(s,'wood',0).wood
const original=trip(s,'wood',0)
s.picked={[wood.key]:s.turn+9}
assert.notEqual(verify(s,'wood').meters,original.meters)
delete s.picked
assert.deepEqual(trip(s,'wood',0),original)
const raw=verify(s,'get',0)
s.roads={[Roads.key(s,'get',0)]:{level:1},[Roads.key(s,'wood',1)]:{level:2}}
const fast=verify(s,'get',0)
assert(fast.road&&fast.minutes<raw.minutes)
assert(!verify(s,'wood').road)
assert(verify(s,'wood',1).road)
s.roads[Roads.key(s,'get',0)].level=2
assert.deepEqual(verify(s,'get',0),fast)
delete s.roads
assert.deepEqual(verify(s,'get',0),raw)
for(let map=0;map<4;map++){
 const state=camp(map)
 for(let i=0;i<4;i++)verify(state,'get',i)
 for(const i of map===1?[1]:[0,1])assert.deepEqual(verify(state,'fetch',i),verify(state,'bathe',i))
 if(map===1)assert.deepEqual(trip(state,'bathe',0),none)
 verify(state,'worms')
 verify(state,'drift')
 for(const i of Game.inSeason(state))verify(state,'forage',i)
}
Field.configure(8154)
const wild=Game.start(0,Field.closestSpots(0,Field.survey(0,212,114)))
for(let i=0;i<4;i++)verify(wild,'get',i)
verify(wild,'mixed',1)
Field.configure(0)

// A lightweight preview with no 3D or route code can use survey distances.
const source=fs.readFileSync(require.resolve('../travel-time'),'utf8')+'\nTravelTime.trip'
const fallback=vm.runInNewContext(source,{Game,Roads})
const meters=2*s.site.dist[2]
assert.equal(fallback(s,'get',0).meters,meters)
assert.equal(fallback(s,'get',0).minutes,Math.ceil(meters/75))
assert.equal(fallback(s,'fetch',1).meters,2*s.site.water[1])
assert.equal(fallback(s,'mixed',1).meters,2*(s.site.dist[0]+s.site.dist[1]))
assert.equal(fallback(s,'forage',7).meters,2*Game.patch(s,7).distance)
assert.equal(fallback(s,'worms',0).meters,2*Game.baitSpot(s).distance)
// Clones and unrelated stat changes reuse pathfinding. New geometry does not.
let plans=0
const count=vm.runInNewContext(source,{Game,Roads,Resources,Trail:{...Trail,plan(...args){plans++;return Trail.plan(...args)}}})
count(s,'fetch',1)
count({...structuredClone(s),hp:81},'bathe',1)
assert.equal(plans,1)
count({...s,layout:[{type:'table',x:2,z:2,r:0}]},'fetch',1)
assert.equal(plans,2)
console.log('Travel time:',checked,'3D routes, road pace, quick jobs, one-way transfers, cache and survey fallback OK')
