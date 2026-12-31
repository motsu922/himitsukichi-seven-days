'use strict'
// What happens when the washing-up and the furniture are left alone (user's
// ask, Dec 31). Every number here is provisional.
// - Flies: dirty dishes go off a little every time slot, faster in the warm and
//   with more of them. Past a point flies gather, and while they are about 満足度
//   and 清潔 fall every time slot, faster the longer they are left. Washing up
//   clears them at once. They never come in the cold.
// - Furniture used every day (tables, chairs, beds, kitchens, washstands) that is
//   due for care costs a few points of both per day, up to a limit however much
//   furniture there is. Care for it and it stops.
const Neglect=(()=>{
 const game=()=>typeof Game!=='undefined'?Game:require('./game.js')
 const care=()=>typeof WoodCare!=='undefined'?WoodCare:require('./wood-care.js')
 // Dishes washed once a day never draw flies in spring or summer; one plate
 // left alone draws them after about two days, a pile after about one and a half.
 const from=7,step=4,losses=[0,3,5,7,9]
 // Neglect alone stops short of the harm at 満足度 35 and below, but dirt from
 // flies can still make the camper ill (清潔 30 and below).
 const flyFloor={mood:36,clean:10},dustFloor={mood:45,clean:40}
 const daily=['desk','chair','bed','kitchen','wash'],dustMax=6
 const temp=s=>game().weather(s).temp
 const warmth=t=>Math.max(0,Math.min(1.8,(t-5)/12))
 function growth(s,t=temp(s)){
  const n=game().dirty(s)
  return n?warmth(t)*(1+.25*(Math.min(6,n)-1)):0
 }
 // 0 none, 1 to 4 worse and worse.
 function level(s){
  if(!s||!(s.flies>=from)||!game().dirty(s)||temp(s)<=5)return 0
  return Math.min(losses.length-1,1+Math.floor((s.flies-from)/step))
 }
 const dailyUse=p=>daily.includes(game().furnitureRole(p))&&care().eligible(p)
 // Pieces used every day that are due for care, and what they cost in a day.
 function dust(s){
  const c=care(),list=(s?.layout||[]).filter(p=>dailyUse(p)&&c.needsCare(p))
  return {list,loss:Math.min(dustMax,list.reduce((n,p)=>n+(c.mold(p)?2:1),0))}
 }
 // Spread a day's loss over its four time slots.
 const share=(loss,slot)=>Math.floor((slot+1)*loss/4)-Math.floor(slot*loss/4)
 const lower=(value,n,floor)=>value<=floor?value:Math.max(floor,value-n)
 // Called once as a time slot ends, before the clock moves on. held: the
 // player is away, so flies may gather but get no worse until they are back.
 function pass(s,held=false){
  const g=game(),was=level(s),notes=[]
  if(!g.dirty(s))delete s.flies
  else{
   const t=temp(s),now=Math.max(0,(s.flies||0)+(t<3?-2:growth(s,t)))
   s.flies=Math.round(100*(held?Math.min(now,Math.max(s.flies||0,from+step-.01)):now))/100
  }
  const flies=was&&losses[was],{loss}=dust(s),dusty=share(loss,s.turn%4)
  const before=[s.stress,g.hygiene(s)]
  if(flies){
   s.stress=100-lower(100-s.stress,flies,flyFloor.mood)
   s.hygiene=lower(g.hygiene(s),flies,flyFloor.clean)
   notes.push('小バエ')
  }
  if(dusty){
   s.stress=100-lower(100-s.stress,dusty,dustFloor.mood)
   s.hygiene=lower(g.hygiene(s),dusty,dustFloor.clean)
   notes.push('家具の汚れ')
  }
  const mood=s.stress-before[0],clean=before[1]-g.hygiene(s)
  let note=mood||clean?'・'+notes.join('と')+'で'+[mood?'満足度−'+mood:'',clean?'清潔−'+clean:''].filter(Boolean).join(' '):''
  if(!was&&level(s))note+='・洗い物に小バエが湧いた'
  return note
 }
 // Why the two gauges are falling, for the panels and guides.
 function reasons(s){
  const out=[],at=level(s),d=dust(s)
  if(at)out.push({key:'flies',icon:'fly',name:'小バエ',count:game().dirty(s),loss:losses[at],every:'slot'})
  if(d.loss)out.push({key:'dust',icon:'hammer',name:'手入れ待ちの家具',count:d.list.length,loss:d.loss,every:'day'})
  return out
 }
 return {pass,level,growth,dust,dailyUse,reasons,from,step,losses,dustMax,flyFloor,dustFloor}
})()
if(typeof module!=='undefined')module.exports=Neglect
