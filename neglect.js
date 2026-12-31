'use strict'
// Furniture used every day that nobody looks after (user's ask, Dec 31): tables,
// chairs, beds, kitchens and washstands that are due for care slowly cost both
// 満足度 and 清潔 until they are cared for, up to a limit a day however much
// furniture there is. It is charged over camp time beside the flies on the
// washing-up (careCost in game.js), and far more slowly. Provisional numbers.
const Neglect=(()=>{
 const game=()=>typeof Game!=='undefined'?Game:require('./game.js')
 const care=()=>typeof WoodCare!=='undefined'?WoodCare:require('./wood-care.js')
 // Alone it stops short of any harm: 満足度 hurts from 35 and 清潔 from 30.
 const daily=['desk','chair','bed','kitchen','wash'],most=6,floor={mood:45,clean:40}
 const dailyUse=p=>daily.includes(game().furnitureRole(p))&&care().eligible(p)
 // The pieces due for care, and what they cost in a day: 1 for a tired one, 2
 // for a moldy one.
 function dust(s){
  const c=care(),list=(s?.layout||[]).filter(p=>c.needsCare(p)&&dailyUse(p))
  return {list,loss:Math.min(most,list.reduce((n,p)=>n+(c.mold(p)?2:1),0))}
 }
 // The points for n minutes, from the given gauges. The rest is carried over,
 // so a reload or a different way of cutting up the time changes nothing.
 function wear(s,n,clean,mood){
  const {loss}=dust(s)
  if(!loss)return {left:0,clean:0,mood:0}
  const total=(s.dustMinutes||0)+n*loss,points=Math.floor(total/1440)
  return {left:total%1440,clean:Math.min(points,Math.max(0,clean-floor.clean)),mood:Math.min(points,Math.max(0,mood-floor.mood))}
 }
 return {dust,dailyUse,wear,most,floor}
})()
if(typeof module!=='undefined')module.exports=Neglect
