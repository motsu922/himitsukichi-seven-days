// Each row is one day. Non-turn actions (eating, lighting the fire,
// treating water and crafting equipment) run before the next outing.
const weeks=[
 // Cross by boat, study hunting during rain, then make stew at camp.
 [
  [['fetch',1],'drift',['gear',9],['get',0],['cook',0],'mixed',['gear',3],'heat','boil',['cook',12],'sleep'],
  ['wood',['cook',0],['study',3],'rest','heat','sleep'],
  [['get',1],'heat',['cook',1],'wood',['get',0],'heat',['cook',8],'sleep'],
  ['rest',['study',3],'rest','heat',['cook',3],'sleep'],
  [['cook',0],['get',3],['fetch',1],'wood','heat','boil',['cook',6],['build',0],['gear',1],'heat',['cook',4],'sleep'],
  [['get',0],'rest','rest','sleep'],
  [['cook',0],['get',1],'heat',['cook',8],['get',0],'rest','heat',['cook',3],'sleep'],
 ],
 // Gather fruit and mushrooms between coastal storms.
 [
  [['fetch',1],['get',0],['cook',0],'mixed',['gear',3],['gear',8],'wood','heat','boil',['cook',12],'sleep'],
  ['wood',['cook',0],['build',0],['gear',1],'rest','sleep'],
  [['get',0],['cook',0],['get',1],'heat',['cook',49],'wood','heat',['cook',3],'sleep'],
  [['fetch',1],['get',0],['cook',0],['get',1],'heat','boil',['cook',49],'rest',['cook',12],'sleep'],
  [['cook',0],'rest',['get',0],'heat',['cook',3],'rest','sleep'],
  [['cook',0],['get',0],'rest',['cook',12],'rest','sleep'],
  [['get',0],['cook',0],['get',1],'heat',['cook',49],'rest','heat',['cook',3],'sleep'],
 ],
 // Keep the northern nights warm and vary the regional berry dishes.
 [
  [['get',0],['cook',61],'mixed',['gear',3],['fetch',0],'wood','heat','boil','sleep'],
  ['wood',['build',0],['gear',1],['cook',12],['get',1],'heat',['cook',54],'sleep'],
  [['cook',54],'rest',['get',0],['cook',61],['fetch',0],'rest','heat','boil','sleep'],
  [['get',1],['cook',62],'rest','rest',['cook',54],'sleep'],
  ['rest',['get',0],'heat',['cook',53],'wood','heat',['cook',12],'sleep'],
  [['get',1],['cook',62],'rest','rest','heat',['cook',54],'sleep'],
  [['fetch',0],['get',0],['cook',61],['get',1],['cook',62],'rest','heat','boil',['cook',54],'sleep'],
 ]
].map(week=>week.map(day=>day.flatMap(step=>{
 const action=typeof step==='string'?[step,0]:step
 return action[0]==='cook'?[action,['tidy',0]]:[action]
})))
module.exports=weeks
if(require.main!==module)return

const g=require('../game.js'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const Skills=require('../skills.js')
const field=vm.runInNewContext(fs.readFileSync('field.js','utf8')+';Field')
function run(map,site,menu,log=false){
 let s=g.start(map,site)
 s.eventSeed=8
 assert.deepEqual([s.wood,s.water,s.stone,s.food.reduce((a,b)=>a+b),s.bag.length],[0,0,0,0,4])
 assert.deepEqual(s.bag,g.starter)
 for(const [day,steps] of menu.entries()){
  for(const [op,i] of steps){
   if(op==='boil'||op==='cook'&&g.recipes[i][4])assert(s.pit&&s.heat)
   const {wood,raw,water}=s
   assert(g.act(s,op,i),`map ${map}, turn ${s.turn}: ${op} ${i}`)
   if(op==='heat')assert(s.wood<wood)
   if(op==='boil'){
    const litres=Math.min(6,raw,10-water)
    assert.deepEqual([s.wood,s.raw,s.water],[wood,raw-litres,water+litres])
   }
   if(log)console.log(s.turn,op,i,s.hp,s.full,s.stress,s.wood,s.water)
   assert.equal(s.end,'')
   for(const k of ['hp','full','stress','wet','hydration'])assert(s[k]>=0&&s[k]<=100)
   assert(s.food.every(n=>n>=0)&&s.wood>=0&&s.stone===s.stones.length)
  }
  assert.equal(s.turn,4*(day+1))
 }
 return s
}
for(let i=0;i<3;i++){
 const [a,b]=field.pond(i),site=i===2?field.survey(2,225,-50):field.survey(i,a+(i===1?146:-146),b)
 assert.equal(site.err,'')
 const s=run(i,site,weeks[i],process.argv[2]==='-v')
 assert.equal(s.end,'')
 assert.equal(s.turn,28)
 assert(s.built.includes(0))
 assert(s.meals.some(id=>g.recipes[id][4]))
 if(i===0)assert.equal(Skills.level(s,3),2)
 // Isolate time progression from nutrition and temperature costs.
 const forecast=new Set()
 for(let n=28;n<400;n++){
  Object.assign(s,{hp:100,stress:0,full:100,hydration:100})
  forecast.add(g.weather(s).w)
  assert(g.act(s,n%4===3?'sleep':'rest'))
  assert.equal(s.end,'')
  assert.equal(s.turn,n+1)
 }
 assert.equal(forecast.size,5)
 console.log(i,site.x,site.z,site.d,s.turn,s.end,s.hp)
}
const west=g.start(0,field.survey(0,-240,40)),east=g.start(0,field.survey(0,235,0))
assert(!g.act(west,'get',0)&&!g.act(west,'wood',1)&&!g.act(west,'mixed',1))
assert(!g.act(east,'fetch',1)&&g.act(east,'fetch',0))
assert(g.act(west,'drift')&&g.act(west,'gear',9)&&g.act(west,'get',0))
assert(west.bag.includes(9))
let s=g.start(0)
s.turn=5;s.worms=2
assert(Skills.raining(s))
const wet=JSON.stringify(s)
for(const [a,i] of [['wood'],['fetch',0],['get',2],['get',3],['worms'],['forage',7]]){
 assert(!g.act(s,a,i))
 assert.equal(JSON.stringify(s),wet)
}
assert(g.act(s,'study',2))
assert.equal(Skills.xp(s,2),50)
assert(g.act(s,'study',2))
assert.equal(Skills.level(s,2),2)
assert.equal(Skills.xp(s,2),0)
assert(Skills.chance(s,2)>60)
assert.equal(Skills.level(s,3),1)
assert(!g.act(s,'study',2))
s.turn=14;s.raw=5;s.stone=2;s.stones=[1,2];s.wood=6
for(const [a,i] of [['heat'],['fetch',0],['get',2],['boil']])assert(!g.act(s,a,i))
s.turn=0
assert(g.act(s,'heat'));assert(g.act(s,'wood'));assert(!s.heat&&!s.embers)
assert(g.act(s,'get',0));assert(g.act(s,'cook',0));assert(s.scraps)
assert(g.act(s,'tidy'));assert(!s.scraps)
assert(g.act(s,'get',0));assert.equal(g.dish(s,0).stress,13)
console.log('hazard and food checks passed')
