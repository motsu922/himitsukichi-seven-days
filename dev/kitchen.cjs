'use strict'
const assert=require('node:assert/strict')
const Game=require('../game'),Clock=require('../camp-clock')
const Kitchen=require('../kitchen'),caption=require('../kitchen-locale')
const operations=new Set(('wash peel trim cut fillet score grate crush mash mix season shape wrap skewer open drain pour '+
  'boil blanch simmer stir steam cover grill flip sear saute toast bake smoke dry cool rest press strain sauce garnish serve pack').split(' '))

// A rested camper with a lit hearth can prepare every recipe. Run each order
// on its own copy to avoid satiety, skill changes or repeating the previous dish.
const camp=Object.assign(Game.start(0),{
  eventSeed:1,skills:{6:900},wood:12,water:8,pit:[1,2],serial:3,heat:true,full:55,
  layout:[{type:'slatCounter'}]
})
camp.food.fill(20)

function checkOrder(op,i,needs,minutes,name){
  const state=structuredClone(camp),start=Clock.minutes(state)
  const estimate=Game.estimate(state,op,i)
  assert.ok(!estimate.unavailable,name)
  assert.equal(estimate.minutes,minutes,name)
  assert.equal(Game.workMinutes(state,op,i),minutes,name)
  assert.deepEqual(state,camp,name+' estimate mutated the save')
  assert.ok(Game.act(state,op,i),name)
  assert.equal(Clock.minutes(state)-start,minutes,name+' clock')
  assert.deepEqual(state.food,camp.food.map((amount,id)=>amount-(needs[id]||0)),name+' ingredients')
  assert.deepEqual(state.meals,[],name+' no meal before serving')
  assert.deepEqual(state.prepared.map(p=>p.id),op==='pack'?[]:[i],name+' ready plates')
  if(op!=='pack'){
    assert.equal(state.prepared[0].cookedAt,Clock.minutes(state))
    assert.ok(Game.act(state,'eat',i))
    assert.deepEqual(state.meals,[i],name+' served meal')
  }
  assert.deepEqual(state.portable,op==='pack'?[i]:[],name+' portable')
  assert.equal(Kitchen.skill(state,i,op==='pack').xp,1,name+' learned once, including when eaten')
  assert.equal(Kitchen.skill(state,i,op!=='pack').xp,0,name+' distinct portable and dish skills')
}

function checkPlan(plan,tasks,name){
  assert.ok(Number.isFinite(plan.duration)&&plan.duration>0,name)
  assert.equal(plan.steps.length,tasks.length,name)
  assert.equal(plan.at(-1).step.k,0,name)
  assert.equal(plan.at(-1).v,0,name)
  const prior={}
  let end=0
  for(const [k,step] of plan.steps.entries()){
    const {op,ids,label,from,to,before}=step
    assert.equal(step.k,k,name)
    assert.deepEqual([op,ids,label],tasks[k],name)
    assert.deepEqual(before,prior,name+' ingredient state at '+label)
    assert.equal(from,end,name+' gap at '+label)
    assert.ok(to>from&&to<=plan.duration,name)
    const sample=plan.at((from+to)/(2*plan.duration))
    assert.equal(sample.step.k,k,name)
    assert.ok(Math.abs(sample.v-.5)<1e-8,name)
    for(const id of ids)prior[id]={...prior[id],[op]:true,hot:prior[id]?.hot||Kitchen.heat.has(op)}
    end=to
  }
  assert.equal(end,plan.duration,name)
  assert.equal(plan.at(1).step.k,tasks.length-1,name)
  assert.equal(plan.at(2).v,1,name)
}

assert.equal(Game.rations.length,9)
assert.equal(Game.mealName(-9),'魚の干物')
const driedFish=Kitchen.recipe(8,true).slice(1).map(([op])=>op)
assert.ok(driedFish.includes('grill')&&driedFish.indexOf('dry')>driedFish.indexOf('grill'))
assert.ok(!driedFish.includes('smoke'))
// Process one of two fish and reload the next morning. Only the raw fish
// still has a freshness deadline. Both kinds of preserved fish are edible.
for(const id of [2,8]){
  const saved=structuredClone(camp)
  saved.food[4]=2
  saved.fresh[4]=[2,2]
  assert.ok(Game.act(saved,'pack',id))
  assert.deepEqual(saved.fresh[4],[2])
  const next=JSON.parse(JSON.stringify(saved))
  next.turn=4
  assert.ok(Game.act(next,'rest',0))
  assert.equal(next.food[4],0)
  assert.deepEqual(next.portable,[id])
  next.full=20
  const held=JSON.parse(JSON.stringify({...next,holdPreserves:true}))
  assert.ok(Game.act(held,'rest',0))
  assert.equal(Game.reserved(held),1)
  held.portable.push(0)
  assert.ok(Game.act(held,'rest',0))
  assert.deepEqual(held.portable,[id])
  held.full=21
  held.holdPreserves=false
  assert.ok(Game.act(held,'rest',0))
  assert.deepEqual(held.portable,[])
  assert.ok(Game.act(next,'rest',0))
  assert.deepEqual(next.portable,[])
  assert.deepEqual(next.meals,[-1-id])
}
let steps=0
for(const packed of [false,true]){
  const catalog=packed?Game.rations:Game.recipes
  assert.equal(Kitchen.recipe(catalog.length,packed),undefined)
  for(const [i,[title,needs,,,hot]] of catalog.entries()){
    const name=(packed?'pack ':'cook ')+i+' '+title
    assert.ok(Kitchen.recipe(i,packed),name)
    const [base,...tasks]=Kitchen.recipe(i,packed)
    assert.ok(Number.isInteger(base)&&base>=2&&base<=90,name)
    const minutes=Kitchen.minutes(i,packed)
    assert.equal(minutes,Math.ceil(base*1.3+tasks.length*1.5),name)
    assert.ok(tasks.length>=2,name)
    assert.equal(tasks.some(([op])=>Kitchen.heat.has(op)),!!hot,name+' heat')
    const check=packed?Game.ration:Game.dish
    assert.equal(check({...camp,heat:false},i).err,hot?'着火が必要':'',name+' fire requirement')
    assert.equal(check({...camp,layout:[]},i).err,Kitchen.needsSpace(i,packed)?'調理台が必要':'',name+' work surface')
    assert.equal(check({...camp,layout:[{type:'custom',role:'desk'}]},i).err,'',name+' table')
    assert.equal(tasks.at(-1)[0],packed?'pack':'serve',name)
    assert.deepEqual(new Set(tasks.at(-1)[1]),new Set(Object.keys(needs).map(Number)),name+' final ingredients')
    for(const [k,[op,ids,label]] of tasks.entries()){
      assert.ok(operations.has(op),name+' '+op)
      if(k<tasks.length-1)assert.ok(op!=='serve'&&op!=='pack',name)
      assert.ok(Array.isArray(ids)&&ids.length&&new Set(ids).size===ids.length,name)
      for(const id of ids)assert.ok(Number.isInteger(id)&&Game.foods[id]&&needs[id]>0,name+' '+label)
      assert.match(label,/[ぁ-んァ-ヶ一-龥]/u,name)
      assert.equal(label.trim(),label,name)
      assert.equal(caption(op,label),label,name)
    }
    steps+=tasks.length
    const plan=Kitchen.plan(i,packed)
    checkPlan(plan,tasks,name)
    assert(plan.steps.every(step=>step.to-step.from>=3.4),name)
    const trained=structuredClone(camp)
    for(let j=0;j<12;j++)Kitchen.practice(trained,i,packed)
    const skilled=Kitchen.plan(i,packed,false,trained)
    assert.equal(Kitchen.skill(trained,i,packed).xp,10,name)
    assert.equal(Kitchen.skill(trained,(i+1)%catalog.length,packed).xp,0,name)
    assert.equal(Game.estimate(trained,packed?'pack':'cook',i).minutes,Math.round(minutes*.6),name)
    assert(skilled.duration<plan.duration&&skilled.duration>=plan.duration*.8-1e-6,name)
    assert(skilled.steps.every(step=>step.to-step.from>2.7),name)
    checkOrder(packed?'pack':'cook',i,needs,minutes,name)
    if(packed)continue
    const slow=Kitchen.plan(i,false,true),slowMinutes=Kitchen.minutes(i,false,true)
    assert.ok(slowMinutes>minutes&&slow.duration>plan.duration,name)
    checkPlan(slow,tasks,name+' savor')
    checkOrder('savor',i,needs,slowMinutes,name+' savor')
  }
}
const pupil=structuredClone(camp)
pupil.food.fill(0)
assert(!Game.act(pupil,'cook',0))
assert.equal(pupil.recipeSkill,undefined)
pupil.food.fill(99)
for(let j=0;j<12;j++){
  const s=JSON.parse(JSON.stringify(pupil))
  const op=j%2?'savor':'cook',start=Clock.minutes(s)
  const quote=Game.estimate(s,op,0)
  const expected=Math.round((op==='savor'?36:16)*(100-4*Math.min(j,10))/100)
  assert.equal(quote.minutes,expected)
  assert(Game.act(s,op,0))
  assert.equal(Clock.minutes(s)-start,expected)
  assert.equal(s.prepared[0].cookedAt,Clock.minutes(s))
  assert.equal(Kitchen.skill(s,0).xp,Math.min(j+1,10))
  pupil.recipeSkill=s.recipeSkill
}
try{
  for(const language of ['en','zh','ko','th','pt']){
    global.YaeiLocale={language}
    for(const op of operations)assert.ok(caption(op,'')?.trim(),language+' '+op)
  }
}finally{delete global.YaeiLocale}
console.log('Kitchen OK',Game.recipes.length,'recipes',Game.rations.length,'portable meals',steps,'steps')
