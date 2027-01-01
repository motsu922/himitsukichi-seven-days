const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const Game=require('../game.js'),FishBook=require('../fish.js'),Skills=require('../skills.js')
const Clock=require('../camp-clock.js')

// Use the actual reservation preview and camp survey without starting the renderer.
const context={Game,FishBook,Skills,structuredClone}
const scripts=['field','planner'].map(k=>fs.readFileSync(path.join(__dirname,'..',k+'.js'),'utf8'))
const {Field,Planner}=vm.runInNewContext(scripts.join('\n')+';({Field,Planner})',context)
const species=new Map(FishBook.catalog.map(v=>[v.id,v]))
assert.equal(species.size,60)
assert.equal(species.size,FishBook.catalog.length)
assert.equal(FishBook.rarity.length,5)
for(const f of species.values()){
 assert.equal(typeof FishBook.rarity[f.rarity],'string')
 assert.match(FishBook.fish(f),/^<svg\b/)
}
function camp(map,rod,near){
 const [x,z]=Field.nodes(map)[4]
 const site=near?Field.survey(map,x+78,z):Field.survey(map,397,130)
 assert.equal(site.err,'')
 const s=Game.start(map,site)
 // Three dry, successful casts with or without a rod. Manaus gets rain on day one.
 s.turn=map===3?16:0
 s.eventSeed=[19,4,4,2][map]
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
function checkCasts(before,s,misses,success){
 const a=s.lastAttempt
 assert.equal(a.i,2)
 assert.equal(a.turn,before.turn)
 assert.equal(a.success,success)
 const timing=Game.timing(before,'get',2)
 assert.equal(a.minute,before.clockMinutes||0)
 assert.equal(timing.work+timing.rhythm.saved,45+15*(a.casts.length-1))
 assert.equal(Clock.minutes(s)-Clock.minutes(before),timing.work+timing.travel)
 assert.equal(a.casts.length,misses+Number(success))
 assert.equal(s.worms,before.worms-a.casts.length)
 assert.equal(s.traffic.get2,(before.traffic?.get2||0)+1)
 assert.equal(s.fishCount||0,(before.fishCount||0)+Number(success))
 if(!success)assert.equal(s.worms,0)
 const xp=before.skills?.[2]||0
 let gained=0
 for(const [j,cast] of a.casts.entries()){
  const hit=j===misses
  assert.equal(cast.success,hit)
  assert.equal(cast.remaining,before.worms-j-1)
  assert.equal(cast.gained,hit?0:Math.min(30,900-xp-gained))
  gained+=cast.gained
  assert.equal(cast.total,cast.caught)
  if(hit){
   assert(Number.isInteger(cast.caught)&&cast.caught>=1&&cast.caught<=3)
   checkCatch(s,cast.fish)
   assert.equal(cast.fish.id,s.lastFishId)
   assert.equal(cast.fish.length,s.lastFish)
  }else{
   assert.equal(cast.caught,0)
   assert.equal(cast.fish,null)
  }
 }
 assert.equal(a.gained,gained)
 assert.equal(s.skills?.[2]||0,xp+gained)
 assert.equal(a.caught,a.casts.at(-1).caught)
 assert.equal(s.food[4],before.food[4]+a.caught)
 const book=structuredClone(before.fishBook||{})
 const fishList=Array.from({length:a.caught},(_,i)=>{
  const {id,length}=FishBook.roll(before,i),prior=book[id]
  const first=!prior,record=!first&&length>prior.best
  book[id]={count:(prior?.count||0)+1,best:Math.max(prior?.best||0,length)}
  return {id,length,record,first}
 })
 assert.deepEqual(a.fishList,fishList)
 assert.deepEqual(s.lastFishing,{fishList,caught:a.caught,casts:a.casts.length,gained,remaining:s.worms,turn:before.turn,map:before.map})
 assert.deepEqual(JSON.parse(JSON.stringify(s)).lastFishing,s.lastFishing)
 if(success)assert.deepEqual(s.fishBook,book)
 const expires=s.turn+[5,3,8,3][s.map]
 assert.deepEqual(s.fresh[4],[...before.fresh[4],...Array(a.caught).fill(expires)])
 if(!success){
  for(const k of ['fishBook','lastFish','bestFish','lastFishId'])assert.deepEqual(s[k],before[k])
 }
}
function verifyTrip(map,rod,near){
 const s=context.s=camp(map,rod,near)
 assert.equal(Game.sources(s)[2][4],3)
 s.queue=[['get',2],['get',2],['get',2]]
 const before=JSON.stringify(s),preview=Planner.simulate()
 assert(!preview.blocked)
 assert.equal(JSON.stringify(Planner.simulate().p),JSON.stringify(preview.p))
 assert.equal(JSON.stringify(s),before,'forecast changed live catch records')
 const expected={}
 for(let turn=0;turn<3;turn++){
  const snapshot=JSON.stringify(s),initial=JSON.parse(snapshot)
  assert.equal(Game.timing(s,'get',2).work,[45,40,36][turn])
  assert(Game.act(s,'get',2))
  checkCasts(initial,s,0,true)
  const fish=Array.from({length:s.lastAttempt.caught},(_,i)=>FishBook.roll(initial,i))
  assert.equal(JSON.stringify(initial),snapshot,'rolling a fish mutated the save')
  assert.deepEqual(fish[0],FishBook.roll(JSON.parse(snapshot)))
  assert.deepEqual(s.lastAttempt.casts[0].fish,fish.reduce((a,b)=>a.length>=b.length?a:b))
  for(const f of fish){
   checkCatch(s,f)
   const row=expected[f.id]??={count:0,best:0}
   row.count++;row.best=Math.max(row.best,f.length)
  }
  assert.equal(Skills.xp(s,2),0)
  assert.equal(s.fishCount,turn+1)
  assert.equal(s.lastFish,Math.max(...fish.map(f=>f.length)))
  assert(fish.some(f=>f.length===s.lastFish&&f.id===s.lastFishId))
  assert.equal(s.bestFish,Math.max(...Object.values(expected).map(row=>row.best)))
  assert.deepEqual(s.fishBook,expected)
  assert.equal(s.food[4],Object.values(expected).reduce((n,row)=>n+row.count,0))
  assert.equal(s.fresh[4].length,s.food[4])
  assert(s.log[0].includes(species.get(s.lastFishId).name))
  assert(s.log[0].includes(s.lastFish+' cm'))
 }
 assert.equal(JSON.stringify(s),JSON.stringify(preview.p),'forecast differed from actual trip')
 assert.equal(s.worms,0)
 s.worms=1 // Night fishing needs both bait and a lantern.
 Clock.advance(s,22*60-Clock.minutes(s)%1440)
 assert.equal(Game.clockText(s),'22:00')
 assert(!s.end)
 const lit=structuredClone(s)
 s.bag=s.bag.filter(id=>id!==5)
 const night=JSON.stringify(s)
 assert.equal(Game.act(s,'get',2),false)
 assert.equal(JSON.stringify(s),night)
 assert(Game.act(lit,'get',2))
 assert.equal(lit.worms,0)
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
empty.eventSeed=2
empty.worms=0
const noBait=JSON.stringify(empty)
assert(!Game.act(empty,'get',2))
assert.equal(JSON.stringify(empty),noBait)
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
// A reservation, a reloaded save and the live outing must resolve identical
// casts. Spending the last worm blocks the next reservation, never this one.
function verifyRetries(s,misses,success){
 context.s=s
 s.queue=[['get',2]]
 if(!success)s.queue.push(['get',2])
 const snapshot=JSON.stringify(s),before=JSON.parse(snapshot)
 const preview=Planner.simulate(),estimate=Game.estimate(s,'get',2)
 const n=misses+Number(success)
 assert.equal(Skills.castCount(s),n)
 assert.equal(preview.rows[0].minutes,Game.workMinutes({...s,worms:1},'get',2)+15*(n-1))
 assert.equal(preview.rows[0].impact.time,estimate.time)
 assert.equal(preview.blocked,!success)
 if(!success)assert.match(preview.rows[1].error,/エサ/)
 assert.equal(JSON.stringify(Planner.simulate().p),JSON.stringify(preview.p))
 assert.equal(JSON.stringify(s),snapshot)
 assert(Game.act(s,'get',2))
 checkCasts(before,s,misses,success)
 assert.equal(s.lastAttempt.level,Skills.level(s,2))
 assert.equal(s.lastAttempt.xp,Skills.xp(s,2))
 assert.equal(s.log.length,before.log.length+1)
 assert(s.log[0].includes(n+'投'))
 if(!success)assert.match(s.log[0],/エサ切れ/)
 assert.equal(estimate.hp,s.hp-before.hp)
 assert.equal(estimate.stress,s.stress-before.stress)
 assert.equal(estimate.slots,s.turn-before.turn)
 assert.equal(estimate.minutes,Clock.minutes(s)-Clock.minutes(before))
 assert.equal(JSON.stringify(s),JSON.stringify(preview.p))
 const replay=JSON.parse(snapshot)
 assert(Game.act(replay,'get',2))
 assert.equal(JSON.stringify(replay),JSON.stringify(s))
 // Looking up the result twice at the same minute must be idempotent.
 const sameTurn=structuredClone(before),result=Skills.fishTrip(sameTurn)
 const resolved=structuredClone(sameTurn)
 assert.strictEqual(Skills.fishTrip(sameTurn),result)
 assert.deepEqual(sameTurn,resolved)
 assert.equal(sameTurn.worms,s.worms)
 assert.equal(result.gained,s.lastAttempt.gained)
 assert.equal(result.caught,s.lastAttempt.caught)
 if(!success){
  const ended=JSON.stringify(s)
  assert(!Game.act(s,'get',2))
  assert.equal(JSON.stringify(s),ended)
 }
 return s.lastAttempt
}
{
 const retry=(eventSeed,worms,xp=0)=>Object.assign(camp(0,false,false),{eventSeed,worms,skills:{2:xp}})
 assert.equal(verifyRetries(retry(1,3),0,true).caught,2)
 const hit=verifyRetries(retry(13,3),1,true)
 assert.equal(hit.caught,1)
 assert.equal(hit.gained,30)
 assert.equal(hit.casts.at(-1).remaining,1)
 // Same stream with one, three, four and six worms. Only the fourth cast
 // lands a catch, and having more bait must never extend the trip past it.
 verifyRetries(retry(41,1),1,false)
 const previous=retry(41,3)
 Object.assign(previous,{fishCount:1,bestFish:31,lastFish:31,lastFishId:'yamame',fishBook:{yamame:{count:1,best:31}}})
 previous.lastFishing={fishList:[{id:'yamame',length:31,record:false,first:true}],caught:1,casts:1,gained:0,remaining:3,turn:0,map:0}
 const empty=verifyRetries(previous,3,false)
 assert.equal(empty.gained,90)
 assert.deepEqual(previous.lastFishing.fishList,[])
 const last=verifyRetries(retry(41,4),3,true)
 const early=verifyRetries(retry(41,6),3,true)
 assert.equal(last.caught,3)
 assert.equal(early.caught,3)
 assert.equal(early.casts.at(-1).remaining,2)
 assert.deepEqual(last.casts.at(-1).fish,early.casts.at(-1).fish)
 // A missed cast can level fishing immediately. Awards stop at 900 XP.
 const level=verifyRetries(retry(7,3,80),1,true)
 assert.equal(level.level,2)
 assert.deepEqual(level.casts.map(c=>c.chance),[60,64])
 const cap=verifyRetries(retry(122,5,890),2,true)
 assert.equal(cap.level,10)
 assert.deepEqual(cap.casts.map(c=>c.gained),[10,0,0])
 const lesson=camp(0,true,false)
 lesson.eventSeed=13
 lesson.guide={open:true,night:true,chair:true,table:true,rod:true,bait:true}
 const first=verifyRetries(lesson,0,true)
 assert(first.tutorial&&lesson.tutorialCatch)
 assert.equal(first.chance,100)
 assert.equal(first.casts[0].chance,100)
 assert.equal(lesson.worms,2)
 assert.equal(Skills.chance(lesson,2),68)
}
// Two catches of the same species on one cast. Only the larger one sets a
// new species record, independently of the all-time longest fish or a tie.
{
 const s=Object.assign(camp(0,false,false),{eventSeed:41,worms:4,fishCount:50,bestFish:140})
 const [a,b,c]=[0,1,2].map(i=>FishBook.roll(s,i))
 assert(a.id===b.id&&a.length<b.length&&c.id!==a.id)
 s.fishBook={[c.id]:{count:1,best:c.length}}
 const before=structuredClone(s)
 assert(Game.act(s,'get',2))
 checkCasts(before,s,3,true)
 assert.deepEqual(s.lastAttempt.fishList.map(f=>[f.first,f.record]),[[true,false],[false,true],[false,false]])
 assert.equal(s.bestFish,140)
 const latest=structuredClone(s.lastFishing)
 assert(Game.act(s,'get',3))
 assert.equal(s.lastAttempt.i,3)
 assert.deepEqual(s.lastFishing,latest)
}
// Hunting still resolves one attempt per outing and never uses fishing bait.
{
 const s=context.s=camp(0,false,false)
 const i=3
 s.eventSeed=13
 s.queue=[['get',i],['get',i],['get',i]]
 const preview=Planner.simulate()
 assert(!preview.blocked)
 for(let k=1;k<=3;k++){
  const before=Clock.minutes(s),timing=Game.timing(s,'get',i)
  assert(Game.act(s,'get',i))
  assert.equal(Clock.minutes(s)-before,[90,81,72][k-1]+timing.travel)
  assert.equal(s.lastAttempt.success,false)
  assert.equal(Skills.xp(s,i),k*Skills.failureXP)
  assert.equal(s.worms,3)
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
  const trial={...s,eventSeed,worms:1}
  if((i===2?Skills.fishTrip(trial):Skills.attempt(trial,i)).success)wins++
 }
 const p=rate/100
 assert(Math.abs(wins/n-p)<5*Math.sqrt(p*(1-p)/n))
}
console.log('Fishing forecasts, retries, XP, bait limits, 60 species, food and records passed')
