'use strict'
// ショートカット (user's ask, Dec 31): the daily jobs the player pins as
// buttons just above the dock. One press gives the order. The hobby
// brings its own button in a place of its own, so it never pushes out a pinned
// one. Provisional: five pinned buttons, plus one for the hobby.
const Shortcuts=(()=>{
 const game=()=>typeof Game!=='undefined'?Game:require('./game.js')
 const hobbies=()=>typeof Hobby!=='undefined'?Hobby:require('./hobby.js')
 const max=5
 // Everyday needs work out the right job when pressed: which meal, whether it
 // is time to rest or to sleep, and the nearest water.
 const daily={
  drink:{name:'水を飲む',short:'飲む',pict:'water',jobs:()=>[['drink',0]]},
  eat:{name:'食べる',icon:'food',jobs:p=>meal(p)},
  rest:{name:'休む・眠る',short:p=>p.turn%4===3?'眠る':'休む',icon:'moon',jobs:p=>[[p.turn%4===3?'sleep':'rest',0]]},
  wash:{name:'手洗い',icon:'clean',jobs:()=>[['wash',0]]},
  tidy:{name:'食器洗い',short:'食器',icon:'broom',jobs:()=>[['tidy',0]]},
  fire:{name:'薪をくべる',short:'焚き火',icon:'fire',jobs:()=>[['heat',0]]},
  water:{name:'水くみ',pict:'raw',jobs:p=>[carried(p)?['pour',0]:nearest(p,'fetch')]},
  boil:{name:'水を煮沸',short:'煮沸',icon:'cook',jobs:()=>[['boil',0]]},
  bathe:{name:'水浴び',icon:'spa',jobs:p=>[nearest(p,'bathe')]}
 }
 // Offered in the editor after the daily needs.
 const gathering=['mixed:0','wood:0','stone:0','get:0','get:1','get:2','worms:0','get:3']
 // Jobs that make sense again and again. Building and one-off tools do not.
 const repeatable=new Set(['mixed','wood','stone','bamboo','drift','sand','worms','get','forage','cook','eat','pack','process','launder','mow','rinse','kindle','outFire','spa','moment','mine','pan','roadside','med','study'])
 const smart={drink:'drink',rest:'rest',sleep:'rest',wash:'wash',tidy:'tidy',heat:'fire',fetch:'water',pour:'water',boil:'boil',bathe:'bathe'}
 function keyOf([a,i]){
  if(a==='eat'){
   const g=game(),source=g.mealSource(i)
   if(g.recipes[source])i=source
   else if(i===source)return ''
  }
  return smart[a]||(repeatable.has(a)?a+':'+i:'')
 }
 function parse(key){
  if(typeof key!=='string')return null
  if(Object.hasOwn(daily,key))return {key,...daily[key]}
  const m=key.match(/^([a-z]+):(\d{1,3})$/i),a=m?.[1],i=Number(m?.[2]),g=game()
  if(!m||!repeatable.has(a))return null
  if(a==='eat'&&typeof g.mealSource(i)==='string')return {key,job:[a,i],jobs:()=>[[a,i]]}
  if((a==='cook'||a==='eat')&&!g.recipes[i]||a==='pack'&&!g.rations[i]||a==='process'&&!g.processes[i]||a==='get'&&i>3||a==='forage'&&!g.foods[i])return null
  if(a==='eat')return {key,job:[a,i],jobs:p=>meal(p,i)}
  return {key,job:[a,i],jobs:()=>[[a,i]]}
 }
 const own=s=>[...new Set(Array.isArray(s?.shortcuts)?s.shortcuts:[])].filter(parse).slice(0,max)
 const has=(s,key)=>own(s).includes(key)
 // Returns 'on', 'off' or 'full'.
 function toggle(s,key){
  const list=own(s)
  if(list.includes(key)){s.shortcuts=list.filter(k=>k!==key);return 'off'}
  if(!parse(key))return ''
  if(list.length>=max)return 'full'
  s.shortcuts=[...list,key];return 'on'
 }
 // Prefer the rain pail when outdoor collection is unavailable.
 const pail=()=>typeof RainBucket!=='undefined'?RainBucket:require('./rain-bucket.js')
 const skills=()=>typeof Skills!=='undefined'?Skills:require('./skills.js')
 const carried=p=>!pail().reason(p)&&(skills().raining(p)||game().tooDark(p))
 const nearest=(p,op)=>{
  const g=game(),open=[0,1].filter(i=>Number.isFinite(g.waterDist(p,i)))
  open.sort((a,b)=>Number(g.needsBoat(p,op,a))-Number(g.needsBoat(p,op,b))||
   Number(!a&&g.hazard(p).river)-Number(!b&&g.hazard(p).river)||g.waterDist(p,a)-g.waterDist(p,b))
  return [op,open[0]??0]
 }
 // The best dish for how the camper is now, lighting the fire first when only
 // that is missing.
 function dishes(p,test=()=>true){
  const g=game(),lit=structuredClone({...p,sandbox:undefined}),fire=!p.heat&&g.act(lit,'heat',0),list=[]
  g.recipes.forEach((r,i)=>{
   const d=g.dish(p,i)
   if(!test(d,i))return
   if(!d.err)list.push({i,d,jobs:[['cook',i]]})
   else if(fire&&(d.err==='火床が必要'||d.err==='着火が必要')){
    const warm=g.dish(lit,i)
    if(!warm.err)list.push({i,d:warm,fire:true,jobs:[['heat',0],['cook',i]]})
   }
  })
  const score=({i,d,fire})=>Math.min(100-p.full,d.gain)-d.stress*1.2+(p.goal===i?20:0)-d.liquid*3-(fire?4:0)
  return list.sort((a,b)=>score(b)-score(a))
 }
 // Tins and prized mushrooms are kept back while anything else will do.
 function cook(p,id){
  if(id!=null)return dishes(p,(_,i)=>i===id)[0]?.jobs||[['cook',id]]
  const list=dishes(p)
  return (list.find(({i})=>!(6 in game().recipes[i][1])&&!(15 in game().recipes[i][1]))||list[0])?.jobs||[['cook',12]]
 }
 // A pinned recipe can be cooked on its own, or requested as a meal.
 // The latter uses an existing plate before spending more ingredients.
 function meal(p,id){
  const g=game(),ready=g.prepared(p).find(d=>id==null||g.mealChoice(d)===id)
  if(ready)return [['eat',g.mealChoice(ready)]]
  const jobs=cook(p,id)
  return [...jobs,['eat',jobs.at(-1)[1]]]
 }
 // ---- The hobby's own button: what that hobby is about, one press away.
 const pursuits={
  cook:{name:'新しい料理',short:'新料理',jobs(p){
   const next=hobbies().research(p)
   if(!next)return cook(p)
   if(next.jobs.length)return [next.jobs[0]]
   return cook(p,next.i)
  }},
  bug:{name:'虫の観察',short:'虫',jobs:()=>[['moment',12]]},
  plant:{name:'草花の観察',short:'草花',jobs:()=>[['moment',13]]},
  shroom:{name:'きのこの観察',short:'きのこ',jobs:()=>[['moment',14]]},
  fish:{name:'釣り',jobs:p=>[p.worms>0?['get',2]:['worms',0]]},
  hunt:{name:'狩り',jobs:()=>[['get',3]]},
  gem:{name:'宝石探し',short:'宝石',jobs(p){
   const g=game(),cave=p.bag.includes(15)&&g.caveSpot(p),pan=p.bag.includes(16)&&!g.hazard(p).river
   return [!cave&&pan?['pan',0]:['mine',0]]
  }},
  diy:{name:'板材づくり',short:'板材',jobs:p=>[['process',p.wood>=14?4:3]]}
 }
 const hidden=s=>!!s?.cutHidden&&s.cutHidden===hobbies().of(s)
 function hobby(s){
  const k=hobbies().of(s)
  return k&&pursuits[k]?{key:'hobby',hobby:k,icon:hobbies().defs[k].icon,...pursuits[k]}:null
 }
 // The player's buttons belong to the player, like the hobby.
 function carry(old){
  const list=own(old),kept={}
  if(list.length)kept.shortcuts=list
  if(old?.cutHidden)kept.cutHidden=old.cutHidden
  return kept
 }
 // What pressing this button would do now: its jobs in order, or why not.
 function plan(p,entry){
  const jobs=entry.jobs(p),q=structuredClone({...p,sandbox:undefined}),g=game()
  for(const [a,i] of jobs)if(!g.act(q,a,i))return {jobs,bad:[a,i],at:q}
  return {jobs,after:q}
 }
 return {max,daily,gathering,pursuits,keyOf,parse,own,has,toggle,dishes,meal,hobby,hidden,carry,plan}
})()
if(typeof module!=='undefined')module.exports=Shortcuts
