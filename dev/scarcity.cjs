'use strict'
const assert=require('node:assert/strict')
const Field=require('../field'),Game=require('../game')
let tests=0
for(const seed of [1,421,8671]){
 Field.configure(seed)
 for(let area=0;area<4;area++){
  const s=Game.start(area,Field.survey(area,210,0))
  s.bag.push(9)
  for(const xp of [0,100,390,400,900]){
   const n=xp<400?1:2
   for(const distance of [10,650])for(const season of [0,2]){
    const g=structuredClone(s)
    g.skills={5:xp}
    g.turn=season*Game.seasonDays*4
    g.site.dist=g.site.dist.map(()=>distance)
    // Numeric property order puts side ingredient 3 before 34 or 36.
    for(const [i,src] of Game.sources(g).slice(0,2).entries()){
     const main=i===0?0:[2,season===2?36:34,38,season===2?40:39][area]
     assert.equal(Game.primaryFood(g,i),main)
     assert.equal(src[main],n)
     for(const k of Object.keys(src))if(+k!==main)assert.equal(src[k],1)
    }
    assert.equal(Game.yieldAt(g,7,true),n)
    assert.equal(Game.yieldAt(g,7,false),n)
   }
  }
  for(const id of Game.inSeason(s)){
   const g=structuredClone(s),a=Game.patch(g,id)
   const x=Math.floor((a.x-s.site.x)/20),z=Math.floor((a.z-s.site.z)/20)
   assert(Field.foraging(area,x*20+s.site.x,z*20+s.site.z,Game.season(s)).some(p=>
    p.id===id&&p.x===a.x&&p.z===a.z&&'trail'+x+':'+z+'_'+(42+p.slot)===a.key))
   assert(Game.act(g,'forage',id))
   assert.equal(g.picked[a.key],16)
   assert.equal(g.food[id],1)
   assert(!Game.pickAlong(g,id,a.key))
   g.turn=15
   const next=Game.patch(g,id)
   assert(!next||next.key!==a.key)
   const reloaded=JSON.parse(JSON.stringify(g))
   reloaded.turn=16
   assert.equal(Game.patch(reloaded,id).key,a.key)
   tests++
  }
 }
}
console.log('Scarcity checked across four regions, distance, skill, '+tests+' harvest slots, cooldown and reload')
