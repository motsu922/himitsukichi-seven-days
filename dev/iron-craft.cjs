'use strict'
// Iron blocks in original furniture: price, refund, wear, points, visit data.
const assert=require('assert'),Game=require('../game.js'),Layout=require('../layout.js'),WoodCare=require('../wood-care.js'),Stones=require('../stones.js'),Comfort=require('../comfort.js')
const iron=n=>Array.from({length:n},(_,i)=>[i%10,Math.floor(i/10),0,2]),wood=n=>Array.from({length:n},(_,i)=>[i%10,Math.floor(i/10),3,0])
const s=Object.assign(Game.start(0,{x:40,z:60,rise:0}),{lumber:60,iron:3,pit:[901,902],woodVersion:2,stones:[1,2],stone:2})
const piece=(blocks,role='desk')=>({type:'custom',title:'t',role,x:4,z:-3,r:0,blocks})
assert.deepEqual(Stones.size([0,0,0,2]),[1,1,1])
for(const [n,plates] of [[0,0],[1,1],[10,1],[11,2],[25,3]])assert.equal(Layout.ironIn(piece([...iron(n),...wood(4)])),plates)
assert.deepEqual(Layout.cost([...iron(4),...wood(4),[0,5,5,1,1,0]]),{...Layout.cost([...wood(4),[0,5,5,1,1,0]]),iron:1})
const base=Layout.initial(s),p=piece([...iron(12),...wood(6)]),left=Layout.stock(s,[...base,p],true)
assert.equal(left.iron,1);assert.equal(left.stone,2)
// Taking it apart gives every plate back; changing it pays only the difference.
const built={...s,...left,lumber:left.wood,layout:[...base,p]}
assert.equal(Layout.stock(built,Layout.initial(built).filter(q=>q.type!=='custom')).iron,3)
assert.equal(Layout.stock(built,Layout.initial(built)).iron,1)
assert.equal(Layout.assembly(built,Layout.initial(built)).total,0)
assert(Layout.assembly(built,[...base,{...p,blocks:[...iron(11),...wood(6)]}]).total>0)
// Wear: half iron wears at five eighths, all iron never.
const mix=piece([...iron(5),...wood(5)]),plain=piece(wood(10)),pure=piece(iron(10));for(const q of [mix,plain,pure])q.wear=0
const w={...s,turn:4,layout:[mix,plain,pure]};WoodCare.advance(w)
assert(Math.abs(w.layout[0].wear/w.layout[1].wear-.625)<1e-9);assert.equal(w.layout[2].wear||0,0)
// A little more of a showpiece, never past the old limit.
const score=b=>(Comfort.assets||Comfort.of)?.({...s,layout:[piece(b,'decor')]}).crafted
if(Comfort.assets){assert(score([...iron(20),...wood(20)])>score([...wood(40)]));assert.equal(score([...iron(10),...Array.from({length:200},(_,i)=>[i%10,Math.floor(i/10)%10,4+Math.floor(i/100),0])]),24)}
console.log('Iron in original furniture OK')
