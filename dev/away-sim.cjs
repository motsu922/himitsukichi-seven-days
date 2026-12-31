'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const AwaySim=require('../away-sim.js')
const Clock=require('../camp-clock.js')
Object.assign(global,{Game:require('../game.js'),Field:require('../field.js'),Will:require('../will.js'),Vines:require('../vines.js'),
 BuildGoal:require('../build-goal.js'),Salvage:require('../salvage.js'),Skills:require('../skills.js'),Layout:require('../layout.js'),RareFurniture:require('../rare-furniture.js')})
// Load the browser-only declarations without starting the UI clock or a DOM.
function expose(name,file){
 const code=fs.readFileSync(require.resolve('../'+file+'.js'),'utf8')
 const body=name==='Autonomy'?code.slice(code.indexOf('const Autonomy=')):code
 global[name]=vm.runInThisContext('(()=>{'+body+'\nreturn '+name+'})()',{filename:file+'.js'})
}
for(const [name,file] of Object.entries({FirstCamp:'first-camp',Pastimes:'pastimes',CampMusic:'camp-music',Studio:'studio',Appliances:'appliances',Farm:'farm',Autonomy:'camp-time'}))expose(name,file)
const interval=AwaySim.interval
assert.equal(interval,1800000)
Field.configure(0)
const camp=(overrides={})=>Object.assign(Game.start(0,Field.survey(0,210,0)),{eventSeed:1,...overrides})
const rich=(overrides={})=>{
 const s=camp({wood:30,raw:8,water:7,pit:[1,2],serial:3,...overrides})
 for(const id of [0,1,2,3,7,9,10])s.food[id]=5
 return s
}
const run=(s,ms,options)=>AwaySim.run(s,ms,options)
// Request one specific branch but retain the real allow-list, game rules and costs.
function script(s,jobs,options){
 const choose=Autonomy.choice
 let at=0
 Autonomy.choice=()=>({job:jobs[at++]})
 try{return run(s,jobs.length*interval+1,options)}finally{Autonomy.choice=choose}
}

// Each real half hour permits one job. Leave at 21:45 so the first outing
// crosses into night, sleep takes the remaining night, and work resumes at dawn.
// Enough water to avoid the long river walk triggering the 20 HP safety cap.
const fresh=camp({turn:2,clockMinutes:285,water:3}),original=structuredClone(fresh)
for(const [elapsed,remainder] of [[-5,0],[Infinity,0],[NaN,0],[0,0],[60000,60000],[1799999,1799999]]){
 const first=run(fresh,elapsed)
 assert.equal(first.state,fresh)
 assert.deepEqual(first.jobs,[])
 assert.equal(first.reason,'')
 assert.equal(first.remainder,remainder)
}
assert.deepEqual(run(fresh,1800000).jobs,[Autonomy.choice(fresh).job])
assert.deepEqual(run(fresh,20*60000+run(fresh,10*60000).remainder),run(fresh,interval))
const first=run(fresh,interval+5000),second=run(first.state,interval-5000+first.remainder)
assert.deepEqual(first.jobs,[Autonomy.choice(fresh).job])
assert.equal(Clock.minutes(first.state)-Clock.minutes(fresh),Game.workMinutes(fresh,...first.jobs[0]))
assert.equal(first.state.turn,3)
assert.deepEqual(second.jobs,[['sleep',0]])
assert.equal(Clock.minutes(second.state),1440+360)
assert.equal(first.remainder,5000)
assert.equal(second.remainder,0)
assert.deepEqual(second.state,run(fresh,2*interval).state)
const full=run(fresh,interval*12)
assert.equal(full.jobs.length,12)
assert.equal(full.reason,'')
assert.ok(full.jobs.some(([op])=>op==='cook')&&full.jobs.some(([op])=>op==='sleep'))
// Trips within a single morning must not repeat the same roadside roll.
const dawn=camp({turn:4}),outing=['get',0]
// Both trips must reach the marked grove. Picking food by the tent does
// not roll roadside discoveries.
const local=script(dawn,[outing])
assert.equal(local.jobs.length,1)
assert.equal(local.state.vine,0)
dawn.picked=Object.fromEntries(require('../resources').foods(dawn).map(p=>[p.key,9]))
const once=script(dawn,[outing]),twice=script(dawn,[outing,outing])
assert.equal(twice.jobs.length,2)
assert.equal(twice.state.turn,4)
assert.ok(once.state.vine>=1&&once.state.vine<=3)
assert.equal(twice.state.vine,once.state.vine)
assert.equal(Game.timing(once.state,...outing).work,18)
assert.equal(Clock.offset(twice.state),2*Game.workMinutes(dawn,...outing)-2)
assert.equal(full.state.pit,undefined)
assert.deepEqual(run(fresh,12*interval+1),{...full,reason:'limit'})
assert.deepEqual(run(fresh,86400000),{...full,reason:'limit'})
assert.deepEqual(fresh,original)
assert.notEqual(full.state.food,fresh.food)
const random=Math.random
try{
 Math.random=()=>{throw Error('Unseeded random roll during offline simulation')}
 assert.deepEqual(run(fresh,interval*12),full)
}finally{Math.random=random}

function stopped(s,expected,job){
 const before=structuredClone(s)
 const res=job?script(s,[job]):run(s,interval+5000)
 assert.deepEqual(res,{state:before,jobs:[],reason:expected,remainder:0},JSON.stringify(job))
 assert.deepEqual(s,before)
}
stopped(camp({end:'game over'}),'disabled')
stopped(camp({guide:{open:true}}),'disabled')
stopped(camp({queue:[['wood',0]]}),'queue')
stopped(camp({hp:0}),'safety')
stopped(camp(),'blocked',['drink',0])
stopped(camp({hygiene:18,dirtyTurns:1,clockMinutes:315}),'safety',['rest',0])
stopped(camp({unwell:true}),'blocked',['wood',0])
stopped(camp({bruisedUntil:3}),'blocked',['stone',0])
assert.equal(script(camp({hygiene:9,water:3}),[['wash',0]]).state.hygiene,39)
const stock=rich({stones:[3,4],stone:2,serial:5,pit:null})
for(const op of ['heat','build','craft','process','pack','gear','tent','farm','layout','ladder']){
 stopped(stock,'blocked',[op,0])
}
const furnished=type=>rich({layout:[{type,x:2,z:2,r:0}],stress:55,wattHours:300})
for(const type of ['RFbilliards','RFshogi','RFpiano','RFloom','camera','gameConsole','sewingMachine']){
 stopped(furnished(type),'blocked',['device',type])
}
const sofa=script(furnished('RFsofa'),[['device','RFsofa']])
assert.equal(sofa.jobs.length,1)
assert.ok(sofa.state.stress<55)

// Reachability checks see the state for this action; never charge a blocked job.
const thirsty=rich({hydration:20,water:0,guide:{open:false}})
const stages=[]
const drinks=run(thirsty,3*interval,{canReachFire:p=>{stages.push(p.heat);return true}})
assert.deepEqual(stages,[false,true])
assert.deepEqual(drinks.jobs,[['heat',0],['boil',0],['drink',0]])
assert.equal(drinks.state.water,5)
assert.equal(drinks.state.raw,2)
assert.ok(drinks.state.guide.water)
assert.equal(thirsty.water,0)
assert.equal(thirsty.guide.water,undefined)
const blocked=run(thirsty,3*interval,{canReachFire:p=>!p.heat})
assert.deepEqual(blocked,{...run(thirsty,interval),reason:'blocked'})
const kitchen=rich({heat:true})
const locked={canReachFire:()=>false}
assert.equal(script(kitchen,[['cook',1]],locked).reason,'blocked')
assert.equal(script(kitchen,[['cook',0]],locked).reason,'')

// Cooking uses one interval, then eating uses another. The new plate is
// a meal only after the second step and leaves a dish at the eating spot.
global.Trail=require('../route.js')
expose('CampDishes','camp-dishes')
const hungry=rich({heat:true,full:25,hydration:90})
const cooked=run(hungry,interval)
assert.deepEqual(cooked.jobs.map(j=>j[0]),['cook'])
const recipe=cooked.jobs[0][1]
assert.equal(Game.prepared(cooked.state)[0].id,recipe)
assert.equal(Game.dirty(cooked.state),0)
assert.equal(cooked.state.meals.length,0)
const served=run(cooked.state,interval,locked)
assert.deepEqual(served.jobs,[['eat',recipe]])
assert.deepEqual(served.state,run(hungry,2*interval).state)
assert.equal(Game.prepared(served.state).length,0)
assert.deepEqual(served.state.meals,[recipe])
assert.ok(served.state.full>cooked.state.full)
assert.ok(Number.isFinite(served.state.dishes[0].x)&&Number.isFinite(served.state.dishes[0].z))
const two=structuredClone(cooked.state)
assert.ok(Game.act(two,'cook',recipe===0?1:0))
assert.ok(!Autonomy.allowed(two,['eat',-1]))
assert.equal(Game.prepared(run(two,interval).state).length,1)
stopped(two,'blocked',['eat',-1])
// Even an urgent autonomous meal cannot steal a manually reserved plate.
global.Tempo={auto:true}
expose('Batch','batch-work')
for(const queue of [[['eat',-1]],[['cook',12],['eat',12]],[['wood',0],['eat',recipe]]]){
 const ordered={...two,queue:structuredClone(queue)}
 Batch.before(ordered)
 assert.deepEqual(ordered.queue,queue)
 assert.equal(Autonomy.choice(ordered),null)
 stopped(ordered,'queue')
}

// Even a legal action is rolled back in full if it would cause serious harm.
// Earlier safe actions in the same interval must remain committed.
for(const fields of [{hp:26},{stress:84},{full:16},{hydration:20},{hp:1,full:0,hydration:0}]){
 stopped(camp(fields),'safety',['get',0])
}
const hazard=camp({eventSeed:34,hydration:30,water:1})
const firstDrink=run(hazard,interval)
assert.deepEqual(firstDrink.jobs,[['drink',0]])
const fall=structuredClone(firstDrink.state)
assert.ok(Game.act(fall,...Autonomy.choice(fall).job))
assert.equal(fall.incident,'fall')
const protectedRun=run(hazard,2*interval+1)
assert.deepEqual(protectedRun,{...firstDrink,reason:'safety'})
assert.equal(protectedRun.state.water,0)
assert.equal(protectedRun.state.incident,undefined)
assert.equal(hazard.water,1)
assert.deepEqual(run(rich({hp:20,hydration:10}),interval).jobs,[['drink',0]])
stopped(camp({wet:90,stress:62}),'safety',['get',3]) // A single hunt would cost more than 10 HP.
const storm=rich({turn:14,full:100,hydration:100,stress:30})
const lessons=Array.from({length:6},()=>['study',4])
const afterStorm=script(storm,[...lessons,['study',4]])
assert.deepEqual(afterStorm.jobs,lessons)
assert.equal(Clock.minutes(afterStorm.state)-Clock.minutes(storm),6*60)
assert.equal(afterStorm.state.hp,81) // Another hour in the storm would exceed 20 HP lost.
assert.equal(afterStorm.reason,'safety')
assert.deepEqual(afterStorm.state,script(storm,lessons).state)

for(let map=0;map<4;map++){
 const s=Object.assign(Game.start(map,Field.survey(map,210,0)),{eventSeed:1})
 const result=run(s,20*interval)
 assert.ok(result.jobs.length>0&&result.jobs.length<=12)
 assert.ok(!result.state.end&&result.state.hp>=s.hp-20)
 assert.ok(result.jobs.every(job=>Autonomy.allowed(s,job)))
 assert.deepEqual(result,run(s,20*interval))
}
// Existing preserves continue ageing on the same clock when asleep away.
const cellar=require('../cellar')
const stored=rich({turn:3,clockMinutes:15,full:90,hydration:90,cellar:{
  wine:{stage:'ferment',fruit:10,ready:3700},
  wineReserve:[{stage:'bottle',fruit:16,ready:1600,servings:1}],
  smoke:{stage:'smoked',food:5,servings:2},smokeReserve:[{stage:'smoked',food:4,servings:1}]
}})
const reserves=structuredClone(stored.cellar)
assert.equal(cellar.info(stored,'wine').stock.ready,0)
const afterSleep=script(stored,[['sleep',0]]).state
assert.equal(cellar.info(afterSleep,'wine').stock.ready,1)
assert.equal(cellar.info(afterSleep,'smoke').stock.total,3)
assert.deepEqual(afterSleep.cellar,reserves)
console.log('AwaySim: 30-minute actions, 12-action cap, safety, queues, resources, reachability and deterministic results across all four maps passed.')
