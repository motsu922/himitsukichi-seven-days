'use strict'
const CellarMenu=(()=>{
 const names={wine:'ワイン',smoke:'燻製',coffee:'コーヒー'}
 const stages={
  wine:['発酵','熟成','味わう'],
  smoke:['下味','燻す','味わう'],
  coffee:['乾燥','焙煎','味わう']
 }
 const labels={coffeeCherry:'コーヒーの実',wood:'薪',water:'飲み水',staves:'桶板',hearth:'火床'}
 const copy={
  ready:'できあがり',next:'次の工程へ',left:'残り',busy:'仕込み中',stock:'所持 / 必要',
  barrel:'発酵樽は繰り返し使えます',fruit:'山ぶどうや野いちごなど、同じ果実を2個',age:'香りが深まるまで',aged:'熟成した飲み頃のワイン',
  sunset:'夕暮れは格別の味',morning:'朝の一杯で気分すっきり',grow:'畑で赤い実を育てよう',season:'魚や肉に香草で下味をつける',
  wait:'ほかの作業中も進みます',stored:'この拠点で無期限保存',oldest:'古い順に味わう',another:'次を仕込む'
 }
 // All ingredients are drawn locally. No texture requests while the game is paused.
 function cherry(x,y,r){
  return '<g transform="translate('+x+' '+y+') rotate(22)"><ellipse rx="'+r+'" ry="'+(r+1)+'" fill="#b63627"/><path d="M-2 -3q-2 1-1 4" fill="none" stroke="#ffb376"/><path d="M-2 -5Q3 -6 4 -1" stroke="#eb6544" fill="none"/></g>'
 }
 function bean(x,y,a){
  return '<g transform="translate('+x+' '+y+') rotate('+a+')"><ellipse rx="7" ry="4.9" fill="#8d4b28"/><path d="M-6 0C-1 -3 1 3 6 0" fill="none"/><path d="M-4 -2Q0 -5 4 -2" stroke="#d79957" fill="none"/></g>'
 }
 function grape(x,y,r=6){
  return '<g transform="translate('+x+' '+y+')"><circle r="'+r+'" fill="#6e4269"/><path d="M-4 -2Q-2 -5 2 -4" stroke="#bd80a0" fill="none"/><circle cx="-2.8" cy="-2" r="1.05" stroke="none" fill="#fff3d7"/></g>'
 }
 // A shouldered carboy in a wicker jacket, the fruit and a stemmed glass.
 function wine(){
  return '<path d="M27 21h16v9c0 7 14 5 16 19v32q-1 8-24 8T11 81V49c1-14 16-12 16-19Z" fill="#dee0b9"/>'+
   '<path d="M13 48Q34 53 57 48V80Q34 86 13 80Z" fill="#741f3d" stroke="#731d3b"/>'+
   '<ellipse cx="35" cy="48" rx="22" ry="3" fill="#c04751" stroke="#802537"/>'+
   '<path d="M30 24L29 12Q35 10 41 12L40 24Z" fill="#b47844"/><rect x="25" y="18" width="20" height="6" rx="2" fill="#f8eed0"/>'+
   '<path d="M29 27Q43 31 43 25M41 27Q55 23 51 32T42 27Q38 20 40 36M41 27l8 10" fill="none" stroke="#91643d"/>'+
   '<path d="M11 65q21 6 48 0V81Q58 89 35 89T11 81Z" fill="#bf8645"/>'+
   '<path d="M16 67l9 20m1-19 10 20m0-19 10 18m0-19 8 16m0-17-8 19m-1-17-9 19m-1-19-9 17m-1-18-9 16" fill="none" stroke="#80522e"/>'+
   '<path d="M12 69q22 6 46 0M13 81q22 6 43 0" stroke="#f4c170" stroke-width="2.7" fill="none"/>'+
   '<path d="M29 35q-10 4-11 9m0 8v8" stroke="#fff6df" stroke-width="3" fill="none"/>'+
   '<ellipse cx="88" cy="85" rx="15" ry="3" fill="#eee1c0"/>'+
   '<path d="M87 63v14q0 5-9 7h20q-9-2-9-7V63" fill="#fffcf2"/>'+
   '<path d="M72 27C68 43 62 63 88 65Q114 64 104 27Z" fill="#fff9e4" fill-opacity=".77"/>'+
   '<ellipse cx="88" cy="27" rx="16" ry="2.5" fill="#fff9df"/>'+
   '<path d="M71 43C69 57 78 63 88 63Q106 61 105 43Z" fill="#94213c" stroke="#751c31"/>'+
   '<ellipse cx="88" cy="43" rx="17" ry="3" fill="#dd5b55" stroke="#9b3042"/>'+
   '<path d="M76 32q-5 18 1 23" stroke="#ffedd0" stroke-width="2.8" fill="none"/>'+
   '<path d="M49 68Q43 58 28 56l3 7-7 2 12 6-2 5Q45 77 49 68Z" fill="#728a45"/>'+
   '<path d="M52 73Q50 56 69 52l-2 7 6 2-11 6 2 5Q60 76 52 73Z" fill="#8da653"/>'+
   '<path d="M33 61l17 9 12-10m-12 9q2-17-8-19" fill="none" stroke="#7f6236"/>'+
   [[39,71],[51,68],[62,72],[44,81],[57,82],[51,89,5],[51,76]].map(a=>grape(...a)).join('')
 }
 // A blackened lid above oak slats and a copper-skinned trout or smoked loin.
 function smoke(meat){
  const tray='<path d="M19 73L87 61l29 20-75 15Z" fill="#a46433"/><path d="M19 69L87 57l29 20-75 15Z" fill="#e9b363"/><path d="M28 70l53-10m15 13 9-1M46 89l36-7M60 86l45-10" stroke="#a96935" fill="none"/>'
  const food=meat?
   '<path d="M35 70Q32 58 53 53L82 52Q101 54 101 68Q101 76 87 77L55 83Q33 82 35 70Z" fill="#a64428"/><path d="M38 61Q46 56 54 56L83 54M61 59l28-3M67 63l24-4" stroke="#e99546" fill="none"/><path d="M36 63Q44 56 57 60Q72 66 63 78Q48 85 38 78Q32 72 36 63Z" fill="#ffcc83"/><path d="M39 66Q47 57 60 65L59 75Q46 81 39 74Z" fill="#d96954" stroke="#b75539"/><path d="M42 71Q48 69 53 72M50 63l4 5" stroke="#ffe4b7" fill="none"/>':
   '<g transform="rotate(-9 68 72)"><path d="M47 64q11-10 22-7l3 7M52 80l9 8 3-9" fill="#b36231"/><path d="M33 72Q54 49 92 71l15-8-5 11 3 9-14-8Q48 94 33 72Z" fill="#dc8036"/><path d="M43 78Q61 82 88 73Q66 85 43 78Z" fill="#ffd590" stroke="none"/><path d="M46 65q9 7 0 13m12-13-4 8m15-8-4 8m14-6-4 7" stroke="#8e3e24" stroke-width="2.7" fill="none"/><path d="M49 64q16-5 33 3" fill="none" stroke="#ffcd6c"/><circle cx="42" cy="71" r="1.7" fill="#372320"/></g>'
  return '<path d="M26 76l-3 11m32-12 4 10" stroke-width="4"/>'+
   '<path d="M13 35h53v35q-1 8-26 8T13 70Z" fill="#596562"/>'+
   '<path d="M46 39v28l12-3 2-25" stroke="none" fill="#344842"/>'+
   '<path d="M12 43q27 9 54 0m-54 21q27 9 54 0" stroke="#293f36" stroke-width="3" fill="none"/>'+
   '<path d="M18 43v20m17-16v14" stroke="#8d9f8d" stroke-width="2.5"/>'+
   '<path d="M32 23q-1-10 7-10t7 10" stroke-width="3" fill="none"/>'+
   '<path d="M10 33Q18 21 39 21T69 33v4Q40 45 10 37Z" fill="#3c534e"/>'+
   '<path d="M17 31q9-6 26-6M11 34q29 7 57 0" stroke="#b5baa1" fill="none"/>'+
   '<path d="M28 57h-6v5h6zm20-5h8v5h-8z" fill="#de9342"/>'+
   '<path d="M65 36q15-12 5-18T75 4M53 29q11-8 4-13t3-11m23 33q13-9 5-15t3-12" stroke="#fffae9" stroke-width="4" fill="none"/>'+
   '<path d="M69 36q15-12 5-18m14 23q14-10 4-17" stroke="#a19279" fill="none"/>'+
   tray+food+'<path d="M28 73Q13 62 6 67L21 77Q5 76 4 83Q23 87 28 73Z" fill="#8ca74e"/><path d="M11 81l24-10" stroke="#566233"/>'
 }
 function coffee(){
  return '<path d="M28 44Q21 18 10 20Q6 38 28 44ZM32 41Q27 21 43 11Q55 29 32 41Z" fill="#497653"/>'+
   '<path d="M25 41Q45 47 43 62Q26 63 25 41ZM17 57Q9 54 2 61Q3 68 16 64Z" fill="#71913f"/>'+
   '<path d="M9 76Q25 63 32 28M24 47l-10-18m10 18 15-22" fill="none" stroke="#635831" stroke-width="2.4"/>'+
   [[16,42,6],[26,47,6],[18,53,6],[28,58,6],[22,66,6]].map(a=>cherry(...a)).join('')+
   '<ellipse cx="69" cy="81" rx="44" ry="10" fill="#af7041"/><ellipse cx="69" cy="79" rx="44" ry="9" fill="#e4aa66"/>'+
   '<path d="M91 45q22-6 23 9t-24 16l1-6q16-1 16-10 0-8-15-3Z" fill="#ede3c8" stroke="#24564d" stroke-width="3"/>'+
   '<path d="M35 42Q38 66 41 76Q42 81 66 82Q90 81 91 76Q95 54 96 42Z" fill="#f6e9ce"/>'+
   '<path d="M76 47l-2 31q12 1 16-4l5-29" fill="#dfc6a3" stroke="none"/>'+
   '<path d="M45 51l3 20" stroke="#fffaf3" stroke-width="3.5"/>'+
   '<ellipse cx="65.5" cy="42" rx="31.5" ry="8.4" fill="#fff1dc" stroke="#24574b" stroke-width="3"/>'+
   '<ellipse cx="65.5" cy="43" rx="27" ry="5.3" fill="#502911" stroke="#b47339"/>'+
   '<path d="M45 43q14-5 34-2" stroke="#e09d51" fill="none"/>'+
   '<path d="M54 74Q65 50 76 74L66 69Z" fill="#256552" stroke="#256552"/>'+
   '<path d="M55 36q9-7 1-14T60 6m7 29q8-6 1-13T71 9m7 23q9-6 2-12" fill="none" stroke="#fff8e4" stroke-width="3.8"/>'+
   '<path d="M59 36q6-6 3-11m9 12q8-6 2-14" fill="none" stroke="#ab8461"/>'+
   [[28,80,-38],[42,85,11],[32,90,-8],[91,82,26],[103,85,-51],[94,90,-20]].map(a=>bean(...a)).join('')
 }
 function plate(tab,food){
  return '<svg class="cellarPlate" aria-hidden="true" viewBox="0 0 120 100" stroke="#432c24" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8">'+
   '<ellipse cx="59" cy="86" rx="54" ry="9" fill="#824323" opacity=".15" stroke="none"/>'+
   (tab==='wine'?wine():tab==='coffee'?coffee():smoke(food===5))+'</svg>'
 }
 const tabs=Object.keys(names)
 const waitTime={ferment:2880,bottle:1440,dry:1440,cure:120}
 const steps={wineStart:0,wineBottle:1,wineDrink:2,smokeFish:0,smokeMeat:0,smokeFire:1,smokeEat:2,coffeeDry:0,coffeeRoast:1,coffeeBrew:2}
 const waiting={wine:['ferment','bottle'],smoke:['cure'],coffee:['dry']}
 const quantity=(tab,n)=>icon(tab==='smoke'?'food':'cup',15)+' ×'+n
 function tabBar(info,chosen){
  return '<div class="cellarTabs" role="group">'+tabs.map(tab=>{
   const a=info[tab],serving=Cellar.tasting(a.choices[0])
   const note=a.stock?.ready?quantity(tab,a.stock.ready):a.stage==='empty'?'':a.remaining>0?Game.durationText(a.remaining):serving?quantity(tab,a.servings):copy.next
   return '<button type="button" data-a="cellarMenu" data-i="'+tab+'" aria-pressed="'+(chosen===tab)+'">'+names[tab]+
    (note?'<small'+(!a.remaining||a.stock?.ready?' class="cellarReady"':'')+'>'+note+'</small>':'')+'</button>'
  }).join('')+'</div>'
 }
 function caption(tab,a){
  if(a.remaining>0)return copy.wait
  if(tab==='wine'){
   if(a.stage==='bottle')return a.aged?copy.aged:copy.age+' '+Game.durationText(a.ageRemaining)
   return a.stage==='empty'?copy.fruit:copy.barrel
  }
  if(tab==='smoke')return a.stage==='empty'?copy.season:copy.sunset
  return a.stage==='empty'?copy.grow:copy.morning
 }
 function banner(tab,a){
  const wait=a.remaining>0,ready=!wait&&Cellar.tasting(a.choices[0])
  const id=tab==='wine'?a.fruit:tab==='smoke'?a.food:null
  const step=wait?waiting[tab].indexOf(a.stage):steps[a.choices[0]]
  const ingredient=id!=null&&Game.foods[id]?Game.foods[id]+' ・ ':''
  const title=wait?copy.busy:ready?copy.ready:names[tab]
  const line=stages[tab].map((label,index)=>{
   const duration=waitTime[waiting[tab][index]]
   const detail=duration?Game.durationText(duration):index===2?quantity(tab,a.servings||2):''
   return '<li'+(index<step?' class="cellarDone"':index===step?' aria-current="step"':'')+'><span>'+
    (index<step?icon('check',13):index+1)+'</span><div>'+label+
    (detail?'<small>'+detail+'</small>':'')+'</div></li>'
  }).join('')
  return '<div class="cellarHero">'+plate(tab,a.food)+'<div class="cellarCaption" role="status">'+
   '<strong>'+(a.stage==='empty'&&tab==='smoke'?'':ingredient)+title+'</strong>'+
   (wait?'<div class="cellarWait">'+copy.left+' '+Game.durationText(a.remaining)+'</div><progress aria-label="'+copy.busy+'" max="'+waitTime[a.stage]+'" value="'+Math.max(0,waitTime[a.stage]-a.remaining)+'"></progress>':'')+
   '<p'+(ready&&a.bonus?' class="cellarBonus">'+icon('ai',15)+' ':'>')+caption(tab,a)+'</p></div></div>'+
   '<ol class="cellarSteps">'+line+'</ol>'
 }
 function cherries(){
  return '<svg width="23" height="23" aria-hidden="true" viewBox="0 0 32 32" stroke="#443423" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8"><path d="M15 13Q2 14 3 5q12-2 13 8Q16 4 29 3q-1 10-14 10" fill="#73943d"/><path d="M10 18L17 9l6 12" fill="none"/>'+cherry(10,21,6)+cherry(22,20,6)+'</svg>'
 }
 function fruitPicker(s,selected){
  const ids=Cellar.options(s)
  if(ids.length<2)return ''
  return '<div class="cellarFruits" role="group">'+ids.map(id=>{
   const art=Pictos.art(Pictos.foods[id],20)
   return '<button type="button" data-a="chooseFruit" data-i="'+id+'" aria-pressed="'+(selected===id)+'">'+
    '<span>'+art+' ×'+(s.food[id]||0)+(selected===id?icon('check',12):'')+'</span><span>'+Game.foods[id]+'</span></button>'
  }).join('')+'</div>'
 }
 function ingredient(s,key,n){
  const food=typeof key==='number',heat=key==='hearth',water=key==='water'
  const have=food?s.food[key]||0:heat?Number(!!s.heat):s[key]||0
  const name=food?Game.foods[key]:labels[key]
  const art=key==='coffeeCherry'?cherries():Pictos.art(food?Pictos.foods[key]:heat?'fire':key)
  const text=art+'<span>'+name+'</span>'+(heat?'':'<b>'+have+'/'+n+(water?'L':'')+'</b>')
  if(have>=n)return '<span class="cellarStock">'+text+icon('check',14)+'</span>'
  const route=food||water?'ingredient':({wood:'materialsMenu',staves:'processMenu',coffeeCherry:'farmMenu',hearth:'fireMenu'})[key]
  return '<button type="button" class="cellarStock" data-a="'+route+'" data-i="'+(food?key:water?-1:0)+'">'+text+icon('next',15)+'</button>'
 }
 function extra(code,batch){
  const value=code==='wineDrink'?-6:code==='coffeeBrew'?8:code==='smokeEat'?(batch.food===4?34:40):0
  if(value)return '<span class="cellarEffect '+(value<0?'cellarCost':'')+'">'+Pictos.amount(code==='smokeEat'?'food':'drop',Game.sign(value))+'</span>'
  const tab=Cellar.tab(code),i=steps[code],stage=waiting[tab][i]
  return stage?'<span class="cellarDelay">'+stages[tab][i]+' ＋'+Game.durationText(waitTime[stage])+'</span>':''
 }
 function actionLabel(code){
  const text=Cellar.name(code)
  // Let long Japanese labels wrap between phrases on compact displays.
  // Other languages keep a single text node for the locale observer.
  const split={wineStart:7,coffeeDry:6,coffeeBrew:5,coffeeRoast:6,smokeFish:5,smokeMeat:5}[code]
  if(!split||typeof YaeiLocale==='undefined'||YaeiLocale.language!=='ja')return text
  return '<span>'+text.slice(0,split)+'</span><span>'+text.slice(split)+'</span>'
 }
 function job(s,code,batch){
  const costs=Cellar.cost(s,code),hot=Cellar.hot(code)
  const reason=Game.healthReason(s,'cellar',code)||(Skills.blocked(s,'cellar',code)?Skills.stopWord(s):Cellar.reason(s,code))
  const hint=costs.some(([k])=>k==='staves')?'<small class="cellarTip">'+copy.barrel+'</small>':''
  return '<div class="cellarJob">'+
   ((hot||costs.length)?'<div class="cellarNeeds">'+costs.map(([k,n])=>ingredient(s,k,n)).join('')+(hot?ingredient(s,'hearth',1):'')+'</div>':'')+
   hint+'<div class="cellarOrder"><div>'+actionImpact(Game.estimate(s,'cellar',code))+extra(code,batch)+
   (reason?'<span class="cellarWhy">'+reason+'</span>':'')+'</div>'+
   '<button type="button" data-a="cellar" data-i="'+code+'" '+(reason?'disabled':'')+'>'+actionLabel(code)+'</button></div></div>'
 }
 function shelf(s,tab,a){
  const stock=a.stock,first=stock.fruit??stock.food
  const items=Object.keys(stock.groups).map(Number).sort((x,y)=>Number(y===first)-Number(x===first))
  const list=items.map(id=>'<span>'+Pictos.art(Pictos.foods[id],18)+Game.foods[id]+' '+quantity(tab,stock.groups[id])+'</span>').join('')
  const age=tab==='wine'&&a.stage==='ferment'?(stock.remaining?copy.left+' '+Game.durationText(stock.remaining):
   stock.aged?icon('ai',14)+' '+copy.aged:copy.age+' '+Game.durationText(stock.ageRemaining)):''
  return '<div class="cellarShelf"><strong>'+copy.stored+'</strong><small>'+copy.oldest+'</small>'+
   '<div>'+list+'</div>'+(age?'<small>'+age+'</small>':'')+'</div>'+
   (stock.ready?job(s,tab==='wine'?'wineDrink':'smokeEat',stock):'')
 }
 function body(s,tab){
  const info=Object.fromEntries(tabs.map(k=>[k,Cellar.info(s,k)]))
  if(!tabs.includes(tab))tab=tabs.find(k=>info[k].stage!=='empty'&&(!info[k].remaining||info[k].stock?.ready))||tabs.find(k=>info[k].stage!=='empty')||'wine'
  const a=info[tab],choices=a.choices.filter(k=>!(a.stock&&Cellar.tasting(k))&&!Cellar.wait(a,k))
  const costs=choices.some(k=>Cellar.cost(s,k).length),again=a.stock&&Cellar.tasting(a.choices[0])
  const stored=a.stock?shelf(s,tab,a):''
  const work=(tab==='wine'&&choices.includes('wineStart')?fruitPicker(s,Cellar.pick(s)):'')+
   (costs?'<div class="cellarLegend">'+copy.stock+'</div>':'')+choices.map(c=>job(s,c,a)).join('')
  return '<div class="cellarPane" data-tab="'+tab+'">'+tabBar(info,tab)+banner(tab,a)+
   (again?stored+'<details class="cellarNext"'+(tab==='wine'&&s.cellarFruit!=null?' open':'')+'><summary>'+copy.another+'</summary>'+work+'</details>':work+stored)+'</div>'
 }
 return {body}
})()
