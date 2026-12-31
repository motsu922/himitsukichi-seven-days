'use strict'
// Iron plates from scrap: rare, never held back by luck, the same after a
// reload, kept in old saves and usable as a material.
const assert=require('assert'),Game=require('../game.js'),Reclaim=require('../reclaim.js'),Layout=require('../layout.js'),BuildGoal=require('../build-goal.js')
const site={x:40,z:60,rise:0},fresh=n=>Object.assign(Game.start(0,{...site}),{eventSeed:n,hp:100})
const firsts=[],gaps=[]
for(let n=1;n<=400;n++){
 const s=fresh(n*7919);let day=0,last=0
 // Two ordinary outings a day: wood, stone, food, water and driftwood.
 const round=['wood','get','stone','drift','mixed','fetch','bamboo','get']
 for(let k=0;k<240;k++){
  s.turn=Math.floor(k/2)*4+k%2;const op=round[k%8],b=JSON.stringify(s),twin=JSON.parse(b)
  const got=Reclaim.find(s,op);assert.equal(Reclaim.find(twin,op),got)
  if(!got)continue
  Reclaim.add(s,got);day=Math.floor(k/2)+1
  if(!last)firsts.push(day);else gaps.push(day-last)
  last=day
 }
 assert(last)
}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,at=(a,q)=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length*q)]
console.log('first plate: mean day',mean(firsts).toFixed(1),'median',at(firsts,.5),'90%',at(firsts,.9),'latest',Math.max(...firsts),'| then every',mean(gaps).toFixed(1),'days, longest',Math.max(...gaps))
assert(mean(firsts)>4&&Math.max(...firsts)<=15)
// Nothing at home, by night or while only reading; never a find or rubbish.
{const s=fresh(5);for(const op of ['rest','cook','process','relocate','road'])for(let k=0;k<50;k++)assert.equal(Reclaim.find(s,op),'')
 assert.equal(Game.addIron(s,2),'鉄板＋2');assert.equal(s.iron,2);assert.deepEqual(s.salvage,{});assert.equal(s.gomi||0,0);assert.equal(Game.addIron(s,0),'')}
// A real trip: the plate arrives with the usual goods and is written down.
// A second trip in the same part of the day adds nothing.
{const s=fresh(9);Reclaim.find(s,'wood');const luck=s.reclaimed.iron.luck;assert.equal(Reclaim.find(s,'drift'),'');assert.equal(s.reclaimed.iron.luck,luck)}
{let hit=0;for(let n=1;n<=60;n++){const s=fresh(n),wood=s.wood;assert(Game.act(s,'wood',0));assert(s.wood>wood);if(s.iron){hit++;assert.match(s.log.join('\n'),/鉄板＋1　廃材の中から見つけた/)}}assert(hit<=8)}
// Saves from before the plates.
{const s=fresh(3);delete s.iron;delete s.reclaimed;s.lumber=20;const left=Layout.stock(s,Layout.initial(s));assert.equal(left.iron,0);Game.addIron(s);assert.equal(s.iron,1)}
console.log('Iron plates from scrap OK')
