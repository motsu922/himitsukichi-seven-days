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
    const {action,i}=Guide.next(s)
    if(!action)break
    if(action==='gear'&&i===9)boats++
    if(Skills.raining(s))rain++
    const where=[m,seed,p.x,p.z,s.turn,action,i]
    assert(Game.act(s,action,i),'invalid tutorial step '+where)
    assert(!s.end,'game over '+where)
    Guide.note(s,action)
   }
   assert.equal(Guide.next(s).count,11,'guide unfinished in '+[m,seed,p.x,p.z])
   assert(s.built.includes(0)&&s.bag.includes(7)&&s.guide.bait&&s.lastAttempt.i===2)
   assert(s.tutorialCatch&&s.lastAttempt.success&&s.lastAttempt.chance===100&&s.food[4]>0)
   assert(Skills.chance(s,2)<100)
   camps++
  }
 }
}
assert(boats&&rain)
console.log({camps,boats,rain})
