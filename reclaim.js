'use strict'
// 廃材 (user's ask, Dec 31): iron plates turn up now and then among the scrap at
// the places a camper gathers. They are kept in stock like planks, and are
// neither rubbish nor 発見品. Another kind of scrap needs only a new entry here
// and an amount of the same name in the camp.
const Reclaim=(()=>{
 // Chance for an outing, once in each part of the day, so many short trips are
 // no better than a few good ones (provisional). Driftwood carries the most. Other
 // places, such as an old road, hand theirs over with Game.addIron.
 const goods={iron:{name:'鉄板',per:{drift:.12,stone:.07,mixed:.07,wood:.06,bamboo:.05,get:.04,fetch:.03}}}
 // Chances add up until one is found, so bad luck never holds a camp back:
 // the first plate is sure once they reach `first`, later ones at `next`.
 const sure={first:1.1,next:1.7},slower=.8
 const chance=(s,op,kind='iron')=>(goods[kind].per[op]||0)*(s.reclaimed?.[kind]?.got?slower:1)
 function roll(s,kind){
  let n=(s.eventSeed||0)^Math.imul(s.site?.x||0,73856093)^Math.imul(s.site?.z||0,19349663)
  n^=Math.imul(s.turn+1,0x9e3779b9)^Math.imul(s.clockMinutes||0,0x85ebca6b)
  for(const c of kind)n=Math.imul(n^c.charCodeAt(0),0x01000193)
  n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b)
  return ((n^(n>>>16))>>>0)/4294967296
 }
 // Worked out from the camp alone: reopening a plan or a save changes nothing.
 function find(s,op){
  for(const kind of Object.keys(goods)){
   const c=chance(s,op,kind)
   if(!c)continue
   const book=(s.reclaimed??={})[kind]??={got:0,luck:0}
   if(book.at===s.turn)continue
   book.at=s.turn;book.luck+=c
   if(roll(s,kind)<c||book.luck>=(book.got?sure.next:sure.first))return kind
  }
  return ''
 }
 function add(s,kind='iron',n=1){
  if(!goods[kind]||!(n>0))return ''
  const book=(s.reclaimed??={})[kind]??={got:0,luck:0}
  s[kind]=(s[kind]||0)+n
  book.got+=n;book.luck=0
  return goods[kind].name+'＋'+n
 }
 return {goods,find,add,chance}
})()
if(typeof module!=='undefined')module.exports=Reclaim
