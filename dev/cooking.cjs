'use strict'
const assert=require('node:assert/strict')
const Game=require('../game.js'),Skills=require('../skills.js'),BBQ=require('../barbecue.js')
const cooking=6
// Injuries have their own test (health.cjs); keep dish numbers exact here.
require('../health.js').roll=()=>false
function camp(xp=0){
 const s=Game.start(0)
 Object.assign(s,{eventSeed:1,water:10,heat:true,pit:[1,2],stress:54,full:50})
 s.food.fill(6)
 if(xp)s.skills={[cooking]:xp}
 return s
}
const points=s=>s.skills?.[cooking]||0
function rejected(s,attempt){
 const before=structuredClone(s)
 assert(!attempt())
 assert.deepEqual(s,before,'Rejected actions must not spend items or award practice')
}

assert.equal(Skills.label(cooking),'料理')
const newLevels=[1,2,4,8,1,3,5,10,1,2,5,6]
const snacks=new Set([12,13,16,22,30,32,49,50,53,54,57])
assert.equal(Game.recipes.length,90+newLevels.length)
assert.equal(Skills.maxLevel,10)
// Test both the recipe preview and actually serving each dish at every level.
// The original 90 IDs and their unlocks must stay accessible after an update.
for(let lv=1;lv<=10;lv++){
 const xp=(lv-1)*100,profile=camp(xp)
 // A kitchen provides a cutting surface without the dining-table stress bonus.
 profile.layout=[{type:'slatCounter',x:-3,z:3,r:0}]
 assert.equal(Skills.level(profile,cooking),lv)
 assert.equal(Skills.effect(profile,cooking),lv-1)
 for(const [i,[name,needs,,relief,hot]] of Game.recipes.entries()){
  const required=i<63?1:i<90?2+Math.floor((i-63)/3):newLevels[i-90]
  const s=structuredClone(profile),d=Game.dish(s,i)
  assert.equal(Game.recipeLevel(i),required,name)
  assert.equal(d.required,required,name)
  if(i>=90){
   assert.equal(d.liquid,Number(i>=94&&i<=97),name)
   assert.equal(d.hot,i!==98&&i!==99,name)
  }
  assert.deepEqual(s,profile)
  if(lv<required){
   assert.equal(d.err,'料理 Lv.'+required,name)
   rejected(s,()=>Game.act(s,'cook',i))
   continue
  }
  assert.equal(d.err,'',name)
  assert.equal(d.stress,-relief-(hot?3:0)-(lv-1),name)
  const quote=Game.estimate(s,'cook',i)
  assert(Game.act(s,'cook',i),name)
  assert.equal(points(s),Math.min(900,xp+20))
  assert.equal(s.stress,profile.stress+quote.stress)
  assert(quote.stress>0&&quote.hp<0&&quote.hygiene<0)
  assert.equal(s.hp,profile.hp+quote.hp)
  assert.equal(s.hygiene,profile.hygiene+quote.hygiene)
  assert.equal(s.full,profile.full)
  assert.deepEqual(s.meals,[])
  assert.deepEqual(Game.prepared(s).map(p=>p.id),[i])
  assert.equal(s.water,profile.water-d.liquid)
  for(const [id,n] of Object.entries(needs))assert.equal(s.food[id],profile.food[id]-n,name)
  assert(snacks.has(i)?d.gain<30:d.gain>=30&&d.gain<=37,name+' portion')
  assert(Game.act(s,'eat',i),name)
  assert.equal(points(s),Math.min(900,xp+20),'Eating should not earn cooking XP')
  assert.equal(s.stress,Game.settle(profile.stress+quote.stress,d.stress))
  assert.equal(s.full,profile.full+d.gain)
  assert.equal(Game.prepared(s).length,0)
  assert.deepEqual(s.meals,[i])
  rejected(s,()=>Game.act(s,'eat',i))
 }
 for(const [i,[name,,,relief]] of Game.rations.entries()){
  const s=structuredClone(profile)
  s.full=Game.rationThreshold
  const d=Game.ration(s,i)
  assert.equal(d.err,'',name)
  const load=Game.baseCost(s,'pack',i)
  assert(Game.act(s,'pack',i),name)
  assert.equal(points(s),Math.min(900,xp+10),'Immediate snacking must not reward a second meal')
  assert.deepEqual(s.meals,[-1-i])
  assert.equal(Game.portions(s),0)
  assert.equal(s.stress,Game.settle(profile.stress,-relief-(lv-1))+load.stress+(s.bruisedUntil>s.turn?4:0))
 }
}

// Earn all ten levels without injecting XP. Each threshold must survive a reload.
let learner=camp()
learner.food[0]=learner.food[1]=91
for(let n=1;n<=91;n++){
 learner.clockMinutes=0 // isolate the skill test from turnover and overnight food spoilage
 assert(Game.act(learner,'pack',0))
 assert.equal(points(learner),Math.min(900,n*10))
 assert.equal(Skills.xp(learner,cooking),Math.min(900,n*10)%100)
 assert.equal(Game.portions(learner),n)
 if(n%10===0){
  const level=1+n/10
  assert(learner.log[0].includes(Game.recipes[63+3*(level-2)][0]))
  learner=JSON.parse(JSON.stringify(learner))
  assert.equal(Skills.level(learner,cooking),level)
 }
}
assert.doesNotMatch(learner.log[0],/XP|解放/)
rejected(learner,()=>Game.act(learner,'pack',0))
const capped=camp(890)
assert(Game.act(capped,'cook',0))
assert.equal(points(capped),900)
assert.match(capped.log[0],/XP＋10/)

// Only the latest three meals count. Furniture and skill soften repetition,
// but even at the best table a repeated dish cannot lower stress.
for(const [history,change] of [[[0,1,2,3],-22],[[0],1],[[0,1,0],11],[[0,0,0],24]]){
 const s=camp(900)
 s.layout=[{type:'roundTable'},{type:'stool'}];s.meals=history
 assert.equal(Game.dish(s,0).stress,change)
 assert(Game.act(s,'cook',0))
 const served=s.stress
 assert(Game.act(s,'eat',0))
 assert.equal(s.stress,Game.settle(served,change))
}
const snack=camp(300)
snack.full=Game.rationThreshold;snack.meals=[-1]
assert(Game.act(snack,'pack',0))
assert.equal(snack.stress,54+13-3+Game.baseCost(snack,'pack',0).stress+(snack.bruisedUntil>snack.turn?4:0))
assert.equal(points(snack),310)
const savedMeal=camp(100)
assert(Game.act(savedMeal,'pack',0))
savedMeal.full=Game.rationThreshold
assert(Game.act(savedMeal,'rest',0))
assert.deepEqual(savedMeal.meals,[-1])
assert.equal(points(savedMeal),110,'Eating a stored ration grants no additional XP')

for(const [grade,change,gain] of [['done',-20,20],['perfect',-28,20],['burnt',8,0]]){
 const s=camp(400),items=[2,4]
 assert.equal(BBQ.preview(s,items,grade).stress,change)
 assert.equal(points(s),400)
 assert(BBQ.serve(s,items,grade))
 assert.equal(s.stress,Game.settle(54,change))
 assert.equal(points(s),400+gain)
 rejected(s,()=>BBQ.serve(s,items,grade))
 assert(Game.act(s,'cook',0))
 rejected(s,()=>Game.act(s,'eat',0))
}
const repeat=camp(400)
repeat.meals=['bbq:2,4']
assert.equal(BBQ.preview(repeat,[4,2],'perfect').stress,13-4)
rejected(repeat,()=>BBQ.serve(repeat,[2],'invalid'))

const student=camp()
rejected(student,()=>Game.act(student,'study',cooking))
student.turn=5
assert(Skills.canStudy(student,cooking))
assert.equal(Skills.preview(student,cooking).gain,Skills.studyXP)
assert.equal(points(student),0)
const samePeriod=structuredClone(student)
assert(Skills.study(samePeriod,cooking))
rejected(samePeriod,()=>Skills.study(samePeriod,cooking))
assert(Game.act(student,'study',cooking))
assert.equal(points(student),Skills.studyXP)
assert.equal(Game.clockText(student),'13:00')
assert(Skills.canStudy(student,cooking))
assert(Game.act(student,'study',cooking))
assert.equal(points(student),2*Skills.studyXP)
assert.equal(Game.clockText(student),'14:00')
assert.equal(student.turn,5)
const last=camp(895)
last.turn=5
assert.equal(Skills.preview(last,cooking).gain,5)
assert(Game.act(last,'study',cooking))
assert.equal(points(last),900)
assert(!Skills.canStudy(last,cooking))
rejected(last,()=>Game.act(last,'study',cooking))

// Electric cooking still awards exactly one completed dish, with no campfire.
const electric=camp()
electric.heat=false;electric.pit=null
rejected(electric,()=>Game.act(electric,'cook',1))
rejected(electric,()=>Game.act(electric,'pack',1))
const applianceCode=require('node:fs').readFileSync(require.resolve('../appliances.js'),'utf8')
const Appliances=require('node:vm').runInNewContext(applianceCode+';Appliances',{
 Game,Salvage:require('../salvage.js'),RareFurniture:require('../rare-furniture.js')
})
electric.layout=[{type:'microwave'}]
electric.wattHours=116
assert(Appliances.act(electric,'microwave:1'))
assert.equal(electric.wattHours,58)
assert.equal(points(electric),20)
assert.deepEqual(electric.meals,[])
assert(Game.act(electric,'eat',1))
assert.equal(points(electric),20)
assert.equal(electric.wattHours,58)
assert.deepEqual(electric.meals,[1])
console.log('Cooking OK: '+Game.recipes.length+' recipes × 10 levels, all rations, fatigue, BBQ, study, XP limits and reload')
