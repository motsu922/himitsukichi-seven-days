// Each row is one day. 'idle' is the normal period rollover fired by the
// clock when the camper spends the rest of a morning or afternoon at camp.
const weeks=[
 // Cross by boat, stock up before day four's rain and study hunting.
 [
  [['fetch',1],'drift','idle', ['gear',9],['get',0],['get',0],'idle', ['cook',0],'mixed',['get',0],'idle', ['gear',3],'heat','boil',['cook',12],'sleep'],
  ['wood',['get',1],'idle', ['cook',0],['study',3],'idle', 'rest','idle', 'heat',['cook',3],'sleep'],
  ['heat',['cook',1],['get',1],['get',0],['get',0],'idle', 'heat',['cook',8],'wood',['bathe',1],'rest','idle', ['get',0],['get',0],['fetch',1],'idle', 'heat','boil','sleep'],
  ['rest','idle', ['cook',0],['study',3],'idle', 'rest','idle', 'heat',['cook',3],'sleep'],
  [['cook',0],['get',3],'rest','idle', ['get',1],'wood','heat','boil','wash',['cook',6],'idle', ['build',0],['fetch',1],'idle', ['gear',1],'heat','boil',['cook',4],'sleep'],
  [['get',0],['get',0],'idle', 'rest','idle', 'rest','idle', ['cook',12],'sleep'],
  [['cook',0],['get',1],'wood',['fetch',1],'idle', 'heat','boil',['cook',64],['get',0],'idle', ['bathe',1],'rest','idle', 'heat',['cook',3],'sleep'],
 ],
 // Cook the coastal berries before they spoil. Save mushrooms for a rainy day.
 [
  [['fetch',1],['get',0],['get',0],'idle', ['cook',0],'mixed','idle', ['gear',3],['gear',8],'wood',['get',0],'idle', 'heat','boil',['cook',12],'sleep'],
  ['wood',['get',1],'idle', 'heat',['cook',49],['build',0],'idle', ['gear',1],'rest','idle', ['cook',0],'sleep'],
  [['get',0],['bathe',1],'rest','idle', ['cook',0],['get',1],'idle', 'heat',['cook',49],'wood','idle', 'heat','boil',['cook',3],'sleep'],
  [['fetch',1],['get',0],['get',0],'idle', ['cook',0],['get',1],'idle', 'heat','boil','wash',['cook',49],'rest','rest','idle', 'sleep'],
  [['cook',0],'rest','idle', ['get',0],['fetch',1],'heat',['cook',65],'idle', 'heat','boil','wash',['cook',0],'rest','idle', 'sleep'],
  [['get',0],['get',0],'wood','idle', 'rest','idle', ['cook',0],'rest','idle', ['cook',12],'sleep'],
  [['fetch',1],['get',0],'idle', ['cook',0],['get',1],'idle', 'heat','boil',['cook',49],'rest','idle', 'heat',['cook',3],'sleep'],
 ],
 // Keep the northern nights warm and vary the regional berry dishes.
 [
  [['get',0],'idle', ['cook',61],'mixed','idle', ['gear',3],['fetch',0],'wood','rest','idle', 'heat','boil','sleep'],
  ['wood',['get',0],['cook',61],'idle', ['build',0],'rest','idle', ['gear',1],['get',1],['get',1],'rest','idle', 'heat',['cook',54],'sleep'],
  [['cook',54],'rest','rest','idle', ['get',0],['cook',61],['get',0],['get',0],'idle', ['cook',61],['fetch',0],'rest','idle', 'heat','boil','wash','sleep'],
  [['get',1],['get',1],['fetch',0],'heat','boil','idle', ['cook',62],['bathe',0],['get',0],'idle', 'rest',['cook',61],'wood','idle', ['cook',54],'sleep'],
  ['rest','idle', ['get',0],['fetch',0],'heat','boil','idle', 'heat',['cook',53],'wood','idle', 'heat',['cook',12],'sleep'],
  [['get',1],'wash','idle', ['cook',56],'rest','idle', 'rest','idle', 'heat','boil','sleep'],
  [['fetch',0],['get',0],'wash','idle', ['cook',61],['get',1],'idle', 'rest','idle', 'heat','boil',['cook',54],'sleep'],
 ]
].map(week=>week.map(day=>{
 // Serve each meal and finish any remaining washing-up before bed.
 const actions=day.flatMap(step=>typeof step==='string'?[[step,0]]:step[0]==='cook'?[step,['eat',-1]]:[step])
 if(actions.some(([op])=>op==='cook'))actions.splice(-1,0,['tidy',0])
 return actions
}))
module.exports=weeks
if(require.main!==module)return

const g=require('../game.js'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const Layout=require('../layout.js'),Skills=require('../skills.js'),Clock=require('../camp-clock.js')
const field=vm.runInNewContext(fs.readFileSync('field.js','utf8')+';Field')
function run(map,site,menu,log=false){
 let s=g.start(map,site)
 s.eventSeed=map===0?2:8
 assert.deepEqual([s.wood,s.water,s.stone,s.food.reduce((a,b)=>a+b),s.bag.length],[0,0,0,0,4])
 assert.deepEqual(s.bag,g.starter)
 // Established camps with a dining set and local climate protection.
 // The camper still needs to build the waterproof roof.
 // A tarp over the fire keeps the kitchen going on the rainy days.
 if(map===2)s.built.push(2,1,4)
 if(map===1)s.built.push(3,4)
 s.layout=[{type:'stool',x:-3.5,z:-2,r:0},{type:'table',x:-3.5,z:-1,r:0}]
 s.layout.push(Layout.overFire(Layout.initial({...s,pit:[1,2]}),'tarp',site))
 for(const [day,steps] of menu.entries()){
  for(const [op,i] of steps){
   // Spend the unused part of each period resting or cleaning as needed.
   if(op==="tidy"&&!g.dirty(s))continue
   if(op==='tidy'&&!s.water&&s.raw&&s.heat)assert(g.act(s,'boil',0))
   // An injury can block building even at high HP. Use spare time to recover.
   if(op==="idle"&&(s.hp<82||s.bruisedUntil>s.turn)&&g.workMinutes(s,"rest",0)<Clock.remaining(s))assert(g.act(s,"rest",0))
   if(op==="idle"&&g.dirty(s)&&s.water>1)assert(g.act(s,"tidy",0))
   if(op==="idle"&&s.hygiene<57){
    const source=[0,1].find(q=>!g.batheReason(s,q)&&g.workMinutes(s,"bathe",q)<Clock.remaining(s))
    if(source!=null)assert(g.act(s,"bathe",source))
    else if(s.water>2)assert(g.act(s,"wash",0))
   }
   // Each trip carries 5 L. Refill on the same outing when the next boil needs 6 L.
   if(op==='fetch'&&s.raw<6)assert(g.act(s,'fetch',i))
   if(op==='boil'||op==='cook'&&g.recipes[i][4])assert(s.pit&&s.heat)
   const {wood,raw,water}=s
   const before=Clock.minutes(s),duration=op==='idle'?Clock.remaining(s):g.workMinutes(s,op,i)
   const turnBefore=s.turn
   assert(g.act(s,op,i),`map ${map}, turn ${s.turn}: ${op} ${i}`)
   // This scripted week predates morning upkeep: give back its firewood and hunger.
   if(s.turn!==turnBefore&&s.turn%4===0){
    const m=/暮らしの薪−(\d+)本/.exec(s.log[0]||'')
    if(m)s.wood+=+m[1]
    else if(/暮らしの薪が足りない/.test(s.log[0]||''))s.stress=Math.max(0,s.stress-6)
    s.full=Math.min(100,s.full+g.morningHunger)
   }
   assert.equal(Clock.minutes(s)-before,duration,map+' '+s.turn+' '+op+' '+i)
   if(op==='heat')assert(s.wood<wood)
   if(op==='boil'){
    const litres=Math.min(6,raw,g.tankCapacity-water)
    assert.deepEqual([s.wood,s.raw,s.water],[wood,raw-litres,water+litres])
   }
   if(log)console.log(s.turn,op,i,s.hp,s.full,s.stress,s.wood,s.water)
   assert.equal(s.end,'')
   for(const k of ['hp','full','stress','wet','hydration'])assert(s[k]>=0&&s[k]<=100)
   assert(s.food.every(n=>n>=0)&&s.wood>=0&&s.stone===s.stones.length)
  }
  assert.equal(s.turn,4*(day+1))
  assert.equal(Clock.format(Clock.minutes(s)),'06:00')
  assert(!g.dirty(s)&&!s.unwell)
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
 // Rain study gives 10 XP since Dec 30 (was 50), so a week stays at Lv.1.
 if(i===0)assert(Skills.xp(s,3)>0)
 // Isolate time progression from nutrition and temperature costs.
 const forecast=new Set()
 for(let n=28;n<400;n++){
  Object.assign(s,{hp:100,stress:0,full:100,hydration:100})
  forecast.add(g.weather(s).w)
  if(n%4===3)assert(g.act(s,'sleep'))
  else assert.equal(Clock.advance(s,Clock.remaining(s)),1)
  assert.equal(s.end,'')
  assert.equal(s.turn,n+1)
 }
 assert.equal(forecast.size,5)
 console.log(i,site.x,site.z,site.d,s.turn,s.end,s.hp)
}
const west=g.start(0,field.survey(0,-240,40)),east=g.start(0,field.survey(0,235,0))
// Keep unrelated random injuries out of the boat crossing scenario.
west.eventSeed=east.eventSeed=8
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
assert.equal(Skills.xp(s,2),Skills.studyXP)
assert(g.act(s,'study',2))
// Ten studies of 10 XP make one level since Dec 30 (two of 50 before).
for(let n=2;n<10;n++)s.skills[2]+=Skills.studyXP
assert.equal(Skills.level(s,2),2)
assert.equal(Skills.xp(s,2),0)
assert(Skills.chance(s,2)>60)
assert.equal(Skills.level(s,3),1)
assert.equal(s.turn,5)
assert.equal(Clock.offset(s),120)
Clock.advance(s,Clock.remaining(s))
Clock.advance(s,Clock.remaining(s))
assert(!Skills.raining(s))
assert(!g.act(s,'study',2))
s.turn=14;s.raw=5;s.stone=2;s.stones=[1,2];s.wood=6
for(const [a,i] of [['heat'],['fetch',0],['get',2],['boil']])assert(!g.act(s,a,i))
s.turn=0
assert(g.act(s,'heat'));assert(g.act(s,'wood'));assert(!s.heat&&!s.embers)
assert(g.act(s,'get',0));assert(g.act(s,'cook',0));assert(!s.scraps)
assert(g.act(s,'eat',-1));assert(s.scraps)
assert(!g.act(s,'tidy'));assert(s.scraps)
s.water=1
assert(g.act(s,'tidy'));assert(!s.scraps&&!s.water&&!g.dirty(s))
assert(g.act(s,'get',0));assert.equal(g.dish(s,0).stress,13)
console.log('hazard and food checks passed')
