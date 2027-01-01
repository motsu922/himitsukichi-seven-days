'use strict'
// Reach each memory through a playable action, with real sites and weather.
const assert=require('node:assert/strict')
const Game=require('../game'), Field=require('../field'), Layout=require('../layout')
const Clock=require('../camp-clock'), Diary=require('../keepsakes'), catalog=require('../keepsake-list')
const Score=require('../camp-score')
Object.assign(global,{CampClock:Clock,Salvage:require('../salvage'),RareFurniture:require('../rare-furniture')})
global.Appliances=require('../appliances')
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
const dreams=require('../dream-list'),book=require('../camp-dreams')
Object.assign(global,{Game,Layout,TrailDiary:Diary,Memories:require('../memories')})
function check(key,s,i,op='moment'){
 const row=catalog.find(r=>r[0]===key)
 assert.ok(row&&!seen.has(key),key)
 assert(book.select(s,key),key+' should be selectable')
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
 const guide=book.plan(s,key)
 assert.deepEqual(guide.steps.filter(step=>!step.ok),[],key+' unfinished step')
 assert(!guide.blocked,key+' blocked')
 assert.deepEqual(s,before,key+' goal must not change the save')
 const action=op==='savor'?'eat':op
 Game.estimate(s,action,i)
 assert.deepEqual(s,before,key+' preview must not change the save')
 act(s,action,i)
 const saved=JSON.parse(JSON.stringify(s))
 assert.deepEqual(saved.diary?.[0],card,key)
 assert.deepEqual(saved.joys.days.find(row=>row.d===Game.calendarDay(saved,card.turn)).dreams,[key],key)
 const earned=Score.find(saved,Game.calendarDay(before))
 assert(Number.isInteger(Score.reward(key))&&Score.reward(key)>=10&&Score.reward(key)<=80,key)
 assert.equal(Score.base(earned,key),Score.reward(key),key)
 assert.equal(Score.value(earned,key,true),Score.points(Score.reward(key),Score.rate(before)),key)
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
// Test the book and the saved reward against the same real campsite.
function stargaze(items,reason='',facing=true){
 const s=light(camp(43,{items,at:[210,0]}))
 book.select(s,'night')
 const before=structuredClone(s),guide=book.plan(s,'night')
 assert.equal(guide.steps.find(t=>t.label==='焚き火に椅子を向ける').ok,facing)
 assert.deepEqual(guide.steps.filter(t=>!t.ok).map(t=>t.label),reason?[reason]:[])
 const view=Memories.fireView(s)
 assert.equal(!!view.place,!reason)
 assert.deepEqual(s,before)
 act(s,'moment',2)
 assert.equal(!!s.firstMoments?.night,!reason)
 assert.equal(!!Score.find(s,Game.calendarDay(before))?.dreams?.includes('night'),!reason)
 return view.place?.seat
}
const front=item('campChair',0,0),pit=item('fire',0,2.5)
for(let r=0;r<4;r++){
 const [x,z]=Layout.rotate(1.25,2.5,r)
 stargaze([{...front,r},item('fire',x,z)])
}
stargaze([front,item('fire',2,2)])
stargaze([front,item('fire',0,1.25)])
stargaze([front,item('fire',0,3),item('tarp',0,0)])
stargaze([front,item('fireStove',0,2)])
stargaze([{...front,type:'RFsofa'},pit])
stargaze([front,pit,item('wall',0,1.25)],'椅子と火の間の壁や段差を避ける')
stargaze([front,item('fire',0,4)],'焚き火から2.4m以内に椅子を置く')
for(const r of [1,2,3])stargaze([{...front,r},pit],'焚き火に椅子を向ける',false)
const rear={...item('bench',2,2.5),r:3}
assert.equal(stargaze([rear,front,pit]).type,'campChair')
const hiddenBed=camp(43,{built:[0],items:[item('shelter',-4,2.75),item('campChair',0,-1.25),item('fire',0,1.25)]})
Object.assign(hiddenBed,{bag:[1],usedBed:true})
hiddenBed.layout=Layout.initial(hiddenBed)
assert(Memories.fireView(hiddenBed).place)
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
const dinner=camp(40,{items:[item('table')]})
assert.equal(Diary.match(dinner,'savor',6),'stew')
dinner.campDream='meal'
assert.equal(Diary.match(dinner,'savor',6),'meal')
dinner.firstMoments={stew:{key:'stew'}}
delete dinner.campDream
assert.equal(Diary.match(dinner,'savor',6),'feast')
const meal=camp(40)
meal.food[0]=1
check('meal',meal,0,'savor')

assert.equal(seen.size,49)
const home=(turn,types=[],map=0,at)=>camp(turn,{map,at,items:types.map((k,j)=>typeof k==='string'?item(k,j?3:-4,-3):k)})
const handmade=(role,z)=>({...item('custom',0,z),role,title:'自作',blocks:[[0,0,0,1,5,1]]})
const cover=k=>[item(k,0,0),item('tarp',0,0)]
function wish(key,s){
 const def=dreams.defs.find(d=>d.id===key)
 assert(book.select(s,key),key)
 if(def.map!=null)assert(!book.select({map:(s.map+1)%4},key))
 if(def.op==='savor'){
  for(const [i,n] of Object.entries(Game.recipes[def.i][1])){
   s.food[i]=n
   if([4,5].includes(+i))s.fresh[i]=[s.turn+5]
  }
  if(Game.recipes[def.i][4])light(s)
 }
 assert(def.card[7](Diary.context(s,def.op,def.i)),key+' missing requirement')
 check(key,s,def.i,def.op)
}
wish('mySeat',home(40,[handmade('chair',0)]))
wish('round',home(40,['roundTable','campChair']))
wish('stillLife',home(33,['plant','table']))
wish('porch',home(34,['deck','bench']))
wish('nightLamp',home(43,['light','campChair']))
wish('sketchPlan',home(40,['sawBench','table']))
wish('bow',home(34,['vineChair']))
wish('myTable',home(40,[item('campChair',0,0),handmade('desk',1)]))
wish('sprout',home(40,['plant']))
wish('summerRoof',home(61,['deck']))
const nut=home(122,['bench']);nut.food[0]=1;wish('autumnNut',nut)
wish('winterTea',light(camp(184)))
wish('rainFarm',home(49,['farm']))
wish('canvas',home(49,cover('table')))
wish('blueHour',camp(30,{at:[-410,-290]}))
wish('farStars',home(43,['deck']))
wish('steamDawn',home(40,['goemon']))
wish('fireBath',home(34,['sauna']))
wish('coldRun',act(home(40,['coldBath']),'process',5))
wish('nap',home(40,['hammock']))
const long=home(30,['hammock'],0,[30,450])
wish('afterHike',act(long,'wood',1))
wish('cleanAir',act(home(33,['clothesLine']),'launder'))
wish('nightHarvest',home(43,['farm','light']))
wish('toast',act(camp(34),'process',5))
for(const key of ['salad','sweet','salt','forestSoup','grill','stew'])wish(key,home(40,tea()))
wish('beech',home(40,['deck'],0,[-210,470]))
wish('bambooSoup',home(40,['table']))
wish('maple',home(121,['campChair']))
wish('cedarBath',home(183,['goemon','light']))
wish('coral',home(121,['bench'],1))
wish('cherry',home(40,['table'],1))
wish('squall',home(62,cover('campChair'),1))
wish('palm',home(122,['hammock'],1))
wish('inari',home(76,['light'],2))
wish('crowberry',home(44,['table'],2))
wish('loyly',home(42,['sauna'],2))
wish('pineTea',home(120,tea(),2))
const water=[-70,0]
wish('blackwater',home(61,[],3,water))
wish('brazilNut',home(40,['table'],3))
wish('canopy',home(50,cover('vineChair'),3))
wish('riverNap',home(181,['deck','hammock'],3))
assert.equal(seen.size,95)
const useFind=(key,turn,items=[],at)=>{
 const {i}=dreams.defs.find(d=>d.id===key)
 const s=home(turn,[i,...items],0,at)
 s.wattHours=120
 wish(key,s)
 assert.equal(s.wattHours,120-Appliances.use[i][1])
 assert.equal(s.deviceAt[i],turn)
 return s
}
useFind('filmNight',43,['campChair'])
useFind('indoorStars',91)
useFind('brassStars',43)
useFind('sideB',34)
useFind('solo',43,['light'])
useFind('breakShot',43)
useFind('chapter',49,['campChair'])
assert.equal(useFind('cedarSunset',34).raw,5)
assert.equal(useFind('teaCart',40,['deck']).food[1],1)
useFind('skySwing',33)
useFind('shoreCanvas',30,[],[-410,-290])
useFind('mossGlass',88)
assert.equal(seen.size,107)
const cinema=home(43,['projector','campChair'])
assert(book.select(cinema,'filmNight'))
assert.equal(book.plan(cinema,'filmNight').steps.find(p=>!p.ok).menu,'charge')
assert.equal(Game.act(cinema,'device','projector'),false)
assert(!cinema.joys&&!cinema.firstMoments)
cinema.wattHours=120
cinema.turn=42
act(cinema,'device','projector')
assert(!cinema.firstMoments)
cinema.turn=43
act(cinema,'device','projector')
assert.equal(cinema.diary[0].key,'filmNight')
assert.equal(Score.today(cinema).dreams.length,1)
assert(!Diary.match(home(43,['RFtelescope'],0,[cave.x,cave.z]),'device','RFtelescope'))
assert(!Diary.match(home(43,['projector']),'device','projector'))
assert(!Diary.match(home(34), 'device','turntable'))
// In Inari the rain goals use real snowfall, never the rain sound bonus.
const snowSeat=home(76,cover('campChair'),2)
assert(!Game.rainSound(snowSeat))
book.select(snowSeat,'rain')
act(snowSeat,'moment',5)
assert.equal(snowSeat.diary[0].key,'rain')
assert.match(Diary.scene('rain',2)[1],/雪/)
assert.match(Diary.scene('autumnNut',3)[3],/減水期/)
assert.deepEqual([...seen,'waterwheel'].sort(),catalog.map(r=>r[0]).sort())
// The waterwheel's morning can no longer happen (Dec 31). Only a camper who
// lived it still has it listed.
global.icon=()=>'';global.Craft={safe:t=>t};global.Spots={name:()=>''};global.Game=Game
const fresh=camp(40),kept=Object.assign(camp(40),{firstMoments:{waterwheel:{key:'waterwheel',at:'6:00',turn:4,map:0,spot:0,w:0,temp:10}}})
assert.equal(book.choices.length,107)
assert.equal(new Set(book.choices).size,107)
assert.equal(Diary.listed(fresh).length,91)
assert.equal(Diary.listed(kept).length,92)
assert(!book.select(kept,'waterwheel'))
assert(Diary.listed(kept).some(([key])=>key==='waterwheel'))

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
// A handmade stone seat and desk count too. No fixed furniture kit is required.
const custom=(role,z)=>({...item('custom',0,z),role,title:'自作',blocks:[[0,0,0,1,5,1]]})
const corner=camp(40,{items:[custom('chair',0),custom('desk',1)],minute:120})
corner.campDream='morning'
assert.equal(Diary.match(corner,'moment',0),'morning')
act(corner,'moment',0)
assert(corner.firstMoments.morning)
assert.deepEqual(corner.dreamCorners.morning.slice(0,2).map(p=>p.slice(0,3)),[['chair',0,0],['desk',0,1]])
corner.layout.length=0
assert.equal(corner.dreamCorners.morning[1][0],'desk')
const slowFish=light(catchFish())
slowFish.campDream='meal'
act(slowFish,'savor',2)
assert.equal(Diary.count(slowFish),0)
act(slowFish,'eat',2)
assert(slowFish.firstMoments.meal)
assert.equal(Diary.count(slowFish),1)
console.log('Diary: all '+seen.size+' memories reached through Game.act and saved.')
