const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const Game=require('../game.js'),FishBook=require('../fish.js'),Skills=require('../skills.js')

// Use the actual reservation preview and camp survey without starting the renderer.
const context={Game,FishBook,Skills,structuredClone}
const scripts=['field','planner'].map(k=>fs.readFileSync(path.join(__dirname,'..',k+'.js'),'utf8'))
const {Field,Planner}=vm.runInNewContext(scripts.join('\n')+';({Field,Planner})',context)
const species=new Map(FishBook.catalog.map(v=>[v.id,v]))
assert.equal(species.size,60)
assert.equal(species.size,FishBook.catalog.length)
function camp(map,rod,near){
 const [x,z]=Field.nodes(map)[4]
 const site=near?Field.survey(map,x+78,z):Field.survey(map,397,130)
 assert.equal(site.err,'')
 const s=Game.start(map,site)
 // Three dry, successful casts with or without a rod. Manaus gets rain on day one.
 s.turn=map===3?16:0
 s.eventSeed=map===3?2:8
 s.worms=3
 if(rod)s.bag.push(7)
 return s
}
function checkCatch(s,fish){
 const entry=species.get(fish.id)
 assert.equal(entry.map,s.map)
 assert.equal(entry.rarity,fish.rarity)
 assert.ok(Number.isInteger(fish.length)&&fish.length>=entry.min&&fish.length<=entry.max)
}
function verifyTrip(map,rod,near){
 const s=context.s=camp(map,rod,near)
 const count=1+Number(map===1)+Number(near)+2*Number(rod)
 assert.equal(Game.sources(s)[2][4],count)
 s.queue=[['get',2],['get',2],['get',2]]
 const before=JSON.stringify(s),preview=Planner.simulate()
 assert(!preview.blocked)
 assert.equal(JSON.stringify(Planner.simulate().p),JSON.stringify(preview.p))
 assert.equal(JSON.stringify(s),before,'forecast changed live catch records')
 const expected={}
 for(let turn=0;turn<3;turn++){
  const initial=JSON.stringify(s)
  const fish=Array.from({length:count},(_,i)=>FishBook.roll(s,i))
  assert.equal(JSON.stringify(s),initial,'rolling a fish mutated the save')
  assert.deepEqual(fish[0],FishBook.roll(JSON.parse(initial)))
  for(const f of fish){
   checkCatch(s,f)
   const row=expected[f.id]??={count:0,best:0}
   row.count++;row.best=Math.max(row.best,f.length)
  }
  assert(Game.act(s,'get',2))
  assert.equal(s.lastAttempt.success,true)
  assert.equal(Skills.xp(s,2),0)
  assert.equal(s.fishCount,turn+1)
  assert.equal(s.lastFish,Math.max(...fish.map(f=>f.length)))
  assert(fish.some(f=>f.length===s.lastFish&&f.id===s.lastFishId))
  assert.equal(s.bestFish,Math.max(...Object.values(expected).map(row=>row.best)))
  assert.deepEqual(s.fishBook,expected)
  assert.equal(s.food[4],(turn+1)*count)
  assert.equal(s.fresh[4].length,s.food[4])
  assert(s.log[0].includes(species.get(s.lastFishId).name))
  assert(s.log[0].includes(s.lastFish+' cm'))
 }
 assert.equal(JSON.stringify(s),JSON.stringify(preview.p),'forecast differed from actual trip')
 const night=JSON.stringify(s)
 assert.equal(Game.act(s,'get',2),false)
 assert.equal(JSON.stringify(s),night)
}
function verifySpecies(map){
 // Start from a pre-guide save. Every species, including a very rare catch,
 // must be obtainable via the game and preserve the earlier overall record.
 const seen=new Set()
 for(let i=0;i<10000&&seen.size<15;i++){
  const s=Game.start(map,Field.survey(map,270+i%210,-60+Math.floor(i/210)))
  s.eventSeed=8
  delete s.fishBook
  s.fishCount=13;s.bestFish=140;s.worms=1
  const expected=FishBook.roll(s)
  if(seen.has(expected.id))continue
  assert(Game.act(s,'get',2))
  assert.equal(s.fishCount,14)
  assert.equal(s.bestFish,Math.max(140,s.lastFish))
  assert.ok(s.fishBook[expected.id].count>0)
  if(expected.rarity===4)assert.match(s.log[0],/超レア/)
  seen.add(expected.id)
 }
 assert.equal(seen.size,15)
}
function distribution(map,rod){
 // Fixed samples avoid flaky tests and exercise many different valid camps.
 const n=40000,s=camp(map,rod,false),seen=new Set(),counts=[0,0,0,0,0]
 for(let k=0;k<n;k++){
  s.site.x=260+k%220;s.site.z=Math.floor(k/220)-90
  s.turn=k%7*4+k%3;s.fishCount=k%4
  const fish=FishBook.roll(s)
  checkCatch(s,fish)
  seen.add(fish.id);counts[fish.rarity]++
 }
 assert.equal(seen.size,15)
 for(const [rarity,chance] of [[3,rod?.07:.05],[4,rod?.02:.01]]){
  const error=Math.abs(counts[rarity]/n-chance)
  assert(error<5*Math.sqrt(chance*(1-chance)/n),'unexpected rarity '+JSON.stringify({map,rod,counts}))
 }
 console.log('Map',map,rod?'rod':'basic','rare / super rare',...counts.slice(3).map(c=>(100*c/n).toFixed(2)+'%'))
}
for(let map=0;map<4;map++){
 verifySpecies(map)
 for(const rod of [false,true]){
  for(const near of [false,true])verifyTrip(map,rod,near)
  distribution(map,rod)
 }
}
const empty=camp(0,false,false)
empty.worms=0
assert(!Game.act(empty,'get',2))
assert(Game.act(empty,'worms',0))
assert.equal(empty.worms,3)
assert(Game.act(empty,'get',2))
assert.equal(empty.worms,2)
for(const [map,turn] of [[0,14],[2,8]]){
 const flood=camp(map,true,false)
 flood.turn=turn
 // Snow alone permits fishing. A swollen river still prevents it.
 assert.equal(Skills.raining(flood),map===0)
 assert(Game.hazard(flood).river)
 const before=JSON.stringify(flood)
 assert.equal(Game.act(flood,'get',2),false)
 assert.equal(JSON.stringify(flood),before)
}
// A completed but unsuccessful outing uses its bait and time, never its yield.
for(const i of [2,3]){
 const s=context.s=camp(0,false,false)
 s.eventSeed=i===2?14:4
 s.queue=[['get',i],['get',i],['get',i]]
 const preview=Planner.simulate()
 assert(!preview.blocked)
 for(let k=1;k<=3;k++){
  assert(Game.act(s,'get',i))
  assert.equal(s.turn,k)
  assert.equal(s.lastAttempt.success,false)
  assert.equal(Skills.xp(s,i),k*Skills.failureXP)
  assert.equal(s.worms,i===2?3-k:3)
  assert.equal(s.food[i+2],0)
  assert.equal(s.fresh[i+2].length,0)
  assert.equal(s.fishCount||0,0)
 }
 assert.equal(JSON.stringify(s),JSON.stringify(preview.p))
}
// Success rate is independent from rarity conditional on a successful cast.
for(const [i,rod,rate] of [[2,false,60],[2,true,68],[3,false,50]]){
 const s=camp(0,rod,false),n=10000
 assert.equal(Skills.chance(s,i),rate)
 let wins=0
 for(let eventSeed=0;eventSeed<n;eventSeed++){
  if(Skills.attempt({...s,eventSeed},i).success)wins++
 }
 const p=rate/100
 assert(Math.abs(wins/n-p)<5*Math.sqrt(p*(1-p)/n))
}
console.log('Fishing forecasts, species, lengths, food yields and records passed')
