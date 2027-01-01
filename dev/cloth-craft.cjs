'use strict'
// The woven and cloth pieces (Jan 1): a reclining chair, three tarps of other
// shapes, three foot mats and a folding screen.
const assert=require('assert')
globalThis.Game=require('../game.js');globalThis.Layout=require('../layout.js')
const Game=globalThis.Game,Layout=globalThis.Layout,Nearby=require('../nearby.js'),Combos=require('../combos.js'),ClothCraft=require('../cloth-craft.js')
const camp=(more={})=>{const s=Object.assign(Game.start(0,{x:40,z:60,rise:0}),{eventSeed:77,hp:100,wood:20,lumber:60,weave:20,plantRope:20,pit:[901,902],woodVersion:2},more);s.serial=30;return s}
const firstRain=s=>{for(let t=0;t<400;t++)if(Game.rainy(Game.weather(s,t))&&t%4!==3&&!Game.weather(s,t).blizzard)return t}
const types=['recliner','hexaTarp','rectaTarp','wingTarp','matCheck','matArrow','matWave','partition']
// Eight pieces, appended after everything older so saved layouts and visit links keep their numbers.
assert.deepEqual(Layout.clothTypes,types)
assert.deepEqual(Layout.options.slice(-8),types)
for(const k of types){assert(Layout.catalog[k]&&Layout.spa[k],k);assert(ClothCraft.has(k),k)}
// Every model draws with finite numbers.
for(const k of types){
 let n=0
 const ok=(...a)=>{for(const v of a.flat(2))if(typeof v==='number')assert(Number.isFinite(v),k);n++}
 ClothCraft.draw({box:ok,rod:ok,quad:ok,blob:ok,tri:ok},{type:k,x:0,z:0,r:0})
 assert(n>10,k)
}
// Costs: woven pieces use 編み地 and rope; materials come off on save and come back when taken down.
{const s=camp(),plan=Layout.initial(s),chair={type:'recliner',x:3,z:4,r:0}
 assert.equal(Layout.check([...plan,chair],chair,s.site),'')
 const left=Layout.stock(s,[...plan,chair],true)
 assert.equal(left.weave,19);assert.equal(left.plantRope,19);assert.equal(left.wood,60-Layout.woodFor(chair,s))
 assert.equal(Game.furnitureRole(chair),'chair')}
// Rain: a hexa tarp over the fire lets it burn; a wing tarp beside it does not.
{const s=camp();s.turn=firstRain(s);assert(Game.hazard(s).soaked)
 const plan=Layout.initial(s),fire=plan.find(p=>p.type==='fire')
 const hexa={type:'hexaTarp',x:fire.x,z:fire.z+1.05,r:0}
 assert.equal(Layout.check([...plan,hexa],hexa,s.site),'')
 s.layout=[...plan,hexa];assert(!Game.hazard(s).soaked)
 s.layout=[...plan,{type:'wingTarp',x:fire.x+3.2,z:fire.z,r:0}];assert(Game.hazard(s).soaked)
 // The covered-fire helpers find places for the newer tarps too.
 s.layout=[...plan,{type:'rectaTarp',x:fire.x,z:fire.z+1.2,r:1}];assert(!Game.hazard(s).soaked)}
// Tarps keep rain off the camp, in proportion to the ground they cover.
{const s=camp(),base=Game.protect(s)[0]
 s.layout=[...Layout.initial(s),{type:'wingTarp',x:-4,z:-4.5,r:0}];const wing=Game.protect(s)[0]
 s.layout=[...Layout.initial(s),{type:'hexaTarp',x:-4,z:-4.5,r:0}];const hexa=Game.protect(s)[0]
 assert(base<wing&&wing<hexa,[base,wing,hexa])}
// Poles: a table may stand under the fly but not on a pole; two tarps may not overlap.
{const s=camp(),plan=Layout.initial(s),tarp={type:'hexaTarp',x:2,z:-4.5,r:0},a=[...plan,tarp]
 const under={type:'table',x:2,z:-4.5,r:0};assert.equal(Layout.check([...a,under],under,s.site),'')
 const onPole={type:'stool',x:2+2.05,z:-4.5,r:0};assert.match(Layout.check([...a,onPole],onPole,s.site),/支柱/)
 const turned={...tarp,r:1},onTurned={type:'stool',x:2,z:-4.5+2.05,r:0};assert.match(Layout.check([...plan,turned,onTurned],onTurned,s.site),/支柱/)
 const other={type:'wingTarp',x:3,z:-4,r:0};assert.match(Layout.check([...a,other],other,s.site),/タープ同士/)
 const big={type:'tarp',x:3.5,z:-4.9,r:0};assert.match(Layout.check([...a,big],big,s.site),/タープ同士/)}
// Mats lie flat: a chair may stand on one, a second mat may not, and never on the fire.
{const s=camp(),plan=Layout.initial(s),mat={type:'matCheck',x:1.5,z:5,r:0}
 const chair={type:'campChair',x:1.5,z:5,r:0};assert.equal(Layout.check([...plan,mat,chair],chair,s.site),'')
 const mat2={type:'matWave',x:1.7,z:5,r:0};assert.notEqual(Layout.check([...plan,mat,mat2],mat2,s.site),'')
 const fire=plan.find(p=>p.type==='fire'),hot={type:'matArrow',x:fire.x,z:fire.z,r:0};assert.notEqual(Layout.check([...plan,hot],hot,s.site),'')}
// The screen: half a wall against the wind, and it hides one side from the other.
{const s=camp(),wind=Game.protect(s)[1]
 s.layout=[...Layout.initial(s),{type:'partition',x:4,z:4,r:0}];assert.equal(Game.protect(s)[1],Math.min(100,wind+4))
 const a={type:'campChair',x:0,z:5,r:0},b={type:'campChair',x:0,z:3,r:0},screen={type:'partition',x:0,z:4,r:0}
 assert(!Nearby.parted([a,b],s.site,a,b));assert(Nearby.parted([a,b,screen],s.site,a,b))}
// New pairings join in: a recliner by the fire, bare feet on a mat, a recliner under a tarp.
{const s=camp();s.layout=[...Layout.initial(s)];const fire=s.layout.find(p=>p.type==='fire')
 s.layout.push({type:'recliner',x:fire.x+1.6,z:fire.z,r:0},{type:'matArrow',x:fire.x+1.6,z:fire.z+.7,r:0})
 const ids=Combos.all(s).map(c=>c.id);assert(ids.includes('recline-fire'),ids);assert(ids.includes('recline-mat'),ids)
 const t=camp();t.layout=[...Layout.initial(t),{type:'wingTarp',x:-4,z:-4.5,r:0},{type:'recliner',x:-4,z:-4.5,r:0}]
 assert(Combos.all(t).some(c=>c.id==='tarp-recline'))}
console.log('Woven and cloth pieces OK')
