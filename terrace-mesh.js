// The level sand itself is part of the streamed ground. Batch the dry-stone
// edging, tread foundations and woodwork into a single independent mesh.
function TerraceMesh(w){
 const {quad,tri,box,rod,stoneMesh}=w,key='campTerrace'
 let signature=''
 function sync(s){
  const site=s?.site,pad=site?.terrace,old=w.geo[key]
  if(!pad){
   if(old){old.removeFromParent();old.geometry.dispose();delete w.geo[key]}
   signature=''
   return
  }
  const next=JSON.stringify([site.seed,site.x,site.z,site.rise,pad])
  if(old&&next===signature)return
  signature=next
  const {w:width,d:depth,x:cx=0,z:cz=0}=pad
  let seed=(site.seed||0)^Math.imul(site.x,74311)^Math.imul(site.z,9187)
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  // Use the game's intact quarter-metre stone profiles without cutting or
  // stretching them. A turn of 90 degrees lets a long stone face the slope.
  const stone=profile=>profile+6*Math.floor(rand()*64)
  function course(x,z,y,length,turn,edge=false){
   for(let left=Math.round(length*4);left>0;){
    const count=Math.min(left,rand()<.26?3:rand()<.18?1:2)
    const profile=count===3?3:count===2?(rand()<.58?1:6):2
    const center=length-left*.25+count*.125,offset=edge?(rand()-.5)*.044:profile===1?0:.12
    const top=edge?y+.026+.047*rand():y
    stoneMesh(stone(profile),x+(turn?offset:center),top-.125,z+(turn?center:offset),turn)
    left-=count
   }
  }
  function plank(x,y,z,d){
   const c=['#a86e40','#b97e48','#a56940','#bd8953'][Math.floor(rand()*4)]
   const a=1-rand()*.012,h=d/2-.004
   // Recessed joints between the two boards, a sanded nose and four
   // visible pegs per tread. The top face is exactly at the walking height.
   const profile=[[-h,-.072],[-h,-.011],[.011-h,0],[h-.011,0],[h,-.011],[h,-.072]]
   const at=(u,i)=>[x+u*a,y+profile[i][1],z+profile[i][0]]
   for(let i=0;i<profile.length;i++){
    const j=(i+1)%profile.length
    quad(at(-1,i),at(-1,j),at(1,j),at(1,i),c,[.77,1.18,1,1.11,.78,.59][i])
    for(const k of [-1,1])tri(at(k,i),at(k,j),[x+k*a,y-.038,z],'#8a5936')
   }
   for(const k of [-1,1]){
    const p=x+k*(.83+rand()*.045)
    rod([p,y-.006,z],[p,y+.003,z],.017,'#513323',.016,7)
   }
  }
  function stairs({x,z,direction,run,steps,height}){
   const pitch=run/steps
   for(let i=0;i<steps;i++){
    const mid=z+direction*(i+.5)*pitch,y=height*(i+.5)/steps-.04
    box(x,y-.187,mid,1.87,.225,pitch-.008,'#655746')
    course(x-1,mid,y-.073,2,0)
    for(const k of [-1,1]){
     stoneMesh(stone(6),x+k*1.066,y-.089-rand()*.027,mid,1)
     plank(x,y,mid+k*pitch/4,pitch/2)
    }
   }
  }
  // A buried edge closes the half-step transition to the sloped soil.
  for(const side of ['north','south']){
   const sign=side==='north'?-1:1,z=sign*depth,x=pad[side]==null?null:pad[side]-cx
   quad([-width,-.04,z],[width,-.04,z],[width,-.32,z],[-width,-.32,z],'#997044')
   const edge=sign*width
   quad([edge,-.04,-depth],[edge,-.04,depth],[edge,-.32,depth],[edge,-.32,-depth],'#997044')
   if(x==null)course(-width,z,-.04,width*2,0,true)
   else{
    course(-width,z,-.04,width+x-1,0,true)
    course(x+1,z,-.04,width-x-1,0,true)
    stairs({...Layout.stair(site,side),x,z})
   }
   course(edge,-depth,-.04,depth*2,1,true)
  }
  // Fine, irregular chips are most visible near the edges of the sand.
  for(let i=0;i<width*depth*25;i++){
   const x=(2*rand()-1)*width,z=(2*rand()-1)*depth
   const r=(.007+.016*rand())*(.4+.7*Math.max(Math.abs(x)/width,Math.abs(z)/depth))
   const c=rand()<.54?'#97754d':'#ecce94'
   tri([x-r,-.036,z-r*.42],[x,-.035,z+r*.84],[x+r*1.4,-.035,z],c)
  }
  w.flush(key).position.set(cx,Layout.padHeight(site),cz)
 }
 return {sync}
}
