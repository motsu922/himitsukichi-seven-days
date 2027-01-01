'use strict'
// Touch a thing in the camp (Dec 31): every kind of thing offers something
// useful, a table and a fire offer the dishes, an unlit fire is lit first,
// and looking at the choices never changes the camp.
const assert=require('assert'),fs=require('fs'),path=require('path'),vm=require('vm')
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
const Field=require('../field.js'),Game=require('../game.js'),Layout=require('../layout.js'),Skills=require('../skills.js'),Shortcuts=require('../shortcuts.js')
Field.configure(324916)
const s=Object.assign(Game.start(0,Field.survey(0,210,0)),{wood:30,water:6,raw:8,pit:true,heat:2,turn:9,full:50,ate:false})
s.food=s.food.map((v,i)=>i<8?4:1);s.fresh={}
const context=vm.createContext({structuredClone,Game,Layout,Skills,Shortcuts,world:{},s,YaeiLocale:{rows(){}},FireRoof:{need:()=>'',help:()=>''},
 Pictos:{amount:(k,v)=>k+v,art:k=>k,foods:[]},CampIcons:{mood:()=>'mood'},icon:k=>k,Memories:{jobs:()=>[]},
 MakeMenu:{seriesOf:id=>Object.keys(Layout.themes).find(k=>Layout.themes[k].includes(id))},
 ShortcutsUI:{jobArt:()=>'',jobName:j=>String(j),whyNot:(p,a,i)=>a+i}})
vm.runInContext(read('touch-menu.js')+';globalThis.TouchMenu=TouchMenu',context)
const {sections,kindOf}=context.TouchMenu
function entries(part){
 if(part.list)return part.list
 assert.match(part.html,/class="pieceEffect"/)
 return []
}
const jobs=(p,type,busy)=>JSON.parse(JSON.stringify(sections(p,{type},1,busy).parts.flatMap(entries).filter(e=>e.jobs).map(e=>e.jobs)))
const has=(list,a)=>list.some(j=>j.at(-1)[0]===a)
const before=JSON.stringify(s)
for(const type of ['fire','stove','logs','stump','bed','shelter','tank','table','chest','campChair','clothesLine','goemon','hammock','sauna','light','plant','deck','wall','roof'])assert(jobs(s,type).length,type+' offers something')
assert(has(jobs(s,'table'),'cook')&&has(jobs(s,'fire'),'cook')&&has(jobs(s,'fire'),'boil'))
assert(has(jobs(s,'tank'),'drink')&&has(jobs(s,'tank'),'launder')&&!has(jobs(s,'tank'),'cook'))
assert(has(jobs(s,'bed'),'rest')&&has(jobs({...s,turn:11},'bed'),'sleep'),'Rest by day, sleep by night')
// A dish that only lacks a fire comes with the lighting of it.
const cold={...s,heat:0,embers:false},hot=jobs(cold,'fire').filter(j=>j.at(-1)[0]==='cook')
if(!Game.hazard(cold).fireBlocked)assert(hot.length&&hot.every(j=>j[0][0]==='heat'&&j.length===2))
const served={...s,prepared:[{id:0,gain:32}]}
assert(has(jobs(served,'table'),'eat'))
const full=jobs({...served,ate:true},'table')
assert(has(full,'cook')&&!has(full,'eat'),'Keep preparing dishes even after eating')
// At work only orders that can wait their turn are offered, no other windows.
for(const type of ['table','fire','tank'])for(const part of sections(s,{type},1,true).parts)for(const e of entries(part))assert(e.jobs||e.page,type)
assert.equal(kindOf({type:'something new'}),kindOf({type:'wall'}))
assert.equal(JSON.stringify(s),before,'Looking changes nothing')
console.log('touch menu ok')
