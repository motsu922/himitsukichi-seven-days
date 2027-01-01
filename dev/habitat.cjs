const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const Game=require('../game.js'),Field=require('../field.js'),Roads=require('../roads.js')
const Skills=require('../skills.js')
const scripts=['stones','layout','resources','cave','route','roads'].map(k=>fs.readFileSync(k+'.js','utf8')).join('\n')
const test=vm.runInNewContext(scripts+';({Trail,Roads})',{Field,Game})
for(const map of [0]){
 const foods=new Set()
 for(const site of [Field.survey(map,210,0),Field.survey(map,-387,-242)]){
  for(let turn=0;turn<Game.seasonDays*16;turn+=Game.seasonDays*4){
   const s=Game.start(map,site)
   s.turn=turn;s.bag=[9];s.eventSeed=8
   assert(!Skills.raining(s)) // Snow still permits foraging.
   for(const id of Game.inSeason(s)){
    foods.add(id)
    const place=Game.patch(s,id)
    assert(place&&Field.shore(map,place.x,place.z)>=4)
    const origin=v=>Math.floor(v/20)*20
    const tx=origin(place.x-site.x)+site.x,tz=origin(place.z-site.z)+site.z
    const region=Field.foraging(map,tx,tz,Game.season(s))
    assert(region.some(p=>p.id===id&&p.x===place.x&&p.z===place.z))
    assert.deepEqual(region,Field.foraging(map,tx,tz,Game.season(s)))
    const trial=structuredClone(s)
    assert(Game.act(trial,'forage',id))
    assert.equal(trial.food[id],Game.yieldAt(s,id))
    trial.turn=turn+Game.seasonDays*4
    assert(!Skills.raining(trial))
    assert(!Game.act(trial,'forage',id))
    const way=test.Trail.plan(s,'forage',id,test.Trail.idle(s)).stops[0]
    assert(Math.hypot(way.faceX+site.x-place.x,way.faceZ+site.z-place.z)<3)
   }
  }
 }
 assert.equal(foods.size,12)
}
assert.deepEqual(Game.inSeason(Game.start(1)),[34,35])
for(let i=13;i<Game.recipes.length;i++){
 const s=Game.start(0)
 s.layout=[{type:'table',x:-3,z:3,r:0}]
 s.bag.push(0);s.water=5;s.food.fill(3);s.skills={6:900}
 if(Game.recipes[i][4]){
  assert.equal(Game.act(s,'cook',i),false)
  s.stones=[1,2];s.stone=2;s.wood=3
  assert(Game.act(s,'heat'))
 }
 assert(Game.act(s,'cook',i),Game.recipes[i][0])
 for(const k of Object.keys(Game.recipes[i][1]))assert.equal(s.food[k],3-Game.recipes[i][1][k])
}
const s=Game.start(0,Field.survey(0,210,0))
s.eventSeed=8
s.wood=1000
s.stones.push(...Array(400).fill(0));s.stone=s.stones.length
assert(!Roads.build(s,'forage',7,1))
const outbound=Game.timing(s,'forage',7)
assert(Game.act(s,'forage',7))
assert.equal(s.clockMinutes,outbound.minutes)
assert(!Roads.build(s,'forage',7,2))
assert(!Roads.build(s,'forage',7,1),'a path needs several trips')
s.traffic[Roads.key(s,'forage',7)]=Roads.visits
assert(Roads.build(s,'forage',7,1))
const normal=structuredClone(s)
assert(Roads.build(s,'forage',7,2))
assert.equal(s.turn,0)
assert.equal(s.clockMinutes,outbound.minutes)
assert(test.Roads.segments(s).length)
const road=Game.timing(s,'forage',7)
assert(road.road)
assert.equal(road.travel,Math.ceil(road.meters/112.5))
assert(Game.act(s,'forage',7)&&Game.act(normal,'forage',7))
assert.equal(s.clockMinutes,outbound.minutes+road.minutes)
assert.equal(normal.clockMinutes,s.clockMinutes)
assert.equal(s.hp,normal.hp+1)
for(const id of [15,27,28,29,30,31,32,33]){
 const s=Game.start(0,Field.survey(0,210,0))
 assert(!Game.act(s,'forage',id))
 assert(Game.act(s,'forage',id,true))
 assert.equal(s.food[id],1);assert.equal(s.fresh[id].length,1)
 s.turn=3
 assert(Game.act(structuredClone(s),'forage',id,true))
 s.bag=s.bag.filter(k=>k!==5)
 assert(!Game.act(s,'forage',id,true))
}
console.log('Seasons, mushrooms, 12 habitats, terrain routes, all dishes, road and rail costs passed')
