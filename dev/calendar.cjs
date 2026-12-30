// node dev/calendar.cjs — 60-day year, carried-over saves and winter firewood.
const assert=require('node:assert/strict')
const Game=require('../game.js'),Field=require('../field.js')
Field.configure(0)
const s=Game.start(0,Field.survey(0,210,0))
assert.equal(s.calendar,2);assert.equal(Game.dateLabel(s),'春 1日目')
s.turn=4*59;assert.equal(Game.season(s),3);assert.equal(Game.dateLabel(s),'冬 15日目')
s.turn=4*60;assert.equal(Game.dateLabel(s),'2年目 春 1日目')
// An old save keeps its season and its share of it.
for(const [turn,map] of [[0,0],[20,0],[40,0],[5,1],[33,3]]){
 const old=(Math.floor(turn/16)+(map===2?3:0))%4
 const save=Game.migrateCalendar({map,turn})
 assert.equal(save.calendar,2)
 assert.equal(Game.season(save),old===3&&Game.coldWinter(save)?2:old)
}
// A cold-winter camp caught in winter starts autumn instead.
const late=Game.migrateCalendar({map:0,turn:52})
assert.equal(Game.season(late),2);assert.equal(Game.dateOf(late).day,1)
assert.equal(Game.migrateCalendar(structuredClone(late)).calendarShift,late.calendarShift)
// Winter nights burn firewood, or the camper freezes.
const w=Game.start(0,Field.survey(0,210,0));w.turn=4*45+3;w.wood=12
assert.equal(Game.winterPlan(w).per,5)
Game.act(w,'sleep',0);assert.equal(w.wood,7);assert.match(w.log[0],/薪−5本/)
const cold=Game.start(0,Field.survey(0,210,0));cold.turn=4*45+3;cold.wood=0
const hp=cold.hp;Game.act(cold,'sleep',0);assert.match(cold.log[0],/凍えた/);assert(cold.hp<=hp-15+20)
const autumn=Game.start(0,Field.survey(0,210,0));autumn.turn=4*30
assert.deepEqual(Game.winterPlan(autumn),{winter:false,until:15,per:5,nights:15,need:75,wood:0})
assert.equal(Game.winterPlan(Game.start(1)),null)
console.log('60-day year, carried-over saves and winter firewood OK')
