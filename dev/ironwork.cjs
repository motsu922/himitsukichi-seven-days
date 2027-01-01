'use strict'
// The covered fire stove and the iron furniture.
const assert=require('assert'),Game=require('../game.js'),Layout=require('../layout.js'),WoodCare=require('../wood-care.js'),Maintenance=require('../maintenance.js'),BuildGoal=require('../build-goal.js')
const camp=(more={})=>{const s=Object.assign(Game.start(0,{x:40,z:60,rise:0}),{eventSeed:77,hp:100,wood:20,lumber:60,iron:8,pit:[901,902],woodVersion:2},more);s.stones=Array.from({length:20},(_,i)=>i+1);s.stone=20;s.serial=30;return s}
const firstRain=s=>{for(let t=0;t<400;t++)if(Game.rainy(Game.weather(s,t))&&t%4!==3&&!Game.weather(s,t).blizzard)return t}
// Rain: nothing over the fire, then the stove around it.
{const s=camp();s.turn=firstRain(s);assert(Game.hazard(s).soaked);assert.equal(Game.hearth(s).reason,Game.wetFire)
 const plan=Layout.initial(s),fire=plan.find(p=>p.type==='fire'),stove={type:'fireStove',x:fire.x,z:fire.z,r:0}
 assert.equal(Layout.check([...plan,stove],stove,s.site),'')
 const left=Layout.stock(s,[...plan,stove],true)
 assert.equal(left.iron,7);assert.equal(left.stone,12);assert.equal(stove.stoneIds.length,8);assert.equal(left.wood,60-Layout.woodFor(stove,s))
 s.layout=[...plan,stove];assert(!Game.hazard(s).fireBlocked);assert(Game.act(s,'heat',0));assert(s.heat);s.raw=3;s.water=0;assert(Game.act(s,'boil',0))
 // Taking it down gives the plate and stones back, and the fire goes out.
 const back=Layout.stock({...s,...left,lumber:left.wood},plan);assert.equal(back.iron,8);assert.equal(back.stone,20)
 s.layout=plan;Game.checkWind(s);assert(!s.heat)}
// A gale does not blow it out either.
{const s=camp();s.layout=[...Layout.initial(s),{type:'fireStove',x:-1.45,z:2.03,r:0,stoneIds:[1,2,3,4,5,6,7,8]}]
 for(let t=0;t<800;t++){s.turn=t;assert(!Game.hazard(s).fireBlocked)}}
// Moving the stove takes the fire along; there is one stove to a camp, and a
// tarp may stand over it.
{const s=camp(),plan=Layout.initial(s);plan.push({type:'fireStove',x:-3.5,z:3.75,r:1});Layout.settle(plan)
 const fire=plan.find(p=>p.type==='fire');assert.deepEqual([fire.x,fire.z,fire.r],[-3.5,3.75,1])
 const again=Layout.initial({...s,layout:plan}).find(p=>p.type==='fire');assert.deepEqual([again.x,again.z],[-3.5,3.75])
 const twin={type:'fireStove',x:4,z:-4,r:0};assert.match(Layout.check([...plan,twin],twin),/1つまで/)
 const tarp={type:'tarp',x:-3.5,z:3.75,r:0};assert.equal(Layout.check([...plan,tarp],tarp),'')
 const bench={type:'bench',x:-3.5,z:3.75,r:0};assert.notEqual(Layout.check([...plan,bench],bench),'')}
// Without a fire laid before, the stove is the place for it.
{const s=camp({pit:null});s.layout=[{type:'fireStove',x:2,z:2,r:0}];assert(Layout.initial(s).some(p=>p.type==='fire'&&p.x===2))}
// Iron furniture: what each does, and how little it wears.
{const s=camp();for(const [k,role] of [['ironTable','desk'],['ironGriddle','grill'],['woodStove','heater']])assert.equal(Game.furnitureRole({type:k}),role)
 const cold=Game.firewoodPerNight(s);s.layout=[{type:'woodStove',x:3,z:3,r:0}];assert.equal(Game.firewoodPerNight(s),cold-1);assert.equal(Game.hearth(s).cost,Game.hearth({...s,layout:[]}).cost-1)
 s.layout=[{type:'ironTable',x:3,z:3,r:0,wear:0},{type:'table',x:-3,z:3,r:0,wear:0}];s.turn=4;WoodCare.advance(s)
 assert(s.layout[0].wear>0&&s.layout[0].wear<=s.layout[1].wear/4+.001)}
// The iron of a broken piece is never lost.
{const s=camp({iron:0});s.brokenFurniture=[{type:'woodStove',x:3,z:3,r:0,wear:100}];s.layout=[]
 const q=Maintenance.quote(s,'rebuild',0);assert.equal(q.cost.iron,undefined);assert(!q.error,q.error)
 assert.equal(Maintenance.run(s,'scrap',0).next.iron,2)}
// Goals count plates, and only the plates are left to look for at the end.
{const s=camp({iron:0,wood:80,turn:4});BuildGoal.set(s,'fireStove');const g=BuildGoal.status(s);assert.equal(g.short.iron,1);assert(!g.ready)
 assert(BuildGoal.wishes(s).some(w=>w.job[0]==='drift'));Game.addIron(s);assert(BuildGoal.status(s).ready)}
// Old order of the pieces stays: visit links and layouts keep their numbers.
const tail=Layout.options.slice(-Layout.ironTypes.length-Layout.clothTypes.length);assert.deepEqual(tail.slice(0,5),Layout.ironTypes);assert.equal(Layout.options.at(-14),'bucket')
console.log('Covered stove and iron furniture OK')
