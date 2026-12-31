'use strict'
// Store the circumstances of the first experience, not the current layout,
// device data or translated text. The last 24 visits form a small journal.
const TrailDiary=(()=>{
 const game=()=>typeof Game!=='undefined'?Game:require('./game.js')
 const memories=()=>typeof Memories!=='undefined'?Memories:require('./memories.js')
 const clock=()=>typeof CampClock!=='undefined'?CampClock:require('./camp-clock.js')
 const catalog=typeof CampScenes!=='undefined'?CampScenes:require('./keepsake-list.js')
 const groups=['朝から夜へ','空模様','野営地','手仕事','歩いたあと','一皿のために']
 const sizes=[10,10,10,10,5,5]
 const byKey=new Map(catalog.map(r=>[r[0],r]))
 const scenes=Object.fromEntries(catalog.map(([key,art,name,hint,line])=>[key,[art,name,line]]))
 function match(s,op,i){
  if(!['savor','spa','moment'].includes(op))return ''
  const g=game(),w=g.weather(s),now=clock().minutes(s),phase=s.turn%4
  const c={s,i,g,w,clear:w.w===0,hour:Math.floor(now/60)%24,
   morning:phase===0,noon:phase===1,evening:phase===2,night:phase===3,
   rain:g.rainSound(s),afterRain:s.map!==2&&!w.rain&&s.turn>0&&g.weather(s,s.turn-1).rain>0,
   river:g.waterDist(s,0)<=100,pond:g.waterDist(s,1)<=100,
   has:k=>s.layout?.some(p=>p.type===k),pair:()=>memories().pairing?.(s,i),
   hike:s.longWalkUntil>now,busy:s.activeMinutes>=90,laundry:!!g.drying(s),
   food:op==='savor'?g.recipes[i]?.[1]||{}:{},
   fullSpa:op==='spa'&&(i===3||i===2&&((s.spa?.turn===s.turn?s.spa.mask:0)&3)===3)&&g.spaOptions(s)[1]}
  let earlier=''
  // If a setting fits several memories, prefer one the camper has not seen.
  for(const [key,,,,,action,id,test] of catalog){
   if(!test||action!==op||id!=='*'&&id!==i||!test(c))continue
   if(!s.firstMoments?.[key])return key
   earlier||=key
  }
  return earlier
 }
 function entry(s,op,i){
  const key=match(s,op,i)
  if(!key)return null
  const {w,temp}=game().weather(s)
  return {key,at:clock().format(clock().minutes(s)),turn:s.turn,calendarShift:s.calendarShift||0,map:s.map,spot:s.spotId||0,w,temp,...(op==='savor'?{dish:i}:{})}
 }
 function record(s,card){
  if(!card||s.end)return
  s.firstMoments??={}
  s.firstMoments[card.key]??=card
  const items=Array.isArray(s.diary)?s.diary:[]
  s.diary=[card,...items.slice(0,23)]
 }
 function date(c){
  return Game.dateLabel(c)+'　'+Craft.safe(String(c.at))+'　'+icon(['sun','cloud',c.map===2?'snow':'rain','wind','storm'][c.w]||'sun',13)+' '+Number(c.temp)+'°　'+Spots.name(Number(c.spot))
 }
 const count=s=>catalog.filter(([k])=>s.firstMoments?.[k]).length
 // A moment with no condition can no longer happen (the waterwheel went on
 // Dec 31). Those who lived it keep it; for everyone else it is not listed.
 const listed=(s,rows=catalog)=>rows.filter(r=>r[7]||s.firstMoments?.[r[0]])
 function menu(s){
  const head='<button class="layoutLink" data-a="album">'+icon('ai',18)+' とっておきの瞬間　'+count(s)+' / '+listed(s).length+' '+icon('right',16)+'</button>'
  if(!s.diary?.length)return head
  const cards=s.diary.filter(c=>byKey.has(c?.key)).map(c=>{
   const [art,name,line]=scenes[c.key]
   const food=Number.isInteger(c.dish)&&Game.recipes[c.dish]
   const illustration=food?'<span class="mealPhoto" style="--col:'+c.dish%10+';--line:'+Math.floor(c.dish/10)+'"></span>':icon(art,34)
   return '<article class="souvenirCard '+c.key+'"><div>'+illustration+'</div><section><small>'+date(c)+'</small><b>'+(food?food[0]:name)+'</b><p>'+line+'</p></section></article>'
  })
  return head+'<div class="souvenirBook">'+cards.join('')+'</div>'
 }
 function album(s){
  let start=0
  const sections=groups.map((group,j)=>{
   const list=listed(s,catalog.slice(start,start+sizes[j]));start+=sizes[j]
   const n=list.filter(([k])=>s.firstMoments?.[k]).length
   return '<details class="souvenirGroup" '+(j===0?'open':'')+'><summary>'+icon(list[0][1],19)+group+' <small>'+n+' / '+list.length+'</small>'+icon('down',15)+'</summary>'+
    list.map(([key,art,name,hint,line])=>{
     const first=s.firstMoments?.[key]
     return '<article class="souvenirItem '+(first?'experienced':'')+'"><i>'+icon(art,20)+'</i><div><b>'+(first?icon('ai',16)+' ':'')+name+'</b><small>'+hint+'</small>'+(first?'<p>'+line+'</p><small>'+date(first)+'</small>':'')+'</div></article>'
    }).join('')+'</details>'
  })
  return '<p class="souvenirIntro">'+count(s)+' / '+listed(s).length+'　初めて出会った日をここに残します。</p>'+sections.join('')
 }
 function toggle(active,planner=false){
  const bind=planner?'data-plan="slow"':'data-a="slow"'
  return '<button class="slowPlate" type="button" '+bind+' aria-pressed="'+active+'"><span>'+icon('ai',17)+' とっておきの一皿</span><i></i></button>'+
    (active?'<small class="slowHint">下ごしらえに飲み水1L、火を使う料理は薪も1本。最初のひと口をゆっくり味わう。</small>':'')
 }
 return {entry,record,menu,album,toggle,match,scenes,count,listed,catalog}
})()
if(typeof module!=='undefined')module.exports=TrailDiary
