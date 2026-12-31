const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const Game=require('../game.js'),Field=require('../field.js'),CampClock=require('../camp-clock.js')
const Memories=require('../memories.js'),Skills=require('../skills.js')
// The base values are checked here; what a furniture pairing adds is in lounge.cjs.
require('../combos.js').enjoy=()=>''
const context={Game,Field,CampClock,Memories,Skills,structuredClone}
const Planner=vm.runInNewContext(fs.readFileSync(require.resolve('../planner.js'),'utf8')+';Planner',context)
const item=(type,x=0,z=0,r=0)=>({type,x,z,r})
const chair=item('campChair'),table=item('table',0,1),tarp=item('tarp'),fire=item('fire',0,2.5)
function camp(turn,layout=[],map=0){
 const s=Game.start(map,Field.survey(map,397,130))
 s.food[1]=2
 return Object.assign(s,{turn,layout:structuredClone(layout),tentAt:-1,eventSeed:2,water:2,stress:65,queue:[]})
}
function check(s,i,expected,note=''){
 context.s=s
 s.queue=[['moment',i]]
 const before=structuredClone(s),forecast=Game.estimate(s,'moment',i),plan=Planner.simulate()
 assert.deepEqual(s,before,'preview changed the live camp')
 assert.equal(plan.blocked,false)
 // 満足度 is harder to raise the higher it already is.
 expected=s.stress-Game.settle(s.stress,-expected)
 assert.equal(forecast.stress,-expected)
 assert.equal(plan.rows[0].impact.stress,-expected)
 assert(Game.act(s,'moment',i))
 assert.equal(s.stress,before.stress-expected)
 assert.equal(s.log[0].includes('込み'),!!note)
 if(note)assert(s.log[0].includes(note),s.log[0])
 assert.equal(JSON.stringify(plan.p),JSON.stringify(s))
 assert.equal(Game.act(s,'moment',i),false,'the same period is already used')
}

const tea=camp(0,[chair,table])
check(tea,0,13,'椅子と朝の食卓（＋3込み）')
assert.equal(tea.food[1],1)
assert.equal(tea.water,1)
check(camp(0,[item('bench',0,0,1),item('roundTable',-1.25,0)]),0,13,'朝の食卓')
check(camp(0,[{...item('custom'),role:'chair',title:'山の椅子',blocks:[[0,0,0,1,5,1]]},table]),0,13,'朝の食卓')
check(camp(0,[chair,item('table',0,4)]),0,10)
check(camp(0,[{...chair,r:2},table]),0,10)
check(camp(0,[chair,item('wall',0,.75),item('table',0,1.5)]),0,10)
check(camp(0,[{...chair,wear:60},table]),0,10)
check(Object.assign(camp(0,[chair]),{brokenFurniture:[table]}),0,10)
check(camp(0,[chair,table,item('wall',-.65,0,1),item('wall',.65,0,1)]),0,10)
check(camp(5,[chair,tarp]),5,15,'タープの下の椅子')
check(camp(5,[chair,item('roof')]),5,15,'タープの下の椅子')
check(camp(5,[chair,item('tarp',1.75,0)]),5,12)
check(camp(5,[chair]),5,12)
check(camp(0,[chair,tarp]),5,4)
// Snowfall and blizzards share the precipitation field with rain, but
// neither should start the rain loop or award a rainy-day seating bonus.
for(const [map,turn,name] of [[0,185,'雪'],[0,224,'吹雪'],[2,224,'吹雪']]){
 const s=camp(turn,[chair,tarp],map)
 assert.equal(Game.weather(s).name,name)
 assert.equal(Memories.listen(s),undefined)
 const jobs=Memories.jobs(s)
 assert.notEqual(jobs[5].icon,'rain')
 assert.match(jobs[8].err,/雪/)
 check(s,5,4)
}
const blizzard=camp(224,[chair,table])
check(blizzard,0,10)

const stars=(z=2.5)=>Object.assign(camp(27,[chair,{...fire,z}]),{pit:[1,2],embers:1})
check(stars(),2,19,'火を囲む椅子')
const gathering=stars()
gathering.layout.push(item('campChair',2,1),item('table',2,2))
check(gathering,2,19,'火を囲む椅子')
check(stars(1.25),2,16)
check(stars(4),2,16)
const cave=stars()
cave.site.cave=true
check(cave,2,16)
const cold=stars()
cold.embers=0
assert(!Game.act(cold,'moment',2))

// Same clock at the time of choosing, execution and reload. Crossing the
// expiry minute during the stretch still earns the benefit.
for(const [distance,elapsed,expected] of [[450,0,7],[451,0,10],[451,179,10],[451,180,7]]){
 const s=camp(0)
 s.site.dist[0]=distance
 assert(Game.act(s,'wood',1))
 if(distance>450)assert.equal(s.longWalkUntil,CampClock.minutes(s)+180)
 CampClock.advance(s,elapsed)
 check(JSON.parse(JSON.stringify(s)),7,expected,expected===10?'遠出のあと':'')
}
check(Object.assign(camp(0,[chair,table]),{pastimes:[0]}),0,7,'＋2込み')
check(Object.assign(camp(0,[chair,table]),{pastimes:[0,0,0]}),0,4,'込み')
check(Object.assign(camp(0,[chair,table]),{stress:11}),0,13,'込み')
check(Object.assign(camp(0,[chair,table]),{stress:7}),0,13,'込み')

const queued=context.s=camp(4,[chair,tarp])
queued.clockMinutes=CampClock.span(queued)-45
queued.queue=[['rest',0],['moment',5]]
const forecast=Planner.simulate()
assert(forecast.rows[1].impact.stress<=-9)
for(const args of queued.queue)assert(Game.act(queued,...args))
assert.equal(JSON.stringify(forecast.p),JSON.stringify(queued))
console.log('Camp moments passed: layout, shelter, fire, travel, repeat limits, forecasts and reservations')
