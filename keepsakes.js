'use strict'
// The last 24 visits form a small journal. A first dream also keeps a
// miniature of its surroundings separately from the dated journal entries.
const TrailDiary=(()=>{
 const game=()=>typeof Game!=='undefined'?Game:require('./game.js')
 const memories=()=>typeof Memories!=='undefined'?Memories:require('./memories.js')
 const clock=()=>typeof CampClock!=='undefined'?CampClock:require('./camp-clock.js')
 const catalog=typeof CampScenes!=='undefined'?CampScenes:require('./keepsake-list.js')
 const dreams=typeof DreamList!=='undefined'?DreamList:require('./dream-list.js')
 const byKey=new Map(catalog.map(r=>[r[0],r]))
 const scenes=Object.fromEntries(catalog.map(([key,art,name,hint,line])=>[key,[art,name,line]]))
 const snowy={
  storm:['吹雪の中の小さな家','コテージを建て、大雪の日に静けさに耳を澄ます','窓の外は真っ白。ここは静かで暖かい。'],
  raindraw:['雪の線','雪の夕方にスケッチ','描くそばから雪が景色を塗り替えた。'],
  drip:['雪上がりの空気','雪がやんだ次の時間帯に深呼吸','雪の冷たさが、胸の奥まで届いた。'],
  puddle:['雪の切れ間に','雪がやんだ次の時間帯に雲を眺める','少しずつ雲が流れていく。'],
  rain:['タープに積もる雪','雪の日、タープの下の椅子で自然の音を聴く'],
  rainFarm:['畑の雪化粧','畑を作り、雪の日に自然の音を聴く','一晩で畑に真っ白な毛布がかかった。'],
  canvas:['雪の日の画室','雪の日、タープと机を用意してスケッチ','紙の白を残すほど、森に雪が積もっていく。']
 }
 function scene(key,map){
  const [art,name,line]=scenes[key]
  const hint=byKey.get(key)[3]
  if(map===2&&Object.hasOwn(snowy,key)){
   const [title,tip,words]=snowy[key]
   return ['snow',title,words||line,tip]
  }
  const season=['sprout','summerRoof','autumnNut','winterTea'].indexOf(key)
  if(map&&season>=0){
   const period=game().countries[map].periods[season]
   return [art,['鉢と深呼吸','デッキと雲','木の実の夕べ','火のそばのお茶'][season],line,hint.replace(/^[春夏秋冬]/,period)]
  }
  return [art,name,line,hint]
 }
 function context(s,op,i){
  const g=game(),w=g.weather(s),now=clock().minutes(s),phase=s.turn%4
  return {s,i,g,w,clear:w.w===0,hour:Math.floor(now/60)%24,
   morning:phase===0,noon:phase===1,evening:phase===2,night:phase===3,
   rain:g.rainSound(s),afterRain:!w.rain&&s.turn>0&&g.weather(s,s.turn-1).rain>0,
   river:g.waterDist(s,0)<=100,pond:g.waterDist(s,1)<=100,
   has:k=>s.layout?.some(p=>!p.joinery&&p.type===k),pair:()=>memories().pairing?.(s,i),
   covered:()=>memories().pairing?.(s,5,true),
   customDesk:()=>memories().pairing?.(s,0,false,true),
   hike:s.longWalkUntil>now,busy:s.activeMinutes>=90,laundry:!!g.drying(s),
   food:op==='savor'?g.recipes[i]?.[1]||{}:{},
   fullSpa:op==='spa'&&(i===3||i===2&&((s.spa?.turn===s.turn?s.spa.mask:0)&3)===3)&&g.spaOptions(s)[1]}
 }
 function match(s,op,i){
  if(!['savor','spa','moment','device'].includes(op))return ''
  const c=context(s,op,i)
  let earlier='',fresh='',repeat=''
  // A pinned goal is playable again every morning. Otherwise discover a
  // new scene first, then prefer one that has not scored today.
  // Within each group, credit the most demanding match (e.g. a stew
  // at the table ahead of a generic meal). Keep the list order for ties.
  const score=typeof CampScore!=='undefined'?CampScore:require('./camp-score.js')
  const today=score.find(s)?.dreams
  for(const [key,,,,,action,id,test] of catalog){
   if(!test||action!==op||id!=='*'&&id!==i||!test(c))continue
   earlier||=key
   if(today?.includes(key))continue
   if(s.campDream===key)return key
   if(!s.firstMoments?.[key]&&(!fresh||score.reward(key)>score.reward(fresh)))fresh=key
   if(!repeat||score.reward(key)>score.reward(repeat))repeat=key
  }
  return fresh||repeat||earlier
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
  if(!s.firstMoments[card.key]){
   const dreams=typeof CampDreams!=='undefined'?CampDreams:require('./camp-dreams.js')
   dreams.remember(s,card.key)
  }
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
 const listed=(s,rows=catalog)=>rows.filter(r=>r[7]&&dreams.available(r[0],s.map)||s.firstMoments?.[r[0]])
 function toggle(active,planner=false){
  const bind=planner?'data-plan="slow"':'data-a="slow"'
  return '<button class="slowPlate" type="button" '+bind+' aria-pressed="'+active+'"><span>'+icon('ai',17)+' とっておきの一皿</span><i></i></button>'+
    (active?'<small class="slowHint">下ごしらえに飲み水1L、火を使う料理は薪も1本。最初のひと口をゆっくり味わう。</small>':'')
 }
 return {entry,record,toggle,match,context,scene,scenes,count,listed,catalog,date}
})()
if(typeof module!=='undefined')module.exports=TrailDiary
