'use strict'
// Waterwheels and windmills went on Dec 31, 2026. Saves that had one must open
// safely and get everything back exactly once.
const assert=require('node:assert/strict')
const Game=require('../game'),Field=require('../field'),Layout=require('../layout'),Will=require('../will')
Field.configure(0)
const camp=(extra={})=>{
 const s=Object.assign(Game.start(0,Field.survey(0,210,0)),{eventSeed:1,bamboo:2,wood:10,stone:2,stones:[1,2],serial:9,turn:40,tentAt:-1},extra)
 s.layout=Layout.initial(s);return s
}
const pipe=(o={})=>({i:0,wind:false,distance:90,head:5,stages:1,bamboo:2,wood:7,stone:2,stones:[5,6],...o})
const tanks=s=>Layout.initial(s).filter(p=>p.type==='tank').length

// Nothing to do: no news, and nothing changes but the empty record.
const plain=camp({pipe:null}),same=structuredClone(plain);delete same.pipe
assert.equal(Game.clearWaterworks(plain),null)
assert.deepEqual(plain,same)
assert.equal('pipe' in Game.start(0),false)
assert.equal(Game.clearWaterworks(null),null)

// The main camp's: all of it back, the very same stones, the tank still there.
const main=camp({pipe:pipe(),raw:6,queue:[['pipe',0],['wood',0],['unpipe',0]]})
assert.deepEqual(Game.clearWaterworks(main),{bamboo:2,wood:7,stone:2})
assert.deepEqual([main.bamboo,main.wood,main.stone,main.stones,main.raw],[4,17,4,[1,2,5,6],6])
assert.deepEqual(main.queue,[['wood',0]])
assert.deepEqual(main.waterNews,{bamboo:2,wood:7,stone:2})
assert.equal(tanks(main),1)
assert.equal(main.tank,undefined)
// Opened again, before and after a reload: never twice.
const again=JSON.parse(JSON.stringify(main))
assert.equal(Game.clearWaterworks(again),null)
assert.deepEqual(again,main)

// One at the main camp and one at a camp left behind.
const two=camp({spotId:0,pipe:pipe(),spots:[null,{site:Field.survey(0,397,130),built:[],raw:3,queue:[['pipe',2]],pipe:pipe({i:1,wind:true,wood:9,stones:[7,8]})}]})
assert.deepEqual(Game.clearWaterworks(two),{bamboo:4,wood:16,stone:4})
assert.deepEqual([two.stone,two.stones,two.spots[1].queue,two.spots[1].tank],[6,[1,2,5,6,7,8],[],true])
assert.equal(Game.clearWaterworks(two),null)
// The second camp keeps the tank it had; one that never had it gains none.
assert.equal(tanks({...two,...two.spots[1],spotId:1,layout:[]}),1)
assert.equal(tanks(camp({spotId:1})),0)
const there=camp({spotId:1,pipe:pipe(),spots:[{built:[],raw:0},null]})
Game.clearWaterworks(there);assert.equal(tanks(there),1)

// A record from an early build without its stones still adds up.
const early=camp({pipe:pipe({stones:undefined})})
Game.clearWaterworks(early)
assert.equal(early.stone,4);assert.equal(early.stones.length,4)
assert.equal(new Set(early.stones).size,4)
const broken=camp({pipe:{}})
assert.deepEqual(Game.clearWaterworks(broken),{bamboo:0,wood:0,stone:0})

// The orders are gone from the rules and no intention asks for them.
for(const op of ['pipe','unpipe'])assert.equal(Game.act(camp({bamboo:99,wood:99,stone:9}),op,0),false,op)
// Time passes without water or charge appearing by itself.
const day=camp({wood:99,water:5,raw:1,wattHours:0,pipe:pipe()});Game.clearWaterworks(day)
assert.ok(Game.act(day,'rest',0)&&Game.act(day,'rest',0));assert.equal(day.raw,1);assert.equal(day.wattHours,0)
assert.ok(Will.choose(day))
// Each trip adds five litres. A full tank blocks just that order.
const fetch=camp({turn:40});fetch.raw=0
for(const litres of [5,10,15,20]){assert.ok(Game.act(fetch,'fetch',0));assert.equal(fetch.raw,litres)}
assert.equal(Game.act(fetch,'fetch',0),false)
console.log('Waterworks refund: once, whole, at every camp; the tank and hand-carried water stay')
