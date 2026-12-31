'use strict'
// Skewers cook on an existing fire, without advancing a time slot.
const Barbecue=(()=>{
 const game=()=>typeof Game!=='undefined'?Game:require('./game.js')
 const skills=()=>typeof Skills!=='undefined'?Skills:require('./skills.js')
 const ids=Object.freeze([4,5,3,15,2,17,9,20,22,23,25,26,27,29,30,32])
 const filling={4:35,5:39,3:18,15:34,2:30,17:37,9:32,20:18,22:21,23:24,25:36,26:37,27:23,29:20,30:25,32:21}
 const labels={perfect:'絶妙な焼き加減！',done:'こんがり',burnt:'焦げすぎ'}
 const validGrade=grade=>typeof grade==='string'&&Object.hasOwn(labels,grade)
 const clamp=n=>Math.max(0,Math.min(100,n))
 const valid=items=>Array.isArray(items)&&items.length>=1&&items.length<=3&&[...items].every(id=>ids.includes(id))
 function portions(items){
  const counts=new Map()
  for(const id of items)counts.set(id,(counts.get(id)||0)+1)
  return counts
 }
 function name(value){
  const items=typeof value==='string'&&value.startsWith('bbq:')?value.slice(4).split(',').map(Number):value
  if(!valid(items))return 'バーベキュー'
  const foods=game().foods
  return '串焼き「'+Array.from(portions(items),([id,count])=>foods[id]+(count>1?'×'+count:'')).join('・')+'」'
 }
 function ready(s){
  if(s.end)return '冒険終了'
  const word=game().hazard(s).fireWord
  if(word)return word
  if(s.bare&&!s.pit)return '火床が必要'
  if(!s.heat&&!s.embers)return '焚き火か熾火が必要'
  return ''
 }
 function check(s,items){
  const err=ready(s)
  if(err)return err
  if(!valid(items))return '串に食材を1〜3個選ぼう'
  for(const [id,count] of portions(items))if((s.food[id]||0)<count)return game().foods[id]+'が足りない'
  return ''
 }
 function preview(s,items,grade='done'){
  const err=check(s,items)||(validGrade(grade)?'':'焼き加減を確認')
  if(err)return {name:'',key:'',err,gain:0,stress:0,repeats:0}
  // Reordering a skewer or changing its doneness doesn't reset meal fatigue.
  const key='bbq:'+items.slice().sort((a,b)=>a-b).join(',')
  const repeats=s.meals.slice(-3).filter(id=>id===key).length
  const base=items.reduce((sum,id)=>sum+filling[id],0)*(1-.12*(items.length-1))
  const gain=Math.min(38,Math.round(game().portionGain(Math.round(base))*(grade==='perfect'?1.07:grade==='burnt'?0.38:1)))
  const relief=(grade==='perfect'?18:10)+3*(new Set(items).size-1)+(items.includes(15)?4:0)
  const stress=grade==='burnt'?8+13*repeats:game().mealStress(s,repeats,relief+(s.bag?.includes(13)?3:0))
  return {name:name(key),key,err,gain,stress,repeats,relief}
 }
 function serve(s,items,grade,later=false){
  if(!validGrade(grade)||!later&&s.ate)return false
  const meal=preview(s,items,grade)
  if(meal.err)return false
  const injury=typeof CampHealth!=='undefined'?CampHealth:require('./health.js')
  const hit=injury.roll(s,'bbq',0)
  const full=s.full,stress=s.stress
  for(const [id,count] of portions(items)){
   s.food[id]-=count
   s.fresh?.[id]?.splice(0,count)
  }
  const calendar=typeof CampClock!=='undefined'?CampClock:require('./camp-clock.js')
  const duration=game().workMinutes(s,'bbq',meal.key)
  const kitchen=typeof Kitchen!=='undefined'?Kitchen:require('./kitchen.js')
  kitchen.practice(s,meal.key)
  if(later){
   s.prepared=game().prepared(s)
   s.prepared.push({id:items.includes(4)?2:4,key:meal.key,gain:meal.gain,relief:meal.relief,seasoned:!!s.bag?.includes(13),burnt:grade==='burnt',cookedAt:calendar.minutes(s)+duration})
  }else{
   s.full=clamp(full+meal.gain)
   s.stress=game().settle(stress,meal.stress)
   game().leaveDish(s,-1,calendar.minutes(s)+duration)
   s.meals.push(meal.key)
   s.ate=true
  }
  game().hygieneAfter(s,'bbq',0)
  s.lastFind=s.lastSnack=null
  const effect=later?'　盛り付け':'　満腹＋'+(s.full-full)+' / '+(meal.repeats?'食べ飽き！ ':'')+'満足度'+game().sign(stress-s.stress)
  s.log.unshift(meal.name+'・'+labels[grade]+effect+(grade==='burnt'?'':skills().cook(s)))
  const note=injury.resolve(s,'bbq',0,hit)
  if(note)s.log[0]+=' ・ '+note
  calendar.advance(s,duration)
  s.log.length=Math.min(s.log.length,60)
  return true
 }
 return {ids,ready,check,name,preview,serve,plate:(s,items,grade)=>serve(s,items,grade,true)}
})()
if(typeof module!=='undefined')module.exports=Barbecue
