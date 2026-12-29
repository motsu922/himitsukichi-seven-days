const g=require('../game.js'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const Skills=require('../skills.js')
const field=vm.runInNewContext(fs.readFileSync('field.js','utf8')+';Field')
// Wait out days two and four's rain at camp, then hunt after studying twice.
const plan=['drift','g0','mixed','wood','study','rest','b0','g1','g0','rest','study','rest','g3','wood','b4','g0','rest','rest','g0','g1','g0']
function run(map,site,menu,log=false){
 let s=g.start(map,site)
 s.eventSeed=8
 assert.deepEqual([s.wood,s.water,s.stone,s.food.reduce((a,b)=>a+b),s.bag.length],[0,0,0,0,4])
 assert.deepEqual(s.bag,g.starter)
 const act=(k,i)=>g.act(s,k,i)
 for(let n=0;n<28&&!s.end;n++){
  const night=n%4===3
  if(!night&&s.water<3&&!Skills.raining(s))act('fetch',site.pond?1:0)
  if(s.turn!==n)continue
  if(g.needsBoat(s,'get',0)&&s.wood>=4)act('gear',9)
  if(!s.bag.includes(3)&&s.stone)act('gear',3)
  if(s.water<3&&s.raw)act('boil')
  if(s.built.includes(0)&&s.wood>=3&&!s.bag.includes(1))act('gear',1)
  if(map===1&&s.wood&&!s.bag.includes(8))act('gear',8)
  const opts=g.recipes.map((r,i)=>({i,...g.dish(s,i)})).filter(x=>!x.err).sort((a,b)=>Math.min(100-s.full,b.gain)-b.stress-Math.min(100-s.full,a.gain)+a.stress)
  if(s.full<63&&opts.length){act('cook',opts[0].i);act('tidy')}
  let op=night?'sleep':menu[Math.floor(n/4)*3+n%4]
  if(night&&g.climate(s).cold>15&&s.wood>=2)act('heat')
  if(op==='study')assert(act('study',3))
  else if(!act(op.length===2?(op[0]==='g'?'get':'build'):op,op.length===2?+op[1]:0))act('rest')
  if(log)console.log(n,op,s.hp,s.full,s.stress,s.wood,s.water)
  for(const k of ['hp','full','stress','wet','hydration'])assert(s[k]>=0&&s[k]<=100)
  assert(s.food.every(n=>n>=0)&&s.wood>=0&&s.stone===s.stones.length)
 }
 return s
}
for(let i=0;i<3;i++){
 const [a,b]=field.pond(i),site=i===2?field.survey(2,225,-50):field.survey(i,a+(i===1?146:-146),b)
 assert.equal(site.err,'')
 const snow=['g0','mixed','wood','rest','g1','b0','rest','rest','rest','g0','wood','rest','g3','rest','g0','g0','rest','rest','g0','rest','rest']
 const s=run(i,site,i===2?snow:i===1?['g0','mixed','wood','b0','g1','rest','g3','wood','b3','g0','g1','rest','rest','wood','g1','g0','rest','rest','g0','rest','rest']:plan,process.argv[2]==='-v')
 assert.equal(s.end,'')
 assert.equal(s.turn,28)
 assert(s.built.includes(0))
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
