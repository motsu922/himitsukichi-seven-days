'use strict'
// 趣味 (hobby.js): how a hobby is noticed, asked and set, and what it changes.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const Game=require('../game'),Field=require('../field'),Hobby=require('../hobby'),Memories=require('../memories'),Will=require('../will'),Skills=require('../skills'),Fish=require('../fish')
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
const camp=(turn=0,extra={})=>Object.assign(Game.start(0,Field.survey(0,397,130)),{turn,eventSeed:3,calendar:2,wood:30,stone:20,water:8,...extra})
const later=(s,days)=>{s.turn+=4*days}
const none='{}'

// 1. The notebooks follow the models the game really draws.
{
 const text=read('insects.js'),found={}
 for(const m of text.matchAll(/^ species\('(\w+)','([^']+)','[^']*','\w+','(\d+)','([DTN]+)',[^)\n]*\)/gm))found[m[1]]={name:m[2],area:m[3],hours:m[4],rare:/,true[,)]/.test(m[0])}
 const seasons=Object.fromEntries([...text.match(/const seasons=\{([\s\S]*?)\}/)[1].matchAll(/(\w+):'(\d+)'/g)].map(m=>[m[1],m[2]]))
 assert.equal(Object.keys(found).length,38)
 assert.deepEqual(Hobby.lists.bug.map(e=>e[0]).sort(),Object.keys(found).sort())
 for(const [id,map,hours,when,rare] of Hobby.lists.bug){
  const e=found[id]
  assert(e.area.includes(map),id);assert.equal(Hobby.names[id],e.name)
  assert.deepEqual([...hours].sort(),[...e.hours].sort(),id);assert.equal(!!rare,e.rare,id)
  // Two hardy insects are also looked for under the winter leaves.
  if(map===0&&!['lady','peacock'].includes(id))assert.equal(when,seasons[id],id)
 }
 const flora=read('botany.js'),fungi=read('fungi.js')
 for(const [id,map,,,rare] of Hobby.lists.plant){
  const row=flora.match(new RegExp("\\[(\\d),'"+id+"','([^']+)'[\\s\\S]*?'(,true)?\\]"))
  assert(row,id);assert.equal(+row[1],map,id);assert.equal(row[2],Hobby.names[id]);assert.equal(!!rare,!!row[3],id)
 }
 for(const [id] of Hobby.lists.shroom)assert(fungi.includes("'"+id+"'")||fungi.includes(id),id)
 for(const map of [0,1,2,3])for(const k of ['bug','plant','shroom'])for(const e of Hobby.lists[k])assert(Hobby.names[e[0]],e[0])
}

// 2. Noticing: only the player's own choices, on two days, then one question.
{
 const s=camp(4)
 const pick=(op,i,auto=false,n=1)=>{for(let j=0;j<n;j++)Hobby.acted(s,s,op,i,auto)}
 pick('get',2,true,30);assert.equal(Hobby.count(s,'fish'),0,'自律 and おまかせ never count')
 pick('get',2,false,8);assert.equal(Hobby.question(s),null,'one long day is not a habit')
 later(s,1);pick('get',2)
 assert.deepEqual(Hobby.question(s),{k:'fish',change:''})
 assert.equal(s.hobby,undefined,'nothing is set without an answer')
 assert.equal(Hobby.ask({k:'fish',change:''}).title,'あなたは釣りが好きなようです。')
 assert.deepEqual(Hobby.ask({k:'plant',change:''}),{title:'あなたは木花の図鑑集めが好きなようです。',body:'あなたの趣味に設定しますか？'})
 // No: rests twenty days, and a second no is final.
 Hobby.answer(s,'fish',false);assert.equal(Hobby.question(s),null)
 later(s,12);pick('get',2,false,9);later(s,1);pick('get',2);assert.equal(Hobby.question(s),null)
 later(s,9);pick('get',2,false,9);later(s,1);pick('get',2);assert.equal(Hobby.question(s).k,'fish')
 Hobby.answer(s,'fish',false)
 later(s,40);pick('get',2,false,9);later(s,1);pick('get',2);assert.equal(Hobby.question(s),null)
 assert(Hobby.ready(s,'fish'),'it can still be set by hand')
 // Yes, and another taste must be clearly ahead after ten days.
 Hobby.answer(s,'fish',true);assert.equal(Hobby.of(s),'fish')
 pick('mine',0,false,20);later(s,1);pick('mine',0);assert.equal(Hobby.question(s),null)
 later(s,10);pick('mine',0,false,7);pick('get',2,false,6);later(s,1);pick('mine',0)
 assert.equal(Hobby.question(s),null,'three ahead at least')
 pick('mine',0);assert.deepEqual(Hobby.question(s),{k:'gem',change:'fish'})
 Hobby.answer(s,'gem',false);assert.equal(Hobby.of(s),'fish','a no keeps the hobby')
}
// Other hobbies stay apart, and everyday chores tell nothing.
{
 const s=camp(4)
 const only=(k,n)=>{for(const x of Hobby.keys)assert.equal(Hobby.count(s,x),x===k?n:0,x+' after '+k);delete s.taste;delete s.pictured}
 Hobby.acted(s,s,'forage',29,false);only('shroom',1)
 Hobby.acted(s,s,'forage',8,false);only('',0)
 Hobby.pictured(s,'flora-lily');Hobby.pictured(s,'flora-lily');Hobby.pictured(s,'tree-buna');only('plant',2)
 Hobby.pictured(s,'fungus-ash');only('shroom',1)
 Hobby.pictured(s,'bug-stag');only('bug',1)
 Hobby.pictured(s,'myth-ufo');only('',0)
 Hobby.acted(s,s,'get',3,false);only('hunt',1)
 Hobby.acted(s,s,'pan',0,false);only('gem',1)
 for(let i=0;i<10;i++)Hobby.acted(s,s,'cook',i,false)
 for(const op of ['build','wood','stone','process','gear','sleep','boil'])Hobby.acted(s,s,op,0,false)
 only('',0)
 // Ordinary furniture tells nothing; one's own design and a repair do.
 Hobby.acted(s,s,'maintain',0,false,{mode:'assemble',piece:{type:'table'}});only('',0)
 Hobby.acted(s,s,'maintain',0,false,{mode:'assemble',piece:{type:'custom'}});only('diy',2)
 Hobby.acted(s,s,'maintain',0,false,{mode:'fix',piece:{type:'table'}});Hobby.acted(s,s,'maintain',0,false,{mode:'fix',piece:{type:'table'}});only('diy',1)
 // After ten dishes, each one never cooked before is a taste for cooking.
 s.meals=[0,1,2,3,4,5,6,7,8,9];Hobby.acted(s,s,'cook',4,false);only('',0)
 Hobby.acted(s,s,'cook',12,false);only('cook',1)
}
// An old save with a long record is not asked on opening it.
{
 const s=camp(120,{fishCount:80,fishBook:{},gems:{crystal:9},dishBook:Array.from({length:25},(_,i)=>i)})
 assert.equal(Hobby.question(s),null)
 Hobby.acted(s,s,'get',2,false);assert.equal(Hobby.question(s),null,'nor after the first catch')
 for(let i=0;i<3;i++)Hobby.acted(s,s,'get',2,false)
 assert.equal(Hobby.question(s).k,'fish','a few more of the same is enough')
}

// 3. The watching moments.
for(const [k,i] of [['bug',12],['plant',13],['shroom',14]]){
 const s=camp(16,{stress:60,wet:0})
 while(Memories.jobs(s)[6].err||Game.rainSound(s)||Game.weather(s).blizzard)s.turn+=4
 const before=JSON.stringify(s)
 assert(Memories.jobs(s)[i].err);assert.equal(Game.act(s,'moment',i),false);assert.equal(JSON.stringify(s),before)
 Hobby.set(s,k);assert.equal(Memories.jobs(s)[i].err,'')
 const id=Hobby.meet(s,k),twin=structuredClone(s)
 assert(Game.act(s,'moment',i));assert(Game.act(twin,'moment',i))
 assert.equal(s.lastNote.id,id,'the scene and the notebook agree');assert.equal(twin.lastNote.id,id)
 assert.equal(s.fieldBook[k][id],1);assert.match(s.log[0],/初めて記録/)
 assert.equal(s.stress,Game.settle(Game.settle(60,-4),-12),'moment, hobby time, first find')
 assert(!s.days.at(-1)?.k.length&&!s.days.at(-1)?.u,'no 日々の充実 from a hobby')
 assert.deepEqual(Hobby.wishes(s),[],'once a day by themselves')
}
// 4. The other gifts.
{
 const s=camp(4),mushroom=Game.yieldAt(s,29),herb=Game.yieldAt(s,8),odds=Skills.chance(s,3),rate=Fish.rates?.(s)
 Hobby.set(s,'shroom');assert.equal(Game.yieldAt(s,29),mushroom+1);assert.equal(Game.yieldAt(s,8),herb)
 Hobby.set(s,'hunt');assert.equal(Skills.chance(s,3),odds+5)
 Hobby.set(s,'diy')
 const wood=camp(4,{lumber:0});const plain=Game.timing(wood,'process',4).minutes
 Hobby.set(wood,'diy');assert(Game.timing(wood,'process',4).minutes<plain)
 assert.equal(Will.choose(Object.assign(camp(4),{hobby:'diy',full:95,hydration:95,stress:0,raw:0}))===null,false)
 assert.equal(Hobby.ease({hobby:'gem'},'mine'),.5);assert.equal(Hobby.ease({hobby:'fish'},'mine'),1)
}
// 5. A new camp keeps the hobby and its records; clearing it is one no.
{
 const s=camp(40,{hobby:'bug',fieldBook:{bug:{stag:2}},meals:[1,2]})
 const next=Object.assign(camp(0),Hobby.carry(s))
 assert.equal(Hobby.of(next),'bug');assert.deepEqual(next.fieldBook,{bug:{stag:2}});assert.deepEqual(next.dishBook,[1,2])
 assert.equal(JSON.stringify(Hobby.carry(camp())),none)
 Hobby.clear(s);assert.equal(Hobby.of(s),'');assert.equal(s.hobbyNo.bug.n,1)
}
// 6. Every word shown is translated into all five languages.
{
 const rows={};global.YaeiLocale={rows:o=>Object.assign(rows,o)}
 require('../hobby-locale.js');require('../mood-locale.js')
 for(const [k,v] of Object.entries(rows)){assert.equal(v.length,5,k);assert(v.every(t=>t&&!/[ぁ-んァ-ヺ]/.test(t)),k)}
 const need=[]
 for(const k of Hobby.keys){
  const d=Hobby.defs[k];need.push(d.name,d.self,d.gift)
  if(d.view)need.push(d.view,d.about,d.go)
  for(const q of [{k,change:''},{k,change:k==='bug'?'fish':'bug'}]){const {title,body}=Hobby.ask(q);need.push(title,body)}
 }
 for(const text of need)assert(rows[text],'no translation: '+text)
}
// 7. The page is served with its files.
for(const f of ['hobby.js','hobby-ui.js','hobby-locale.js','hobby.css'])assert(read('index.html').includes('"'+f+'?v='),f)
console.log('hobby ok')
