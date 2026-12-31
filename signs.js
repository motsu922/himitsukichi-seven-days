'use strict'
// Signs to the right of 清潔 (user's ask, Dec 31): what is going wrong shows
// as marks, only while it lasts, so every meter left is good when full. More
// marks mean it is worse. A press tells why, and offers what helps.
// To add a sign, push it to `kinds`; the space holds any number of them.
const CampSigns=(()=>{
 const steps=(n,...from)=>from.filter(x=>n>=x).length
 // Clothing takes the edge off the cold, more of it in Lapland (game.js).
 const bite=(s,c)=>c.cold-(s.map===2?27:4)
 const feels=c=>'体感温度 '+c.t+'℃'
 const night=s=>s.turn%4===3
 const rest=s=>[night(s)?'sleep':'rest',0]
 const own=(s,...list)=>list.filter(k=>s.layout?.some(o=>o.type===k)).map(k=>['device',k])
 const roofed=s=>FireRoof.need(s)==='now'?FireRoof.help(s,true):''
 const link=(a,icon,name,extra={})=>({link:a,icon,name,...extra})
 const kinds=[
  {id:'sick',icon:'sick',name:s=>s.hasCold?'風邪':'病気',level:s=>s.unwell?3:0,once:true,
   why:s=>'時間帯が変わるたびに体力−4 ・ 満足度−4。清潔50以上で休むか、救急箱で治ります。',
   jobs:s=>[...(s.meds?[['med',0]]:[]),...(Game.hygiene(s)<50?[['wash',0]]:[]),rest(s),...(s.hasCold&&!s.heat?[['heat',0]]:[])]},
  {id:'hurt',icon:'bandage',name:()=>'ケガ',level:s=>s.bruisedUntil>s.turn?2:0,once:true,
   why:()=>'建設・伐採・狩猟・釣りなどは休止中。休むか、救急箱で治ります。',
   jobs:s=>[...(s.meds?[['med',0]]:[]),rest(s)]},
  {id:'cold',icon:'snow',name:()=>'寒さ',level:(s,c)=>c.cold>=80?3:steps(bite(s,c),12,35,60),
   why:(s,c)=>feels(c)+'。'+(s.wet>=25?'濡れた服で冷えています。':c.wind>=6?'風で冷えています。':'')+'体力と満足度が減り、寒さ100で風邪をひきます。いまの寒さ '+c.cold+'。',
   jobs:s=>[...(s.heat?[]:[['heat',0]]),...own(s,'heater','RFstove'),['spa',4],['build',2],['gear',1],...(s.heat?[rest(s)]:[])],extra:roofed},
  {id:'hot',icon:'sun',name:()=>'暑さ',level:(s,c)=>Math.max(steps(c.hot,10,20,40),Game.heatRisk(s)?2:0),
   why:(s,c)=>feels(c)+'。'+(Game.heatRisk(s)?'昼の外作業は疲れが2倍です。':'')+(c.hot?'のどが渇きやすく、体力と満足度が減ります。':'')+'いまの暑さ '+c.hot+'。',
   jobs:s=>[['drink',0],...[0,1].filter(i=>Number.isFinite(Game.waterDist(s,i))).map(i=>['bathe',i]),...own(s,'fan'),['rinse',0],['build',3],['gear',8]]},
  // One drop while damp, two when it is felt, three when it does harm. On a
  // hot dry day wet clothes only cool (Game.soaked), so that never alarms.
  {id:'wet',icon:'wetDrop',name:()=>'濡れ',level:s=>Math.min(steps(s.wet||0,10,50,60),Game.soaked(s).kind==='cool'?2:3),
   why:s=>{
    const soak=Game.soaked(s),toll=(soak.hp?'体力−'+-soak.hp+' ・ ':'')+(soak.stress?'満足度'+(soak.stress>0?'−':'＋')+Math.abs(soak.stress):'')
    return (Game.weather(s).rain?'雨に当たって服が濡れています。':'服がまだ乾いていません。')+
     (soak.kind==='cool'?'暑い日なので、涼しくて気持ちいいです。':s.wet>=60?'このまま過ごすと体調を崩します。':soak.kind==='cold'?'濡れた服で冷えています。':'')+
     (toll?'時間帯ごとに '+toll+'。':'')+'いまの濡れ '+s.wet+'％。'
   },
   jobs:s=>[...(s.heat?[rest(s)]:[['heat',0]]),['spa',4],['spa',3],...own(s,'hairDryer','iron','washer','heater','dehumidifier')],
   links:s=>[...(Game.equipped(s,'rack')?[]:[link('makeMenu','shirt','物干しを作る',{tab:'furniture',pick:'clothesLine'})]),
    ...(Game.weather(s).rain&&Game.protect(s)[0]<40?[link('makeMenu','tent','雨よけを作る',{tab:'house',pick:'tarp'})]:[])],
   // On a rainy day only a fire under a roof burns (covered-fire.js).
   extra:roofed},
  {id:'flies',icon:'fly',name:()=>'コバエ',level:s=>steps(Game.flies?.(s)||0,1,3,6),
   why:()=>'食べ残しや洗い物にコバエが集まっています。片付けるまで満足度と清潔が下がります。',
   jobs:s=>[...(Game.dirty(s)?[['tidy',0]]:[]),...(Game.stale?.(s).length?[['tidy',1]]:[])]}
 ]
 // Immersed in hot water, the body feels neither the wind nor the cold.
 function read(s,bathing=false){
  if(!s||s.end)return []
  const c=Game.climate(s)
  return kinds.filter(k=>!(bathing&&['cold','wet'].includes(k.id))).map(k=>({k,n:k.level(s,c),c})).filter(e=>e.n>0)
 }
 const label=e=>e.k.name(s)+(e.k.once?'':' '+['','少し','つらい','危ない'][e.n])
 // Few signs show their number as repeated marks; many shrink to one mark
 // each with dots below, so the row never grows past its one line.
 function art(list,size){
  const crowd=list.length>2
  return list.map(e=>{
   const n=e.k.once?1:e.n
   return '<span class="sign" data-sign="'+e.k.id+'" data-n="'+e.n+'">'+Array(crowd?1:n).fill(CampIcons.icon(e.k.icon,size)).join('')+(crowd&&!e.k.once?'<i>'+'<u></u>'.repeat(n)+'</i>':'')+'</span>'
  }).join('')
 }
 function button(s,size,bathing){
  const list=read(s,bathing),title=list.map(label).join(' ・ ')
  return '<button type="button" class="campSigns'+(list.length>2?' crowd':'')+'" data-a="signs"'+(list.length?'':' hidden')+' title="'+title+'" aria-label="'+title+'。理由と対処を見る">'+art(list,size)+'</button>'
 }
 const cell=(s,bathing)=>'<div class="signCell">'+button(s,17,bathing)+'</div>'
 const line=s=>button(s,15)
 function refresh(s,bathing=false){
  const at=document.querySelector('#ui .miniBars .signCell');if(at)at.outerHTML=cell(s,bathing)
 }
 // The card: one part for each sign, the reason first and then what helps.
 function open(at){
  const list=read(s)
  if(!list.length)return show('vitals')
  Life.care(at,list.length===1?label(list[0]):'いまの具合',p=>read(p).map(e=>({title:[e.k.icon,label(e)],note:e.k.why(p,e.c),jobs:e.k.jobs(p,e.c),links:e.k.links?.(p)||[],html:e.k.extra?.(p)||''})))
 }
 return {kinds,read,cell,line,refresh,open}
})()
if(typeof YaeiLocale!=='undefined')YaeiLocale.rows({
 'いまの具合':['How you feel','现在的状态','지금 상태','อาการตอนนี้','Como te sentes'],
 '濡れ':['Wetness','潮湿度','젖은 정도','ความเปียก','Roupa molhada'],
 '体感温度':['Feels like','体感温度','체감 온도','อุณหภูมิที่รู้สึก','Sensação térmica'],
 '昼の外作業は疲れが2倍です。':['Midday work outside tires you twice as much. ','白天在外劳动会加倍疲劳。','한낮 바깥일은 두 배로 지쳐요. ','ทำงานกลางแจ้งตอนเที่ยงเหนื่อยสองเท่า ','Ao meio-dia, trabalhar fora cansa o dobro. '],
 'コバエ':['Flies','小飞虫','초파리','แมลงหวี่','Moscas'],
 '少し':['a little','轻微','조금','เล็กน้อย','um pouco'],
 'つらい':['hard','难受','힘듦','ลำบาก','difícil'],
 '危ない':['danger','危险','위험','อันตราย','perigo'],
 '理由と対処を見る':['See why and what helps','查看原因和对策','이유와 해결법 보기','ดูสาเหตุและวิธีแก้','Ver a causa e o que ajuda'],
 '物干しを作る':['Make a drying rack','制作晾衣架','빨래 건조대 만들기','ทำราวตากผ้า','Fazer um estendal'],
 '雨よけを作る':['Make a rain cover','搭建防雨棚','비막이 만들기','ทำที่กันฝน','Fazer um abrigo da chuva'],
 '暑い日なので、涼しくて気持ちいいです。':['On a hot day it feels cool and pleasant. ','天热时湿湿的很凉快。','더운 날이라 시원하고 기분 좋아요. ','วันร้อนแบบนี้เย็นสบาย ','Num dia quente, refresca e sabe bem. '],
 '時間帯が変わるたびに体力−4 ・ 満足度−4。清潔50以上で休むか、救急箱で治ります。':['Energy −4 and mood −4 each part of the day. Rest with hygiene 50+, or use the first-aid kit.','每个时段体力−4、满足度−4。清洁50以上休息或用急救箱可治好。','시간대마다 체력 −4, 만족도 −4. 청결 50 이상에서 쉬거나 구급상자로 나아요.','ทุกช่วงเวลา พลัง −4 ความพอใจ −4 พักเมื่อความสะอาด 50 ขึ้นไปหรือใช้ชุดปฐมพยาบาล','Energia −4 e satisfação −4 a cada parte do dia. Descansa com higiene 50+ ou usa o estojo.'],
 '建設・伐採・狩猟・釣りなどは休止中。休むか、救急箱で治ります。':['No building, logging, hunting or fishing. Rest or use the first-aid kit.','暂停建造、伐木、狩猎和钓鱼。休息或用急救箱可治好。','건설, 벌목, 사냥, 낚시는 쉬는 중. 쉬거나 구급상자로 나아요.','งดก่อสร้าง ตัดไม้ ล่าสัตว์ ตกปลา พักหรือใช้ชุดปฐมพยาบาล','Sem construir, cortar, caçar ou pescar. Descansa ou usa o estojo.'],
 '食べ残しや洗い物にコバエが集まっています。片付けるまで満足度と清潔が下がります。':['Flies gather on leftovers and dirty dishes. Mood and hygiene fall until you clear up.','剩菜和脏碗引来小飞虫。收拾之前满足度和清洁会下降。','남은 음식과 설거지에 초파리가 꼬였어요. 치울 때까지 만족도와 청결이 내려가요.','แมลงหวี่ตอมเศษอาหารและจานสกปรก ความพอใจและความสะอาดจะลดจนกว่าจะเก็บ','Há moscas nos restos e na loiça. A satisfação e a higiene descem até arrumares.'],
 '雨に当たって服が濡れています。':['The rain has soaked your clothes. ','衣服被雨淋湿了。','비를 맞아 옷이 젖었어요. ','เสื้อผ้าเปียกฝน ','A chuva molhou a roupa. '],
 '服がまだ乾いていません。':['Your clothes are still wet. ','衣服还没干。','옷이 아직 마르지 않았어요. ','เสื้อผ้ายังไม่แห้ง ','A roupa ainda não secou. '],
 'このまま過ごすと体調を崩します。':['Staying like this will make you ill. ','这样下去会生病。','이대로 지내면 병이 나요. ','ถ้าปล่อยไว้จะป่วย ','Assim vais adoecer. '],
 '濡れた服で冷えています。':['Wet clothes chill you. ','湿衣服让身体发冷。','젖은 옷 때문에 추워요. ','เสื้อผ้าเปียกทำให้หนาว ','A roupa molhada arrefece-te. '],
 '風で冷えています。':['The wind chills you. ','风让身体发冷。','바람 때문에 추워요. ','ลมทำให้หนาว ','O vento arrefece-te. '],
 '体力と満足度が減り、寒さ100で風邪をひきます。':['Energy and mood fall; at 100 cold you catch a cold. ','体力和满足度下降，寒冷达到100会感冒。','체력과 만족도가 줄고, 추위 100이면 감기에 걸려요. ','พลังและความพอใจลดลง หนาวถึง 100 จะเป็นหวัด ','Energia e satisfação descem; com frio 100 ficas constipado. '],
 'のどが渇きやすく、体力と満足度が減ります。':['You thirst faster, and energy and mood fall. ','容易口渴，体力和满足度下降。','목이 빨리 마르고 체력과 만족도가 줄어요. ','กระหายน้ำง่าย พลังและความพอใจลดลง ','Ficas com sede, e a energia e a satisfação descem. '],
 'いまの濡れ':['Wetness now','现在的潮湿度','지금 젖은 정도','ความเปียกตอนนี้','Roupa molhada'],
 'いまの寒さ':['Cold now','现在的寒冷','지금 추위','ความหนาวตอนนี้','Frio agora'],
 'いまの暑さ':['Heat now','现在的炎热','지금 더위','ความร้อนตอนนี้','Calor agora']
})
