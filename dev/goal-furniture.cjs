'use strict'
// 目標の家具 (build-goal.js): the bill, the firewood kept back, the daily limit,
// who may saw, finishing, and time away. Run: node dev/goal-furniture.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
Object.assign(global,{Game:require('../game.js'),Field:require('../field.js'),Hobby:require('../hobby.js'),Will:require('../will.js'),Vines:require('../vines.js'),
 Salvage:require('../salvage.js'),Skills:require('../skills.js'),Layout:require('../layout.js'),RareFurniture:require('../rare-furniture.js'),
 RoomKits:require('../room-kits.js'),BuildGoal:require('../build-goal.js'),AwaySim:require('../away-sim.js')})
for(const [name,file] of Object.entries({FirstCamp:'first-camp',Pastimes:'pastimes',CampMusic:'camp-music',Studio:'studio',Appliances:'appliances',Farm:'farm',Autonomy:'camp-time'})){
 const code=fs.readFileSync(require.resolve('../'+file+'.js'),'utf8')
 global[name]=vm.runInThisContext('(()=>{'+(name==='Autonomy'?code.slice(code.indexOf('const Autonomy=')):code)+'\nreturn '+name+'})()',{filename:file+'.js'})
}
Field.configure(0)
const camp=(over={})=>{
 const s=Object.assign(Game.start(0,Field.survey(0,210,0)),{eventSeed:1,wood:30,water:8,hydration:90,full:90,hp:100,stress:5,pit:[1,2],...over})
 for(const id of [0,1,2,3,7,9,10])s.food[id]=6
 return s
}
const G=BuildGoal,jobs=s=>G.wishes(s).map(w=>w.job.join(':'))

// Every buildable piece can be a goal; finds, designs and unknown names cannot.
for(const id of ['campChair','wall','deck','tarp','sauna','hammock','kit:tea','kit:lodge','kit:room','kit:cottage'])assert.ok(G.valid(id),id)
for(const id of ['tv','RFsofa','custom','nothing','kit:none',undefined,7])assert.ok(!G.valid(id),String(id))
{const s=camp();assert.equal(G.set(s,'tv'),false);assert.ok(!s.wish)}

// Progress counts finished parts; logs on hand show as the paler part.
{const s=camp({wood:60,stones:[],stone:0});G.set(s,'goemon')
 let g=G.status(s)
 assert.deepEqual(g.need,{wood:24,stone:24,staves:2});assert.deepEqual(g.short,{wood:24,stone:24,staves:2})
 assert.equal(g.done,0);assert.ok(g.raw>.5);assert.equal(g.ready,false)
 Object.assign(s,{lumber:24,staves:2,stone:23});g=G.status(s)
 assert.deepEqual(g.short,{stone:1});assert.ok(g.done>.9&&g.done<1)
 s.stone=24;assert.equal(G.status(s).ready,true);assert.deepEqual(jobs(s),[])}
// Quarter planks from a refund still round up to a whole one.
{const s=camp({lumber:3.75});G.set(s,'spoolDesk');const n=Layout.woodFor({type:'spoolDesk'},s);assert.equal(G.status(s).short.wood,Math.ceil(n-3.75))}

// Firewood is kept back: a few mornings in summer, the whole winter from autumn.
{const s=camp({wood:6});G.set(s,'table');assert.equal(G.reserve(s),6);assert.ok(!jobs(s).some(j=>j.startsWith('process')));assert.ok(jobs(s).includes('wood:0'))
 s.turn=30*4;const p=Game.winterPlan(s);assert.ok(p.need>30);assert.equal(G.reserve(s),p.need)
 s.wood=p.need;assert.ok(!jobs(s).some(j=>j.startsWith('process')),'the winter stock is never sawn')
 s.wood=p.need+12;assert.ok(jobs(s).some(j=>j.startsWith('process')))}

// Only the goal's own parts may be sawn alone, and only while it is the plan.
{const s=camp();assert.ok(!Autonomy.allowed(s,['process',2]));G.set(s,'goemon')
 assert.ok(Autonomy.allowed(s,['process',2]));assert.ok(!Autonomy.allowed(s,['process',1]))
 s.autoPolicy='food';assert.ok(!Autonomy.allowed(s,['process',2]));assert.deepEqual(jobs(s),[])}

// Two goal jobs a day, then ordinary life; the next day starts afresh.
{const s=camp({wood:80});G.set(s,'sauna')
 const {jobs:day,p}=Autonomy.day(s);assert.equal(day.filter(([a])=>a==='process').length,G.perDay);assert.equal(G.spent(p),0)
 const t=structuredClone(s);t.wish.used={d:Game.calendarDay(t),n:G.perDay};assert.deepEqual(jobs(t),[]);t.turn+=4;assert.ok(jobs(t).length)}
// Hunger, thirst and tiredness come first.
for(const low of [{full:30},{hydration:40},{hp:30}]){const s=camp({wood:80,...low});G.set(s,'table');assert.notEqual(Autonomy.choice(s)?.job[0],'process',JSON.stringify(low))}

// The old plan comes back once the goal is dropped or built.
{const s=camp({autoPolicy:'food'});G.set(s,'campChair');assert.equal(s.autoPolicy,'goal');G.set(s,'table');assert.equal(s.wish.prev,'food')
 G.clear(s);assert.equal(s.autoPolicy,'food');assert.equal(s.wish,null)}
{const s=camp();G.set(s,'kit:tea');const before=[{type:'bench'}]
 s.layout=[...before,{type:'table'}];assert.equal(G.built(s,before),false);assert.ok(s.wish)
 s.layout=[...before,{type:'table'},{type:'bench'}];assert.equal(G.built(s,before),true);assert.equal(s.wish,null);assert.equal(s.autoPolicy,undefined)}

// Away: the run is an order, stops as soon as it is ready, and builds nothing.
{const s=camp({wood:40,turn:4});G.set(s,'campChair')
 const r=AwaySim.run(s,12*AwaySim.interval,{until:x=>G.status(x)?.ready!==false})
 assert.ok(G.status(r.state).ready);assert.equal(r.reason,'');assert.equal(r.jobs.at(-1)[0],'process');assert.equal((r.state.layout||[]).length,(s.layout||[]).length)
 assert.equal(s.lumber,0,'the camp that was left stays as it was')}
// A camp without a goal chooses exactly as before.
{const s=camp();assert.deepEqual(G.wishes(s),[]);assert.equal(G.status(s),null)}
console.log('build goal: ok')
