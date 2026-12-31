// The invitation carries a single public gift batch, never a player's inventory.
const Farm=(()=>{
 const ids=[1,2,10,19,20,21,22,23,24,25,26],names={1:'香草の種',2:'種いも',10:'野いちごの苗'}
 ;['小松菜','ラディッシュ','リーフレタス','ミニトマト','にんじん','枝豆','とうもろこし','かぼちゃ'].forEach((name,i)=>names[i+19]=name+'の種')
 // Coffee stays out of food IDs and the seed-gift ledger. The first
 // seedling is bartered at planting time; each harvest keeps a cutting.
 const coffee=42
 const cropName=id=>id===coffee?'コーヒーノキ':Game.foods[id]
 function exchangeReason(s){
  if(Object.values(s.traffic||{}).reduce((n,v)=>n+v,0)<3)return '採集先を延べ3回訪ねよう'
  return (s.food[0]||0)<4?'木の実が4つ必要':''
 }
 const heirloom=s=>19+Math.abs(Math.floor((s.site?.x||0)/64)+Math.floor((s.site?.z||0)/64)*3+s.map*5)%8
 const beds=s=>s.layout?.filter(p=>p.type==='farm')||[]
 // Provisional: a hoe is needed, and each new bed uses 2 logs for its frame.
 // Fertilizer (from hunting) makes the next growth two stages and the harvest 9.
 const hoe=14,tillWood=2,fedHarvest=9
 function nextBed(s){
  const list=Layout.initial(s)
  const bed=Layout.free(list,'farm',0,{crop:0,growth:0,wet:false,woodPaid:tillWood},s.site)
  return bed
 }
 function reason(s,code){
  if(s.end)return '生活が終了しています'
  if(code==='heirloom')return exchangeReason(s)
  if(code==='till'){
   if(s.turn%4===3)return '明るい時間に耕そう'
   if(beds(s).length>=4)return '畑は4区画まで'
   if(!nextBed(s))return '土地が足りません'
   if(!s.bag?.includes(hoe))return 'クワが必要（素材集めで作る）'
   if((s.wood||0)<tillWood)return '木材が'+tillWood+'本必要'
   return ''
  }
  const [op,n,k]=String(code).split(':'),i=Number(n),id=Number(k)
  if(op==='gift'&&ids.includes(i)){
   if((s.food[i]||0)<4)return '食材が4つ必要'
   return ''
  }
  const bed=beds(s)[i]
  if(!bed)return '畑を耕そう'
  if(op==='sow'&&id===coffee)return bed.crop?'栽培中':s.coffeeSeedling>0?'':exchangeReason(s)
  if(op==='sow'&&ids.includes(id))return bed.crop?'栽培中':!s.seeds?.[id]?'訪問先で受け取ろう':''
  if(op==='water')return !bed.crop?'植えてから':bed.growth>=3?'収穫できます':bed.wet?'水やり済み':!s.raw&&!s.water?'水が1 L必要':''
  if(op==='harvest')return bed.crop&&bed.growth>=3?'':'成長を待とう'
  if(op==='feed')return !bed.crop?'植えてから':bed.growth>=3?'収穫できます':bed.fed?'肥料済み':!(s.fertilizer>0)?'肥料がない（狩りで拾える）':''
  return 'この作業はできません'
 }
 function act(s,code){
  if(reason(s,code))return ''
  if(code==='till'){
   const item=nextBed(s)
   s.layout??=[];s.layout.push(item)
   s.wood-=tillWood
   if(!s.blessing){
    const id=ids[Math.floor(Math.random()*ids.length)]
    s.blessing=id;s.seeds??={};s.seeds[id]=(s.seeds[id]||0)+1
    return '神の恵み ・ '+names[id]+'を受け取った！'
   }
   return '畑を1区画耕した'
  }
  const [op,n,k]=code.split(':'),i=Number(n),id=Number(k)
  if(op==='gift'||op==='heirloom'){
   const cost=op==='gift'?i:0,gift=op==='gift'?i:heirloom(s)
   s.food[cost]-=4
   s.fresh[cost]?.splice(0,4)
   const [a,b]=crypto.getRandomValues(new Uint32Array(2))
   s.seedOffer={id:gift,token:1+a*65536+(b&65535)}
   return '訪問者へ'+names[gift]+'を用意した'
  }
  const bed=beds(s)[i]
  if(op==='sow'){
   if(id===coffee){
    if(s.coffeeSeedling>0)s.coffeeSeedling--
    else{s.food[0]-=4;s.fresh?.[0]?.splice(0,4)}
   }else s.seeds[id]--
   Object.assign(bed,{crop:id,growth:0,wet:false,fed:false,boosted:false})
   return id===coffee?'コーヒーの苗を植えた':names[id]+'を植えた'
  }
  if(op==='water'){
   if(s.raw)s.raw--;else s.water--
   bed.wet=true
   return '畑に水をまいた'
  }
  if(op==='feed'){
   s.fertilizer--
   bed.fed=true
   return '畑に肥料をまいた　残り '+s.fertilizer
  }
  const crop=bed.crop,amount=bed.fed?fedHarvest:6
  Object.assign(bed,{crop:0,growth:0,wet:false,fed:false,boosted:false})
  s.stress=Game.settle(s.stress,-6)
  if(crop===coffee){
   s.coffeeCherry=(s.coffeeCherry||0)+amount
   s.coffeeSeedling=(s.coffeeSeedling||0)+1
   return 'コーヒーの実を収穫 ＋'+amount+' ・ コーヒーの苗 ＋1'
  }
  s.food[crop]=(s.food[crop]||0)+amount
  if([10,19,21,22,24,25].includes(crop)){
   const dates=s.fresh[crop]??=[]
   for(let j=0;j<amount;j++)dates.push(s.turn+6)
   dates.sort((a,b)=>a-b)
  }
  return Game.foods[crop]+'を収穫 ＋'+amount
 }
 function grow(s,rain){
  let ripe=0
  for(const p of beds(s)){
   if(p.crop&&p.growth<3&&(p.wet||rain)){
    // The first growth after fertilizing counts twice.
    p.growth=Math.min(3,p.growth+(p.fed&&!p.boosted?2:1));if(p.fed)p.boosted=true
    if(p.growth===3)ripe++
   }
   p.wet=false
  }
  return ripe?' ・ 畑で収穫できます':''
 }
 // A static Pages site cannot enforce an account-level quota. Each browser
 // remembers its sent and received batches independently of individual saves.
 const ledger='camp-seed-exchange-1'
 function read(){
  try{return JSON.parse(localStorage.getItem(ledger))||{}}catch{return {}}
 }
 function write(data){
  try{localStorage.setItem(ledger,JSON.stringify(data));return true}catch{return false}
 }
 function issued(offer){
  const data=read();data[offer.token]='sent'
  return write(data)
 }
 function deliver(state){
  const data=read()
  if(!data.pending||!state)return
  state.seeds??={}
  for(const id of ids)state.seeds[id]=(state.seeds[id]||0)+(data.pending[id]||0)
  delete data.pending;write(data)
 }
 function offerButton(parent,offer){
  if(!offer||!ids.includes(offer.id))return
  const btn=document.createElement('button'),{id,token}=offer
  parent.append(btn);btn.id='acceptSeeds'
  function refresh(){
   const flag=read()[token]
   const own=flag==='sent'||saved?.seedOffer?.token===token
   btn.disabled=own||!!flag
   const label=own?'自分の贈り物':flag?'受取済み':names[id]+'をもらう'
   btn.innerHTML=Pictos.art(Pictos.foods[id],26)+label
  }
  refresh()
  btn.onclick=e=>{
   e.stopPropagation()
   const data=read()
   if(data[token]||saved?.seedOffer?.token===token)return refresh()
   data[token]='received'
   const current=s||saved
   if(!current||current.end){
    data.pending??={};data.pending[id]=(data.pending[id]||0)+1
   }
   if(!write(data))return notice('保存領域を確認してください')
   if(current&&!current.end){
    current.seeds??={};current.seeds[id]=(current.seeds[id]||0)+1
    try{localStorage.setItem(key,JSON.stringify(current))}
    catch{current.seeds[id]--;delete data[token];write(data);return notice('受け取った種を保存できませんでした')}
    CloudSave.changed(current)
   }
   refresh();notice(names[id]+'を受け取りました')
  }
 }
 return {ids,coffee,cropName,heirloom,act,reason,grow,issued,offerButton,deliver,beds,names,hoe,tillWood,fedHarvest}
})()
