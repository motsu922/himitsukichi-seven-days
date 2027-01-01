'use strict'
const assert=require('node:assert/strict')
const G=require('../game'),S=require('../camp-score'),AwaySim=require('../away-sim')
const reload=s=>JSON.parse(JSON.stringify(s))
const camp=()=>Object.assign(G.start(0),{eventSeed:1,water:1,full:80,stress:25})
assert(Object.isFrozen(S.prices))
assert.deepEqual(S.prices,{mug:500,kettle:900,bottle:1200,saw:1700,mat:2200,poles:2800,cooler:3600,down:4800})

const start=camp()
assert.equal(S.balance(start),0)
assert(!S.redeem(start,'mug'))
assert(G.act(start,'drink',0))
assert.equal(S.balance(start),1.2)
assert(!G.act(start,'drink',0))
S.record(start,0,'moment',6,null,{rate:0})
assert.equal(S.balance(start),1.2)

// A save from before the exchange has one current day and an older best
// outside the retained history. Opening the store must leave it untouched.
const old=camp()
old.turn=28
old.joys={best:84,bestDay:-1,days:Array.from({length:8},(_,d)=>({
 d,score:d===7?6.4:70.5,small:['walk'],dreams:[],closed:d!==7
}))}
const before=structuredClone(old)
assert.equal(S.balance(old),499.9)
assert(!S.redeem(old,'mug'))
assert.deepEqual(old,before)
const fresh=camp()
S.carry(old,fresh)
assert.equal(S.balance(fresh),499.9)
assert(!fresh.joys)

// The very first credit may be in an existing row. Spending the last
// tenth must stay at zero after reload, with all daily stats intact.
const s=reload(old)
S.record(s,28,'moment',6,null,{rate:10})
assert.equal(S.balance(s),500)
assert.equal(S.today(s).score,6.5)
const history=structuredClone(s.joys)
assert(S.redeem(s,'mug'))
assert.deepEqual(s.joys,history)
const saved=reload(s)
assert(S.owns(saved,'mug'))
assert.equal(S.balance(saved),0)
S.record(saved,28,'moment',6)
assert.equal(S.balance(saved),0)
S.record(saved,28,'moment',0,{key:'morning'})
assert.equal(S.balance(saved),19.8)
assert.equal(S.today(saved).score,26.3)

// At first use the oldest score may be about to drop out, even on
// nights with no awards. More than eight days later no credit expires.
for(const op of ['idle','wood']){
 const r=reload(old)
 r.turn=36
 S.record(r,35,op)
 assert.equal(S.balance(r),op==='idle'?499.9:501.1)
 for(let n=0;n<10;n++){
  const turn=r.turn
  r.turn+=4
  S.record(r,turn,'moment',6,null,{rate:10})
 }
 assert.equal(r.joys.days.length,8)
 assert.equal(S.balance(reload(r)),op==='idle'?500.9:502.1)
 assert.equal(r.joys.best,84)
}

// Gear previously redeemed at a lower price stays owned without a second debit.
const legacy=camp()
legacy.wallet={yp:14.2,gear:['mug','bottle']}
assert(S.owns(legacy,'bottle'))
assert(!S.redeem(legacy,'mug'))
assert.equal(S.balance(legacy),14.2)

const rich=camp()
rich.joys={best:0,days:[{d:0,score:18000.2,small:[],dreams:[]}]}
for(const key of ['nope','constructor','__proto__','toString',null,['mug'],1]){
 assert(!S.owns(rich,key))
 assert(!S.redeem(rich,key))
}
assert.equal(S.balance(rich),18000.2)
assert(S.redeem(rich,'mug'))
const next=camp()
S.carry(rich,next)
assert(S.owns(next,'mug'))
assert(!next.joys)
for(const key of Object.keys(S.prices)){
 if(key!=='mug')assert(S.redeem(next,key))
 assert(!S.redeem(next,key))
 assert(S.owns(reload(next),key))
}
assert.equal(S.balance(next),300.2)
assert.equal(S.balance(rich),17500.2)
assert(!S.owns(rich,'kettle'))

// Force one real offline action and one rejected attempt. The caller's
// state stays untouched until it accepts the result of the simulation.
Object.assign(global,{Game:G,Vines:require('../vines'),BuildGoal:require('../build-goal'),
 FirstCamp:{active:()=>false,note(){}},Autonomy:{choice:()=>({job:['drink',0]}),allowed:()=>true}})
const original=structuredClone(rich)
G.estimate(rich,'drink',0)
const away=AwaySim.run(rich,2*AwaySim.interval)
assert.deepEqual(away.jobs,[['drink',0]])
assert.deepEqual(rich,original)
assert.equal(S.balance(away.state),17501.4)
assert(S.owns(away.state,'mug'))
console.log('Gear exchange, retained YP, daily rollover, save and restart, offline earnings OK')
