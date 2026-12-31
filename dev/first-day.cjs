const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const Game=require('../game'),Field=require('../field'),Skills=require('../skills'),Clock=require('../camp-clock'),Layout=require('../layout')
// The first-day route is checked without chance injuries (health.cjs has those).
require('../health.js').roll=()=>false
const Guide=vm.runInNewContext(fs.readFileSync(__dirname+'/../first-camp.js','utf8')+';FirstCamp',{Game,Field,Skills,Layout})
// Follow the same stock transfer as the editor. Only the saved plan spends
// planks, never the loose logs kept aside for the fire and the fishing rod.
function dining(s){
 const plan=Layout.initial(s),{pieces,cost}=Layout.diningLesson(s,plan)
 assert.deepEqual(pieces.map(p=>p.type).sort(),['campChair','table'])
 assert.equal(cost,8)
 assert(s.lumber>=cost)
 const layout=[...plan,...pieces]
 for(const p of layout)assert.equal(Layout.check(layout,p),'')
 const assembly=Layout.assembly(s,layout)
 assert.deepEqual(assembly.pieces.map(p=>p.type).sort(),['campChair','table'])
 assert.deepEqual(assembly.minutes,[20,30])
 assert.equal(assembly.total,50)
 const {wood:lumber,...stock}=Layout.stock(s,layout,true)
 assert.equal(s.lumber-lumber,cost)
 Object.assign(s,stock,{lumber,layout,woodVersion:2})
 Game.siteWork(s,'layout')
 Clock.advance(s,assembly.total)
}
function applyStep(s,action,i,where){
 assert.notEqual(action,'build','unexpected shelter '+where)
 if(action==='layout'){
  assert.equal(Game.healthReason(s,action,i),'')
  dining(s)
 }else{
  const {wood,lumber=0}=s
  assert(Game.act(s,action,i),'invalid tutorial step '+where)
  if(action==='process'){
   const recipe=Game.processes[i]
   assert.equal(recipe.key,'lumber')
   assert.equal(s.wood,wood-recipe.amount)
   assert.equal(s.lumber,lumber+recipe.yield)
  }
 }
 Guide.note(s,action)
 if(action==='cook'){
  const next=Guide.next(s)
  assert.equal(next.action,'eat','prepare before eating '+where)
  assert.equal(next.i,i)
 }
}
let camps=0,boats=0,rain=0,latest=0
for(const seed of [0,1,77,1102,324916,246836,123456789,2147483647]){
 Field.configure(seed)
 for(let m=0;m<4;m++){
  const site=Guide.suggest(m)
  assert(site&&!site.err&&!Field.campError(m,site))
  assert(site.d>=62&&site.d<=100)
  const legacy=[site,Field.survey(m,-391,-244),Field.survey(m,357,274)]
  for(const p of [...legacy,...legacy.map(p=>Field.closestSpots(m,structuredClone(p)))]){
   if(p.err)continue
   const s=Game.start(m,p)
   s.eventSeed=1
   Guide.start(s)
   const recommended=p.x===site.x&&p.z===site.z
   for(let step=0;step<56;step++){
    const {action,i,count,group,menu}=Guide.next(s)
    if(!action)break
    if(step<4){
     assert.equal(action,['quick','fetch','heat','boil'][step])
     assert.equal(count,step)
     if(step===0)assert.equal(i,2)
    }
    if(action==='gear'&&i===9)boats++
    if(Skills.raining(s))rain++
    const {wood,stone,water,raw}=s,pit=Game.hearth(s)
    const where=[m,seed,p.x,p.z,s.turn,action,i]
    if(recommended)assert(!['sleep','rest'].includes(action),'unnecessary wait '+where)
    if(action==='get'&&i===2)assert.equal(Skills.chance(s,2),100)
    const before=Clock.minutes(s),cost=action==='layout'?50:Game.workMinutes(s,action,i)
    applyStep(s,action,i,where)
    assert.equal(Clock.minutes(s)-before,cost,'duration '+where)
    assert(!s.end,'game over '+where)
    if(step===0)assert(s.stone>=2&&s.wood>=Game.hearth(s).cost&&s.guide.logs)
    if(step===1)assert.equal(Game.boilReason(s),'火床が必要')
    if(step===2){
     assert.equal(group,'live')
     assert.equal(menu,'fireMenu')
     assert(s.guide.fire&&s.heat&&s.pit.length===2)
     assert.equal(s.stone,stone-2)
     assert.equal(s.wood,wood-pit.cost)
     assert.equal(Game.boilReason(s),'')
    }
    if(action==='boil'){
     assert(s.guide.water&&s.water>water&&s.raw<raw)
     assert.equal(s.wood,wood)
    }
   }
   const final=Guide.next(s)
   assert.equal(final.count,13,'guide unfinished in '+[m,seed,p.x,p.z])
   assert(!final.action)
   assert(s.guide.chair&&s.guide.table)
   assert.match(final.tip,/自分だけの秘密基地.*ひととき/)
   if(recommended){
    latest=Math.max(latest,Clock.minutes(s))
    assert(Clock.minutes(s)<17*60,'expected fishing by afternoon '+[m,seed,p.x,p.z,Clock.minutes(s)])
   }
   assert(s.hp>0&&s.full>0&&s.pit.length===2)
   assert(!s.built.includes(0)&&Game.hasTent(s)&&s.bag.includes(7)&&s.guide.bait&&s.lastAttempt.i===2)
   assert(s.layout.some(p=>p.type==='campChair')&&s.layout.some(p=>p.type==='table'))
   assert(s.tutorialCatch&&s.lastAttempt.success&&s.lastAttempt.chance===100&&s.food[4]>0)
   assert(Skills.chance(s,2)<100)
   camps++
  }
 }
}
// If the player returns to the lesson on a rainy afternoon, keep them out
// of the water. At night, a sleep suggestion is useful but never required.
Field.configure(0)
{
 const s=Game.start(0,Guide.suggest(0))
 Guide.start(s)
 s.lumber=8;dining(s)
 s.turn=5;s.water=2;s.meals=[0];s.bag.push(7);s.worms=2
 Object.assign(s.guide,{logs:true,fire:true})
 Guide.note(s)
 assert(Skills.raining(s))
 assert.equal(Guide.next(s).action,'rest')
 rain++
 s.turn=7
 assert.equal(Guide.next(s).action,'sleep')
 s.turn=0
 const first=Guide.next(s)
 assert.deepEqual([first.action,first.i],['get',2])
 assert.equal(Skills.chance(s,2),100)
}
assert(boats&&rain)
// Morning logging in Japan and midday bait collecting in Brazil both
// lead to a fall. Rest must unlock milling or fishing respectively.
for(const [map,eventSeed,resume] of [[0,34,'process'],[3,257,'get']]){
 const s=Game.start(map,Field.closestSpots(map,Guide.suggest(map)))
 s.eventSeed=eventSeed
 Guide.start(s)
 let treated=false
 for(let k=0;k<22;k++){
  const {action,i}=Guide.next(s)
  if(!action)break
  const treating=action==='rest'&&s.bruisedUntil>s.turn
  applyStep(s,action,i,'after a fall '+action)
  if(treating){
   assert.equal(Guide.next(s).action,resume)
   assert(!(s.bruisedUntil>s.turn))
   treated=true
  }
 }
 assert(treated&&s.tutorialCatch&&s.turn<2)
}
// The quick mixed haul covers exactly one fire. A lit pit needs no extra
// logs to boil water, but an extinguished one needs a fresh fuel run.
{
 const s=Game.start(0,Field.closestSpots(0,Guide.suggest(0)))
 Guide.start(s)
 const follow=action=>{
  const step=Guide.next(s)
  assert.equal(step.action,action)
  assert(Game.act(s,action,step.i))
  Guide.note(s,action)
 }
 follow('quick');follow('fetch');follow('heat')
 assert.equal(s.wood,0)
 const lit=structuredClone(s)
 assert(Game.act(lit,'boil'))
 assert(lit.water>0&&lit.wood===0)
 const {pit,stone}=s
 assert(Game.act(s,'outFire'))
 Guide.note(s,'outFire')
 assert.equal(Game.boilReason(s),'着火が必要')
 follow('wood')
 const fuel=s.wood-Game.hearth(s).cost
 assert(fuel>=0)
 follow('heat')
 assert.equal(s.wood,fuel)
 assert.equal(s.stone,stone)
 assert.equal(s.pit,pit)
 follow('boil')
 assert(s.water>0&&s.wood===fuel)
}
console.log({camps,boats,rain,latestRecommended:Clock.format(latest)})
