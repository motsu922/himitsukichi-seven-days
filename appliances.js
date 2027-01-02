// Portable battery and appliance effects are game balance values, in Wh per use.
// A use is tied to an object in the actual layout, including when previewing a queue.
const Appliances=(()=>{
 const recipes={microwave:[1,2,3,4,5,6,7,8,9,13,15,17,19,20,23,24,25],toaster:[1,2,4,7,14,15,19,21,27,28],riceCooker:[3,5,6,8,18,23,24,25],mixer:[0,16,26],steamPot:[3,5,9,18,23,24,25,29,33,34,38,39,40,42,43,46]}
 // Action, electricity, stress relief, description
 const use={
  tv:['番組を観る',32,17,'森のニュースを観る'],microwave:['温める',58,2,'薪を使わずに調理'],
  radio:['放送を聴く',3,13,'山のラジオ番組を聴く'],fridge:['冷やす',54,0,'魚と肉の消費期限を2行動延ばす'],
  washer:['洗濯する',66,11,'生活用水3Lで洗濯。濡れを30軽減'],fan:['涼む',16,6,'次の行動まで基地の暑さを軽減'],
  heater:['暖まる',100,5,'次の行動まで基地で暖房。濡れ−20'],toaster:['焼く',50,2,'薪なしでグリル料理'],
  kettle:['煮沸する',100,0,'未処理の水1Lを飲み水にする'],riceCooker:['炊く',85,2,'薪なしで煮込み料理'],
  mixer:['混ぜる',5,4,'木の実と香草で一皿作る'],coffeeMaker:['香草茶をいれる',27,16,'香草1・飲み水1Lで水分＋28'],
  vacuum:['掃除する',22,12,'食べ残しも片付ける'],iron:['服を整える',45,8,'濡れ−35'],
  hairDryer:['髪を乾かす',48,6,'濡れ−45'],clock:['目覚ましをかける',0,2,'次の睡眠時に体力＋8'],
  phone:['家族と話す',1,20,'家族の声でほっとする'],boombox:['テープを聴く',6,16,'お気に入りの曲を楽しむ'],
  turntable:['レコードを聴く',8,18,'レコードを一枚かける'],camera:['風景を撮る',0,10,'思い出の場所を撮影'],
  computer:['日記を書く',20,12,'思い出を整理して次の天気を確認'],gameConsole:['遊ぶ',16,19,'短いゲームで気分転換'],
  guitarAmp:['演奏する',12,20,'森の中で音を鳴らす'],projector:['映画を観る',50,23,'基地で映画を楽しむ'],
  sewingMachine:['服を繕う',0,4,'服を直し、次の行動の寒さを緩和'],
  purifier:['ろ過する',38,0,'未処理の水を最大2L、飲み水に変える'],
  iceShaver:['かき氷を作る',34,11,'木の実1・飲み水1Lで満腹度＋17、水分＋26'],
  dehydrator:['肉を干す',94,1,'肉の消費期限を4行動延ばす'],
  sealer:['魚を真空包装する',26,1,'魚の消費期限を3行動延ばす'],
  footBath:['足湯に入る',74,12,'生活用水2Lで足を温める'],
  massager:['肩をほぐす',37,10,'長い散策のあとに'],
  dehumidifier:['湿気を取る',76,3,'濡れ−50。タンクに空きがあれば未処理の水＋1L'],
  growLamp:['苗に光を当てる',80,2,'水やり済みの作物を1段階育てる。水は使い切る'],
  sprinkler:['畑に水をまく',14,1,'乾いた畑に1区画あたり生活用水1Lをまく'],
  wormBin:['肥料を作る',12,1,'洗い物で出たゴミ2つで肥料＋1'],
  nutMill:['木の実を挽く',9,5,'木の実1つをペーストにして食べる。満腹度＋21'],
  steamPot:['蒸し煮にする',66,3,'薪を使わずに魚や野菜の蒸し料理、スープを作る'],
  synthesizer:['音色を作る',10,17,'鍵盤を弾いて森に合う音を探す'],
  planetarium:['星空を映す',24,21,'天候を気にせず星座を楽しむ'],
  pinball:['ハイスコアを狙う',18,18,'光るバンパーを狙って遊ぶ']
 }
 const leisure=['ピアノを弾く','王様気分を味わう','揺られて休む','くつろぐ','横になる','昼寝する','揺られて休む','湯につかる','ビリヤードで遊ぶ','チェスで遊ぶ','読書する','身支度をする','宝物を眺める','旅の計画を立てる','屏風を鑑賞する','お茶を楽しむ','盆栽を眺める','火にあたる','棚を眺める','絵日記を書く','ハープを弾く','星を眺める','風景を描く','水音に耳を澄ます','日陰でくつろぐ']
 Object.keys(RareFurniture.catalog).forEach((k,i)=>{
  const details={RFstove:'薪1本で暖房',RFtub:'生活用水3Lで入浴',RFcart:'香草1・飲み水1Lで水分＋28'}
  use[k]=RareFurniture.use?.[k]||[leisure[i],0,[13,10,15,19][i%4],details[k]||'お気に入りの家具で気分転換']
 })
 const has=k=>Object.hasOwn(use,k)
 const split=code=>String(code).split(':')
 const name=code=>use[split(code)[0]]?.[0]||'使う'
 const clamp=n=>Math.min(100,Math.max(0,n))
 const recovery=k=>Salvage.restStats[k]?.[0]??({RFtub:6,footBath:9})[k]??0
 const baseRelief=k=>k==='RFtub'?48:Salvage.restStats[k]?.[1]??use[k][2]
 function relief(p,k){
  const repeats=(p.pastimes||[]).filter(a=>a===k).length
  return Math.round(Game.part*baseRelief(k)/(1+repeats))
 }
 function impact(p,code,practice){
  const [k]=split(code)
  // Electric recipes include the work of cooking and the device's relief.
  // Preview that combined action, leaving any meal benefits for eating.
  if(!practice&&recipes[k])return actionImpact(Game.estimate(p,'device',code))
  const time=Game.timeLabel(p,'device',code)
  if(practice)return actionImpact({time,hp:0,stress:0})
  const stress=Game.settle(p.stress,-relief(p,k))-p.stress
  const hp=clamp(p.hp+(recovery(k)||0))-p.hp
  return actionImpact({time,hp,stress})
 }
 function available(p,k){
  return p.layout?.some(o=>o.type===k)
 }
 const plots=(p,wet)=>p.layout.filter(b=>b.type==='farm'&&b.crop&&b.growth<3&&!!b.wet===wet)
 function reason(p,code){
  const [k,i]=split(code)
  if(!has(k)||!available(p,k))return '基地に置いてください'
  if(p.deviceAt?.[k]===p.turn)return '次の時間帯から使えます'
  if((p.wattHours||0)<use[k][1])return '充電が必要です'
  if(recipes[k]){
   if(!recipes[k].includes(+i))return '料理を選んでください'
   return Game.dish(p,+i,'electric').err
  }
  if((k==='kettle'||k==='purifier')&&(!p.raw||p.water>=Game.tankCapacity))return p.raw?'飲み水が満杯':'未処理の水が必要です'
  if((k==='iceShaver'||k==='nutMill')&&!p.food[0])return '木の実が必要です'
  if(k==='iceShaver'&&!p.water)return '飲み水1Lが必要です'
  if(k==='dehydrator'&&!p.fresh[5]?.length)return '肉が必要です'
  if(k==='sealer'&&!p.fresh[4]?.length)return '魚が必要です'
  if(k==='footBath'&&p.raw+p.water<2)return '生活用水2Lが必要です'
  if(k==='dehumidifier'&&!p.wet)return 'すでに乾いています'
  if(k==='growLamp'&&!plots(p,true).length)return '育ち盛りの畑に水をまいてください'
  if(k==='sprinkler'&&!plots(p,false).length)return '水やりが必要な畑がありません'
  if(k==='sprinkler'&&!p.raw&&!p.water)return '生活用水1Lが必要です'
  if(k==='wormBin'&&!((p.compostWaste||0)>=2))return 'ゴミが2つ必要です（洗い物で出ます）'
  if((k==='washer'||k==='RFtub')&&p.raw+p.water<3)return '生活用水3Lが必要です'
  if((k==='coffeeMaker'||k==='RFcart')&&(!p.food[1]||!p.water))return '香草1・飲み水1Lが必要です'
  if(k==='fridge'&&!p.food[4]&&!p.food[5])return '魚や肉を採ってください'
  if(k==='RFstove'&&p.wood<1)return '薪が必要です'
  if(k==='RFtelescope'&&p.turn%4!==3)return '星が見える夜に使えます'
  return ''
 }
 function act(p,code){
  if(reason(p,code))return ''
  const [k,i]=split(code),[label,watts]=use[k]
  const before=p.stress,health=p.hp
  if(recipes[k]){
   if(!Game.act(p,'cook',+i,false,'electric'))return ''
  }
  const gain=relief(p,k)
  p.stress=Game.settle(p.stress,-gain)
  if(gain)p.pastimes=[...(p.pastimes||[]),k].slice(-3)
  if(k==='clock')p.alarm=true
  if(k==='RFstove')p.wood--
  if(k==='vacuum')p.scraps=0
  if(k==='fridge')for(const q of Object.values(p.fresh))for(let j=0;j<q.length;j++)q[j]+=2
  if(k==='kettle'||k==='purifier'){
   const n=Math.min(p.raw,Game.tankCapacity-p.water,k==='kettle'?1:2)
   p.water+=n;p.raw-=n
  }
  if(k==='iceShaver'||k==='nutMill'){
   p.food[0]--
   if(k==='iceShaver')p.water--
   const ice=k==='iceShaver',cookedAt=CampClock.minutes(p)+Game.workMinutes(p,'device',code)
   p.prepared=Game.prepared(p)
   p.prepared.push({id:ice?16:63,key:k,gain:ice?17:21,relief:ice?9:4,cookedAt})
   Kitchen.practice(p,k)
  }
  if(k==='dehydrator'||k==='sealer'){
   const meat=k==='dehydrator',q=p.fresh[meat?5:4]
   for(let j=0;j<q.length;j++)q[j]+=meat?4:3
  }
  if(recovery(k))p.hp=clamp(p.hp+Math.round(Game.part*recovery(k)))
  if(k==='dehumidifier'&&p.raw<Game.tankCapacity)p.raw++
  if(k==='wormBin'){p.compostWaste-=2;p.fertilizer=(p.fertilizer||0)+1}
  if(k==='growLamp')for(const b of plots(p,true)){b.growth++;b.wet=false}
  if(k==='sprinkler')for(const b of plots(p,false)){
   if(!p.raw&&!p.water)break
   if(p.raw)p.raw--;else p.water--
   b.wet=true
  }
  if(k==='washer'||k==='RFtub'||k==='footBath'){
   if(k==='RFtub')p.bathWarmUntil=Math.max(p.bathWarmUntil||0,CampClock.minutes(p)+Game.workMinutes(p,'device',code)+Math.round(120*Game.part))
   const litres=k==='footBath'?2:3,raw=Math.min(p.raw,litres)
   p.raw-=raw;p.water-=litres-raw
  }
  if(k==='coffeeMaker'||k==='RFcart'){p.food[1]--;p.water--;p.hydration=clamp(p.hydration+28)}
  p.wet=clamp(p.wet-({iron:35,hairDryer:45,heater:20,washer:30,dehumidifier:50}[k]||0))
  // Washing from the washer is hung out to dry as well (Dec 30).
  if(k==='washer')Game.hang(p)
  p.wattHours=(p.wattHours||0)-watts
  p.deviceAt??={};p.deviceAt[k]=p.turn
  const change=p.stress-before
  return Salvage.names[k]+'・'+(recipes[k]?Game.recipes[+i][0]:label)+(watts?'　−'+watts+'Wh':'')+(p.hp>health?'　体力＋'+(p.hp-health):'')+(change?'　満足度'+Game.sign(-change):'')
 }
 function open(index){
  const piece=Layout.initial(s)[index],k=piece?.type
  if(!has(k))return
  const [title,watts,,desc]=use[k]
  const panel=document.createElement('dialog')
  panel.id='devicePanel'
  panel.innerHTML=`<header><b>${Salvage.names[k]}</b><button class="circle" data-device="close" aria-label="閉じる">${icon('x',18)}</button></header>
   <div class="deviceBody"><img alt="" src="${world.thumbnail(k)}"><div><b>${title}</b><p>${Game.furnitureText(piece)||desc}</p></div></div>
   ${watts?'<div class="power">'+icon('sun',19)+' '+(s.wattHours||0)+' / 480 Wh　消費 '+watts+' Wh</div><button class="charge" data-device="charge">手回し充電</button>':''}
   <div class="deviceButtons"></div><button class="link" data-device="edit">配置を編集</button>`
  document.body.append(panel)
  const charge=panel.querySelector('.charge')
  if(charge){
   charge.disabled=s.charged===s.turn||s.hp<=6||s.wattHours>=480
   if(!charge.disabled)charge.innerHTML+=' ＋'+Math.min(120,480-(s.wattHours||0))+' Wh'+
    actionImpact({time:Game.timeLabel(s,'charge'),hp:-6,stress:0})
  }
  const select=panel.querySelector('.deviceButtons')
  const activity=k==='RFbilliards'?['billiards',Billiards]:
   typeof Pastimes!=='undefined'&&Pastimes.has(k)?['pastime',Pastimes]:
   typeof CampMusic!=='undefined'&&CampMusic.has(k)?['playMusic',CampMusic]:
   typeof Studio!=='undefined'&&Studio.has(k)?['studio',Studio]:null
  for(const i of recipes[k]||[null]){
   if(i!==null&&!Game.recipeVisible(s,Game.recipes[i][1]))continue
   const code=i===null?k:k+':'+i,err=reason(s,code)
   const b=document.createElement('button')
   b.textContent=(i===null?title:Game.recipes[i][0])+(err?'　'+err:'')
   b.disabled=!!err
   if(activity){
    const [key,app]=activity
    b.dataset.a=key;b.dataset.i=index
    if(key==='billiards'){b.disabled=false;b.textContent=err?'練習する':title}
    b.onclick=e=>{e.stopPropagation();panel.close();app.open(index)}
   }else b.onclick=()=>{panel.close();perform('device',code,false,index)}
   if(i!==null)b.insertAdjacentHTML('afterbegin',Pictos.dish(i,26))
   if(i!==null||k==='iceShaver'||k==='nutMill')b.insertAdjacentHTML('beforeend',recipeMastery(s,i??k))
   if(!b.disabled)b.insertAdjacentHTML('beforeend',impact(s,code,!!err))
   select.append(b)
  }
  panel.onclose=()=>panel.remove()
  panel.onkeydown=e=>e.stopPropagation()
  panel.onclick=e=>{
   const key=e.target.closest('[data-device]')?.dataset.device
   if(key){
    panel.close()
    if(key==='edit')startEditor({index})
    if(key==='charge'){perform('charge',0);open(index)}
   }
  }
  panel.showModal()
 }
 return {has,name,reason,act,open,use,recovery,baseRelief,ease:k=>use[k]?.[2]||0}
})()
if(typeof module!=='undefined')module.exports=Appliances
