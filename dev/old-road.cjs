'use strict'
// The old road: it exists on every map, keeps off water, landmarks and camps
// (older camps too), and gives up a few things a day at most.
const assert=require('node:assert/strict')
const Field=require('../field.js'),OldRoad=require('../old-road.js'),Game=require('../game.js')
const {hypot}=Math
let camps=0,far=0
for(const seed of [0,324916,7,99,20261231,555])for(let m=0;m<4;m++){
 Field.configure(seed)
 const {parts}=OldRoad.base(m)
 assert(parts.length===(m===1?1:2),`a road on map ${m} seed ${seed}`)
 const pts=parts.flat()
 assert(pts.some(p=>Math.abs(p[1])>490),'it leaves the map')
 for(const part of parts)part.forEach(([x,z],i)=>{
  assert(Math.abs(x)<=500&&Math.abs(z)<=500)
  assert(Field.shore(m,x,z)>.5,`dry ${m} ${seed} ${x},${z}`)
  for(const p of Field.landmarks(m))assert(hypot(p.x-x,p.z-z)>30,'clear of '+p.name)
  if(i)assert(hypot(x-part[i-1][0],z-part[i-1][1])<4.6,'no gaps')
 })
 // A new camp can't be set up on it; an older one there sends it round.
 const [x,z]=parts[0][Math.floor(parts[0].length/2)].map(Math.round)
 assert(Field.campError(m,{x,z}),'no camp on the road')
 const old={map:m,site:{x,z,seed,h:Field.height(m,x,z)},turn:4,eventSeed:5}
 const bent=OldRoad.road(old).parts.flat()
 assert(Math.min(...bent.map(p=>hypot(p[0]-x,p[1]-z)))>=26,`older camp ${m} ${seed}`)
 // Somewhere to look on most days from any camp, on its own bank.
 for(let k=0;k<40;k++){
  const a=(k*137.5%860)-430,b=(k*71.3%860)-430
  if(Field.campError(m,{x:a,z:b}))continue
  const s={map:m,site:{x:a,z:b,seed},turn:k*4,eventSeed:k},spot=OldRoad.spot(s)
  assert(spot,'somewhere to look');camps++;if(spot.distance>450)far++
  assert(Field.shore(m,spot.x,spot.z)>=3)
  if(m!==1)assert.equal(spot.x<Field.channel(m,spot.z),a<Field.channel(m,b),'same bank')
  assert(!OldRoad.contains({...s,site:{...s.site}},0,0),'the camp is off the road')
 }
}
assert(far/camps<.15,'mostly a walk away: '+far+'/'+camps)

// Once a day, by day, and never enough for the whole book.
Field.configure(324916)
const site=Field.survey?.(0,210,0)||{x:210,z:0,seed:324916}
let days=0,plates=0,finds=new Set(),dry=0,worst=0
const s={map:0,site,turn:0,eventSeed:42,collection:{}}
for(let d=0;d<2000;d++){
 s.turn=d*4
 if(OldRoad.reason(s))continue
 days++
 const got=OldRoad.search(s);OldRoad.searchedNow(s,got)
 assert.equal(OldRoad.reason(s),'今日はもう探しました')
 if(got.plate)plates++
 if(got.find){assert(OldRoad.dumped.includes(got.find)&&!finds.has(got.find));finds.add(got.find);s.collection[got.find]=1}
 dry=got.plate||got.find?0:dry+1;worst=Math.max(worst,dry)
}
assert.equal(days,2000);assert(worst<=OldRoad.patience)
assert(plates/days>.33&&plates/days<.55,'plates '+plates/days)
assert(finds.size===OldRoad.dumped.length&&finds.size<30)
// A save without a site, or on another land, is left alone.
assert.equal(OldRoad.road({map:0}),null)
assert.equal(OldRoad.road({map:0,site:{x:0,z:0,seed:5}}),null)
assert.equal(Game.roadside({map:0}),null)
console.log('Old road:',camps,'camps, plate every',(days/plates).toFixed(2),'searches, never more than',worst,'empty in a row')
// The search hands over real plates and finds, costs a little time, and is
// limited to one search per day. At night a lantern is required.
{
 let plates=0,found=0,went=0
 for(let n=1;n<=60;n++){
  const c=Game.start(0,Field.survey(0,210,0));Object.assign(c,{eventSeed:n*7919,turn:9,hp:96,full:86,hydration:88,stress:10})
  const dark={...structuredClone(c),turn:11}
  assert.equal(Game.act({...dark,bag:dark.bag.filter(id=>id!==5)},'roadside',0),false)
  assert(Game.act(dark,'roadside',0))
  const salvage=JSON.stringify(c.salvage),iron=c.iron||0,want=OldRoad.search(c)
  if(Game.act(c,'roadside',0)===false)continue
  went++
  assert.equal((c.iron||0)-iron,want.plate)
  if(want.plate){plates++;assert.match(c.log.join('\n'),/古い道路のそばを探した ・ 鉄板＋1/)}
  if(want.find){found++;assert(c.collection[want.find]===1&&JSON.stringify(c.salvage)!==salvage||want.find.startsWith('spray'))}
  const again=structuredClone(c);if(again.turn%4!==3&&Math.floor(again.turn/4)===2)assert.equal(Game.act(again,'roadside',0),false)
 }
 assert(went>40&&plates>10&&found>0,JSON.stringify({went,plates,found}))
}
