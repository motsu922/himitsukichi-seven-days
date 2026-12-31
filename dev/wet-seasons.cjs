// What wet clothes do by weather (user's ask, Dec 31): cold days cost energy
// and contentment, rain always costs contentment, hot rainless days are cool.
const assert=require('assert'),Field=require('../field.js');global.Field=Field
const Game=require('../game.js'),Will=require('../will.js'),Layout=require('../layout.js')
const camp=(map,more)=>Object.assign(Game.start(map,Field.survey(map,210,0)),{eventSeed:5,built:[0],stress:40,hp:90,full:90,hydration:90,wood:20,pit:[901,902]},more)
const find=(map,ok,from=0)=>{for(let t=from;t<240;t++)if(t%4!==3&&ok(Game.weather(camp(map,{turn:t})),t))return t;throw Error('no such day')}
const hot=find(0,w=>!w.rain&&w.temp>=25,60),warmRain=find(1,w=>w.rain&&w.temp>=20),mild=find(0,w=>!w.rain&&w.temp>=18&&w.temp<22),winter=find(0,(w,t)=>!w.rain&&w.temp<0,184),snow=find(0,(w,t)=>w.rain&&w.temp<0,180)
const at=(map,turn,wet,more)=>Game.soaked(camp(map,{turn,...more}),false,wet)
// A little damp goes unnoticed anywhere.
for(const [m,t] of [[0,hot],[1,warmRain],[0,winter],[0,snow]])for(const wet of [0,10,20])assert.deepEqual(at(m,t,wet),{kind:'',hp:0,stress:0})
// Hot and dry: cool, only a little, never energy.
assert.equal(at(0,hot,60).kind,'cool');assert(at(0,hot,60).stress<0&&at(0,hot,100).stress>=-4&&at(0,hot,60).hp===0)
// Rain: contentment falls in any season.
assert.equal(at(1,warmRain,60).kind,'rain');assert(at(1,warmRain,60).stress>0&&at(1,warmRain,60).hp===0)
assert(at(0,snow,60).stress>=at(1,warmRain,60).stress&&at(0,snow,60).hp<0)
// Cold: both fall, and more the wetter.
assert.equal(at(0,winter,60).kind,'cold')
for(const k of ['hp','stress'])assert(Math.abs(at(0,winter,100)[k])>Math.abs(at(0,winter,50)[k])&&at(0,winter,50)[k])
assert.equal(at(0,mild,60).kind,'')
// The same day spent wet and dry.
const day=(map,turn,wet,op='idle',more={})=>{const s=camp(map,{turn,wet,built:[],...more});assert(Game.act(s,op,0));return s}
{const wet=day(0,winter,90),dry=day(0,winter,0);assert(wet.hp<dry.hp&&wet.stress>dry.stress);assert(wet.log[0].includes('濡れて体が冷えた'));assert(!dry.log[0].includes('濡れて'))
 // Drying by the fire first helps.
 const fire=camp(0,{turn:winter,wet:90,built:[0]});assert(Game.act(fire,'heat',0));assert(Game.act(fire,'idle',0));assert(fire.hp>wet.hp&&!fire.log[0].includes('冷えた'))}
{const wet=day(0,hot,90),dry=day(0,hot,0);assert(wet.stress<=dry.stress&&wet.hp>=dry.hp);assert(wet.log[0].includes('濡れて涼しい'))}
{const wet=day(1,warmRain,70),dry=day(1,warmRain,0);assert(wet.stress>dry.stress);assert(wet.log[0].includes('雨で濡れた'));assert(!wet.log[0].includes('雨音'))}
// Bathing: dripping and cool on a hot day, towelled off otherwise; the
// coolness left over is worth less than the bath itself.
{const s=camp(0,{turn:hot,hygiene:30});const i=[0,1].find(k=>!Game.batheReason(s,k));assert(Game.act(s,'bathe',i));assert(s.wet>=50);while(Math.floor(s.turn)===hot)assert(Game.act(s,'idle',0));assert(s.log[0].includes('濡れて涼しい'));assert(!s.soaking)
 const c=camp(0,{turn:mild,hygiene:30});assert(Game.act(c,'bathe',[0,1].find(k=>!Game.batheReason(c,k))));assert(c.wet<35)}
// Left alone, the camper dries by the fire before anything ordinary.
{const s=camp(0,{turn:winter,wet:60,water:4,hydration:80,full:85});s.layout=Layout.initial(s);assert.deepEqual(Will.choose(s).job,['heat',0]);assert.equal(Will.choose(s).why,'濡れた服を乾かそう')
 const h=camp(0,{turn:hot,wet:60,water:4,hydration:80,full:85});h.layout=Layout.initial(h);assert.notEqual(Will.choose(h)?.job[0],'heat')}
console.log('Wet clothes: cold costs energy, rain costs contentment, hot days feel cool, drying helps')
