'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const Game=require('../game'),Field=require('../field'),Trail=require('../route')
const TravelTime=require('../travel-time'),Resources=require('../resources'),WildFruit=require('../wild-fruit')
const Skills=require('../skills'),Clock=require('../camp-clock')
const source=file=>fs.readFileSync(require.resolve('../'+file),'utf8')
Field.configure(0)
const camp=(map=0,x=210,z=0)=>Object.assign(Game.start(map,Field.survey(map,x,z)),{eventSeed:1})
const camp0=camp()
const partial=vm.runInNewContext(source('travel-time')+';TravelTime',{Game})
assert.equal(partial.wayside(camp0,'get',0),null)
assert.equal(partial.trip(camp0,'get',0,false,true).meters,2*camp0.site.dist[2])
for(const [op,i] of [['get',2],['get',3],['quick',4],['forage',7],['wood',0]])
 assert.equal(TravelTime.wayside(camp0,op,i),null)
for(const s of [Game.start(0),camp(0,-391,-244)])
 assert.equal(TravelTime.wayside(s,'get',0),null)

// Repeated previews and saved copies share pathfinding but never share actor callbacks or mutable points.
let counts=0
const cached=vm.runInNewContext(source('travel-time')+';TravelTime',{Game,Resources,Field,WildFruit,
 Trail:{...Trail,pick(...args){counts++;return Trail.pick(...args)}}})
const first=cached.wayside(camp0,'get',0),calls=counts
assert(first&&calls>0)
const key=first.fungus.key
first.path[0][0]=77;first.start[0]=66;first.fungus.lift=()=>{throw Error('Reused playback callback')}
const second=cached.wayside({...structuredClone(camp0),hp:70},'get',0)
assert.equal(counts,calls)
assert.equal(second.fungus.key,key)
assert.notEqual(second.start[0],66);assert.notEqual(second.path[0][0],77)
second.fungus.lift()
assert.notEqual(cached.wayside({...camp0,picked:{[key]:9}},'get',0)?.fungus.key,key)
assert.equal(cached.wayside({...camp0,picked:{[key]:9},turn:9},'get',0)?.fungus.key,key)
const depleted=structuredClone(camp0)
depleted.picked=Object.fromEntries(Resources.foods(depleted).map(p=>[p.key,9]))
assert.equal(cached.wayside(depleted,'get',0),null)
assert.deepEqual(TravelTime.trip(depleted,'get',0,false,true),TravelTime.trip(depleted,'get',0))

for(const [map,i] of [[0,0],[1,0],[2,0],[2,1],[3,0]]){
 const s=camp(map),before=structuredClone(s),job=['get',i]
 const target=TravelTime.wayside(s,...job)
 assert(target,'Expected a real plant on map '+map)
 if(!i)assert.equal(target.fruitIndex,WildFruit.at(s,target.fungus.x,target.fungus.z).index)
 const direct=TravelTime.trip(s,...job,false,true),pin=TravelTime.trip(s,...job)
 assert(direct.meters>0&&direct.meters<pin.meters)
 assert.deepEqual(TravelTime.trip(s,'quick',4+i,false,true),pin)
 const explicit=Game.timing(s,...job,true,target.path)
 assert.equal(direct.meters,explicit.meters)
 assert.equal(direct.minutes,explicit.travel)
 const estimate=Game.estimate(s,...job),simulated=vm.runInNewContext(source('planner')+';Planner',
  {Game,Skills,structuredClone,s:{...s,queue:[job]}}).simulate()
 assert.deepEqual(s,before)
 assert.equal(estimate.meters,direct.meters)
 assert.equal(estimate.minutes,explicit.minutes)
 assert(!simulated.blocked)
 assert.equal(simulated.minutes,explicit.minutes)
 const live=structuredClone(s)
 assert(Game.act(live,...job,true,'hearth',target.fruitIndex,undefined,target.path))
 const offline=vm.runInNewContext(source('away-sim')+';AwaySim',{Game,CampClock:Clock,structuredClone,
  FirstCamp:{active:()=>false,note(){}},Autonomy:{choice:()=>({job}),allowed:()=>true},Vines:{find(){}},BuildGoal:{count(){}},TravelTime})
 const away=offline.run(s,offline.interval)
 assert.equal(away.jobs.length,1,away.reason)
 for(const after of [live,simulated.p,away.state]){
  assert.equal(Clock.minutes(after)-Clock.minutes(s),estimate.minutes)
  assert.equal(after.hp-s.hp,estimate.hp)
  assert.equal(after.stress-s.stress,estimate.stress)
  assert.deepEqual(after.food,live.food)
  if(!i)assert.equal(after.lastFruit,target.fruitIndex)
  if(after!==live)assert.equal(after.picked[target.fungus.key],s.turn+Game.foodRegrowth)
 }
 assert.deepEqual(s,before)
}
console.log('Nearby food routes agree across menus, walking, reservations and offline play on all four maps')
