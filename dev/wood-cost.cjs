const assert=require('node:assert/strict')
const Game=require('../game'),Layout=require('../layout'),Skills=require('../skills'),Field=require('../field')
const s=Game.start(0,Field.survey(0,210,0))
s.wood=30;s.turn=5
assert(Skills.raining(s))
assert(Game.act(s,'study',4)&&Game.act(s,'study',4))
assert.equal(Skills.saving(s),3)
const table={type:'table',x:4,z:0,r:0}
assert.equal(Layout.woodFor(table),5)
assert.equal(Layout.woodFor(table,s),4.75)
const current=[table]
Object.assign(s,Layout.stock(s,current,true))
s.layout=current;s.woodVersion=2
assert.equal(s.wood,25.25)
s.skills[4]=900
assert.equal(Game.cost(s,0),8)
assert.equal(Layout.woodFor(table,s),3.75)
const moved=Layout.initial(s).find(p=>p.type==='table')
moved.x=3
assert.equal(Layout.stock(s,[moved]).wood,25.25)
assert.equal(Layout.stock(s,[moved,{...moved}]).wood,21.5)
assert.equal(Layout.stock(s,[]).wood,30)
const old={...s,woodVersion:1,layout:[{type:'table',x:3,z:0,r:0}],wood:0}
assert.equal(Layout.stock(old,[]).wood,3)
assert.equal(Layout.stock(old,Layout.initial(old)).wood,0)
const cells=Array.from({length:20},(_,i)=>[i%5,0,i/5|0,0])
assert(Layout.cost(cells,s).wood<Layout.cost(cells).wood)
for(const [xp,b] of [[0,0],[100,1],[400,2],[700,3],[900,3]]){
 const start=()=>{const g=Game.start(0,Field.survey(0,210,0));g.eventSeed=1;g.skills={5:xp};return g}
 for(const op of ['wood','stone','mixed','bamboo','drift']){
  const a=start(),base=Game.harvest({...a,skills:{}},op),expected=Game.harvest(a,op)
  const sum=p=>p.wood+p.stone+p.bamboo
  assert.equal(sum(expected)-sum(base),b)
  assert(Game.act(a,op,0));assert.equal(sum(a),sum(expected))
  assert.equal(a.skills[5],Math.min(900,xp+10));assert.equal(a.stones.length,a.stone)
 }
 const a=start()
 assert(Game.act(a,'forage',27,true))
 assert.equal(a.food[27],1+b)
 assert.equal(a.fresh[27].length,1+b)
 assert.equal(Game.sources(a)[2][4],Game.sources({...a,skills:{}})[2][4])
}
const newbie=Game.start(0);newbie.turn=5
assert(Game.act(newbie,'study',5)&&Game.act(newbie,'study',5))
assert.equal(Skills.bonus(newbie),1)
assert(!Game.act(newbie,'wood'))
assert.equal(newbie.skills[5],100)
console.log('Rain lessons, gathering yields, actual timber spent and refunds across level changes passed')
