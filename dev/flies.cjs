'use strict'
// Run the game clock, meals and planner on ordinary saves. No wall time or renderer.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const Game=require('../game'),Clock=require('../camp-clock'),Field=require('../field'),Skills=require('../skills')
const load=(file,name,s)=>vm.runInNewContext(fs.readFileSync(require.resolve('../'+file+'.js'),'utf8')+';'+name,
 {Game,Field,Skills,structuredClone,s})
const reload=s=>JSON.parse(JSON.stringify(s))
Field.configure(0)
const camp=(extra={})=>Object.assign(Game.start(0,Field.survey(0,210,0)),
 {eventSeed:1,hygiene:90,stress:30,hydration:45,water:5,wood:10,...extra})
const stats=s=>[Clock.minutes(s),Game.dirty(s),Game.flies(s),s.hygiene,s.stress]

// No hourly rounding or loss of partial minutes on reload. A plate remains
// attractive to flies even after scraps have been taken away.
{
 const clean=camp()
 Clock.advance(clean,119)
 assert.deepEqual(stats(clean),[479,0,0,90,30])
 Clock.advance(clean,1)
 assert.deepEqual(stats(clean),[480,0,0,89,30])
 let s=camp()
 const dish=Game.leaveDish(s,0)
 s.scraps=0
 assert.equal(Game.plateFlies(s,dish),0)
 Clock.advance(s,59)
 assert.deepEqual(stats(s),[419,1,0,90,30])
 s=reload(s)
 Clock.advance(s,1)
 assert(Game.plateFlies(s,s.dishes[0])>0)
 assert.equal(Game.flies(s),Game.plateFlies(s,s.dishes[0]))
 Clock.advance(s,19)
 assert.equal(s.stress,30)
 Clock.advance(s,1)
 assert.equal(s.stress,31)
 Clock.advance(s,39)
 assert.deepEqual([s.hygiene,s.stress],[90,32])
 s=reload(s)
 Clock.advance(s,1)
 assert.equal(s.hygiene,89)
 assert.equal(s.stress,33)
 const first=s.stress
 Clock.advance(s,59)
 assert.deepEqual([s.hygiene,s.stress],[89,first+2])
 s=reload(s)
 Clock.advance(s,1)
 assert.equal(s.hygiene,88,'Two hours with flies should cost one extra point')
 assert.equal(s.stress,first+3)
 const swarm=reload(s)
 Clock.advance(swarm,9)
 assert.equal(swarm.stress,s.stress)
 Clock.advance(swarm,1)
 assert.equal(swarm.stress,s.stress+1)
 const blocked=reload(s)
 blocked.water=0
 const before=structuredClone(blocked)
 assert(!Game.act(blocked,'tidy',0))
 assert.deepEqual(blocked,before)
 assert(Game.act(s,'tidy',0))
 assert.deepEqual([Game.flies(s),Game.dirty(s),s.water,s.hygiene],[0,0,4,86])
 const after=s.stress
 Clock.advance(s,120)
 assert.deepEqual([Game.flies(s),s.hygiene,s.stress],[0,85,after])
}

// Legacy dishes and scraps have no timestamp. Previewing must not stamp
// them onto the live save, and reloading must not restart the grace period.
for(const legacy of [{dishes:[{id:2}],scraps:0},{scraps:1}]){
 const s=camp({turn:16,...legacy}),copy=structuredClone(s)
 assert.equal(Game.flies(s),0)
 Game.estimate(s,'rest',0)
 assert.deepEqual(s,copy)
 Clock.advance(s,59)
 assert.equal(Game.flies(s),0)
 const back=reload(s)
 Clock.advance(back,1)
 assert(Game.flies(back)>0)
}

// The clock starts at the end of the meal, not during long preparation.
{
 const s=camp({heat:true,pit:[1,2],full:30})
 s.food[2]=1
 const start=Clock.minutes(s),prepCost=Game.hygieneCost(s,'savor',1)
 assert(Game.act(s,'savor',1))
 assert.deepEqual([Game.dirty(s),Game.flies(s)],[0,0],'No dirty plate from preparation alone')
 assert(!s.ate)
 const ready=Clock.minutes(s),eatCost=Game.hygieneCost(s,'eat',1)
 assert(Game.act(s,'eat',1))
 assert(Clock.minutes(s)>ready&&Clock.minutes(s)-start>60)
 assert.deepEqual([Game.dirty(s),Game.flies(s)],[1,0])
 Clock.advance(s,59)
 assert.equal(Game.flies(s),0)
 Clock.advance(s,1)
 assert(Game.flies(s)>0)
 const elapsed=Clock.minutes(s)-start
 assert.equal(s.hygiene,90-prepCost-eatCost-Math.floor(elapsed/120))
}

// Each dish has its own attraction timer, regardless of how many are left.
{
 const s=camp(),old=Game.leaveDish(s,0)
 Clock.advance(s,110)
 const next=Game.leaveDish(s,1)
 Clock.advance(s,59)
 assert(Game.plateFlies(s,old)>0)
 assert.equal(Game.plateFlies(s,next),0)
 assert.equal(Game.flies(s),Game.plateFlies(s,old))
 Clock.advance(s,1)
 assert(Game.plateFlies(s,next)>0)
 assert.equal(Game.flies(s),Game.plateFlies(s,old)+Game.plateFlies(s,next))
}

// A prepared meal survives a reload without leaving any dirty dishes.
// Eating two courses starts two timers, but exposure is charged just once.
{
 const s=camp({heat:true,pit:[1,2],full:30})
 s.food[0]=s.food[1]=s.food[2]=1
 assert(Game.act(s,'cook',0)&&Game.act(s,'cook',1))
 Clock.advance(s,60)
 const back=reload(s)
 assert.deepEqual([Game.dirty(back),Game.flies(back)],[0,0])
 assert(Game.act(back,'eat',-1))
 assert.equal(Game.dirty(back),2)
 const after=back.stress
 Clock.advance(back,59)
 assert.equal(Game.flies(back),0)
 Clock.advance(back,1)
 assert(back.dishes.every(d=>Game.plateFlies(back,d)>0))
 Clock.advance(back,60)
 assert.equal(back.stress,after+3)
}

// Splitting an advance at weather boundaries or saving partway through
// must produce the same costs as a single long advance.
{
 const whole=camp({full:100,hydration:100})
 Game.leaveDish(whole,0)
 const split=reload(whole)
 Clock.advance(whole,705)
 for(const n of [59,1,120,179,1,2,297,1,45])Clock.advance(split,n)
 assert.deepEqual(stats(split),stats(whole))
 assert.equal(Clock.minutes(whole),360+705)
 const insects=Game.plateFlies(whole,whole.dishes[0])
 assert(Number.isInteger(insects)&&insects>1&&insects<=6)
 const stale=reload(whole)
 stale.turn+=4*30
 assert.equal(Game.plateFlies(stale,stale.dishes[0]),6,'Old dishes must not spawn unlimited flies')
 const night=camp({turn:3})
 Game.leaveDish(night,2)
 assert(Game.act(night,'sleep',0))
 assert.equal(Clock.minutes(night),1800)
 assert.equal(night.hygiene,90-1-4-3,'Sleep, eight hours elapsed and seven hours with flies')
 assert.equal(night.scraps,0)
 assert(Game.flies(night)>0)
}

// One short job straddles noon. The game's internal idle transition should
// account for the same elapsed time as letting the clock run those minutes.
{
 const s=camp()
 Game.leaveDish(s,0)
 Clock.advance(s,359)
 const idle=structuredClone(s),estimate=Game.estimate(s,'drink',0)
 Clock.advance(idle,2)
 const start=s.hygiene
 assert(Game.act(s,'drink',0))
 assert.equal(s.turn,1)
 assert.equal(s.clockMinutes,1)
 assert.equal(s.hygiene,idle.hygiene-Game.hygieneCost(s,'drink',0))
 assert.equal(s.hygiene-start,estimate.hygiene)
}

// A short action can cross the hourly boundary. Repeated estimates and
// queue previews must charge only the simulated camp, never the live one.
{
 const s=camp({queue:[['drink',0],['rest',0],['rest',0],['tidy',0]]})
 Game.leaveDish(s,0)
 Clock.advance(s,119)
 const before=structuredClone(s),planner=load('planner','Planner',s)
 const preview=planner.simulate()
 assert(!preview.blocked)
 assert.deepEqual(stats(planner.simulate().p),stats(preview.p))
 assert.deepEqual(s,before)
 for(const [j,[op,i]] of s.queue.entries()){
  const saved=structuredClone(s),estimate=Game.estimate(s,op,i)
  assert.deepEqual(Game.estimate(s,op,i),estimate)
  assert.deepEqual(s,saved)
  assert(Game.act(s,op,i))
  const delta=[s.hygiene-saved.hygiene,s.stress-saved.stress]
  const impact=preview.rows[j].impact
  assert.deepEqual([estimate.hygiene,estimate.stress],delta,op+' estimate')
  assert.deepEqual([impact.hygiene,impact.stress],delta,op+' preview')
  if(j===0)assert(delta[0]===-2&&delta[1]>0,'Drink plus elapsed time and fly stress')
 }
 assert.deepEqual(stats(s),stats(preview.p))
}

// Dirty plates stay at their own spot. Their age advances in the camper's
// absence, but the camper at a clean spot pays only the base time charge.
{
 const Spots=load('spots','Spots'),home=camp()
 Game.leaveDish(home,2)
 const away=Spots.move(home,null,Field.survey(0,300,0))
 assert(away)
 const {hygiene,stress}=away
 Clock.advance(away,180)
 assert.deepEqual([Game.flies(away),away.hygiene,away.stress],[0,hygiene-1,stress])
 const back=Spots.move(reload(away),0)
 assert(back&&Game.flies(back)>0)
 assert.equal(back.hygiene,away.hygiene-Game.hygieneCost(away,'relocate',90))
 assert(Game.act(back,'tidy',0))
 assert.equal(Game.flies(back),0)
}
console.log('Plate ageing, timed hygiene and stress, cleanup, sleep, reloads, estimates, planner and multiple spots passed')
