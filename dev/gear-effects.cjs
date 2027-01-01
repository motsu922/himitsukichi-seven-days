'use strict'
const assert=require('node:assert/strict')
const G=require('../game'),S=require('../camp-score'),Clock=require('../camp-clock')
const Will=require('../will'),Field=require('../field')
Field.configure(0)

function camp({map=0,site=null,...extras}={}){
 const s=Object.assign(G.start(map,site),{eventSeed:1,hp:50,stress:60,full:95,wood:10,water:5,raw:6,pit:[1,2],serial:3},extras)
 s.food[1]=2
 return s
}
function equip(s,key){
 s.wallet??={yp:0,gear:[]}
 s.wallet.yp+=S.prices[key]
 assert(S.redeem(s,key),key)
}
// The projected action must not spend supplies or grant YP. Check time
// against the running clock as well as checking the projected stat changes.
function run(s,op,i=0,target){
 const before=structuredClone(s),local=!!target
 const estimate=G.estimate(s,op,i,local,target)
 assert.deepEqual(s,before)
 assert(!estimate.unavailable,op)
 assert(target?G.actAt(s,op,i,target,true):G.act(s,op,i),op)
 assert.equal(Clock.minutes(s)-Clock.minutes(before),estimate.minutes,op)
 assert.equal(s.hp-before.hp,estimate.hp,op)
 assert.equal(s.stress-before.stress,estimate.stress,op)
 return estimate
}
function compare(key,op,i,extras){
 const normal=camp(extras),owned=structuredClone(normal)
 equip(owned,key)
 const plain=run(normal,op,i),withGear=run(owned,op,i)
 return {normal,owned,plain,withGear}
}

// High starting stress keeps the relief above the diminishing-return range.
for(const [op,i] of [['moment',0],['cellar','coffeeBrew']]){
 const {normal,owned}=compare('mug',op,i,{stress:75,heat:true,cellar:{coffee:{stage:'roast',servings:2}}})
 assert.equal(owned.stress,normal.stress-5)
 assert.equal(owned.water,normal.water)
 assert.equal(S.today(owned).score,S.today(normal).score)
}
const breath=compare('mug','moment',6)
assert.equal(breath.owned.stress,breath.normal.stress)

const boil=compare('kettle','boil',0,{heat:true,water:0})
assert.deepEqual([boil.plain.minutes,boil.withGear.minutes],[15,10])
assert.equal(boil.owned.water,6)
const dry=camp({water:0,hydration:20})
equip(dry,'kettle')
assert(!G.act(dry,'boil',0)) // Still needs a fire.
dry.heat=true
equip(dry,'bottle')
for(const [op,minutes] of [['boil',10],['drink',2]]){
 const {job}=Will.choose(dry)
 assert.equal(job[0],op)
 assert.equal(run(dry,...job).minutes,minutes)
}
assert.equal(dry.hydration,68)
assert.equal(dry.water,5)
for(const [op,hydration] of [['drink',30],['wood',45]]){
 // Automatic hydration while gathering consumes the same litre as a manual sip.
 const {normal,owned}=compare('bottle',op,0,{hydration})
 assert.equal(owned.water,4)
 assert.equal(owned.hydration,normal.hydration+10)
}

for(const [op,minutes] of [['wood',55],['mixed',50],['bamboo',35],['quick',33]]){
 const {plain,withGear}=compare('saw',op,0)
 assert.equal(plain.work,minutes)
 assert.equal(withGear.work,Math.ceil(minutes*.8))
}
// Targeted chopping includes the out-and-back walk in both the estimate
// and the action. The saw stacks with the axe, but only speeds up the work.
const target={tree:{key:'oak'},path:[[0,0],[210,0]]}
for(const axe of [false,true]){
 const normal=camp()
 if(axe)normal.bag.push(3)
 const owned=structuredClone(normal)
 equip(owned,'saw')
 equip(owned,'poles')
 const a=run(normal,'chop',0,target),b=run(owned,'chop',0,target)
 assert.deepEqual([a.work,b.work],axe?[15,12]:[20,16])
 assert.deepEqual([a.walkHp,b.walkHp],[4,3])
 assert.equal(b.travel,a.travel)
 assert.equal(b.meters,420)
 assert.equal(owned.wood,normal.wood)
}

for(const rail of [false,true]){
 const {plain,withGear,owned,normal}=compare('poles','fetch',0,{site:Field.survey(0,430,130),roads:rail?{fetch0:{level:2}}:{}})
 assert.equal(withGear.walkHp,Math.floor(plain.meters/(rail?250:125)))
 assert(withGear.walkHp<plain.walkHp)
 assert.equal(owned.hp-normal.hp,plain.walkHp-withGear.walkHp)
 assert.equal(plain.travel,withGear.travel)
}
const hiker=camp()
equip(hiker,'poles')
assert.equal(G.walkFree(hiker,124),0)
assert.equal(G.walkFree(hiker,1),1)

for(const id of [4,5]){
 const {normal,owned}=compare('cooler','get',id-2,{worms:3,fresh:{4:[2],5:[2]},food:G.foods.map((_,k)=>Number(k===4||k===5))})
 assert(normal.fresh[id].length>1)
 assert.deepEqual(owned.fresh[id],normal.fresh[id].map((expiry,i)=>i?expiry+4:expiry))
}
const sleep=compare('mat','sleep',0,{turn:3})
assert.equal(sleep.owned.hp,sleep.normal.hp+8)
const cold=camp({map:2,turn:3}),warm=structuredClone(cold)
equip(warm,'down')
assert.equal(G.climate(warm).t,G.climate(cold).t+8)
assert.deepEqual(G.climate(warm,true),G.climate(cold,true))
assert(run(warm,'sleep').hp>run(cold,'sleep').hp)
assert.deepEqual(G.climate(warm),G.climate(cold)) // Morning.
console.log('All eight YP gear effects, forecasts, free walks, automatic hydration and autonomous actions OK')
