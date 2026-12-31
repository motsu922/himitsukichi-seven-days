'use strict'
// くつろぎ (user's ask, Dec 31): the quiet hours are long enough to feel like
// a rest, and 満足度 rises with the time spent. Leaving early keeps the part
// already rested. Every number here is provisional.
const Relax=(()=>{
 const busy=new Set(['vacuum','washer','iceShaver','RFcart','coffeeMaker','RFstove'])
 // Seconds on screen at normal speed. In game minutes stay in game.js.
 let quick=false
 const spa=[26,12,24,0,72,45]
 const calm=k=>typeof Appliances!=='undefined'&&Appliances.ease(k)>=10&&!busy.has(k)
 function is(op,i){
  return op==='rest'||op==='moment'&&i<12||op==='spa'||op==='device'&&calm(String(i).split(':')[0])
 }
 function seconds(op,i){
  const n=op==='rest'?24:op==='moment'?30:op==='device'?30:spa[i]||0
  return quick?Math.max(12,Math.round(n*.5)):n
 }
 // Stretch an old short pose: sit down and get up at the same pace, and
 // repeat the middle back and forth, so nothing slows down or freezes.
 function stretch(activity,from,to,a=.17){
  if(to<=from)return activity
  const mid=(1-2*a)*from,turns=Math.max(1,2*Math.round(((to-2*a*from)/mid-1)/2)+1),span=(to-2*a*from)/turns
  const old=activity.pose
  return {...activity,pose(u,t,...more){
   const k=u*to
   if(k<a*from)return old(k/from,t,...more)
   if(to-k<a*from)return old(1-(to-k)/from,t,...more)
   const m=(k-a*from)/span,n=Math.floor(m),f=m-n
   return old(a+(1-2*a)*(n%2?1-f:f),t,...more)
  }}
 }
 return {is,seconds,stretch,set quick(on){quick=!!on}}
})()
if(typeof module!=='undefined')module.exports=Relax
