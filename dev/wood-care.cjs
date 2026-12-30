'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const Game=require('../game'),Layout=require('../layout'),Care=require('../wood-care')
const Field=require('../field'),Skills=require('../skills'),Clock=require('../camp-clock')
const spotsScript=fs.readFileSync(require.resolve('../spots.js'),'utf8')
const Spots=vm.runInThisContext('((Game,Field,Skills)=>{'+spotsScript+'\nreturn Spots})')(Game,Field,Skills)
Field.configure(0)
const camp=(turn=0)=>Object.assign(Game.start(0,Field.survey(0,210,0)),{turn,eventSeed:1})
const make=(type,x=4,z=2,extra={})=>({type,x,z,r:0,...extra})
const mixed=()=>make('custom',3,3,{title:'<unsafe>',role:'shelf',paint:'black',woodPaid:1.25,r:3,
 blocks:[[0,0,0,1,5,1],[1,0,0,0],[1,1,0,1,7,0]]})
const stone=make('custom',-2,4,{role:'chair',blocks:[[0,0,0,1,9,0]]})
const exempt=['cottage','shelter','bed','deck','wall','roof','tarp','fire','plant','farm','sauna','coldBath','goemon',...Layout.recovered]
for(const type of exempt)assert(!Care.eligible(make(type)),type)
for(const type of ['table','bench','chest','light','hammock','vineChair','vineShelf','vineBed',...Layout.shapes,...Layout.workshopTypes])
 assert(Care.eligible(make(type)),type)
assert(Care.eligible(mixed()))
assert(!Care.eligible(stone))
assert(!Care.mold({...stone,wear:80}))
assert(!Care.mold(make('table')))
assert(!Care.mold(make('table',0,0,{wear:59})))
assert(Care.mold(make('table',0,0,{wear:60})))

// Rotation changes whether the full footprint fits, not just the centre.
{
 const s=camp(),desk=make('table',.5,0)
 s.layout=[make('roof',0,0),desk]
 assert(!Care.covered(s,desk))
 desk.r=1
 assert(Care.covered(s,desk))
 s.layout=[make('cottage',0,0,{cw:6,cd:4,r:1})]
 assert(Care.covered(s,make('stool',0,2.5)))
 assert(!Care.covered(s,make('stool',2.5,0)))
 s.layout=[make('shelter',0,0,{folding:true})]
 assert(Care.covered(s,make('light',.5,.5)))
 assert(!Care.covered(s,make('light',4,4)))
 s.site.cave=true
 assert(Care.covered(s,make('light',4,4)))
}
{
 const s=camp()
 s.layout=[make('stool',4,4),make('tarp',-3,3),make('table',-3,3),stone]
 assert.equal(Clock.advance(s,1439),3)
 assert.equal(Game.clockText(s),'05:59')
 assert(!s.layout.some(p=>'wear' in p))
 const before=structuredClone(s)
 Game.estimate(s,'sleep')
 assert.deepEqual(s,before)
 assert(Game.act(s,'sleep'))
 assert.equal(Game.clockText(s),'06:00')
 assert.equal(s.turn,4)
 assert.deepEqual(s.layout.map(p=>p.wear),[6,undefined,3,undefined])
 // Rain in the daytime, dry at bedtime. Several rainy periods still add five only once.
 assert(Game.weather(s,5).rain&&Game.weather(s,6).rain&&!Game.weather(s,7).rain)
 assert.equal(Clock.advance(s,1440),4)
 assert.equal(s.turn,8)
 assert.deepEqual(s.layout.map(p=>p.wear),[17,undefined,6,undefined])
 assert(!s.brokenFurniture)
 const snow=Game.start(2)
 snow.turn=8;snow.layout=[make('campChair')]
 assert(Game.weather(snow,7).rain>0)
 assert.equal(Care.advance(snow),'')
 assert.equal(snow.layout[0].wear,6)
}
// Only the active plot affects comfort. The penalty is per moldy item and capped.
{
 const s=camp()
 s.layout=Array.from({length:7},(_,i)=>make('chest',i-3,4))
 const base=Game.comfort(s).score
 for(const [i,p] of s.layout.entries()){
  p.wear=60
  const {score,factors}=Game.comfort(s),penalty=Math.min(40,6*(i+1))
  assert.equal(score,Math.max(0,base-penalty))
  assert.equal(factors.find(f=>f.label==='カビ・傷み').points,-penalty)
 }
 s.scraps=3;s.bag=[];s.turn=14
 assert.equal(Game.comfort(s).score,0)
}
// A saved inactive camp ages too. Never move stone IDs back into inventory
// or trust the player's custom furniture title when composing the journal.
{
 const s=camp(),item={...mixed(),wear:94}
 s.layout=[item,make('table',-3,2,{wear:54})]
 Object.assign(s,{woodVersion:2,stones:[11],stone:1,serial:12,lumber:3})
 const sub=Spots.move(s,null,Field.survey(0,250,0))
 assert.equal(sub.spotId,1)
 sub.layout=[make('light',-3,4,{wear:95}),make('bench',3,4,{wear:55})]
 sub.turn=3
 const snapshot=structuredClone(sub)
 Game.estimate(sub,'sleep')
 assert.deepEqual(sub,snapshot)
 assert(Game.act(sub,'sleep'))
 const main=sub.spots[0]
 assert.match(sub.log[0],/メインスポット.*カビ/)
 assert.match(sub.log[0],/サブスポット 1.*壊れた/)
 assert(!sub.log[0].includes(item.title))
 assert.equal(main.layout[0].wear,60)
 assert.equal(sub.layout[0].wear,61)
 assert.deepEqual(main.brokenFurniture,[{...item,wear:100}])
 assert.equal(sub.brokenFurniture[0].type,'light')
 assert.equal(sub.lumber,3)
 assert.deepEqual(sub.stones,[11])
 assert.equal(sub.stone,1)
 assert.equal(Game.comfort(sub).factors.find(f=>f.label==='カビ・傷み').points,-6)
 const back=Spots.move(JSON.parse(JSON.stringify(sub)),0)
 assert.deepEqual(back.brokenFurniture,main.brokenFurniture)
 assert.deepEqual(back.spots[1].brokenFurniture,sub.brokenFurniture)
 const stock=Layout.stock(back,Layout.initial(back))
 assert.deepEqual(stock.stones,[11])
 assert.equal(stock.wood,3)
 assert.equal(Clock.advance(back,1440),4)
 assert.equal(back.brokenFurniture.length,1)
 assert.equal(back.spots[1].brokenFurniture.length,1)
 assert.equal(back.layout[0].wear,71)
 assert.equal(back.spots[1].layout[0].wear,72)
 assert.doesNotMatch(back.log[0],/カビ|壊れた/)
}
console.log('Daily wood wear, roofs, weather, mold, comfort, breakage and inactive camp inventory passed')
