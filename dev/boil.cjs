'use strict'
const assert=require('node:assert/strict')
const Game=require('../game'),Will=require('../will'),BBQ=require('../barbecue'),Layout=require('../layout')
function camp(extra={}){
 const s=Object.assign(Game.start(0),{eventSeed:1,wood:4,raw:10,pit:[1,2],serial:3},extra)
 s.food[2]=2
 return s
}
function denied(s,act){
 const before=structuredClone(s)
 assert.equal(act(s),false)
 assert.deepEqual(s,before)
}
function noBoil(s,why){
 assert.equal(Game.boilReason(s),why)
 denied(s,t=>Game.act(t,'boil',0))
}
for(const stove of [false,true]){
 const s=camp({pit:null,stone:2,stones:[1,2]})
 if(stove)s.bag.push(0)
 noBoil(s,'火床が必要')
 noBoil({...s,heat:true},'火床が必要')
 assert(Game.act(s,'heat',0))
 assert.deepEqual(s.pit,[1,2])
 assert(Game.act(s,'outFire',0))
 noBoil(s,'着火が必要')
 s.embers=1
 noBoil(s,'着火が必要')
}
// Ignition pays for the fire. Boiling up to 6 L per batch consumes no extra
// logs and cannot discard untreated water when the clean tank fills up.
{
 const s=camp({wood:2})
 assert(Game.act(s,'heat',0))
 assert.equal(s.wood,0)
 const boil=(raw,water)=>{
  assert.equal(Game.boilReason(s),'')
  assert(Game.act(s,'boil',0))
  assert.deepEqual([s.raw,s.water,s.heat,s.wood,s.turn],[raw,water,true,0,0])
 }
 boil(4,6)
 boil(0,10)
 noBoil(s,'未処理の水が必要')
 s.raw=14
 boil(8,16)
 boil(4,20)
 noBoil(s,'飲み水が満杯')
 s.water=19
 boil(3,20)
 noBoil(s,'飲み水が満杯')
}

// The camper can relight an existing pit but must never spend the player's
// stones on construction. Look-ahead must leave the live camp untouched.
function intention(s){
 const before=structuredClone(s),job=Will.choose(s)?.job
 assert.deepEqual(s,before)
 return job
}
{
 const s=camp({hydration:21,pit:null,stone:2,stones:[1,2]})
 assert(!['heat','boil'].includes(intention(s)?.[0]))
 s.pit=s.stones.splice(0,2);s.stone=0
 for(const a of ['heat','boil','drink']){
  const job=intention(s)
  assert.deepEqual(job,[a,0])
  assert(Game.act(s,...job))
 }
 assert.equal(s.hydration,59)
 assert.equal(s.water,5)
}

function wind(turn,walls){
 const s=camp({turn,hydration:21})
 s.layout=Array.from({length:walls},(_,i)=>({type:'wall',x:i-2,z:3,r:0}))
 return s
}
assert.equal(Game.fireShelter,45)
const gale='強風で火気休止'
for(const n of [0,2,3,4]){
 const s=wind(10,n),blocked=n<3
 s.layout.push({type:'table',x:-4,z:0,r:0}) // Slice the dried potatoes.
 assert.equal(Game.protect(s)[1],25+8*n)
 assert(Game.hazard(s).gale)
 assert.equal(Game.hazard(s).fireBlocked,blocked)
 assert.equal(Game.hearth(s).reason,blocked?gale:'')
 if(blocked){
  assert(!['heat','boil'].includes(intention(s)?.[0]))
  denied(s,t=>Game.act(t,'heat',0))
  // A stale flame flag in an old save must not bypass fire safety.
  s.heat=true
 }else{
  assert.deepEqual(intention(s),['heat',0])
  assert(Game.act(s,'heat',0))
  assert.deepEqual(intention(s),['boil',0])
 }
 assert.equal(Game.boilReason(s),blocked?gale:'')
 assert.equal(Game.dish(s,1).err,blocked?gale:'')
 assert.equal(Game.ration(s,1).err,blocked?gale:'')
 assert.equal(BBQ.ready(s),blocked?gale:'')
 for(const act of [t=>Game.act(t,'boil',0),t=>Game.act(t,'cook',1),
                   t=>Game.act(t,'pack',1),t=>BBQ.serve(t,[2],'done')]){
  if(blocked)denied(s,act)
  else assert(act(structuredClone(s)))
 }
}
// A windbreak and a dry shelter do not keep rain off the fire. A tarp over it does.
{
 const s=wind(14,6)
 s.tentAt=-1
 assert(Game.hazard(s).gale&&Game.hazard(s).soaked)
 assert(Game.climate(s).rain>65)
 assert.equal(Game.hearth(s).reason,Game.wetFire)
 denied(s,t=>Game.act(t,'heat',0))
 s.built=[0,1]
 assert(Game.climate(s).rain<=65&&Game.hazard(s).soaked)
 assert.equal(Game.hearth(s).reason,Game.wetFire)
 denied(s,t=>Game.act(t,'heat',0))
 s.layout=s.layout.filter(p=>p.type!=='wall')
 s.layout.push(Layout.overFire(Layout.initial(s),'tarp',s.site))
 assert(Game.act(s,'heat',0))
 assert(Game.act(s,'boil',0))
}

// A weather change or a wall edit can expose flames or embers.
for(const n of [2,3]){
 const s=wind(9,n)
 s.clockMinutes=245 // 16:05, leaving ten minutes for lighting and 45 for rest.
 assert(!Game.hazard(s).gale)
 assert(Game.act(s,'heat',0))
 assert.equal(Game.clockText(s),'16:15')
 assert(s.heat&&!Game.hazard(s).gale)
 assert(Game.act(s,'rest',0))
 assert.equal(Game.clockText(s),'17:00')
 assert.equal(s.turn,10)
 assert.equal(s.embers,n===3?1:0)
 assert.equal(!!s.putOut,n===2)
}
for(const embers of [0,1]){
 const s=wind(10,3)
 s.heat=!embers;s.embers=embers
 const lit=structuredClone(s)
 Game.checkWind(s)
 assert.deepEqual(s,lit)
 s.layout.pop()
 Game.checkWind(s)
 assert(!s.heat&&!s.embers&&s.putOut)
 assert.match(s.log[0],/強風/)
 const out=structuredClone(s)
 Game.checkWind(s)
 assert.deepEqual(s,out)
}
console.log('Boiling, autonomous relighting, fire shelter, rain and extinguishing OK')
