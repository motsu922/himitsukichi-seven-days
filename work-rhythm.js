'use strict'
// Repeating the same job saves setup time but tires the camper. The time
// window runs from the previous finish to the next departure, before travel.
const WorkRhythm=(()=>{
 const jobs=new Set(['wood','stone','mixed','bamboo','forage','worms','get','drift','sand','mine','pan','process','build','pipe','gear','pack'])
 const clock=()=>typeof CampClock!=='undefined'?CampClock:require('./camp-clock.js')
 function key(op,i){
  if(!jobs.has(op))return ''
  if(op==='get')return 'get:'+(i??0)
  // All three plank batches use one saw setup. Rope, cloth and barrel
  // staves each use a different one.
  if(op==='process')return i>=3?'lumber':'process:'+i
  return op
 }
 function quote(s,op,i,minutes=0){
  const name=key(op,i),last=s.workRhythm
  let run=name?1:0
  if(name&&Array.isArray(last)&&last[0]===name&&[1,2,3].includes(last[1])&&Number.isSafeInteger(last[2])){
   const gap=clock().minutes(s)-last[2]
   if(gap>=0&&gap<30)run=Math.min(3,last[1]+1)
  }
  const hp=Math.max(0,run-1)
  const saved=hp&&minutes>1?Math.min(minutes-1,Math.max(1,Math.round(minutes*hp/10))):0
  return {run,saved,hp,risk:run===3?7:run===2?3:0}
 }
 // Call only for a completed job. Pass the run quoted before departure
 // when recording after advancing the clock. Idle period crossings during
 // work and instantaneous UI changes must leave the previous job intact.
 function record(s,op,i,finishedAt,run=quote(s,op,i).run){
  if(op==='idle'||op==='layout'||op==='road')return
  if(run)s.workRhythm=[key(op,i),run,finishedAt]
  else delete s.workRhythm
 }
 return {quote,record}
})()
if(typeof module!=='undefined')module.exports=WorkRhythm
