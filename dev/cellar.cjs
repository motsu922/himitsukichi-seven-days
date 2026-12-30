'use strict'
const assert=require('node:assert/strict'),Game=require('../game'),Field=require('../field'),C=require('../cellar'),Clock=require('../camp-clock')
Field.configure(8154)
const start=()=>{
 const s=Object.assign(Game.start(0,Field.survey(0,210,0)),{eventSeed:1,hp:90,stress:56,wood:13,water:8,staves:1,coffeeCherry:3})
 Object.assign(s.food,{1:2,4:1,5:1,10:2,16:2})
 Object.assign(s.fresh,{4:[10],5:[10],10:[10,11],16:[10,11]})
 return s
}
function doJob(s,code){
 const prior=structuredClone(s),estimate=Game.estimate(s,'cellar',code)
 assert.deepEqual(s,prior,'A preview used supplies')
 assert.equal(C.reason(s,code),'',code)
 assert.equal(Game.act(s,'cellar',code),true,code)
 assert.equal(Clock.minutes(s)-Clock.minutes(prior),C.minutes(code))
 assert.equal(s.hp-prior.hp,estimate.hp,code)
 assert.equal(s.stress-prior.stress,estimate.stress,code)
}
function deny(s,code){
 const prior=structuredClone(s)
 assert(!Game.act(s,'cellar',code),code)
 assert.deepEqual(s,prior,'Rejected '+code)
}
function fire(s){s.pit=[1,2];s.heat=true}
const s=start()
for(const code of ['wineBottle','wineDrink','smokeFire','smokeEat','coffeeBrew','coffeeRoast','fake','constructor','toString',null,2])deny(s,code)
doJob(s,'wineStart')
assert.equal(s.staves,0)
assert.equal(s.food[16],0);assert.equal(s.food[10],2);assert.deepEqual(s.fresh[16],[])
assert.equal(C.info(s,'wine').remaining,2880)
deny(s,'wineStart')
doJob(s,'coffeeDry')
assert.equal(s.coffeeCherry,0)
deny(s,'coffeeRoast')
doJob(s,'smokeFish')
assert.equal(s.food[4],0);assert.deepEqual(s.fresh[4],[])
deny(s,'smokeMeat')
Clock.advance(s,119)
assert.equal(C.info(s,'smoke').remaining,1)
deny(s,'smokeFire')
Clock.advance(s,1)
deny(s,'smokeFire')
fire(s)
doJob(s,'smokeFire')
assert.equal(s.wood,11)
assert.equal(C.info(s,'smoke').servings,2)
assert.equal(C.info(s,'coffee').remaining,1210)
doJob(s,'smokeEat')
assert.equal(Game.mealName(s.meals.at(-1)),'魚の燻製')
assert.equal(s.scraps,1)
deny(s,'smokeEat')
assert.equal(s.cellar.smoke.servings,1)
const reset=state=>JSON.parse(JSON.stringify(state))
const skipTo=(state,at)=>{
 const s=reset(state)
 s.turn=Math.floor((at-360)/1440)*4;s.clockMinutes=0
 while(at-Clock.minutes(s)>=Clock.span(s))s.turn++
 s.clockMinutes=at-Clock.minutes(s)
 assert.equal(Clock.minutes(s),at)
 return s
}
const beans=skipTo(s,s.cellar.coffee.ready);beans.heat=false
deny(beans,'coffeeRoast')
fire(beans);doJob(beans,'coffeeRoast')
assert.equal(beans.wood,10)
deny(beans,'coffeeRoast')
deny({...beans,water:0},'coffeeBrew');deny({...beans,heat:false},'coffeeBrew')
const late=skipTo(beans,Clock.minutes(beans)+360)
const loss=state=>Game.estimate(state,'cellar','coffeeBrew').stress
assert.equal(loss(beans),loss(late)-8)
doJob(beans,'coffeeBrew')
assert.equal(beans.water,7);assert.equal(beans.scraps,1)
assert.equal(Game.dirty(beans),2)
deny(beans,'coffeeBrew')
const second=skipTo(beans,Clock.minutes(beans)+420)
doJob(second,'coffeeBrew')
assert(!second.cellar.coffee);deny(second,'coffeeBrew')
const bottle=skipTo(s,s.cellar.wine.ready)
deny(skipTo(s,s.cellar.wine.ready-1),'wineBottle')
deny({...bottle,water:0},'wineBottle')
doJob(bottle,'wineBottle');assert.equal(bottle.water,7)
deny(skipTo(bottle,bottle.cellar.wine.ready-1),'wineDrink')
const drinking=skipTo(bottle,bottle.cellar.wine.ready)
assert.equal(C.info(drinking,'wine').ageRemaining,2880)
const rich=skipTo(drinking,drinking.cellar.wine.ready+2880)
drinking.stress=rich.stress=52
doJob(drinking,'wineDrink')
doJob(rich,'wineDrink')
assert.equal(rich.stress,20);assert.equal(drinking.stress,32)
deny(rich,'wineDrink')
const last=skipTo(rich,Clock.minutes(rich)+480)
doJob(last,'wineDrink');deny(last,'wineDrink')
assert(!last.cellar.wine);assert(last.cellar.barrel)
last.food[10]=2
doJob(last,'wineStart')
assert.equal(last.staves,0);assert.equal(last.cellar.wine.fruit,10)
const meat=start()
meat.cellarFruit=10
doJob(meat,'wineStart')
assert.equal(meat.cellar.wine.fruit,10);assert.equal(meat.food[16],2)
doJob(meat,'smokeMeat')
Clock.advance(meat,120)
fire(meat)
deny({...meat,wood:1},'smokeFire')
doJob(meat,'smokeFire');doJob(meat,'smokeEat')
assert.equal(Game.mealName(meat.meals[0]),'肉の燻製')
const cross=start()
cross.clockMinutes=350
doJob(cross,'wineStart')
assert.equal(C.info(cross,'wine').remaining,2880)
for(const [map,k] of [[0,16],[1,34],[2,38],[3,39]]){
 const state=start()
 state.map=map;state.food.fill(0);state.food[k]=2
 assert.equal(C.info(state,'wine').fruit,k)
 doJob(state,'wineStart')
}
console.log('Wine, fish, meat and coffee: deadlines, origins, fire, cost, stock, forecasts, flavor and dishes passed.')
