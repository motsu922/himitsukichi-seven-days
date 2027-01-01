'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const Game=require('../game.js'),Health=require('../health.js'),Skills=require('../skills.js')
const Field=require('../field.js'),Barbecue=require('../barbecue.js'),Will=require('../will.js')
Field.configure(0)
// Suppress the *separate* trail encounter for the first job, so all damage
// measured here really is attributable to the work or to the conditions.
const camp=(props={},map=0)=>Object.assign(Game.start(map,Field.survey(map,210,0)),
 {eventSeed:1,lastIncident:0,...props})
const stored=s=>JSON.parse(JSON.stringify(s))
const hurt=s=>s.bruisedUntil>s.turn
const trial=camp({stress:75,full:20})
const danger=(stress,full)=>Game.injuryRisk({...trial,stress,full},'wood',0)
// A small base chance on risky jobs since Dec 30 (user's ask: more often).
assert.equal(danger(50,40),2)
assert.equal(danger(0,100),2)
assert.equal(danger(75,40),9)
assert.equal(danger(50,20),9)
assert.equal(danger(75,20),18)
assert.equal(danger(100,40),16)
assert.equal(danger(50,0),16)
assert.equal(danger(100,0),38)
for(let n=1;n<=100;n++){
 assert(danger(n,20)>=danger(n-1,20))
 assert(danger(75,n)<=danger(75,n-1))
}
// Each job uses its own skill. Level 10 removes 85% of the initial danger
// before rounding. One unrelated skill must not reduce that danger.
const difficult=camp({stress:100,full:0})
for(const [op,i,skill,difficulty] of [
 ['wood',0,5,1],['stone',0,5,1],['mixed',0,5,1],['bamboo',0,5,1],
 ['get',0,5,.2],['forage',7,5,.3],['farm','till',5,.65],['get',2,2,.45],['get',3,3,1],
 ['build',0,4,.8],['gear',1,4,.8],['process',2,4,.8],['road',0,4,.8],
 ['cook',0,6,.35],['bbq',0,6,.35],['pack',0,6,.35]
]){
 const start=Game.injuryRisk(difficult,op,i)
 assert.equal(start,Math.round(38*difficulty),op)
 const other={...difficult,skills:{[skill===5?6:5]:900}}
 assert.equal(Game.injuryRisk(other,op,i),start)
 let last=start
 for(let level=1;level<=Skills.maxLevel;level++){
  const s={...difficult,skills:{[skill]:(level-1)*100}},chance=Game.injuryRisk(s,op,i)
  assert(Number.isInteger(chance)&&chance>=0&&chance<=last)
  last=chance
 }
 assert.equal(last,Math.round(38*difficulty*.15))
}
Game.shortJobs.forEach((job,i)=>assert.equal(Game.injuryRisk(trial,'quick',i),Game.injuryRisk(trial,...job)))
for(const op of ['rest','sleep','wash','bathe','fetch','boil','drink','med','tidy']){
 assert.equal(Game.injuryRisk(difficult,op,0),0)
 assert.equal(Health.roll(difficult,op,0),false)
}

// Draws have no mutable random stream. A missing UI index, a reloaded
// save, and an explicit planner index must refer to the same wood job.
let hits=0,hitSeed,missSeed
for(let eventSeed=0;eventSeed<4096;eventSeed++){
 const s={...trial,eventSeed},roll=Health.roll(s,'wood',0)
 for(const value of [undefined,null,NaN])assert.equal(Health.roll(s,'wood',value),roll,'Default wood index')
 if(roll){hits++;hitSeed??=eventSeed}
 else missSeed??=eventSeed
}
assert(Math.abs(hits/4096-Game.injuryRisk(trial,'wood',0)/100)<.02,'The chance must produce both safe and unsafe outcomes')
const legacy=camp({stress:76,full:15})
delete legacy.eventSeed
assert.equal(Health.roll(legacy,'wood',0),Health.roll(stored(legacy),'wood',0))

const live=camp({eventSeed:hitSeed,stress:75,full:20,queue:[['wood',0],['stone',0]]})
const before=structuredClone(live)
const plan=vm.runInNewContext(fs.readFileSync(require.resolve('../planner.js'),'utf8')+';Planner',
 {Game,Skills,s:live,structuredClone}).simulate()
assert(plan.blocked)
assert.equal(plan.rows[0].impact.injuryRisk,18)
assert.match(plan.rows[1].error,/ケガ/)
const estimate=Game.estimate(live,'wood',0)
assert.equal(estimate.injuryRisk,18)
assert.deepEqual(live,before,'Preview must not spend a roll, XP, time or materials')
const replay=stored(live)
assert(Game.act(live,'wood',0))
assert(Game.act(replay,'wood',0))
assert.deepEqual(stored(live),stored(replay))
assert(hurt(live)&&live.wood>0&&!live.end)
assert.equal(plan.p.bruisedUntil,live.bruisedUntil)
assert.equal(plan.p.hp,live.hp)
assert.equal(estimate.hp,live.hp-before.hp)
const safe=camp({eventSeed:missSeed,stress:75,full:20})
assert(Game.act(safe,'wood',0))
assert(!hurt(safe))
assert.equal(live.hp,safe.hp-4)
assert.equal(live.stress,safe.stress+4)

// Short and zero-slot tasks can cause injuries too. They must not reroll
// after their own effects have reduced hunger or trained the relevant skill.
for(const [op,i] of [['cook',0],['gear',1],['quick',0],['bbq',0]]){
 const s=camp({stress:75,full:20,pit:[1,2],heat:true,wood:25})
 s.food.fill(2)
 while(!Health.roll(s,op,i)&&s.eventSeed<1000)s.eventSeed++
 assert(Health.roll(s,op,i),op)
 const commit=state=>op==='bbq'?Barbecue.serve(state,[2],'done'):Game.act(state,op,i)
 const copy=stored(s)
 const labor=op==='bbq'?0:Game.baseCost(s,op,i).hp
 const estimate=op==='bbq'?null:Game.estimate(s,op,i)
 assert.deepEqual(stored(s),copy)
 assert(commit(s)&&commit(copy))
 assert(hurt(s)&&s.turn===0&&s.hp===96-labor,op)
 assert.deepEqual(stored(s),stored(copy))
 if(estimate)assert.deepEqual([estimate.hp,estimate.stress],[s.hp-100,s.stress-75],op)
}
const invalid=camp({stress:75,full:20,turn:3,bag:[]})
while(!Health.roll(invalid,'wood',0)&&invalid.eventSeed<1000)invalid.eventSeed++
assert(Health.roll(invalid,'wood',0))
const snap=structuredClone(invalid)
assert(!Game.act(invalid,'wood',0))
assert.deepEqual(invalid,snap)

// Blocking must be enforced below the menu, including quick and local
// collection, and must not touch the save if a reservation is rejected.
for(const [unwell,bruisedUntil,why] of [[false,4,/ケガ/],[true,0,/病気/],[true,4,/ケガ.*病気/]]){
 const s=camp({unwell,bruisedUntil,wood:150,water:3,worms:5,hygiene:30})
 const original=structuredClone(s)
 for(const [op,i=0] of [
  ['wood'],['stone'],['mixed'],['bamboo'],['build'],['ladder'],['process',2],
  ['gear',1],['relocate',90],['farm','till'],['get',2],['get',3],['quick',0],['quick',3],
  ...(unwell?[['worms'],['drift'],['forage',7],['quick',6]]:[])
 ]){
  assert.match(Game.healthReason(s,op,i),why,op)
  assert.equal(Game.injuryRisk(s,op,i),0)
  assert.equal(Game.act(s,op,i),false)
  assert.equal(Game.act(s,op,i,true),false)
  assert.deepEqual(s,original)
 }
 assert.match(Game.quickReason(s,1),why)
 assert(Game.estimate(s,'wood',0).unavailable)
 for(const op of ['wash','bathe','fetch','get','cook','eat','drink','rest','sleep','med']){
  assert.equal(Game.healthReason(s,op,0),'',op)
 }
}

// Keep a one-slot injury from a legacy save through a full turn. Rest,
// sleeping at night, and using a first-aid kit are actual treatments.
const old=camp({bruisedUntil:1,hygiene:12})
assert(Game.act(old,'get',0))
assert(hurt(stored(old)))
assert(Game.act(old,'rest',0))
assert(!hurt(old))
// A full night removes four hygiene points before the recovery check.
const night=camp({bruisedUntil:5,turn:3,unwell:true,hygiene:54})
assert(Game.act(night,'sleep',0))
assert(!hurt(night)&&!night.unwell)
const both=camp({bruisedUntil:4,unwell:true,hygiene:49,water:1})
assert(!Game.act(both,'med',0))
assert(Game.act(both,'rest',0))
assert(!hurt(both)&&both.unwell)
assert(Game.act(both,'wash',0)&&both.unwell)
assert(Game.act(both,'rest',0)&&!both.unwell)
const kit=camp({unwell:true,bruisedUntil:1,hp:100,meds:1,hygiene:6})
assert(Game.act(kit,'med',0))
assert(!kit.unwell&&!hurt(kit)&&!kit.meds)
assert(!Game.act(kit,'med',0))

// No fresh water, no medication or boat and both conditions active.
// A local wash in the river or pond keeps every map recoverable.
for(let map=0;map<4;map++){
 const s=camp({unwell:true,bruisedUntil:4,hygiene:8,full:100,hydration:100},map)
 for(let n=0;n<6&&(s.unwell||hurt(s));n++){
  const choice=Will.choose(s)
  assert(choice&&Game.act(s,...choice.job),'No legal recovery action on map '+map)
 }
 assert(!s.end&&!s.unwell&&!hurt(s)&&!Game.healthReason(s,'wood',0),'Stuck on map '+map)
}
console.log('Health OK: risk and skills, deterministic rolls and previews, restrictions, treatment and recovery on every map')
