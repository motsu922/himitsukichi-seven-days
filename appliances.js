// Portable battery and appliance effects are game balance values, in Wh per use.
// A use is tied to an object in the actual layout, including when previewing a queue.
const Appliances=(()=>{
 const recipes={microwave:[1,2,3,4,5,6,7,8,9,13,15,17,19,20,23,24,25],toaster:[1,2,4,7,14,15,19,21,27,28],riceCooker:[3,5,6,8,18,23,24,25],mixer:[0,16,26]}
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
  sewingMachine:['服を繕う',0,4,'服を直し、次の行動の寒さを緩和']
 }
 const leisure=['ピアノを弾く','王様気分を味わう','揺られて休む','くつろぐ','横になる','昼寝する','揺られて休む','湯につかる','ビリヤードで遊ぶ','チェスで遊ぶ','読書する','身支度をする','宝物を眺める','旅の計画を立てる','屏風を鑑賞する','お茶を楽しむ','盆栽を眺める','火にあたる','棚を眺める','絵日記を書く','ハープを弾く','星を眺める','風景を描く','水音に耳を澄ます','日陰でくつろぐ']
 Object.keys(RareFurniture.catalog).forEach((k,i)=>{
  const details={RFstove:'薪1本で暖房',RFtub:'生活用水3Lで入浴',RFcart:'香草1・飲み水1Lで水分＋28'}
  use[k]=[leisure[i],0,[13,10,15,19][i%4],details[k]||'お気に入りの家具で気分転換']
 })
 const has=k=>Object.hasOwn(use,k)
 const split=code=>String(code).split(':')
 const name=code=>use[split(code)[0]]?.[0]||'使う'
 const clamp=n=>Math.min(100,Math.max(0,n))
 function relief(p,k){
  const repeats=(p.pastimes||[]).filter(a=>a===k).length
  return Math.round(use[k][2]/(1+repeats))
 }
 function available(p,k){
  return p.layout?.some(o=>o.type===k)
 }
 function reason(p,code){
  const [k,i]=split(code)
  if(!has(k)||!available(p,k))return '基地に置いてください'
  if(p.deviceAt?.[k]===p.turn)return '次の時間帯から使えます'
  if((p.wattHours||0)<use[k][1])return '充電が必要です'
  if(recipes[k]){
   if(!recipes[k].includes(+i))return '料理を選んでください'
   return Game.dish({...p,heat:true},+i).err
  }
  if(k==='kettle'&&(!p.raw||p.water>=10))return p.raw?'飲み水が満杯':'未処理の水が必要です'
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
  const before=p.stress
  if(recipes[k]){
   const flame=p.heat
   p.heat=true;Game.act(p,'cook',+i);p.heat=flame
  }
  const gain=relief(p,k)
  p.stress=clamp(p.stress-gain)
  if(gain)p.pastimes=[...(p.pastimes||[]),k].slice(-3)
  if(k==='clock')p.alarm=true
  if(k==='RFstove')p.wood--
  if(k==='vacuum')p.scraps=0
  if(k==='fridge')for(const q of Object.values(p.fresh))for(let j=0;j<q.length;j++)q[j]+=2
  if(k==='kettle'){p.water++;p.raw--}
  if(k==='washer'||k==='RFtub'){
   const raw=Math.min(p.raw,3)
   p.raw-=raw;p.water-=3-raw
   if(k==='RFtub')p.hp=clamp(p.hp+6)
  }
  if(k==='coffeeMaker'||k==='RFcart'){p.food[1]--;p.water--;p.hydration=clamp(p.hydration+28)}
  p.wet=clamp(p.wet-({iron:35,hairDryer:45,heater:20,washer:30}[k]||0))
  p.wattHours=(p.wattHours||0)-watts
  p.deviceAt??={};p.deviceAt[k]=p.turn
  const change=p.stress-before
  return Salvage.names[k]+'・'+(recipes[k]?Game.recipes[+i][0]:label)+(watts?'　−'+watts+'Wh':'')+(change?'　ストレス'+Game.sign(change)+change:'')
 }
 function open(index){
  const piece=Layout.initial(s)[index],k=piece?.type
  if(!has(k))return
  const [title,watts,,desc]=use[k]
  const panel=document.createElement('dialog')
  panel.id='devicePanel'
  const gain=relief(s,k)
  panel.innerHTML=`<header><b>${Salvage.names[k]}</b><button class="circle" data-device="close">×</button></header>
   <div class="deviceBody"><img alt="" src="${world.thumbnail(k)}"><div><b>${title}</b><p>${desc}</p>${gain?'<span>ストレス −'+gain+'</span>':''}</div></div>
   ${watts?'<div class="power">'+icon('sun',19)+' '+(s.wattHours||0)+' / 480 Wh　消費 '+watts+' Wh</div><button class="charge" data-device="charge">手回し充電 ＋120 Wh　体力−6</button>':''}
   <div class="deviceButtons"></div><button class="link" data-device="edit">配置を編集</button>`
  document.body.append(panel)
  const charge=panel.querySelector('.charge')
  if(charge)charge.disabled=s.charged===s.turn||s.hp<=6||s.wattHours>=480
  const select=panel.querySelector('.deviceButtons')
  for(const i of recipes[k]||[null]){
   if(i!==null&&!Game.recipeVisible(s,Game.recipes[i][1]))continue
   const code=i===null?k:k+':'+i,err=reason(s,code)
   const b=document.createElement('button')
   b.textContent=(i===null?title:Game.recipes[i][0])+(err?'　'+err:'')
   b.disabled=!!err
   b.onclick=()=>{panel.close();perform('device',code,false,index)}
   select.append(b)
  }
  panel.onclose=()=>panel.remove()
  panel.onkeydown=e=>e.stopPropagation()
  panel.onclick=e=>{
   const key=e.target.closest('[data-device]')?.dataset.device
   if(key){
    panel.close()
    if(key==='edit')startEditor(false,index)
    if(key==='charge'){perform('charge',0);open(index)}
   }
  }
  panel.showModal()
 }
 return {has,name,reason,act,open}
})()
