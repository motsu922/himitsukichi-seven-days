// The visitor's rewards are separate from an invitation's one-time seed offer.
// Only the return trip issues them. A preview or interrupted visit earns nothing.
const Souvenirs=(()=>{
 const storage='camp-return-gifts-1'
 const vegetable=id=>Number.isInteger(id)&&id>=19&&id<=26
 const quantity=n=>Number.isSafeInteger(n)&&n>0?n:0
 function pending(){
  try{return JSON.parse(localStorage.getItem(storage))}catch{return null}
 }
 function deliver(player){
  const gifts=pending()
  if(!gifts)return false
  player.seeds??={}
  for(const id of Farm.ids.filter(vegetable)){
   const n=quantity(gifts.seeds?.[id])
   if(n)player.seeds[id]=(player.seeds[id]||0)+n
  }
  for(const kind of Salvage.types){
   const n=quantity(gifts.collection?.[kind])
   if(n)Salvage.receive(player,kind,n)
  }
  return true
 }
 function clear(){try{localStorage.removeItem(storage)}catch{}}
 function collect(host,player,random=Math.random){
  const crops=[...new Set(Farm.beds(host).map(p=>p.crop).filter(vegetable))]
  const pick=list=>list[Math.floor(random()*list.length)]
  const seed=crops.length?pick(crops):null
  const ready=player&&!player.end
  const recipient=ready?player:pending()||{}
  // Roll independently of foraging odds, including on trips to empty gardens.
  const find=random()<.1?pick(Salvage.available(recipient)):null
  if(!seed&&!find)return ''
  const rewards=[]
  if(seed){
   recipient.seeds??={}
   recipient.seeds[seed]=(recipient.seeds[seed]||0)+1
   rewards.push('お土産　'+Farm.names[seed]+' ＋1')
  }
  if(find){
   Salvage.receive(recipient,find)
   rewards.push('帰り道で'+Salvage.names[find]+'を発見！')
  }
  const message=rewards.join(' ・ ')
  if(!ready){
   localStorage.setItem(storage,JSON.stringify({seeds:recipient.seeds,collection:recipient.collection}))
   return message+'（キャンプ開始時に受取）'
  }
  player.log.unshift(message)
  player.log.length=Math.min(60,player.log.length)
  return message
 }
 return {collect,deliver,clear}
})()
