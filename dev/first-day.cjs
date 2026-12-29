const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const Game=require('../game'),Field=require('../field'),Skills=require('../skills')
const Guide=vm.runInNewContext(fs.readFileSync(__dirname+'/../first-camp.js','utf8')+';FirstCamp',{Game,Field,Skills})
let camps=0,boats=0,rain=0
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
    assert(Game.act(s,action,i),'invalid tutorial step '+where)
    assert(!s.end,'game over '+where)
    Guide.note(s,action)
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
   assert.equal(Guide.next(s).count,12,'guide unfinished in '+[m,seed,p.x,p.z])
   assert(s.hp>0&&s.full>0&&s.pit.length===2)
   assert(s.built.includes(0)&&s.bag.includes(7)&&s.guide.bait&&s.lastAttempt.i===2)
   assert(s.tutorialCatch&&s.lastAttempt.success&&s.lastAttempt.chance===100&&s.food[4]>0)
   assert(Skills.chance(s,2)<100)
   camps++
  }
 }
}
assert(boats&&rain)
// If the player puts the fire out before boiling, relight the existing pit.
// This leaves zero logs in the recommended camp, enough to boil on a lit fire.
Field.configure(0)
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
 const {pit,stone}=s
 assert(Game.act(s,'outFire'))
 Guide.note(s,'outFire')
 assert.equal(Game.boilReason(s),'着火が必要')
 follow('heat')
 assert.equal(s.wood,0)
 assert.equal(s.stone,stone)
 assert.equal(s.pit,pit)
 follow('boil')
 assert(s.water>0&&s.wood===0)
}
console.log({camps,boats,rain})
