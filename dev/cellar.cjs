'use strict'
const assert=require('node:assert/strict'),Game=require('../game'),Field=require('../field'),Layout=require('../layout'),C=require('../cellar'),Clock=require('../camp-clock')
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
const beans=skipTo(s,s.cellar.coffee.ready)
// It rains that day: a tarp keeps the fire going.
beans.layout=[...(beans.layout||[]),Layout.overFire(Layout.initial(beans),'tarp',beans.site)]
beans.heat=false
deny(beans,'coffeeRoast')
fire(beans);doJob(beans,'coffeeRoast')
assert.equal(beans.wood,10)
deny(beans,'coffeeRoast')
deny({...beans,water:0},'coffeeBrew');deny({...beans,heat:false},'coffeeBrew')
const late=skipTo(beans,Clock.minutes(beans)+360)
// Compare the coffee itself without a swarm left from the smoking test.
const loss=state=>Game.estimate({...state,dishes:[],scraps:0},'cellar','coffeeBrew').stress
assert.equal(loss(beans),Game.settle(beans.stress,-21)-beans.stress)
assert.equal(loss(late),Game.settle(late.stress,-13)-late.stress)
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
for(const p of [drinking,rich]){p.scraps=0;p.dishes=[]}
doJob(drinking,'wineDrink')
doJob(rich,'wineDrink')
assert.equal(rich.stress,Game.settle(52,-32));assert.equal(drinking.stress,Game.settle(52,-20));assert(rich.stress<drinking.stress)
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

// A legacy bottle is already stored. A second batch can ferment before
// that bottle is ready, without changing its ageing clock or its fruit.
const firstWine=reset(bottle)
firstWine.cellarFruit=10
doJob(firstWine,'wineStart')
assert.deepEqual(firstWine.cellar.wineReserve,[bottle.cellar.wine])
assert.equal(firstWine.cellar.wine.fruit,10)
assert.equal(firstWine.staves,0)
assert.equal(C.info(firstWine,'wine').stock.ready,0)
deny(firstWine,'wineDrink')
deny(firstWine,'wineStart')
const active=skipTo(firstWine,bottle.cellar.wine.ready)
const ferment=reset(active.cellar.wine)
assert.ok(C.jobs(active).some(([,op])=>op==='wineDrink'))
assert.equal(C.wait(C.info(active,'wine'),'wineDrink'),0)
doJob(active,'wineDrink')
assert.deepEqual(active.cellar.wine,ferment)
assert.equal(active.cellar.wineReserve[0].servings,1)
deny(active,'wineDrink')
const two=skipTo(active,ferment.ready)
doJob(two,'wineBottle')
assert.deepEqual(C.info(two,'wine').stock.groups,{16:1,10:2})
assert.equal(C.info(two,'wine').stock.ready,1)
assert.equal(C.info(two,'wine').stock.total,3)
const oldBottle=skipTo(two,two.cellar.wine.ready)
oldBottle.stress=56
assert(Game.flies(oldBottle)>0)
doJob(oldBottle,'wineDrink')
assert.equal(oldBottle.stress,Game.settle(56,-32)+Math.floor(C.minutes('wineDrink')/10))
assert.equal(oldBottle.cellar.wineReserve,undefined)
assert.equal(oldBottle.cellar.wine.servings,2)
assert.equal(C.info(oldBottle,'wine').aged,false)
deny(oldBottle,'wineDrink')

// A partial smoked fish and a new cut of meat keep separate identities.
const pantry=reset(two)
assert.equal(pantry.cellar.smoke.servings,1)
doJob(pantry,'smokeMeat')
deny(pantry,'smokeMeat')
const tasting=reset(pantry)
tasting.full=12;tasting.ate=false
doJob(tasting,'smokeEat')
assert.equal(tasting.full,45)
assert.equal(tasting.meals.at(-1),'smoke:4')
assert.equal(tasting.cellar.smokeReserve,undefined)
assert.deepEqual(tasting.cellar.smoke,pantry.cellar.smoke)
const finished=skipTo(pantry,pantry.cellar.smoke.ready)
fire(finished);doJob(finished,'smokeFire')
assert.deepEqual(C.info(finished,'smoke').stock.groups,{4:1,5:2})

// Spot changes use the actual plot-transfer code. Only this camp owns
// these reserves. Returning after a JSON save must not duplicate stock.
const spots=Function('Field','Game','Skills',require('node:fs').readFileSync(require.resolve('../spots.js'),'utf8')+'\nreturn Spots')(Field,Game,require('../skills'))
const home=Object.assign(start(),{cellar:reset(finished.cellar)})
const away=spots.move(home,null,Field.survey(0,241,0))
assert.equal(away.spotId,1)
assert.equal(away.cellar,undefined)
assert.deepEqual(away.spots[0].cellar,home.cellar)
const back=spots.move(reset(away),0)
assert.deepEqual(back.cellar,home.cellar)
assert.equal(back.spots[1].cellar,undefined)

// Cross an actual winter boundary with the existing first-year grace.
Object.assign(back,{turn:Game.yearDays*4-1,clockMinutes:479,quotaOffset:1,full:95,wood:100})
Clock.advance(back,1)
assert.ok(!back.end)
assert.equal(back.turn,Game.yearDays*4)
assert.equal(C.info(back,'wine').stock.ready,3)
assert.equal(C.info(back,'wine').aged,true)
assert.equal(C.info(back,'smoke').stock.total,3)
back.full=20;back.ate=false
doJob(back,'smokeEat')
assert.equal(back.full,53)
assert.equal(back.meals.at(-1),'smoke:4')
deny(back,'smokeEat')
assert.equal(C.info(back,'smoke').food,5)
assert.equal(C.info(back,'smoke').stock.total,2)
for(const [map,k] of [[0,16],[1,34],[2,38],[3,39]]){
 const state=start()
 state.map=map;state.food.fill(0);state.food[k]=2
 assert.equal(C.info(state,'wine').fruit,k)
 doJob(state,'wineStart')
}
console.log('Cellar OK: preparation, storage across saves, camps and winter, FIFO tasting, costs and forecasts.')
