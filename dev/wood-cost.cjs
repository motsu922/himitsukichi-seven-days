const assert=require('node:assert/strict')
const Game=require('../game'),Layout=require('../layout'),Skills=require('../skills'),Field=require('../field')
const s=Game.start(0,Field.survey(0,210,0))
assert.equal(s.lumber,0)
s.wood=31;s.turn=5
assert(Skills.raining(s))
assert(Game.act(s,'study',4));s.skills[4]=100
assert.equal(Skills.saving(s),3)
const table={type:'table',x:4,z:0,r:0}
assert.equal(Layout.woodFor(table),5)
assert.equal(Layout.woodFor(table,s),4.75)
const current=[table]
assert.equal(Layout.stock(s,current).wood,-4.75,'raw logs cannot cover a furniture plan')
s.lumber=30
const {wood:lumber,...left}=Layout.stock(s,current,true)
Object.assign(s,left,{lumber})
s.layout=current;s.woodVersion=2
assert.equal(s.lumber,25.25)
assert.equal(s.wood,31)
assert.equal(table.woodPaid,4.75)
s.skills[4]=900
assert.equal(Game.cost(s,0),8)
assert.equal(Layout.woodFor(table,s),3.75)
const moved=Layout.initial(s).find(p=>p.type==='table')
moved.x=3
assert.equal(Layout.stock(s,[moved]).wood,25.25)
assert.equal(Layout.stock(s,[moved,{...moved}]).wood,21.5)
assert.equal(Layout.stock(s,[]).wood,30)
const old={...s,woodVersion:1,layout:[{type:'table',x:3,z:0,r:0}]}
delete old.lumber
assert.equal(Layout.stock(old,[]).wood,3)
assert.equal(Layout.stock(old,Layout.initial(old)).wood,0)
assert.equal(old.wood,31)
assert.equal(Layout.workshopTypes.length,12)
assert.equal(new Set(Layout.workshopTypes).size,12)
const roles={slatCounter:'kitchen',timberSink:'wash',jarShelf:'shelf',herbRail:'shelf',clothesLine:'rack',bootStand:'rack',
 sawBench:'work',gearBoard:'work',campDiner:'desk',spoolDesk:'desk',canvasSeat:'chair',canopyBench:'chair',
 lodgeSettle:'chair',lodgeTable:'desk',lodgeHutch:'shelf',lakeChair:'chair',lakeBoat:'desk',lakeRack:'rack',astroChair:'chair',astroTable:'desk',astroBed:'bed'}
assert.equal(Layout.themedTypes.length,9)
for(const type of Layout.craftTypes){
 const piece={type,x:4,z:3,r:0}
 const need=Layout.spa[type]
 assert(Layout.catalog[type]&&Layout.options.includes(type)&&need.wood>0)
 assert.equal(Layout.woodFor(piece),need.wood)
 assert.equal(Layout.materialCost(type),need.wood+(need.stone||0)+3*(need.plantRope||0)+(need.weave||0)+12*(need.cloth||0)+6*(need.staves||0)+10*(need.iron||0))
 assert.equal(Game.furnitureRole(piece),roles[type])
 assert(Game.equipped({layout:[piece]},roles[type]))
 const camp=Object.assign(Game.start(0,s.site),{wood:31,lumber:need.wood,woodVersion:2})
 for(const k of Layout.components)camp[k]=need[k]||0
 const {wood:lumber,...balance}=Layout.stock(camp,[piece],true)
 assert.equal(lumber,0,type)
 assert.equal(piece.woodPaid,need.wood,type)
 for(const k of Layout.components)assert.equal(balance[k],0,type+' '+k)
 const placed={...camp,...balance,lumber,layout:[piece]}
 const restored=Layout.stock(placed,[])
 assert.equal(restored.wood,camp.lumber,type)
 for(const k of Layout.components)assert.equal(restored[k],camp[k],type+' '+k)
 assert.equal(Game.workMinutes(placed,'process',5),type==='gearBoard'?105:roles[type]==='work'?120:150,type)
 assert.equal(Game.workMinutes(placed,'process',2),35)
 if(roles[type]==='work'){
  assert.equal(Game.cost(placed,0),Game.cost(camp,0)-1)
  assert(Game.act(placed,'process',5))
  assert.deepEqual([placed.wood,placed.lumber,placed.clockMinutes],[19,12,type==='gearBoard'?105:120])
 }
}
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
 assert.equal(a.food[27],xp>=400?2:1)
 assert.equal(a.fresh[27].length,xp>=400?2:1)
 assert.equal(Game.sources(a)[2][4],Game.sources({...a,skills:{}})[2][4])
}
const newbie=Game.start(0);newbie.turn=5
assert(Game.act(newbie,'study',5));newbie.skills[5]=100
assert.equal(Skills.bonus(newbie),1)
assert(!Game.act(newbie,'wood'))
assert.equal(newbie.skills[5],100)
console.log('Rain lessons, gathering, 21 workshop pieces, plank costs and refunds across level changes passed')
