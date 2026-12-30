const assert=require('node:assert/strict')
const g=require('../game.js')
// Keep incidental injuries out of the hunger-threshold fixtures.
const start=()=>Object.assign(g.start(0),{eventSeed:1})
const act=(s,a,i)=>assert.equal(g.act(s,a,i),true,a+' '+(i??''))
const s=start()
assert.equal(g.portions(s),0)
assert.equal(g.act(s,'pack',0),false)
assert.equal(g.act(s,'pack',77),false)
delete s.portable;delete s.lastSnack // legacy save
act(s,'get',0)
const turn=s.turn,full=s.full
act(s,'pack',0)
assert.deepEqual([s.food[0],s.food[1],s.turn,s.full,s.ate,g.portions(s),g.portions(s,0)],[0,0,turn,full,false,1,1])
const resumed=JSON.parse(JSON.stringify(s))
// A 55-minute outing costs four fullness points, a 50-minute outing three.
assert.equal(g.workMinutes(resumed,'wood'),55)
resumed.full=g.rationThreshold+4
act(resumed,'wood')
assert.equal(resumed.full,g.rationThreshold+g.rations[0][2])
assert.equal(resumed.lastSnack.i,0)
assert.equal(g.portions(resumed),0)
assert.match(resumed.log[0],/携行食/)
assert.equal(resumed.meals.map(g.mealName)[0],g.rations[0][0])
act(resumed,'rest')
assert.equal(resumed.lastSnack,null)

assert.equal(g.workMinutes(s,'mixed'),50)
s.full=g.rationThreshold+4
act(s,'mixed')
assert.equal(s.full,g.rationThreshold+1)
assert.equal(g.portions(s),1)
act(s,'rest')
assert.equal(g.portions(s),0)
assert.equal(s.lastSnack.i,0)

const withFood=start()
withFood.food[2]=2
assert.equal(g.ration({...withFood,pit:[1,2],heat:true},1).err,'調理台が必要')
withFood.layout=[{type:'table',x:-3,z:3,r:0}]
const before=structuredClone(withFood)
assert.equal(g.act(withFood,'pack',1),false)
assert.deepEqual(withFood,before)
withFood.wood=2
assert.equal(g.ration(withFood,1).err,'火床が必要')
withFood.stone=2;withFood.stones=[1,2]
act(withFood,'heat')
act(withFood,'pack',1)
assert.equal(withFood.wood,0)
withFood.full=5
act(withFood,'pack',1)
assert.equal(withFood.full,5+g.rations[1][2])
assert.equal(g.portions(withFood),1)
act(withFood,'rest')
assert.equal(g.portions(withFood),0)
assert.equal(withFood.lastSnack.stress,13)
assert.match(withFood.log[0],/食べ飽き/)

const variety=start()
variety.layout=[{type:'table',x:-3,z:3,r:0}]
variety.eventSeed=8 // Guarantee the first cast supplies the smoked fish recipe.
variety.worms=1;act(variety,'get',2)
assert.equal(variety.food[4],2) // Seed 8 catches a pair. Smoke exactly one.
act(variety,'mixed')
act(variety,'heat')
act(variety,'pack',2)
assert.equal(variety.fresh[4].length,1)
assert.equal(variety.food[4],1)
variety.meals=[-3]
variety.food[0]=variety.food[1]=1
act(variety,'pack',0)
variety.full=12
const healthy=variety.hp
act(variety,'get',1)
assert.equal(variety.lastSnack.i,0)
assert.equal(variety.hp,healthy-g.baseCost(variety,'get',1).hp) // Gathering costs energy, hunger does not.
assert.equal(g.portions(variety,2),1)
assert.equal(g.portions(variety,0),0)
assert.deepEqual(variety.meals.map(g.mealName),['魚の燻製','木の実の小包'])

const storm=start()
storm.layout=[{type:'table',x:-3,z:3,r:0}]
storm.turn=14;storm.food[2]=1;storm.wood=5
assert.equal(g.act(storm,'pack',1),false)
assert.deepEqual([storm.wood,storm.food[2]],[5,1])
console.log('Rations: legacy saves, inventory, trigger, outdoor protection, variety, stress and heat checks passed')
