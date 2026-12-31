'use strict'
const assert=require('node:assert/strict')
const Comfort=require('../comfort'),Game=require('../game'),Layout=require('../layout'),BBQ=require('../barbecue')

function inspect(s){
 const snapshot=structuredClone(s),value=Comfort.inspect(s)
 assert.deepEqual(Game.comfort(s),value)
 assert.deepEqual(Game.comfort(JSON.parse(JSON.stringify(s))),value)
 assert.deepEqual(s,snapshot,'Reading the current camp must not write to the save')
 const {score,bonus,factors,camp}=value
 assert.deepEqual(factors.slice(0,5).map(f=>f.max),[15,10,10,7,8])
 assert.equal(factors[5].label,'日々の充実')
 assert(factors.slice(0,6).every(f=>f.label&&f.tip&&Number.isInteger(f.points)&&f.points>=0&&f.points<=f.max))
 assert.equal(score,factors.reduce((sum,f)=>sum+f.points,0))
 assert.equal(bonus,[70,80,90,100].filter(t=>camp>=t).length)
 return value
}
function home(){
 const s=Game.start(0)
 Object.assign(s,{eventSeed:1,hp:62,stress:60,full:60,water:2,pit:[1,2],serial:3})
 s.food.fill(4)
 return s
}
function furnished(){
 const s=home(),parts=Layout.initial(s)
 s.layout=parts.concat(Layout.diningLesson(s,parts).pieces)
 return s
}
function complete(){
 const s=furnished()
 s.built=[0,1]
 s.layout=Layout.initial(s).concat({type:'light',x:4.25,z:2.25,r:0},{type:'tarp',x:1.5,z:3.5,r:0})
 assert(s.layout.every(p=>!Layout.check(s.layout,p)))
 return s
}
const points=(s,i)=>inspect(s).factors[i].points
{
 const s=home()
 assert.equal(inspect(s).score,24)
 assert.equal(points(s,0),0)
 s.layout=[{type:'bench'}]
 assert.equal(points(s,0),4)
 s.layout=[{type:'longTable'}]
 assert.equal(points(s,0),3)
 s.layout.push({type:'stool'})
 assert.equal(points(s,0),7,'Old saves without positions do not imply a usable pairing')
 s.spots=[{layout:complete().layout}]
 s.layout=[]
 s.spotId=1
 // The quota score uses the best spot's base (user's pick, Dec 30); the stress
// bonus keeps reading the spot the camper is at.
assert.equal(points(s,1),Comfort.inspect({...s,...s.spots[0],spots:[null,{layout:[]}],spotId:0}).factors[1].points,'The main spot\'s tent counts while at the sub spot')
assert(points(s,1)>0)
assert.equal(Comfort.inspect(s).spot,'メインスポット')
assert.ok(Comfort.inspect(s).camp<Comfort.inspect({...s,...s.spots[0],spots:[null,{layout:[]}],spotId:0}).camp,'Stress reads the current spot')
 s.spots=[null,null]
 assert.equal(points(s,0),0)
 s.bag=[]
 assert.equal(points(s,3),0)
 s.built.push(5)
 assert.equal(points(s,3),7)
}
for(let r=0;r<4;r++){
 const s=home(),[x,z]=Layout.rotate(0,1,r)
 const desk={type:'custom',role:'desk',x,z,r}
 s.layout=[{type:'campChair',x:0,z:0,r},desk]
 assert.equal(points(s,0),15)
 desk.x=-x;desk.z=-z
 assert.equal(points(s,0),7)
 desk.x=x*3;desk.z=z*3
 assert.equal(points(s,0),7)
}
{
 const s=furnished()
 assert.equal(inspect(s).score,39)
 assert.equal(points(s,0),15)
 s.layout.push({type:'light',x:4.25,z:2.25,r:0})
 assert.equal(inspect(s).score,44)
 s.layout.push({type:'tarp',x:1.5,z:3.5,r:0})
 assert.equal(inspect(s).score,49)
 assert.equal(inspect(complete()).score,50)
 s.turn=5
 assert(points(s,2)<10)
 s.turn=14
 const storm=points(s,2)
 s.built=[1]
 assert(points(s,2)>storm)
 s.built=[0,1]
 assert.equal(points(s,2),10)
}
{
 const s=complete()
 s.scraps=2
 assert.equal(points(s,4),2,'Support the save format from before dish locations')
 s.dishes=[{id:0,count:2},{id:2}]
 s.scraps=0
 assert.equal(points(s,4),0,'Dishes remain after scraps disappear')
 assert(Game.act(s,'tidy'))
 assert.equal(inspect(s).score,50)
}
// The meal uses the pre-meal score. Its dishes affect only subsequent actions.
for(const make of [home,furnished,complete])for(const op of ['eat','rest'])for(const stress of [2,60]){
 const s=make()
 s.stress=stress
 if(op==='eat'){
  const cleanliness=points(s,4)
  assert.equal(Game.estimate(s,'cook',0).stress,0)
  assert(Game.act(s,'cook',0))
  assert.equal(s.stress,stress)
  assert.equal(points(s,4),cleanliness,'Preparing food must not leave dirty dishes')
 }
 const {bonus}=inspect(s),snapshot=structuredClone(s)
 const estimate=Game.estimate(s,op,0)
 assert.deepEqual(s,snapshot)
 const table=make===home?0:6
 assert.equal(estimate.stress,Game.settle(stress,-((op==='eat'?7+table:26)+bonus))-stress)
 assert(Game.act(s,op,0))
 assert.equal(s.stress-stress,estimate.stress)
 if(op==='eat')assert.equal(points(s,4),5)
}
for(const grade of ['done','perfect','burnt']){
 const s=complete(),base=home()
 s.heat=base.heat=true
 const before=s.stress,delta=BBQ.preview(s,[2],grade).stress
 assert.equal(delta,BBQ.preview(base,[2],grade).stress-(grade==='burnt'?0:4))
 assert(BBQ.serve(s,[2],grade))
 assert.equal(s.stress,Game.settle(before,delta))
}
{
 const s=complete()
 s.meals=[0]
 s.skills={6:900}
 assert.equal(Game.dish(s,0).stress,1,'Repetition still causes stress')
 delete s.skills
 s.full=Game.rationThreshold
 assert.equal(Game.ration(s,0).stress,Game.ration(home(),0).stress)
 assert(Game.act(s,'pack',0))
 assert.equal(s.lastSnack.stress,-Game.rations[0][3])
}
console.log('Comfort across camp layouts, weather, lighting, stacked dishes, rest, meal and barbecue previews passed')
