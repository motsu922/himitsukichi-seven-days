'use strict'
// Cave gems, river gold and shelf displays (provisional numbers).
const assert=require('node:assert/strict')
const Field=require('../field'),Game=require('../game'),Comfort=require('../comfort'),Layout=require('../layout')
Field.configure(0)
const s=Game.start(0,Field.survey(0,210,0))
s.turn=1
assert.equal(Game.act(structuredClone(s),'mine',0),false,'Digging needs a pickaxe')
assert.equal(Game.act(structuredClone(s),'pan',0),false,'Panning needs a pan')
s.bag.push(15,16)
assert(Game.caveSpot(s).distance>0)
const night=structuredClone(s);night.turn=3
assert.equal(Game.act(night,'mine',0),false,'No digging at night')
const found={},stones=[]
for(let k=0;k<2000;k++){
 const t=structuredClone(s);t.clockMinutes=k*11;t.eventSeed=k*17
 const before=t.stones.length
 assert.notEqual(Game.act(t,'mine',0),false)
 stones.push(t.stones.length-before)
 for(const [a,b] of Object.entries(t.gems||{}))found[a]=(found[a]||0)+b
}
assert(stones.every(n=>n===1),'Every dig also gives a stone')
assert(found.crystal>200&&found.crystal<400,'Crystal about 15%: '+found.crystal)
assert(found.amethyst>40&&found.amethyst<130,'Amethyst about 4%: '+found.amethyst)
assert(found.ruby>5&&found.ruby<45,'Ruby about 1%: '+found.ruby)
let grains=0
for(let k=0;k<2000;k++){
 const t=structuredClone(s);t.clockMinutes=k*7;t.eventSeed=k*29
 assert.notEqual(Game.act(t,'pan',0),false);grains+=t.gems?.gold||0
}
assert(grains>320&&grains<480,'Gold about 20%: '+grains)
const ten=structuredClone(s);ten.gems={gold:9}
for(let k=0;ten.gems.gold===9&&k<200;k++){ten.turn=1;ten.clockMinutes=k*13;ten.eventSeed=k;Game.act(ten,"pan",0)}
assert.deepEqual([ten.gems.gold,ten.gems.goldFigure],[0,1],'Ten grains become a gold figure')
// Displays have no upper limit and need shelves.
const home=structuredClone(s);home.layout=Layout.initial(home)
home.gems={ruby:3,crystal:2,gold:4}
const bare=Comfort.inspect(home).factors.find(f=>f.label==='総資産')
assert.equal(bare.points,0,'Nothing is shown without a shelf')
for(let n=0;n<2;n++)home.layout.push(Layout.free(home.layout,'jarShelf',0,{},home.site))
const shown=Comfort.inspect(home).factors.find(f=>f.label==='総資産')
const tp=(v,n)=>Math.round(v*Math.pow(n,.4))
assert.equal(shown.points,tp(24,3)+tp(4,2)+tp(2,4),'More of a kind add less; the jar holds the dust')
assert(Comfort.inspect(home).score>0)
console.log('gems ok',JSON.stringify({found,grains}))
// 総資産: finds once per kind, original furniture once per shape, no chairs.
const rich=structuredClone(home)
rich.salvage={RFpiano:2,tv:1,sprayBlack:1}
const block=(n,role,dx=0)=>({type:'custom',role,title:'作品',x:dx,z:0,r:0,blocks:Array.from({length:n},(_,i)=>[i%5,Math.floor(i/25),Math.floor(i/5)%5,0,0])})
rich.layout.push(block(16,'decor'),block(16,'decor',2),block(17,'decor',4),block(40,'kitchen',6),block(16,'chair',8),block(6,'decor',10))
const a=Comfort.assets(rich)
assert.equal(a.found,2+1,'One piano and one TV, sprays are not finds')
assert.equal(a.designs,2,'Same shape counts once; chairs and tiny pieces do not count')
assert.equal(a.crafted,Math.floor(40/4.5)+Math.floor(17/4.5),'Best shape of each kind counts')
const row=Comfort.inspect(rich).factors.find(f=>f.label==='総資産')
assert.equal(row.points,a.points)
assert.deepEqual(row.parts.map(p=>p[0]),['宝石・砂金','発見品','オリジナル家具','建物'])
// 建物: walls count only where they meet other building work; taper on the total.
const B=structuredClone(home)
B.layout.push({type:'wall',x:5,z:5,r:0})
assert.equal(Comfort.buildings(B).points,0,'A lone wall is not counted')
for(const x of [-2,0,2])B.layout.push({type:'wall',x,z:-4,r:0})
const four=Comfort.buildings(B)
assert.equal(four.material,15,'Three joined walls of 10, counted at half')
assert.equal(four.points,Math.round(1.6*Math.pow(15,.7)))
B.layout=B.layout.filter(p=>p.type!=='wall')
assert.equal(Comfort.buildings(B).points,0,'Taking walls down takes their points away')
console.log('assets ok',JSON.stringify({found:a.found,crafted:a.crafted,gems:a.gems}))
