// Each template faces +Z. The plan receives ordinary individual pieces, so
// editing, collision checks and timber refunds use the same rules as hand placement.
const RoomKits=(()=>{
 const catalog=[
  {id:'tea',name:'ひとりの食卓',description:'テーブルとベンチを一つずつ。',icon:'bench'},
  {id:'dining',name:'向かい合う食卓',description:'食卓を挟んで向かい合う二つのベンチ。',icon:'table'},
  {id:'tarpDining',name:'タープの食卓',description:'4 m 四方の大型タープにテーブル1台と背付き椅子4脚。',icon:'tarp'},
  {id:'work',name:'作業と収納',description:'テーブルの左右に木箱を置いた作業スペース。',icon:'chest'},
  {id:'rest',name:'屋根付き休憩所',description:'タープの下にベンチとランタン柱。',icon:'roof'},
  {id:'den',name:'三方囲いの小屋',description:'背と左右を丸太で囲んだ小さな休憩所。',icon:'wall'},
  {id:'lodge',name:'森のロッジ',description:'4 m 四方の部屋。右手の出入口から食卓と収納へ。',icon:'shelter'}
 ]
 // Leave space in front of each seat for the camper to approach it on foot.
 const canopy=[['deck',0,0],['roof',0,0]]
 const plans={
  tea:[['table',0,.75],['bench',0,-.75]],
  dining:[['table',0,0],['bench',0,-1.5],['bench',0,1.5,2]],
  tarpDining:[['tarp',0,0],['table',0,0],
   ['campChair',-.5,-1.5],['campChair',.5,-1.5],['campChair',-.5,1.5,2],['campChair',.5,1.5,2]],
  work:[['table',0,0],['chest',-1.5,0],['chest',1.5,0]],
  rest:[...canopy,['bench',0,-.5],['light',.75,.25,1]],
  den:[...canopy,['wall',0,-1],['wall',-1,0,3],['wall',1,0,1],['bench',0,-.5]],
  lodge:[
   ...['deck','roof'].flatMap(type=>[[-1,-1],[1,-1],[-1,1],[1,1]].map(([x,z])=>[type,x,z])),
   ['wall',-1,-2],['wall',1,-2],['wall',-2,-1,3],['wall',-2,1,3],
   ['wall',2,-1,1],['wall',2,1,1],['wall',-1,2,2],
   ['table',-1,-1],['bench',-1,.75,2],['chest',1,-1.25],['light',-1.5,1.5]
  ]
 }
 function build(id,x=0,z=0,r=0){
  if(!Object.hasOwn(plans,id)||!Number.isFinite(x)||!Number.isFinite(z)||!Number.isInteger(r))return []
  const layout=typeof Layout!=='undefined'?Layout:require('./layout.js')
  const turn=((r%4)+4)%4
  return plans[id].map(([type,u,v,face=0])=>{
   const [dx,dz]=layout.rotate(u,v,turn)
   return {type,x:x+dx,z:z+dz,r:(face+turn)%4}
  })
 }
 // Draw on the same two-metre grid as the deck tool. One two-metre bay
 // stays open as a door. Rotating the tool changes which wall has the gap.
 function rectangle(start,end,r=0,cottage=false){
  const snap=n=>Math.min(6,Math.max(-6,Math.round(n/2)*2))
  const line=(a,b)=>{
   let lo=Math.min(snap(a),snap(b)),hi=Math.max(snap(a),snap(b))
   // A tap draws a two-cell minimum, extending inward at a plot edge.
   if(cottage&&lo===hi){
    if(hi===6||b<a&&lo>-6)lo-=2
    else hi+=2
   }
   return Array.from({length:1+(hi-lo)/2},(_,i)=>lo+2*i)
  }
  const cols=line(start[0],end[0]),rows=line(start[1],end[1])
  if(cottage){
   // Store the width of the entrance wall and the depth in local axes.
   const x=(cols[0]+cols.at(-1))/2,z=(rows[0]+rows.at(-1))/2
   return [{type:'cottage',x,z,r,cw:2*(r%2?rows:cols).length,cd:2*(r%2?cols:rows).length}]
  }
  const pieces=[]
  for(const x of cols)for(const z of rows)for(const type of ['deck','roof'])pieces.push({type,x,z,r:0})
  const limit=v=>Math.max(-6.875,Math.min(6.875,v))
  for(const side of [0,1,2,3]){
   const along=side%2?rows:cols
   const edge=[rows.at(-1)+1,cols[0]-1,rows[0]-1,cols.at(-1)+1][side]
   along.forEach((v,i)=>{
    if(r===side&&i===Math.floor(along.length/2))return
    const [x,z]=side%2?[limit(edge),v]:[v,limit(edge)]
    pieces.push({type:'wall',x,z,r:(side+2)%4})
   })
  }
  return pieces
 }
 // Compact oblique previews drawn from the actual floor plan.
 function sketch(items){
  const layout=typeof Layout!=='undefined'?Layout:require('./layout.js')
  const shapes=[],colors={deck:['#ead3a0','#c39967','#a27953'],table:['#f3bf78','#b77347','#885434'],bench:['#70ab87','#417c62','#26574c'],chest:['#d19150','#ad683c','#834228'],wall:['#c7915c','#956040','#714a39'],light:['#ffdf75','#f2b948','#bb7c3d'],roof:['#afb98a','#8a9863','#6d7749']}
  const ext=[Infinity,Infinity,-Infinity,-Infinity]
  function point(x,y,z){
   const a=.91*x-.55*z,b=.36*x+.56*z-y
   ext[0]=Math.min(ext[0],a);ext[1]=Math.min(ext[1],b);ext[2]=Math.max(ext[2],a);ext[3]=Math.max(ext[3],b)
   return a.toFixed(3)+','+b.toFixed(3)
  }
  function box(x,y,z,w,h,d,type){
   const corners=t=>[point(x-w/2,t,z-d/2),point(x+w/2,t,z-d/2),point(x+w/2,t,z+d/2),point(x-w/2,t,z+d/2)]
   const base=corners(y),top=corners(y+h)
   const face=(coords,i)=>'<polygon points="'+coords.join(' ')+'" fill="'+colors[type][i]+'"/>'
   shapes.push(face([base[3],base[2],top[2],top[3]],1),face([base[2],base[1],top[1],top[2]],2),face(top,0))
  }
  const lift=items.some(p=>p.type==='deck')?.12:0
  // Raise the canopy slightly in the set preview to keep all four seats visible.
  const tarp=items.find(p=>p.type==='tarp'),height=items.length===1?2.25:2.8
  if(tarp)for(const x of [-1.92,1.92])for(const z of [-1.92,1.92])
   box(tarp.x+x,0,tarp.z+z,.094,height,.094,'wall')
  for(const p of items.slice().sort((a,b)=>a.type==='deck'?-1:b.type==='deck'?1:(a.x-b.x)*.55+(a.z-b.z)*.91)){
   const {type,x,z}=p,[w,d]=layout.dimensions(p)
   if(type==='roof'||type==='tarp')continue
   if(type==='wall'){
    const high=x<0&&p.r%2||z<0&&!(p.r%2)
    box(x,lift,z,w,high?1.28:.26,d,type)
   }else if(type==='bench'||type==='table'||type==='campChair'){
    const h=type==='table'?.68:.39
    for(const i of [-1,1])for(const j of [-1,1])box(x+i*(w/2-.11),lift,z+j*(d/2-.1),.12,h,.12,'wall')
    box(x,h+lift,z,w,.15,d,type==='table'?'table':'bench')
    if(type==='bench')box(x,h+lift+.16,z+(p.r===2?1:-1)*.2,w,.32,.09,type)
    if(type==='campChair'){
     const [dx,dz]=layout.rotate(0,-.27,p.r)
     box(x+dx,h+lift+.15,z+dz,dx?.09:w,.46,dz?.09:d,'bench')
    }
   }else if(type==='light'){
    box(x,lift,z,.1,1.2,.1,'wall');box(x,lift+1.18,z,.35,.43,.35,type)
   }else box(x,0,z,w,type==='deck'?.12:.71,d,type)
  }
  if(tarp){
   const edge=(x,z)=>{
    const [dx,dz]=layout.rotate(x,z,tarp.r)
    return point(tarp.x+dx,height+.61*(1-Math.abs(x)/2),tarp.z+dz)
   }
   for(const [a,b,fill] of [[-2,-.25,'#db9141'],[-.25,.25,'#f0ac53'],[.25,2,'#d78a3a']]){
    const corners=[edge(a,-2),edge(b,-2),edge(b,2),edge(a,2)]
    shapes.push('<polygon points="'+corners.join(' ')+'" fill="'+fill+'" stroke="#4c6151" stroke-width=".055"/>')
   }
   shapes.push('<polyline points="'+[-2,0,2].map(x=>edge(x,2)).join(' ')+'" fill="none" stroke="#4c6151" stroke-width=".13"/>')
  }
  const [x,y,u,v]=ext
  return '<svg class="model" aria-hidden="true" viewBox="'+[x-.17,y-.17,u-x+.34,v-y+.34].join(' ')+'" stroke="#52392480" stroke-width=".022" stroke-linejoin="round">'+shapes.join('')+'</svg>'
 }
 return {catalog,build,rectangle,sketch}
})()
if(typeof module!=='undefined')module.exports=RoomKits
