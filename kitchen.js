// Game minutes and playback both start from the same recipe. Eating remains
// a separate leg of the same reservation. No extra inventory transactions.
const Kitchen=(()=>{
 const node=typeof module!=='undefined'&&module.exports
 const [a,b,c,packed]=node?[require('./kitchen-a'),require('./kitchen-b'),require('./kitchen-c').KitchenC,require('./kitchen-c').KitchenPacked]:[KitchenA,KitchenB,KitchenC,KitchenPacked]
 const menu={...a,...b,...c}
 const recipe=(i,pack=false)=>(pack?packed:menu)[i]
 const minutes=(i,pack=false,slow=false)=>{
  const n=recipe(i,pack)?.[0]||0
  return slow&&n?n+15+5*Math.ceil(n/10):n
 }
 const heat=new Set('boil blanch simmer stir steam cover grill flip sear saute toast bake smoke'.split(' '))
 const bench=new Set('cut fillet grate mash press shape'.split(' '))
 const needsSpace=(i,pack=false)=>!!recipe(i,pack)?.slice(1).some(([op])=>bench.has(op))
 const weight={boil:1.35,simmer:1.9,steam:1.65,grill:1.55,saute:1.3,smoke:2,dry:1.9,bake:1.9,toast:1.35,cut:1.25,fillet:1.45,shape:1.2,season:.82,serve:1.16,pack:1.2}
 function plan(i,pack=false,slow=false){
  const [n,...tasks]=recipe(i,pack)
  const units=tasks.map(([op])=>weight[op]||1)
  const sum=units.reduce((s,v)=>s+v,0)
  const duration=(1.23*tasks.length+1.6+.168*n)*(slow?1.46:1)
  const state={},steps=[]
  let time=0
  for(const [k,[op,ids,label]] of tasks.entries()){
   const from=time
   time+=1+(duration-tasks.length)*units[k]/sum
   steps.push({k,op,ids,label,from,to:time,before:{...state}})
   for(const id of ids){
    const s=state[id]||{}
    state[id]={...s,[op]:true,hot:s.hot||heat.has(op)}
   }
  }
  steps.at(-1).to=duration
  function at(u){
   const t=Math.max(0,Math.min(1,u))*duration
   const step=steps.find(s=>s.to>t)||steps.at(-1)
   return {step,v:(t-step.from)/(step.to-step.from)}
  }
  return {duration,steps,at}
 }
 // A cook may go back to the board after steaming (e.g. potato cakes).
 // Split only on a change of station, never between strokes of the knife.
 function stations(s,i,pack,start,slow=false){
  const layout=Layout.initial(s),score=plan(i,pack,slow),stops=[]
  const tables=layout.filter(p=>['kitchen','desk'].includes(Game.furnitureRole(p)))
  const required=needsSpace(i,pack),hot=!!(pack?Game.rations:Game.recipes)[i][4]
  if(required&&!tables.length)return null
  let from=start,current
  for(const step of score.steps){
   const {op,label}=step
   const heated=heat.has(op)||op==='shape'&&/湯に落と/.test(label)||op==='pour'&&/鍋/.test(label)
   const fire=hot&&(heated||(!required||!bench.has(op))&&(current?.hearth??!required))
   if(!current||fire!==!!current.hearth){
    let spot
    if(fire)spot=Trail.hearth(s,from)
    else{
     const rank=p=>(Game.furnitureRole(p)==='kitchen'?0:100)+Math.hypot(p.x-from[0],p.z-from[1])
     for(const piece of tables.sort((a,b)=>rank(a)-rank(b))){
      const work=Trail.approach(s,from,Layout.absolute(layout,piece))
      if(!work)continue
      spot={...work,piece}
      break
     }
     if(!spot&&!required)spot={x:from[0],z:from[1],faceX:from[0]+.73,faceZ:from[1]+.41,path:[from]}
    }
    if(!spot)return null
    current={...spot,score,firstStep:step.k,lastStep:step.k}
    stops.push(current)
    from=[spot.x,spot.z]
   }
   current.lastStep=step.k
  }
  return stops
 }
 return {recipe,minutes,plan,heat,needsSpace,stations}
})()
if(typeof module!=='undefined')module.exports=Kitchen
