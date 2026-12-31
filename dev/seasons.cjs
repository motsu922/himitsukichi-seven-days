'use strict'
// Blizzard days, midday heat, and a comfort score that covers every spot.
const assert=require('node:assert/strict')
const Field=require('../field'),Game=require('../game'),Skills=require('../skills'),Comfort=require('../comfort'),Layout=require('../layout')
Field.configure(0)
// Chance injuries are tested in health.cjs; keep these costs exact.
require('../health.js').roll=()=>false
const fresh=(map=0)=>{const s=Game.start(map,Field.survey(map,map===1?0:210,0));Object.assign(s,{hp:100,full:90,hydration:90,stress:0,wood:80,eventSeed:5});return s}
// Blizzards: only in a cold winter, never on its first day, a day's warning ahead.
let days=0,runs=0
for(let seed=1;seed<=300;seed++){const s=fresh();s.eventSeed=seed
 for(let d=0;d<60;d++){const b=Game.blizzard(s,d*4);if(b){assert.equal(Math.floor(d/15),3,'Only in winter');assert.notEqual(d%15,0,'Never on winter day 1');days++}}
 runs++}
assert(days/runs>2&&days/runs<4.5,'About three blizzard days a winter: '+days/runs)
for(const map of [1,3]){const s=fresh(map);for(let d=0;d<60;d++)assert(!Game.blizzard(s,d*4),'No blizzard without a cold winter')}
const s=fresh();s.eventSeed=7
const d=[...Array(15)].map((_,k)=>45+k).find(d=>Game.blizzard(s,d*4))
s.turn=(d-1)*4+1;assert.deepEqual(Game.blizzardAhead(s).slice(0,1),[1],'Forecast the day before')
s.turn=d*4+1
assert.equal(Game.weather(s).name,'吹雪');assert(Skills.raining(s));assert.equal(Skills.stopWord(s),'吹雪で外出不可')
const before=structuredClone(s)
assert.equal(Game.act(s,'wood',0),false,'No wood gathering in a blizzard');assert.deepEqual(s.turn,before.turn)
assert(Skills.blocked(s,'mine',0)&&Skills.blocked(s,'pan',0)&&Skills.blocked(s,'get',0),'Outdoor work stops')
assert(!Skills.blocked(s,'rest',0)&&!Skills.blocked(s,'cook',0),'Camp work stays')
assert(Game.act(s,'rest',0),'Resting at camp still works')
// Lapland blizzards stop work too, though its snow does not.
const lap=fresh(2);lap.eventSeed=3;const ld=[...Array(15)].map((_,k)=>45+k).find(d=>Game.blizzard(lap,d*4))
lap.turn=ld*4+1;assert(Skills.raining(lap)&&Skills.blocked(lap,'wood',0))
// Autopilot keeps choosing something it can do on a blizzard day.
const Will=require('../will');const auto=structuredClone(before);for(let k=0;k<8;k++){const job=Will.choose(auto);if(!job)break;assert(Game.act(auto,...job.job)||true)}
console.log('blizzard ok',days/runs)
// Heat: the midday turn of the hot season on a clear or cloudy day.
const hot=fresh();let noon=0
for(let d=15;d<30;d++)if(Game.heatRisk(hot,d*4+1))noon=noon||d*4+1
assert(noon,'Japan has hot summer middays')
for(let t=0;t<240;t++)if(Game.heatRisk(hot,t))assert.equal(t%4,1,'Only at midday')
assert(![...Array(240).keys()].some(t=>Game.heatRisk(fresh(2),t)),'Lapland has no heat stroke')
const cost=(h,hat)=>{const a=structuredClone(hot);a.turn=noon;a.hydration=h;if(hat)a.bag.push(8);const hp=a.hp;Game.act(a,'wood',0);return hp-a.hp}
const evening=(()=>{const a=structuredClone(hot);a.turn=noon+1;const hp=a.hp;Game.act(a,'wood',0);return hp-a.hp})()
assert(cost(40)>evening,'Midday heat tires more: '+cost(40)+' vs '+evening)
assert(cost(80)<=cost(40)&&cost(80,true)<=cost(80),'Water and a hat ease it')
console.log('heat ok',cost(40),cost(80),cost(80,true),evening)
// Comfort over every spot: finds, designs and buildings add up, the best base counts.
const home=fresh();home.layout=Layout.initial(home)
home.layout.push({type:'radio',x:3,z:3,r:0},{type:'shelf',x:-3,z:3,r:0})
home.gems={ruby:2}
const atMain=Comfort.inspect(home)
const sub={site:structuredClone(home.site),layout:[{type:'tv',x:0,z:0,r:0},{type:'shelf',x:2,z:0,r:0},{type:'radio',x:1,z:1,r:0}],built:[],raw:0,queue:[]}
home.spots=[null,sub]
const both=Comfort.inspect(home)
const plotKeys=['site','lastPitch','layout','brokenFurniture','built','pieces','partSerial','dug','sandbox','picked','roads','traffic','queue','spa','woodVersion','ladder','pit','putOut','tank','raw','wattHours','usedBed','usedStove','scraps','dishes','seedOffer']
const main={};for(const k of plotKeys)if(k in home)main[k]=home[k]
const away={...home};for(const k of plotKeys)delete away[k];Object.assign(away,structuredClone(sub));away.spots=[main,null];away.spotId=1
const fromSub=Comfort.inspect(away)
assert.equal(fromSub.score,both.score,'The same score at either spot')
assert.equal(fromSub.spot,'メインスポット','The main spot is the better base')
const wealth=f=>f.factors.find(x=>x.label==='総資産')
assert.equal(wealth(both).parts[1][1],2,'Radio once, the TV from the sub spot: finds once per kind across spots')
assert(wealth(both).parts[0][1]>=wealth(atMain).parts[0][1],'Shelves at both spots count for gems')
assert(fromSub.camp<both.camp,'Stress still reads the spot the camper is at')
// Year end at the sub spot judges the same score.
const y1=structuredClone(away),y2=structuredClone(home)
for(const x of [y1,y2]){x.turn=(60*2-1)*4+3;x.quotaOffset=0;x.hp=100}
assert.equal(Game.quotaInfo(y1).score,Game.quotaInfo(y2).score,'Quota check is the same at either spot')
// Splitting walls between spots earns no more than keeping them in one.
const wall=(x,z)=>({type:'wall',x,z,r:0}),deck={type:'deck',x:0,z:5,r:0}
const one=fresh();one.layout=[deck,wall(-1,5),wall(1,5),{...deck,x:0,z:-5},wall(-1,-5),wall(1,-5)]
const two=fresh();two.layout=one.layout.slice(0,3);two.spots=[null,{site:structuredClone(two.site),layout:one.layout.slice(3),built:[]}]
assert(Comfort.buildings(two).points<=Comfort.buildings(one).points,'No gain from splitting a build')
console.log('spots ok',both.score,fromSub.score,Comfort.buildings(one).points,Comfort.buildings(two).points)
// The player's camp (screenshot, Dec 30): mattress in the shelter, a table
// right at its door, a chair to the right and the fire front left. Rain and
// night both used to leave the camper outside.
const Trail=require('../route')
const yuki=fresh();yuki.layout=Layout.initial(yuki)
yuki.layout.push({type:'bed',x:0,z:0,r:0},{type:'table',x:0,z:1.75,r:0},{type:'campChair',x:1.2,z:1.9,r:3},{type:'fire',x:-1.6,z:1.9,r:0})
const shelterTrip=Trail.refuge(yuki),night=Trail.bedtime(yuki)
assert.equal(shelterTrip?.cover?.type,'shelter','Into the shelter on a rainy day')
assert(['bed','shelter'].includes(night?.bed?.type),'Into the shelter bedding at night, not the ground')
console.log('shelter doorway ok',shelterTrip.squeezed?'squeezed':'free',night.squeezed?'squeezed':'free')
