const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')

// Exercise the real classic scripts together, including the planner's isolated preview.
const source=['rare-furniture','extra-appliances','salvage','field','game','skills','appliances','memories','fish','planner']
 .map(file=>fs.readFileSync(path.join(__dirname,'..',file+'.js'),'utf8')).join('\n')
const context={structuredClone}
const {Game,Field,Memories,Planner}=vm.runInNewContext(source+';({Game,Field,Memories,Planner})',context)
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
assert.deepEqual([tea.turn,tea.stress,tea.water,tea.food[1],tea.hydration],[0,55,1,0,74])
assert.match(tea.log[0],/香草茶/)
blocked(tea,5)
assert(Game.act(tea,'get',0))
blocked(tea,0);blocked(tea,1)
assert(Game.act(tea,'get',0))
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
assert.equal(stars.stress,49)

const lounge=camp()
lounge.wattHours=90
lounge.salvage={RFhammock:1,radio:1}
blocked(lounge,3)
lounge.layout=[{type:'RFhammock'}]
blocked(lounge,3)
lounge.layout.push({type:'radio'})
assert(act(lounge,3));assert.equal(lounge.stress,45)
for(const item of [{type:'bench'},{type:'custom',role:'chair'}]){
 const s=camp()
 blocked(s,4)
 s.layout=[item]
 assert(act(s,4));assert.equal(s.stress,56)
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

for(let map=0;map<3;map++){
 const s=camp(map)
 let largest=0
 for(let i=0;i<3;i++){
  assert(Game.act(s,'get',2))
  assert(Number.isInteger(s.lastFish)&&s.lastFish>0)
  largest=Math.max(largest,s.lastFish)
  assert.equal(s.bestFish,largest)
  assert.equal(s.fishCount,i+1)
  assert(s.log[0].includes(s.lastFish+' cm'))
 }
 const before=JSON.stringify(s)
 assert(!Game.act(s,'get',2)) // night
 assert.equal(JSON.stringify(s),before)
}
const flood=camp(0,14)
assert(!Game.act(flood,'get',2))
assert(!flood.bestFish&&!flood.lastFish&&!flood.fishCount)

const s=context.s=camp()
s.water=2;s.food[1]=1
s.queue=[['moment',0],['get',2],['get',2],['moment',1]]
const before=JSON.stringify(s)
const {p,rows,blocked:failed}=Planner.simulate()
assert(!failed)
assert.deepEqual(Array.from(rows,r=>r.instant),[true,false,false,true])
assert.match(rows[0].name,/香草茶/)
assert.equal(JSON.stringify(s),before,'preview mutated the live save')
for(const [op,i] of s.queue)assert(Game.act(s,op,i))
assert.equal(JSON.stringify(p),JSON.stringify(s),'fish and moments must agree with the preview')
s.queue=[['moment',5],['get',2]]
const replay=Planner.simulate()
assert(replay.blocked)
assert(replay.rows[0].error)
assert.equal(replay.rows[1].at,'保留')
assert.equal(replay.p.fishCount,s.fishCount)
console.log('Moments, fishing records and planner forecast passed')
