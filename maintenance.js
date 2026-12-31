'use strict'
// Keep the recipe and the actual stones with a broken piece. Only dismantling
// that remnant releases the stones for a different project.
const Maintenance=(()=>{
 const deps=()=>({
  game:typeof Game!=='undefined'?Game:require('./game.js'),
  layout:typeof Layout!=='undefined'?Layout:require('./layout.js'),
  wood:typeof WoodCare!=='undefined'?WoodCare:require('./wood-care.js'),
  clock:typeof CampClock!=='undefined'?CampClock:require('./camp-clock.js')
 })
 function quote(s,mode,index){
  const {game,layout,wood}=deps()
  const broken=mode==='rebuild'||mode==='scrap'
  const piece=(broken?s.brokenFurniture:s.layout)?.[index]
  if(!piece||!Number.isInteger(index)||!wood.eligible(piece)||!broken&&mode!=='care')return {error:'対象の家具がありません'}
  let error=s.end?'野営は終了しました':game.healthReason(s,'layout',0)
  const cost={},missing=[]
  const minutes=mode==='care'?15:mode==='rebuild'?layout.assemblyMinutes(piece):0
  if(mode==='care'){
   if(!wood.needsCare(piece))error='まだ手入れは不要です'
   cost.water=1
   cost.lumber=Math.min(1,layout.woodFor(piece,s))
  }else if(mode==='rebuild'){
   cost.lumber=layout.woodFor(piece,s)
   // The iron of a broken piece is still good.
   for(const k of layout.components)if(k!=='iron'&&layout.spa[piece.type]?.[k])cost[k]=layout.spa[piece.type][k]
   const conflict=layout.check(layout.initial(s),piece,s.site)
   if(conflict)error='元の位置に置けません。配置を見直そう'
  }
  for(const k of Object.keys(cost))if((s[k]||0)<cost[k])missing.push(k)
  if(!error&&missing.length)error='材料不足'
  return {piece,minutes,cost,missing,error,mode,index}
 }
 // The piece to care for: i=n the nth of the layout, i=0 the one that needs it
 // most, with the furniture used every day first.
 function pick(s,i=0){
  const {wood}=deps(),n=neglect(),list=(s.layout||[]).map((piece,index)=>({piece,index})).filter(x=>wood.needsCare(x.piece))
  if(i>0)return list.find(x=>x.index===i-1)||null
  const rank=x=>(wood.mold(x.piece)?200:0)+(n.dailyUse(x.piece)?100:0)+x.piece.wear
  return list.sort((a,b)=>rank(b)-rank(a))[0]||null
 }
 const neglect=()=>typeof Neglect!=='undefined'?Neglect:require('./neglect.js')
 // What おまかせ and 自律 see to: daily furniture that looks tired, or anything moldy.
 const due=s=>{const x=pick(s);return x&&(deps().wood.mold(x.piece)||neglect().dailyUse(x.piece))?x:null}
 // Logs to keep before sawing one into a board for the care.
 const spareWood=s=>{const w=deps().game.winterPlan?.(s);return w&&(w.winter||w.until<=deps().game.seasonDays)?w.need:6}
 const wantsBoard=s=>{const x=due(s);return !!x&&quote(s,'care',x.index).missing.includes('lumber')}
 // Pay for the care and do it in place. Time, hygiene and injuries follow from
 // the action that calls this.
 function tend(s,index){
  const {layout}=deps(),{cost}=quote(s,'care',index),piece=s.layout[index]
  piece.wear=10;delete piece.mended
  for(const k of Object.keys(cost))s[k]-=cost[k]
  return (piece.type==='custom'?'オリジナル家具':layout.label(piece))+'を手入れした'
 }
 function run(s,mode,index){
  const {cost,error,minutes}=quote(s,mode,index)
  if(error)return {error}
  const {game,layout,clock}=deps()
  const next=structuredClone(s)
  let piece
  if(mode==='care'){
   piece=next.layout[index]
   piece.wear=10
   delete piece.mended
  }else{
   piece=next.brokenFurniture.splice(index,1)[0]
   if(mode==='scrap'){
    for(const block of piece.blocks||[])if(block[3]===1)next.stones.push(block[4])
    next.stone=next.stones.length
    const plates=layout.ironIn(piece)
    if(plates)next.iron=(next.iron||0)+plates
   }else{
    // Preserve legacy invoices when adding a new full-price replacement.
    const pieces=layout.initial(next)
    piece.woodPaid=cost.lumber
    delete piece.wear
    delete piece.mended
    next.layout=pieces
    next.woodVersion=2
   }
  }
  for(const k of Object.keys(cost))next[k]-=cost[k]
  const title=piece.type==='custom'?'オリジナル家具':layout.label(piece)
  const action={care:'を手入れした',rebuild:'を作り直した',scrap:'の残材を片付けた'}[mode]
  next.lastFind=null
  next.lastSnack=null
  next.log.unshift(title+action)
  next.log.length=Math.min(60,next.log.length)
  if(minutes){
   game.siteWork(next,'layout')
   if(mode==='care')(typeof CampScore!=='undefined'?CampScore:require('./camp-score.js')).record(next,next.turn,'care')
   clock.advance(next,minutes)
   if(mode==='rebuild')next.layout.push(piece)
  }
  return {next,piece,mode,minutes}
 }
 return {quote,run,pick,tend,due,spareWood,wantsBoard}
})()
if(typeof module!=='undefined')module.exports=Maintenance
