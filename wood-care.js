'use strict'
// Wear lives on the placed piece. Derived plans and visits never age the host.
const WoodCare=(()=>{
 const game=()=>typeof Game!=='undefined'?Game:require('./game.js')
 const layout=()=>typeof Layout!=='undefined'?Layout:require('./layout.js')
 const roofs=['roof','tarp','cottage','shelter','hexaTarp','rectaTarp','wingTarp']
 function eligible(p){
  if(!p)return false
  if(p.type==='light'||p.type==='hammock')return true
  if(p.type==='custom'&&!p.blocks?.some(b=>!b[3]))return false
  return !!game().furnitureRole(p)
 }
 // How much of a piece is iron, 0 to 1. Iron wears at a quarter of the pace.
 function metal(p){
  if(p.type==='custom')return p.blocks.filter(b=>b[3]===2).length/p.blocks.length
  return layout().spa[p.type]?.iron?1:0
 }
 const mold=p=>p?.wear>=60&&p.wear<100&&eligible(p)
 // Upkeep: from wear 30 a piece looks tired and can be cared for again and again.
 const worn=p=>p?.wear>=30&&p.wear<60&&eligible(p)
 const needsCare=p=>eligible(p)&&p?.wear>=30&&p.wear<100
 function covered(s,p){
  if(s.site?.cave)return true
  const {dimensions}=layout()
  const [w,d]=dimensions(p)
  return !!s.layout?.some(q=>{
   if(!roofs.includes(q.type))return false
   const [a,b]=dimensions(q)
   return Math.abs(p.x-q.x)+w/2<=a/2+.001&&Math.abs(p.z-q.z)+d/2<=b/2+.001
  })
 }
 function advance(s){
  // Called after the turn advances to 06:00. Inspect the four periods that
  // just ended, not the new morning. Lapland's precipitation is snow.
  const yesterday=Math.max(0,s.turn-4)
  const rain=s.map!==2&&[0,1,2,3].some(i=>game().weather(s,yesterday+i).rain>0)
  const events=[]
  function age(plot,id){
   if(!plot?.layout?.some(eligible))return
   const moldy=[],broken=[]
   plot.layout=plot.layout.filter(p=>{
    if(!eligible(p))return true
    const was=Math.max(0,Number(p.wear)||0)
    p.wear=Math.min(100,was+(covered(plot,p)?3:rain?11:6)*(1-.75*metal(p)))
    if(p.wear===100){
     // Keep the whole object, including any stones. This is not a dismantle.
     plot.brokenFurniture??=[]
     plot.brokenFurniture.push(p)
     broken.push(p)
     return false
    }
    if(was<60&&mold(p))moldy.push(p)
    return true
   })
   const place=id?'サブスポット '+id:'メインスポット'
   function report(items,event){
    if(!items.length)return
    const p=items[0]
    // The journal renders HTML. Use a fixed role label for player-named pieces.
    const name=p.type==='custom'?game().roles[p.role]?.[0]||'自作家具':layout().label(p)
    events.push(place+'の'+name+(items.length>1?'など'+items.length+'点':'')+event)
   }
   report(moldy,'にカビが生えた')
   report(broken,'が壊れた')
  }
  const current=s.spotId||0
  age(s,current)
  s.spots?.forEach((plot,id)=>{if(id!==current&&plot!==s)age(plot,id)})
  return events.join(' ・ ')
 }
 return {metal,eligible,covered,mold,worn,needsCare,advance}
})()
if(typeof module!=='undefined')module.exports=WoodCare
