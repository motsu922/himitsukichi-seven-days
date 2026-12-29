const g=require('../game.js'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const field=vm.runInNewContext(fs.readFileSync('field.js','utf8')+';Field')
const plan=['g0','mixed','wood','b0','g1','rest','g3','wood','b2','g0','g1','rest','g3','wood','rest','g0','g1','rest','g0','rest','rest']
function run(map,site,menu,log=false){
 let s=g.start(map,site)
 assert.deepEqual([s.wood,s.water,s.stone,s.food.reduce((a,b)=>a+b),s.bag.length],[0,0,0,0,0])
 const act=(k,i)=>g.act(s,k,i)
 for(let n=0;n<28&&!s.end;n++){
  const night=n%4===3
  if(!night&&s.water<3)act('fetch',site.pond?1:0)
  if(s.turn!==n)continue
  if(!s.bag.includes(3)&&s.stone)act('gear',3)
  if(s.water<3&&s.raw)act('boil')
  if(s.built.includes(0)&&s.wood>=3&&!s.bag.includes(1))act('gear',1)
  if(map===1&&s.wood&&!s.bag.includes(8))act('gear',8)
  const opts=g.recipes.map((r,i)=>({i,...g.dish(s,i)})).filter(x=>!x.err).sort((a,b)=>Math.min(100-s.full,b.gain)-b.stress-Math.min(100-s.full,a.gain)+a.stress)
  if(s.full<63&&opts.length){act('cook',opts[0].i);act('tidy')}
  let op=night?'sleep':menu[Math.floor(n/4)*3+n%4]
  if(night&&g.climate(s).cold>15&&s.wood>=2)act('heat')
  if(!act(op.length===2?(op[0]==='g'?'get':'build'):op,+op[1]))act('rest')
  if(log)console.log(n,op,s.hp,s.full,s.stress,s.wood,s.water)
  for(const k of ['hp','full','stress','wet','hydration'])assert(s[k]>=0&&s[k]<=100)
  assert(s.food.every(n=>n>=0)&&s.wood>=0&&s.stone===s.stones.length)
 }
 return s
}
for(let i=0;i<3;i++){
 const [a,b]=field.pond(i),site=i===2?field.survey(2,225,-50):field.survey(i,a+(i===1?146:-146),b)
 assert.equal(site.err,'')
 const snow=['g0','mixed','wood','rest','g1','b0','rest','rest','rest','g0','g1','rest','g3','wood','rest','g0','rest','rest','g0','rest','rest']
 const s=run(i,site,i===2?snow:plan,process.argv[2]==='-v')
 assert.equal(s.end,'won')
 console.log(i,site.x,site.z,site.d,s.turn,s.end,s.hp)
}
let s=g.start(0)
s.turn=14;s.raw=5;s.stone=2;s.stones=[1,2];s.wood=6
for(const [a,i] of [['heat'],['fetch',0],['get',2],['boil']])assert(!g.act(s,a,i))
s.turn=0
assert(g.act(s,'heat'));assert(g.act(s,'wood'));assert(!s.heat&&!s.embers)
assert(g.act(s,'get',0));assert(g.act(s,'cook',0));assert(s.scraps)
assert(g.act(s,'tidy'));assert(!s.scraps)
assert(g.act(s,'get',0));assert.equal(g.dish(s,0).stress,13)
console.log('hazard and food checks passed')
