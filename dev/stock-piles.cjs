// Stock piles can be hidden per material without touching the stock (Dec 31).
const assert=require('node:assert/strict')
const calls=[]
const env={geo:{},ground:()=>0,tri:()=>{},rod:()=>{},stoneMesh:()=>{},flush:id=>{const m={userData:null,removeFromParent(){},geometry:{dispose(){}}};env.geo[id]=m;calls.push(id);return m}}
global.Layout=require('../layout.js');global.Stones=require('../stones.js')
const Stockpiles=require('../stockpiles.js')
const piles=Stockpiles(env)
const s={wood:12,stones:[1,2,3],map:0,layout:[],pieces:[]}
piles.sync(s,[])
assert(env.geo['stock-wood']&&env.geo['stock-stones'],'both piles shown by default (old saves)')
s.hidePiles={stones:true}
piles.sync(s,[])
assert(env.geo['stock-wood']&&!env.geo['stock-stones'],'stones hidden, logs stay')
assert(!piles.contains(env.geo['stock-wood'].userData.x+99,0))
s.hidePiles={stones:true,wood:true}
piles.sync(s,[])
assert(!env.geo['stock-wood']&&!env.geo['stock-stones'],'both hidden')
assert.equal(s.wood,12);assert.equal(s.stones.length,3)
s.hidePiles={wood:false,stones:false}
piles.sync(s,[])
assert(env.geo['stock-wood']&&env.geo['stock-stones'],'shown again')
console.log('Stock piles show and hide per material; stock unchanged')
