'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict')
const ids=['rare-furniture','extra-appliances','salvage','skills','field','camp-clock','health','relax','kitchen-a','kitchen-b','kitchen-c','kitchen','game','farm','layout','camp-music','appliances','find-actions']
const {Game:G,Appliances:A,Salvage:S,CampClock:T,FindActions:guide}=vm.compileFunction(ids.map(n=>fs.readFileSync(path.resolve(__dirname,'../'+n+'.js'),'utf8')).join('\n')+'\nreturn {Game,Appliances,Salvage,CampClock,FindActions}',['require'])(require('node:module').createRequire(path.resolve(__dirname,'../game.js')))
const results=[]
for(const key of Object.keys(S.catalog).filter(k=>k.startsWith('RF'))){
 const camp=()=>{const s=G.start(key==='RFstove'?2:0);s.food[1]=2
  return Object.assign(s,{turn:key==='RFtelescope'?3:0,clockMinutes:30,eventSeed:42,wood:2,hp:45,stress:90,wet:0,hydration:40,raw:4,water:4,layout:[{type:key,x:3,z:3,r:0}]})}
 const r={key,name:S.names[key],ok:true,tests:[],issues:[]};results.push(r)
 function check(name,run){try{run();r.tests.push(name)}catch(e){r.ok=false;r.issues.push({test:name,message:e.message.slice(0,160)})}}
 const run=s=>{assert.equal(A.reason(s,key),'');assert(G.act(s,'device',key))}
 function refuse(s){const before=structuredClone(s);assert(A.reason(s,key));assert(!G.act(s,'device',key));assert.deepEqual(s,before)}
 check('未設置では使用不可',()=>refuse({...camp(),layout:[]}))
 check('動作・体力・満足度・時計・同時間帯の再使用制限',()=>{
  const s=camp(),start=T.minutes(s);run(s)
  r.minutes=T.minutes(s)-start;r.hp=s.hp-45;r.satisfaction=90-s.stress-(s.cosy?.sum.calm||0)
  assert.equal(s.deviceAt[key],s.turn)
  assert.equal(r.hp,G.restEffect({type:key})?.hp||(key==='RFtub'?6:0))
  assert.equal(r.satisfaction,key==='RFtub'?48:G.restEffect({type:key})?.relief||A.use[key][2])
  assert.equal(r.minutes,G.workMinutes(camp(),'device',key));assert.equal(s.wattHours,0);refuse(s)
  const next=camp();next.turn+=4;next.deviceAt=s.deviceAt;next.pastimes=s.pastimes;run(next);assert(next.stress>s.stress)
 })
 if(key==='RFstove'){
  check('暖房・薪消費・薪切れ',()=>{const s=camp(),b=G.climate(s).t;run(s);assert(G.climate(s).t>b);assert.equal(s.wood,1);refuse({...camp(),wood:0})})
  check('暖房で暑い基地が冷えない',()=>{
   for(const [map,turn,initial,target] of [[2,0,-4,6],[0,1,22,28],[1,2,28,28],[1,1,31,31]]){
    const s={...camp(),map,turn},out=G.climate(s,true).t
    assert.equal(G.climate(s).t,initial)
    run(s)
    assert.equal(G.climate(s).t,target)
    assert.equal(G.climate(s,true).t,out)
   }
  })
 }
 if(key==='RFtub')check('湯上がりの保温と生活用水3L',()=>{const s=camp();run(s);assert.equal(s.raw,1);assert(s.bathWarmUntil>T.minutes(s));refuse({...camp(),water:1,raw:1})})
 if(key==='RFcart')check('香草茶の材料・回復と材料不足',()=>{const s=camp();run(s);assert.equal(s.food[1],1);assert.equal(s.water,3);assert.equal(s.hydration,68);refuse({...camp(),water:0})})
 if(key==='RFtelescope')check('日中は使用不可',()=>refuse({...camp(),turn:1}))
 check('行動一覧の満足度上限と実際の効果',()=>{
  const n=guide[key][1].match(/満足度 最大＋(\d+)/)
  if(G.restEffect({type:key}))assert(n,key)
  if(n&&r.satisfaction!==+n[1])throw Error('一覧 ＋'+n[1]+' ／ 実際 ＋'+r.satisfaction)
 })
}
assert.equal(results.length,40)
fs.writeFileSync(path.resolve(__dirname,'qa82-furniture.json'),JSON.stringify(results,null,2))
console.log(JSON.stringify(results.filter(r=>!r.ok).map(x=>[x.key,x.issues])))
if(results.some(r=>!r.ok))process.exitCode=1
