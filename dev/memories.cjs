const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')

// Exercise the real classic scripts together, including the planner's isolated preview.
const source=['rare-furniture','extra-appliances','salvage','field','camp-clock','work-rhythm','health','hobby','game','skills','appliances','memories','fish',
 'stones','layout','resources','cave','route','roads','travel-time','planner']
 .map(file=>fs.readFileSync(path.join(__dirname,'..',file+'.js'),'utf8')).join('\n')
const context={structuredClone}
const {Game,Field,Memories,Planner,CampClock}=vm.runInNewContext(source+';({Game,Field,Memories,Planner,CampClock})',context)
function camp(map=0,turn=0){
 const state=Game.start(map,Field.survey(map,397,130))
 return Object.assign(state,{turn,eventSeed:3,stress:65,hydration:48,queue:[],worms:3})
}
const act=(s,i)=>Game.act(s,'moment',i)
function blocked(s,i){
 const before=JSON.stringify(s)
 assert(Memories.jobs(s)[i].err)
 assert.equal(act(s,i),false)
 assert.equal(JSON.stringify(s),before,'rejected moments must leave everything untouched')
}

const tea=camp()
blocked(tea,0)
tea.water=2;blocked(tea,0)
tea.food[1]=1
assert(act(tea,0))
assert.deepEqual([tea.turn,tea.stress,tea.water,tea.food[1],tea.hydration],[0,52,1,0,74])
assert.match(tea.log[0],/香草茶/)
blocked(tea,5)
assert(Game.act(tea,'get',0))
CampClock.advance(tea,CampClock.remaining(tea))
assert.equal(Game.clockText(tea),'12:00')
blocked(tea,0);blocked(tea,1)
assert(Game.act(tea,'get',0))
CampClock.advance(tea,CampClock.remaining(tea))
assert.equal(Game.clockText(tea),'17:00')
tea.hydration=95
assert(act(tea,1))
assert.deepEqual([tea.turn,tea.water,tea.hydration],[2,0,100])

const stars=camp(0,3)
stars.heat=true;stars.pit=[1,2]
assert.notEqual(Game.weather(stars).w,0)
blocked(stars,2)
stars.turn=27;stars.heat=false
assert.equal(Game.weather(stars).w,0)
blocked(stars,2)
stars.embers=1
assert(act(stars,2))
assert.equal(stars.stress,45)

const lounge=camp()
lounge.wattHours=90
lounge.salvage={RFhammock:1,radio:1}
blocked(lounge,3)
lounge.layout=[{type:'RFhammock'}]
blocked(lounge,3)
lounge.layout.push({type:'radio'})
const crafted=camp()
crafted.layout=[{type:'hammock'},{type:'radio'}]
crafted.wattHours=10
assert(act(crafted,3));assert.equal(crafted.wattHours,7)
assert(act(lounge,3));assert.equal(lounge.stress,Game.settle(41,-23))
for(const item of [{type:'bench'},{type:'custom',role:'chair'}]){
 const s=camp()
 blocked(s,4)
 s.layout=[{x:3,z:2,r:0,...item,...(item.type==='custom'?{blocks:[[0,0,0,0],[1,0,0,0],[2,0,0,0]]}:{})}]
 s.hp=48
 assert(act(s,4));assert.equal(s.stress,Game.settle(51,-Game.restEffect(item).relief))
 assert.equal(s.hp,48+Game.restEffect(item).hp)
}
const ambient=camp(2)
const deltas=[]
for(let t=0;t<4;t++){
 ambient.turn=t
 const stress=ambient.stress
 assert(act(ambient,5));deltas.push(stress-ambient.stress)
 blocked(ambient,5)
}
assert(deltas[0]>deltas[1]&&deltas[1]>=deltas[2]&&deltas[2]>=deltas[3])
assert.deepEqual([...ambient.pastimes],[5,5,5])

// The nature slot follows the weather at execution time. Snow and
// blizzards have precipitation too, but neither should play the rain loop.
for(const [map,turn,name] of [[0,0,'森の音を聴く'],[1,0,'波音を聴く'],[2,7,'雪原の静けさに浸る'],[2,15,'雪原の静けさに浸る'],[3,0,'熱帯林の音を聴く']]){
 const s=camp(map,turn)
 assert.equal(Memories.jobs(s)[5].name,name)
 assert(act(s,5))
 assert.equal(s.stress,57)
}
for(const [map,turn] of [[0,5],[0,14],[1,6],[3,2]]){
 const s=camp(map,turn),job=Memories.jobs(s)[5]
 assert.equal(job.name,'雨音を聴く')
 assert.equal(job.icon,'rain')
 assert(act(s,5))
 assert.deepEqual([s.turn,s.stress,s.water,s.hydration],[turn,50,0,48])
 assert.match(s.log[0],/雨音を聴く.*満足度＋15/)
 blocked(s,5)
}
const shower=camp(0,5)
assert(act(shower,5));shower.turn++
assert(act(shower,5));assert.equal(shower.stress,42)
shower.turn=14;shower.stress=2
assert(act(shower,5));assert.equal(shower.stress,1,'Near the top a comfort adds very little')

assert.equal(Memories.firstPerson(),false)
for(const [raw,expected] of [[null,false],['true',true],['false',false],['1',false]]){
 context.localStorage={getItem(key){assert.equal(key,'campMomentEyes');return raw}}
 assert.equal(Memories.firstPerson(),expected)
}
context.localStorage={getItem(){throw Error('storage disabled')}}
assert.equal(Memories.firstPerson(),false)

for(const [map,region] of ['森','潮風','雪原','熱帯林'].entries()){
 const jobs=Memories.jobs(camp(map))
 assert.equal(jobs.length,15)
 assert(jobs[6].name.includes(region)&&jobs[6].name.includes('深呼吸'))
 assert.deepEqual(Array.from(jobs.slice(7,12),j=>j.name),['のびのびストレッチ','雲を眺める','火に手をかざす','タブレットでスケッチ','木の実をつまむ'])
}
for(const turn of [0,3,5,14])for(const [id,gain] of [[6,8],[7,9],[10,9],[11,10]]){
 const s=camp(0,turn)
 s.full=67;s.food[0]=2
 assert(act(s,id))
 assert.deepEqual([s.turn,s.stress,s.full,s.food[0],s.momentTurn],[turn,65-gain,id===11?77:67,id===11?1:2,turn])
 assert.match(s.log[0],new RegExp(Memories.jobs(s)[id].name))
 blocked(s,id);blocked(s,5)
}
const bite=camp(0,5)
blocked(bite,11)
bite.food[0]=1;bite.full=97
assert(act(bite,11))
assert.deepEqual([bite.food[0],bite.full],[0,100])
assert.match(bite.log[0],/満腹＋3/)
bite.turn++;blocked(bite,11)
for(const turn of [0,1,2])assert(act(camp(0,turn),8))
blocked(camp(0,3),8)
blocked(camp(),9)
for(const fire of [{heat:true},{embers:1}]){
 const s=Object.assign(camp(0,3),fire)
 assert(act(s,9))
 assert.deepEqual([s.stress,s.heat,s.embers],[52,!!fire.heat,fire.embers||0])
}
for(const turn of [5,14]){
 const s=Object.assign(camp(0,turn),{heat:true,water:2})
 blocked(s,8);blocked(s,9);blocked(s,1)
}
const picnic=context.s=camp(0,4)
picnic.clockMinutes=315
picnic.food[0]=1;picnic.full=65
picnic.queue=[['moment',7],['rest',0],['moment',11]]
const forecast=Planner.simulate()
assert(!forecast.blocked)
assert.deepEqual(Array.from(forecast.rows,r=>r.minutes),[45,45,45])
assert.deepEqual(Array.from(forecast.rows,r=>r.until),['12:00','12:45','13:30'])
assert.equal(forecast.p.food[0],0)
assert.equal(picnic.food[0],1)
for(const [op,i] of picnic.queue)assert(Game.act(picnic,op,i))
assert.equal(JSON.stringify(picnic),JSON.stringify(forecast.p))
const cloudy=context.s=camp(0,4)
cloudy.clockMinutes=CampClock.span(cloudy)-45
cloudy.queue=[['rest',0],['moment',8]]
assert.match(Planner.simulate().rows[1].error,/雨/)

for(const [turn,name] of [[4,'雨音を聴く'],[6,'森の音を聴く']]){
 const s=context.s=camp(0,turn)
 s.clockMinutes=CampClock.span(s)-45
 s.queue=[['rest',0],['moment',5]]
 const before=JSON.stringify(s),preview=Planner.simulate()
 assert(!preview.blocked)
 assert(preview.rows[1].name.includes(name))
 assert.equal(JSON.stringify(s),before)
 for(const [a,i] of s.queue)assert(Game.act(s,a,i))
 assert.equal(JSON.stringify(s),JSON.stringify(preview.p))
}

const loop={paused:false,volume:.36}
Object.assign(context,{sound:[null,loop],document:{hidden:false},muted:true,audio(){throw Error('must reuse the existing loop')}})
assert.equal(Memories.listen(shower),undefined)
context.muted=false;context.document.hidden=true
assert.equal(Memories.listen(shower),undefined)
context.document.hidden=false
assert.equal(Memories.listen(camp(2,7)),undefined)
assert.equal(loop.volume,.36)
const restore=Memories.listen(shower)
assert(loop.volume>.36)
restore();assert.equal(loop.volume,.36)

for(let map=0;map<3;map++){
 const s=camp(map)
 // The cast roll includes the departure minute. These seeds keep three
 // first-cast catches with trail breaks and the repeated-job time saving.
 s.eventSeed=[1,1,33][map]
 let largest=0
 for(let i=0;i<3;i++){
  assert(Game.act(s,'get',2))
  assert(Number.isInteger(s.lastFish)&&s.lastFish>0)
  largest=Math.max(largest,s.lastFish)
  assert.equal(s.bestFish,largest)
  assert.equal(s.fishCount,i+1)
  assert(s.log[0].includes(s.lastFish+' cm'))
 }
 // Recover after three round trips so the night check isn't a game over.
 assert(Game.act(s,'rest',0))
 assert(Game.act(s,'rest',0))
 CampClock.advance(s,22*60-CampClock.minutes(s))
 assert.equal(Game.clockText(s),'22:00')
 assert(!s.end)
 s.worms=1
 assert(Game.act(structuredClone(s),'get',2)) // lantern
 s.bag=s.bag.filter(k=>k!==5)
 const before=JSON.stringify(s)
 assert(!Game.act(s,'get',2)) // dark
 assert.equal(JSON.stringify(s),before)
}
const flood=camp(0,14)
assert(!Game.act(flood,'get',2))
assert(!flood.bestFish&&!flood.lastFish&&!flood.fishCount)

const s=context.s=camp()
s.water=2;s.food[1]=1;s.eventSeed=2
// Start late in the morning. The first outing crosses noon and the five
// short rests carry the camper into the sunset window for the last toast.
s.clockMinutes=310
s.queue=[['moment',0],['get',2],['get',2],...Array.from({length:5},()=>['rest',0]),['moment',1]]
const before=JSON.stringify(s)
const {p,rows,blocked:failed}=Planner.simulate()
assert(!failed)
// Each 570 m round trip adds 8 minutes of walking and a 5-minute break.
// The repeat saves 5 minutes on the 45-minute fishing job alone.
assert.deepEqual(Array.from(rows,r=>r.minutes),[45,58,53,45,45,45,45,45,45])
assert.equal(p.fishCount,2)
assert.equal(p.turn,2)
assert.equal(p.worms,1)
assert.equal(rows.at(-1).until,'18:16')
assert.match(rows[0].name,/香草茶/)
assert.equal(JSON.stringify(s),before,'preview mutated the live save')
for(const [op,i] of s.queue)assert(Game.act(s,op,i))
assert.equal(JSON.stringify(p),JSON.stringify(s),'fish and moments must agree with the preview')
s.queue=[['moment',5],['get',2]]
const replay=Planner.simulate()
assert(replay.blocked)
assert(replay.rows[0].error)
assert.equal(replay.rows[1].at,'1日目 18:16')
assert.equal(replay.p.fishCount,s.fishCount+1)
console.log('12 moments, eye-level preference, rain audio, snacks, fishing records and planner forecast passed')
