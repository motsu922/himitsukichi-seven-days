'use strict'
// Local and deterministic. No live saves, network or writes to the game.
// From the project root: node dev/qa82-appliances.cjs
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict')
const read=id=>fs.readFileSync(path.join(__dirname,'..',id+'.js'),'utf8')
// Expose the private panel projections and recipes in this process only.
const modules=['rare-furniture','extra-appliances','salvage','skills','field','camp-clock','health','relax','kitchen-a','kitchen-b','kitchen-c','kitchen','game','farm','layout','camp-music','appliances','find-actions']
const js=modules.map(k=>k==='appliances'?read(k).replace('return {has,name,reason,act,open,use','return {impact,recipes,has,name,reason,act,open,use'):read(k)).join('\n')
const {Game:G,Appliances:A,Salvage:S,CampClock:T,Kitchen:K,FindActions:guide}=vm.compileFunction(js+'\nreturn {Game,Appliances,Salvage,CampClock,Kitchen,FindActions}',['actionImpact','require'])(v=>v,require('node:module').createRequire(path.resolve(__dirname,'../game.js')))
const keys=Object.keys(S.catalog).filter(k=>!k.startsWith('RF'))
assert.equal(keys.length,40)
const results=[]
function camp(key){
 const s=G.start(0)
 Object.assign(s,{eventSeed:42,wattHours:480,hp:60,stress:70,wet:40,raw:3,water:3,hydration:50,full:45,scraps:2,compostWaste:2,skills:{6:900},fresh:{4:[5,6],5:[7,8]}})
 s.food.fill(2)
 s.layout=[{type:key,x:3,z:3,r:0},{type:'slatCounter',x:-3,z:-3,r:0},{type:'farm',crop:19,growth:2,wet:key==='growLamp',x:2,z:-3,r:0}]
 if(key==='fan'){s.map=3;s.turn=1;s.wet=0}
 if(key==='sewingMachine'||key==='heater'){s.map=2;s.wet=0}
 return s
}
const same=(s,b)=>assert.deepEqual(s,b)
const effect={
 fridge:s=>same(s.fresh,{4:[7,8],5:[9,10]}),
 washer:s=>same([s.wet,s.raw,s.water,!!s.drying],[10,0,3,true]),
 fan:(s,b)=>assert(G.climate(s).t<G.climate(b).t),
 heater:(s,b)=>assert(G.climate(s).t>G.climate(b).t),
 kettle:s=>same([s.raw,s.water],[2,4]),
 coffeeMaker:s=>same([s.food[1],s.water,s.hydration],[1,2,78]),
 vacuum:s=>same([s.scraps,G.dirty(s)],[0,2]),
 iron:s=>same(s.wet,5),
 hairDryer:s=>same(s.wet,0),
 clock:s=>{
   same(s.alarm,true)
   const a={...structuredClone(s),hp:24,turn:3,clockMinutes:0},b={...structuredClone(a),alarm:false}
   assert(G.act(a,'sleep',0)&&G.act(b,'sleep',0))
   same([a.alarm,a.hp-b.hp],[false,8])
 },
 sewingMachine:(s,b)=>same(G.climate(s).t-G.climate(b).t,4),
 purifier:s=>same([s.raw,s.water],[1,5]),
 dehydrator:s=>same(s.fresh,{4:[5,6],5:[11,12]}),
 sealer:s=>same(s.fresh,{4:[8,9],5:[7,8]}),
 footBath:s=>same([s.raw,s.water,s.hp],[1,3,69]),
 massager:s=>same([s.hp,s.stress],[74,46]),
 dehumidifier:s=>same([s.raw,s.wet],[4,0]),
 growLamp:s=>same([s.layout[2].growth,s.layout[2].wet],[3,false]),
 sprinkler:s=>same([s.layout[2].wet,s.raw],[true,2]),
 wormBin:s=>same([s.compostWaste,s.fertilizer],[0,1])
}
const dry=s=>{s.raw=s.water=0},empty=s=>{s.food.fill(0);s.fresh={4:[],5:[]}},tank=s=>s.water=G.tankCapacity
const invalid={
 fridge:[empty],washer:[dry],kettle:[dry,tank],coffeeMaker:[empty,dry],purifier:[dry,tank],
 iceShaver:[empty,dry],nutMill:[empty],dehydrator:[empty],sealer:[empty],footBath:[dry],dehumidifier:[s=>s.wet=0],
 growLamp:[s=>s.layout[2].wet=false,s=>s.layout[2].growth=3],sprinkler:[dry,s=>s.layout[2].wet=true,s=>s.layout[2].growth=3],
 wormBin:[s=>s.compostWaste=1]
}
function keyCode(key,id=A.recipes[key]?.[0]){return id==null?key:key+':'+id}
function refuse(s,code){
 const before=structuredClone(s)
 assert(A.reason(s,code))
 assert(!G.act(s,'device',code))
 same(s,before)
}
for(const key of keys){
 const [label,watt,relief]=A.use[key],code=keyCode(key)
 const result={key,name:S.names[key],ok:true,tests:[],issues:[],wh:watt}
 results.push(result)
 function check(label,fn){
  try{fn();result.tests.push(label)}
  catch(e){result.ok=false;result.issues.push({test:label,message:e.message.slice(0,270)})}
 }
 check('未設置なら使用不可・状態不変',()=>refuse({...camp(key),layout:[]},code))
 if(watt){
  check('残量1Wh不足なら使用不可・状態不変',()=>refuse({...camp(key),wattHours:watt-1},code))
  check('手回し充電と連続使用制限',()=>{
   const s={...camp(key),wattHours:0}
   assert(G.act(s,'charge',0))
   same([s.wattHours,s.hp],[120,54])
   assert(!G.act(s,'charge',0))
   assert(G.act(s,'device',code));same(s.wattHours,120-watt)
  })
 }
 const checks=invalid[key]||[]
 if(A.recipes[key])checks.push(empty)
 if(checks.length)check('資源・条件不足の拒否 '+checks.length+'通り',()=>{
  for(const prepare of checks){const s=camp(key);prepare(s);refuse(s,code)}
 })
 check('使用・電力・所要時間・同時間帯の再使用制限',()=>{
  const s={...camp(key),wattHours:watt},b=structuredClone(s)
  const estimate=G.estimate(s,'device',code)
  same(s,b);same(A.reason(s,code),'')
  assert(G.act(s,'device',code))
  result.minutes=T.minutes(s)-T.minutes(b);result.hp=s.hp-b.hp;result.satisfaction=b.stress-s.stress
  same([s.wattHours,s.deviceAt[key],result.minutes],[0,s.turn,estimate.minutes])
  same([estimate.hp,estimate.stress],[result.hp,s.stress-b.stress])
  assert(result.minutes>0)
  s.wattHours=480;refuse(s,code)
  const next=camp(key);next.turn=s.turn+1;next.deviceAt={...s.deviceAt}
  same(A.reason(next,code),'');assert(G.act(next,'device',code))
 })
 check('効果値・消費・回復',()=>{
  const b=camp(key),s=structuredClone(b)
  assert(G.act(s,'device',code))
  if(!A.recipes[key])same(s.stress+(s.cosy?.sum.calm||0),G.settle(b.stress,-(G.restEffect({type:key})?.relief||relief)))
  effect[key]?.(s,b)
  if(key==='heater'){const damp={...camp(key),wet:50};assert(G.act(damp,'device',key));same(damp.wet,30)}
  if(['iceShaver','nutMill'].includes(key)){
   const ice=key==='iceShaver'
   same([s.prepared[0].key,s.full,s.food[0],s.water,K.skill(s,key).xp],[key,45,1,ice?2:3,1])
   assert(G.act(s,'eat',s.prepared[0].id))
   same([s.full,s.hydration,s.prepared.length,s.meals.at(-1)],[ice?62:66,ice?76:50,0,key])
  }
 })
 if(A.recipes[key])check('全対応料理 '+A.recipes[key].length+'種類の調理・食事と不正指定の拒否',()=>{
  refuse(camp(key),key);refuse(camp(key),key+':999')
  result.recipes=A.recipes[key].length
  for(const id of A.recipes[key]){
   const s=camp(key),recipe=keyCode(key,id),b=structuredClone(s),dish=G.dish(s,id,'electric')
   same(A.reason(s,recipe),'');assert(G.recipeVisible(s,G.recipes[id][1]))
   assert(G.act(s,'device',recipe),recipe)
   same([s.prepared[0].id,s.wood,s.heat,s.water,s.full,s.wattHours,K.skill(s,id).xp],[id,0,false,b.water-dish.liquid,b.full,b.wattHours-watt,1])
   for(const [k,n] of Object.entries(G.recipes[id][1]))same(s.food[k],b.food[k]-n)
   assert(G.act(s,'eat',id));same(s.prepared.length,0);assert(s.full>b.full)
  }
 })
 check('図鑑の動作名・消費電力・体力表示',()=>{
  same(guide[key][0],label);if(watt)assert(guide[key][1].includes(watt+'Wh'))
  const hp=guide[key][1].match(/体力＋(\d+)/)
  if(key==='massager')assert(hp)
  if(hp) same(+hp[1],key==='clock'?8:result.hp)
 })
 check('使用パネルの予測と実際の体力・満足度',()=>{
  const mismatches=[]
  for(const id of A.recipes[key]||[null]){
   const s=camp(key),b=structuredClone(s),c=keyCode(key,id)
   const preview=A.impact(s,c,false)
   same(s,b)
   assert(G.act(s,'device',c))
   if(id!==null){
    same(preview.minutes,T.minutes(s)-T.minutes(b))
    same(preview.hygiene,G.hygiene(s)-G.hygiene(b))
   }
   // Hidden combo bonuses intentionally do not appear in base previews.
   const stress=s.stress-b.stress
   if(preview.hp!==s.hp-b.hp||!([stress,stress+(s.cosy?.sum.calm||0)]).includes(preview.stress))mismatches.push({c,display:[preview.hp,-preview.stress],actual:[s.hp-b.hp,-stress]})
  }
  if(mismatches.length)throw Error(mismatches.length+'件 '+JSON.stringify(mismatches[0]))
 })
 if(['iceShaver','nutMill'].includes(key))check('通常料理と同時に作り置きした際の個別選択',()=>{
   const s=camp(key),id=key==='iceShaver'?16:63
   s.food[0]=4
   assert(G.act(s,'cook',id));assert(G.act(s,'device',key))
   const available=G.mealChoices(s).filter(i=>i!==-1)
   if(available.length!==2)throw Error([G.recipes[id][0],G.mealName(key)].join(' / ')+' → '+available.map(i=>G.eatingName(s,i)).join(','))
   assert.notEqual(G.eatingName(s,available[0]),G.eatingName(s,available[1]))
   same(G.eating(s,-1).plates.length,2)
   for(const flip of [false,true])for(const useDevice of [false,true]){
    const saved=JSON.parse(JSON.stringify(s))
    if(flip)saved.prepared.reverse()
    const choice=available[Number(useDevice)]
    assert(G.act(saved,'eat',choice))
    same(saved.meals.at(-1),useDevice?key:id)
    same(saved.prepared.length,1)
    same(saved.prepared[0].key??saved.prepared[0].id,useDevice?id:key)
    same(saved.hydration,s.hydration+(useDevice&&key==='iceShaver'?26:0))
   }
 })
 if(key==='heater')check('暖房は28℃まで最大10℃上昇し、屋外や暑い基地の気温は変わらない',()=>{
  for(const [map,turn,initial,target] of [[2,0,-4,6],[0,1,22,28],[1,2,28,28],[1,1,31,31]]){
   const s={...camp(key),map,turn,wet:0},out=G.climate(s,true).t
   same(G.climate(s).t,initial)
   assert(G.act(s,'device',key))
   same(G.climate(s).t,target)
   same(G.climate(s,true).t,out)
   s.layout.push({type:'RFstove'});s.deviceAt.RFstove=s.turn
   same(G.climate(s).t,target)
  }
 })
}
fs.writeFileSync(path.join(__dirname,'qa82-appliances.json'),JSON.stringify(results,null,2)+'\n')
console.log({items:results.length,passed:results.filter(r=>r.ok).length,tests:results.reduce((n,r)=>n+r.tests.length,0),recipes:results.reduce((n,r)=>n+(r.recipes||0),0)})
for(const r of results.filter(r=>!r.ok)){console.log(r.key,r.issues);process.exitCode=1}
