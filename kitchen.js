// Cooking and eating are separate reservations. A recipe's minutes affect
// the camp clock, its seconds set the pace of each visible operation.
const Kitchen=(()=>{
 const node=typeof module!=='undefined'&&module.exports
 const [a,b,c,packed]=node?[require('./kitchen-a'),require('./kitchen-b'),require('./kitchen-c').KitchenC,require('./kitchen-c').KitchenPacked]:[KitchenA,KitchenB,KitchenC,KitchenPacked]
 const menu={...a,...b,...c}
 const recipe=(i,pack=false)=>(pack?packed:menu)[i]
 // Cooking level unlocks dishes. Familiarity belongs to the individual
 // recipe and travels with the camper, including when cooking elsewhere.
 function skill(s,i,pack=false){
  const key=pack?'pack:'+i:'dish:'+i
  const value=s?.recipeSkill?.[key]
  const xp=Number.isInteger(value)?Math.max(0,Math.min(10,value)):0
  return {key,xp,saving:xp*4,pace:1-xp*.02}
 }
 function practice(s,i,pack=false){
  const {key,xp}=skill(s,i,pack)
  if(xp===10)return
  s.recipeSkill??={}
  s.recipeSkill[key]=xp+1
 }
 function timed(base,rank){
  return Math.max(1,Math.round(base*(100-rank.saving)/100))
 }
 function minutes(i,pack=false,slow=false,s){
  const r=recipe(i,pack)
  if(!r)return 0
  const n=r[0],setup=(r.length-1)*1.5
  const total=Math.ceil(n*1.3+setup)+(slow?15+5*Math.ceil(n/10):0)
  return timed(total,skill(s,i,pack))
 }
 const heat=new Set('boil blanch simmer stir steam cover grill flip sear saute toast bake smoke'.split(' '))
 const bench=new Set('cut fillet grate mash press shape'.split(' '))
 const needsSpace=(i,pack=false)=>!!recipe(i,pack)?.slice(1).some(([op])=>bench.has(op))
 const seconds={
  wash:4.2,peel:4.8,trim:4,cut:4.6,score:4,fillet:6,grate:5.2,crush:4.5,mash:5.2,press:4.5,
  mix:5,shape:5,wrap:4.4,skewer:4.5,open:3.4,drain:3.5,pour:4,strain:4.6,
  boil:6.4,blanch:5,simmer:8.5,stir:5.2,steam:7.3,cover:3.4,grill:7,flip:3.6,
  sear:5.8,saute:5.4,toast:6,bake:8,smoke:8,dry:7.5,cool:4.5,rest:4.5,
  season:3.4,sauce:4,garnish:3.6,serve:4.5,pack:4.8
 }
 function plan(i,pack=false,slow=false,s){
  const [n,...tasks]=recipe(i,pack)
  const rank=skill(s,i,pack),effort=Math.min(9,n/tasks.length)
  const state={},steps=[]
  let time=0
  for(const [k,[op,ids,label]] of tasks.entries()){
   const from=time
   // Let the fire work. Familiar hands save more time on prep than on heat.
   const heating=heat.has(op)&&op!=='flip'&&op!=='cover'
   const span=(seconds[op]||4)+effort*(heating?.38:.1)
   time+=span*(slow?1.46:1)*(heating?(1+rank.pace)/2:rank.pace)
   steps.push({k,op,ids,label,from,to:time,before:{...state}})
   for(const id of ids){
    const s=state[id]||{}
    state[id]={...s,[op]:true,hot:s.hot||heat.has(op)}
   }
  }
  const duration=time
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
  const layout=Layout.initial(s),score=plan(i,pack,slow,s),stops=[]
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
 return {recipe,minutes,plan,heat,needsSpace,stations,skill,practice,timed}
})()
if(typeof module!=='undefined')module.exports=Kitchen
