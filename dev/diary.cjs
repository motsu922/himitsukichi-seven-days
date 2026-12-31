'use strict'
// Reach each memory through a playable action, with real sites and weather.
const assert=require('node:assert/strict')
const Game=require('../game'), Field=require('../field'), Layout=require('../layout')
const Clock=require('../camp-clock'), Diary=require('../keepsakes'), catalog=require('../keepsake-list')
Field.configure(0)
const item=(type,x=-4,z=3)=>({type,x,z,r:0})
const chair=()=>item('campChair')
const tea=()=>[item('campChair',0,0),item('table',0,1)]
// Choose established camps after the first week, leaving time to have built the gear.
function camp(turn,{map=0,at=[397,130],minute=0,built=[],items=[],spot=0,stress=40}={}){
 const site=Field.survey(map,...at)
 assert.equal(site.err,'')
 const s=Object.assign(Game.start(map,site),{turn,clockMinutes:minute,eventSeed:2,tentAt:-1,
  water:4,raw:8,wood:40,stress,pit:[1,2],serial:3,built,layout:items,spotId:spot})
 s.food[1]=2
 s.layout=Layout.initial(s)
 return s
}
function act(s,op,i=0){
 assert.ok(Game.act(s,op,i),op+' '+i+' failed on turn '+s.turn+' '+s.msg)
 return s
}
const light=s=>act(s,'heat')
const seen=new Set()
function check(key,s,i,op='moment'){
 const row=catalog.find(r=>r[0]===key)
 assert.ok(row&&!seen.has(key),key)
 assert.equal(row[5],op,key)
 assert.ok(row[6]===i||row[6]==='*',key)
 const plan=Layout.initial(s)
 for(const p of plan)assert.equal(Layout.check(plan,p,s.site),'',key+' '+p.type)
 if(op==='savor'){
  const before=structuredClone(s)
  Game.estimate(s,op,i)
  assert.deepEqual(s,before,key+' cooking preview must not change the save')
  act(s,op,i)
  assert.equal(Diary.count(s),0,key+' should be recorded at mealtime')
 }
 const {w,temp}=Game.weather(s)
 const card={key,at:Clock.format(Clock.minutes(s)),turn:s.turn,calendarShift:s.calendarShift||0,
  map:s.map,spot:s.spotId||0,w,temp,...(op==='savor'?{dish:i}:{})}
 const before=structuredClone(s)
 const action=op==='savor'?'eat':op
 Game.estimate(s,action,i)
 assert.deepEqual(s,before,key+' preview must not change the save')
 act(s,action,i)
 const saved=JSON.parse(JSON.stringify(s))
 assert.deepEqual(saved.diary?.[0],card,key)
 assert.deepEqual(saved.firstMoments?.[key],card,key)
 assert.equal(Diary.count(saved),1,key)
 seen.add(key)
}
function hike(){
 const s=act(camp(30,{at:[30,450]}),'wood',1)
 assert.equal(s.longWalkUntil,Clock.minutes(s)+180)
 return s
}
function catchFish(){
 const s=camp(30)
 s.worms=4
 s.bag.push(7)
 act(s,'get',2)
 assert.ok(s.lastFishing.caught>0&&s.lastFishing.turn===s.turn)
 return s
}

// Time of day. clockMinutes counts minutes from the start of a period.
check('morning',camp(40,{items:tea(),minute:120}),0)
check('firstLight',camp(40,{minute:30}),0)
check('wake',camp(40,{minute:30}),6)
check('linen',act(camp(33,{items:[item('clothesLine')]}),'launder'),8)
check('shade',camp(33,{built:[0,3],items:[chair()]}),4)
check('dusk',hike(),1)
check('silhouette',camp(34),10)
check('night',light(camp(43,{items:[item('campChair',0,0),item('fire',0,2.5)]})),2)
check('midnight',light(camp(43,{minute:135})),2)
check('nightDesk',camp(31,{built:[0,5]}),10)

// Weather, including the first dry period after a shower.
check('rain',camp(49,{items:[item('campChair',0,0),item('tarp',0,0)]}),5)
check('storm',camp(90,{built:[0,6]}),5)
check('raindraw',camp(50),10)
check('drip',camp(92,{minute:120}),6)
check('puddle',camp(92),8)
check('windbreak',light(camp(54,{built:[0,1]})),9)
check('snowquiet',camp(76,{map:2}),5)
check('coldhands',light(camp(44,{map:2})),9)
check('hotwind',camp(29,{map:1,items:[item('hammock')]}),5,'spa')
check('overcast',camp(30),8)

// Terrain and camps.
check('stream',camp(40,{at:[-210,470]}),5)
check('beach',camp(28,{map:1}),5)
check('polar',camp(44,{map:2}),10)
check('rainforest',camp(39,{map:3}),5)
const cave=Field.landmarks(0).find(p=>p.kind==='cave')
check('cave',camp(40,{at:[cave.x,cave.z]}),10)
check('loft',act(camp(33),'ladder'),8)
check('pond',camp(30,{at:[-410,-290]}),1)
check('second',camp(40,{spot:1,minute:95}),0)
check('landing',light(camp(43,{spot:1})),2)

// Furnishings and the fireplace.
check('radio',Object.assign(camp(33,{items:[item('hammock'),item('radio',4,-3)]}),{wattHours:120}),3)
check('twine',camp(33,{items:[item('hammock')]}),5,'spa')
const sauna=()=>camp(33,{items:[item('sauna',-4,-3),item('coldBath',4,-3)]})
check('sauna',sauna(),3,'spa')
check('bath',camp(43,{items:[item('goemon')]}),4,'spa')
check('steam',camp(44,{map:2,items:[item('goemon')]}),4,'spa')
check('cool',camp(29,{map:1,items:[item('coldBath')]}),1,'spa')
check('home',camp(43,{built:[0,6],items:[chair()]}),4)
check('garden',camp(40,{items:[chair(),item('farm',4,-3)]}),4)
check('workshop',act(camp(40,{items:[item('sawBench')]}),'process',5),7)
check('ember',act(light(camp(40,{minute:310})),'rest'),9)

// Activity history.
check('legs',hike(),7)
const snack=hike()
snack.food[0]=1
check('trailSnack',snack,11)
check('bench',act(camp(40,{items:[chair()]}),'process',5),4)
check('breath',camp(33,{stress:60}),6)
check('firstCatch',catchFish(),1)

// Meals. Record the start of eating, after cooking has advanced the clock.
check('fish',light(catchFish()),2,'savor')
const crop=camp(40,{items:[item('farm'),item('table',0,1)]})
crop.food[20]=1
check('crop',crop,30,'savor')
const soup=light(camp(44,{map:2,items:[item('table')]}))
soup.food[3]=1
check('soup',soup,3,'savor')
const feast=light(camp(40,{items:[item('table')]}))
feast.fresh[5]=[feast.turn+4]
feast.food[2]=feast.food[3]=feast.food[5]=1
check('feast',feast,6,'savor')
const meal=camp(40)
meal.food[0]=1
check('meal',meal,0,'savor')

assert.equal(seen.size,49)
assert.deepEqual([...seen,'waterwheel'].sort(),catalog.map(r=>r[0]).sort())
// The waterwheel's morning can no longer happen (Dec 31). Only a camper who
// lived it still has it listed.
global.icon=()=>'';global.Craft={safe:t=>t};global.Spots={name:()=>''};global.Game=Game
const fresh=camp(40),kept=Object.assign(camp(40),{firstMoments:{waterwheel:{key:'waterwheel',at:'6:00',turn:4,map:0,spot:0,w:0,temp:10}}})
assert.equal(Diary.listed(fresh).length,49)
assert.equal(Diary.listed(kept).length,50)
assert.ok(!Diary.album(fresh).includes('水が届く朝')&&Diary.album(fresh).includes('0 / 49'))
assert.ok(Diary.album(kept).includes('水が届く朝')&&Diary.album(kept).includes('1 / 50'))

// Two qualifying actions can overlap. An unavailable action must not record
// a memory. On the next morning the previously unseen one takes priority.
const breakfast=act(camp(40,{items:tea()}),'moment',0)
assert.equal(breakfast.diary[0].key,'morning')
assert.equal(Game.act(breakfast,'moment',0),false)
assert.equal(Diary.count(breakfast),1)
const next=JSON.parse(JSON.stringify(breakfast))
for(let period=0;period<4;period++)Clock.advance(next,Clock.remaining(next))
act(next,'moment',0)
assert.deepEqual(next.diary.map(c=>c.key),['firstLight','morning'])
assert.deepEqual(next.firstMoments.morning,breakfast.diary[0])
assert.equal(Diary.count(next),2)

// The card uses the start time even when the end falls outside the window.
const early=act(camp(40,{minute:59}),'moment',0)
assert.equal(early.diary[0].at,'06:59')
assert.equal(Diary.count(act(camp(40,{minute:60}),'moment',0)),0)
const dry=camp(40)
dry.water=0
assert.equal(Game.act(dry,'moment',0),false)
assert.equal(Diary.count(dry),0)

// The same sauna scene works as three separate activities, in order.
const sequence=sauna()
act(sequence,'spa',0)
act(sequence,'spa',1)
assert.equal(Diary.count(sequence),0)
act(sequence,'spa',2)
assert.equal(sequence.diary[0].key,'sauna')
console.log('Diary: all '+seen.size+' memories reached through Game.act and saved.')
