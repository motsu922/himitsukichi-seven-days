const assert=require('node:assert/strict'),Game=require('../game.js'),Field=require('../field.js'),Layout=require('../layout.js')

const limits=[[7,18],[34,36],[37,38],[39,41]]
assert.deepEqual(Game.countries.map(p=>p.code),['JP','AU','FI','BR'])
for(const map of [0,1,2,3]){
 const species=new Set()
 for(const seed of [0,1,127,778,324916,2147483647]){
  Field.configure(seed)
  for(const [x,z] of [[215,0],[-437,0],[270,-240]]){
   const site=Field.survey(map,x,z)
   if(site.err)continue
   const s=Game.start(map,site)
   assert.deepEqual(s.bag,[11,5,12,13]);assert(Game.hasTent(s))
   // The folded tent and the water tank (Dec 30).
   assert.deepEqual(Layout.initial(s).map(p=>p.type),['shelter','tank'])
   const folded=Layout.initial(s)[0]
   assert(folded.folding);assert.deepEqual(Layout.dimensions(folded),[3.125,3.125])
   assert.deepEqual(Game.protect(s),[40,25])
   const extra={...s,spotId:1}
   assert(!Game.hasTent(extra));assert(!Layout.initial(extra).length)
   assert(Game.baitSpot(s))
   const seasons=new Set()
   for(let step=0;step<4;step++){
    s.turn=step*Game.seasonDays*4
    const k=Game.season(s)
    seasons.add(k)
    assert(Number.isFinite(Game.weather(s).temp))
    assert(Game.inSeason(s).length)
    for(const i of Game.inSeason(s)){
     assert(i>=limits[map][0]&&i<=limits[map][1])
     species.add(i)
     const p=Game.patch(s,i)
     assert(p&&Field.shore(map,p.x,p.z)>=4)
     assert.equal(p.habitat,Field.habitatNames[i])
     const region=Field.foraging(map,Math.floor(p.x/20)*20,Math.floor(p.z/20)*20,k)
     assert(region.some(a=>a.id===i&&a.x===p.x&&a.z===p.z))
     const t=structuredClone(s)
     t.bag.push(9);t.eventSeed=8
     if(!Game.weather(t).rain){
      assert(Game.act(t,'forage',i))
      assert.equal(t.food[i],Game.yieldAt(s,i))
     }
    }
   }
   assert.equal(seasons.size,4)
  }
 }
 assert.equal(species.size,limits[map][1]-limits[map][0]+1)
 console.log(Game.countries[map].code,[...species].map(i=>Game.foods[i]).join('/'))
}
const plain=Game.start(0),kit=Game.start(0)
plain.bag=[];assert.deepEqual(Layout.initial(plain).map(p=>p.type),['tank']);assert(!Game.hasTent(plain))
for(const s of [plain,kit]){s.eventSeed=8;s.wood=100;s.food[4]=1;s.water=7;s.layout=Layout.initial(s)}
assert.equal(Game.dish(kit,2).stress,Game.dish(plain,2).stress-3)
for(const s of [plain,kit])s.meals=[2]
assert.equal(Game.dish(kit,2).stress,Game.dish(plain,2).stress)
for(const s of [plain,kit])assert(Game.act(s,'build',0))
assert.equal(kit.stress,plain.stress-3)
assert(!Layout.initial(kit)[0].folding);assert.equal(kit.tentAt,-1)
const demo=Game.start(0)
demo.layout=[{type:'shelter',r:1,x:1,z:3,folding:true},{type:'bed',x:0,z:.25,r:0},{type:'light',x:4,z:3,r:0}]
demo.bag.push(1);demo.usedBed=true
const before=Layout.absolute(demo.layout,demo.layout[1])
assert.equal(Layout.toggleTent(demo),'')
assert.deepEqual(demo.layout,[{...before,detached:true},{type:'tank',x:4,z:4.5,r:0},{type:'light',x:4,z:3,r:0,woodPaid:1}])
assert.equal(Layout.toggleTent(demo),'')
assert(demo.layout[0].folding);assert(!Layout.check(demo.layout,demo.layout[0]))
assert.equal(Layout.dimensions(Layout.initial(kit)[0])[0],4.5)
console.log('Country habitats and calendar, starter items, recipe variety, toolbox and tent upgrade passed')
