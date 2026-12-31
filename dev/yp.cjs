'use strict'
const assert=require('node:assert/strict')
const G=require('../game'),C=require('../camp-clock'),S=require('../camp-score'),D=require('../keepsakes'),Field=require('../field'),Layout=require('../layout')
Field.configure(0)
function camp(turn=40){
 const s=Object.assign(G.start(0,Field.survey(0,397,130)),{eventSeed:2,turn,clockMinutes:120,layout:[],serial:3,tentAt:-1,pit:[1,2],hp:100,water:6,raw:6,wood:36,full:80,stress:25,built:[]})
 s.layout=Layout.initial(s)
 s.food[1]=4
 return s
}
assert.equal(S.list.length,50)
assert.equal(S.byKey.size,50)
assert.equal(new Set(S.list.map(i=>i.title)).size,50)
const s=camp()
assert.equal(S.rate(s),60)
assert.equal(S.points(30,S.rate(s)),18)
assert.equal(S.points(30,S.rate({full:100,stress:0})),30)
assert.equal(S.points(30,S.rate({full:0,stress:0})),0)
assert.equal(S.points(30,S.rate({full:90,stress:90})),2.7)
assert.equal(S.points(30,S.rate({full:35,stress:55})),4.7)
assert.equal(S.points(30,S.rate({full:5,stress:50})),.8)
assert.equal(S.points(1,S.rate(s)),.6)
const b=camp()
b.layout.push({type:'campChair',x:0,z:0,r:0},{type:'table',x:0,z:1,r:0})
b.campDream='morning'
const prev=structuredClone(b)
G.estimate(b,'moment',0)
assert.deepEqual(prev,b)
assert(!G.act(b,'sleep',0))
assert(!b.joys)
assert(G.act(b,'moment',0))
assert.equal(b.joys.days[0].score,19.8)
assert.equal(S.smallPoints(S.today(b)),1.8)
assert.equal(S.value(S.today(b),'morning',true),18)
assert(S.earned(b,'morning'))
assert.equal(b.joys.best,0)
const first=b.firstMoments.morning
b.turn++;b.clockMinutes=0
assert(G.act(b,'moment',6))
const firstBreath=S.today(b).score
b.turn++;b.clockMinutes=0
assert(G.act(b,'moment',6))
assert.equal(S.today(b).score,firstBreath)
b.hygiene=65
assert(G.act(b,'wash',0))
const atNight=S.today(b).score
b.turn=43
assert(G.act(b,'sleep',0))
assert.equal(G.calendarDay(b),11)
assert.equal(b.joys.best,atNight)
assert.equal(S.today(b).score,0)
assert(!S.earned(b,'morning'))
assert.equal(S.find(b,10).closed,true)
assert.equal(D.match(b,'moment',0),'morning')
assert(G.act(b,'moment',0))
assert.equal(b.firstMoments.morning,first)
assert.equal(S.today(b).dreams[0],'morning')
const view=JSON.parse(JSON.stringify(b))
assert.deepEqual(S.today(view),S.today(b))
assert.equal(view.joys.best,atNight)
const r=camp(43)
r.clockMinutes=478
r.full=70;r.stress=10
assert(G.act(r,'moment',6))
assert.equal(G.calendarDay(r),11)
assert.equal(S.find(r,10).score,.6)
assert.equal(r.joys.best,.6)
assert.equal(S.today(r).score,0)
for(let i=11;i<22;i++){
 r.turn=i*4+3;r.clockMinutes=470;r.hp=r.full=r.hydration=100;r.stress=0
 C.advance(r,C.remaining(r))
}
assert.equal(r.joys.days.length,8)
assert.equal(r.joys.best,.6)
assert.equal(r.joys.bestDay,10)
const empty=camp(43)
assert(G.act(empty,'sleep',0))
assert.equal(empty.joys.best,0)
assert.equal(empty.joys.days[0].score,0)
const ids=[
 ['drink'],['fetch',0],['fetch',1],['boil'],['wash'],['pour'],['kindle'],['heat'],['moment',9],['outFire'],
 ['get',0],['get',1],['forage',10],['forage',15],['wood'],['stone'],['drift'],['get',2],['wood'],['detour',0],
 ['moment',0],['moment',11],['pack'],['cook',2],['eat'],['eat'],['cellar','coffeeBrew'],['cellar','smokeEat'],['cellar','wineDrink'],['moment',1],
 ['tidy'],['launder'],['mow'],['process'],['assembly'],['care'],['farm','sow:0:1'],['farm','water:0'],['farm','harvest:0'],['study'],
 ['moment',5],['moment',6],['moment',7],['moment',8],['moment',10],['bathe'],['spa',5],['moment',4],['moment',2],['sleep']
]
assert.equal(ids.length,S.list.length)
for(const [j,[op,i=0]] of ids.entries()){
 const turn=j===9?43:40,x=camp(turn)
 x.layout.push({type:'bed'})
 x.lastFishing={caught:1,turn}
 const {key,points}=S.list[j],extra={rate:100,plates:j===25?2:1,meters:j===18?920:0}
 S.record(x,turn,op,i,null,extra)
 const first=S.today(x).score
 assert(S.today(x).small.includes(key),key)
 assert.equal(S.value(S.today(x),key),points)
 S.record(x,turn,op,i,null,extra)
 assert.equal(S.today(x).score,first)
}
const shot=camp()
S.record(shot,40,'get',2)
assert(!shot.joys)
S.record(shot,40,'moment',5,{key:'rain'})
S.record(shot,40,'moment',5,{key:'rain'})
assert.equal(S.today(shot).score,22.2)
S.record(shot,40,'moment',5,{key:'stream'})
assert.equal(S.today(shot).score,34.2)
assert.deepEqual(S.today(shot).dreams,['rain','stream'])
// A saved 30 YP credit stays at its original value after the update.
const legacy=camp()
legacy.joys={best:84,days:[{d:10,small:[],dreams:['sauna'],rates:{'d:sauna':60},score:18}]}
S.record(legacy,40,'spa',3,{key:'sauna'})
assert.equal(S.today(legacy).score,18)
S.record(legacy,40,'device','projector',{key:'filmNight'})
const mixed=S.today(JSON.parse(JSON.stringify(legacy)))
assert.equal(S.value(mixed,'sauna',true),18)
assert.equal(S.value(mixed,'filmNight',true),39)
assert.equal(mixed.score,57)
assert.equal(legacy.joys.best,84)
legacy.turn=44
S.record(legacy,44,'spa',3,{key:'sauna'})
assert.equal(S.today(legacy).score,48)
assert.equal(S.reward('overcast'),10)
assert.equal(S.reward('morning'),30)
assert(S.reward('steamDawn')<S.reward('cedarBath'))
assert(S.reward('fireBath')<S.reward('sauna'))
assert(S.reward('meal')<S.reward('stew'))
console.log('YP — 50 distinct joys, pre-action rates, rounding, once/day, overnight reset, high score, previews and saved history OK')
