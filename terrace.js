// Half-extents around a chosen point. A larger pad keeps the original
// elevation and stair lanes even when only one edge is extended.
const Terrace=(()=>{
 const sides=['north','south']
 const valid=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi
 const layout=()=>typeof Layout!=='undefined'?Layout:require('./layout.js')
 const game=()=>typeof Game!=='undefined'?Game:require('./game.js')
 const price=(site,t)=>{
  const cost={sand:0,stone:0,lumber:0}
  if(!t)return cost
  const area=4*t.w*t.d
  // Levelling cuts the high half and fills the low half. Volume is a
  // triangular prism. Sand beds the surface, stones stabilize the banks.
  let fill=0
  const at=z=>Math.max(-7,Math.min(7,z))
  for(let j=-t.d;j<t.d;j++){
   fill+=t.w*Math.abs(at((t.z||0)+j+.5)-at(t.level||0))*site.rise/10
  }
  cost.sand=Math.ceil(area*.32+fill*.75)
  cost.stone=Math.ceil((t.w+t.d)*.94+fill*.58)
  for(const side of sides)if(t[side]!=null){
   const f=layout().stair({...site,terrace:t},side)
   cost.lumber+=2*f.steps
   cost.stone+=f.steps+2
  }
  return cost
 }
 function blocked(s,t){
  const L=layout()
  for(const side of sides){
   if(t[side]==null)continue
   const f=L.stair({...s.site,terrace:t},side),z=f.z+f.direction*f.run/2
   const hit=(x,y,w,d)=>Math.abs(x-f.x)<1+w/2&&Math.abs(y-z)<(f.run+d)/2
   if(s.site.loft&&hit(-3.375,-3.375,3.25,3.25))return true
   const plan=L.initial(s)
   if(plan.some(p=>{
    const q=L.absolute(plan,p)
    return hit(q.x,q.z,...L.dimensions(q))
   }))return true
   if(s.pieces?.some(p=>hit(p.x,p.z,.6,.6)))return true
  }
  return false
 }
 // Widening the plot itself: each stage adds a ring around the white frame.
 // Provisional costs per added square metre: wood .5, stone .3.
 const field=()=>typeof Field!=='undefined'?Field:require('./field.js')
 function others(s){
  const list=[]
  for(const p of s.spots||[])if(p?.site&&p!==s&&p.site!==s.site)list.push(p.site)
  const friends=typeof FriendField!=='undefined'?FriendField.sites?.()||[]:[]
  for(const p of friends)list.push(p)
  return list.filter(p=>p&&(p.x!==s.site.x||p.z!==s.site.z))
 }
 function widen(s){
  const fail=reason=>({reason,minutes:0,hp:0,stress:0,expand:0})
  const L=layout(),from=L.extent(s.site),to=L.stages.find(r=>r>from+.001)
  if(!to)return {...fail('これ以上は広げられません'),from}
  if(s.site.cave)return {...fail('洞窟の中は広げられません'),from,to}
  const area=Math.round((4*to*to-4*from*from)*100)/100
  const materials={wood:Math.ceil(area*.5),stone:Math.ceil(area*.3)}
  const minutes=5*Math.ceil((20+area*.9)/5)
  let obstacle=''
  if(Math.max(Math.abs(s.site.x),Math.abs(s.site.z))>500-to)obstacle='地図の端にかかります'
  for(let x=-to;x<=to+.001&&!obstacle;x+=.5)for(let z=-to;z<=to+.001&&!obstacle;z+=.5){
   if(Math.max(Math.abs(x),Math.abs(z))<=from)continue
   const X=s.site.x+x,Z=s.site.z+z
   if(field().shore(s.map,X,Z)<1.5)obstacle='水辺にかかるので広げられません'
   else if(typeof Resources!=='undefined'&&Resources.rock(s,x,z))obstacle='岩場にかかるので広げられません'
  }
  if(!obstacle&&others(s).some(p=>Math.max(Math.abs(p.x-s.site.x),Math.abs(p.z-s.site.z))<to+L.extent(p)+1))obstacle='ほかの基地に近すぎて広げられません'
  const missing=Object.keys(materials).filter(k=>(k==='stone'?s.stones?.length||0:s[k]||0)<materials[k])
  const reason=s.end?'冒険終了':game().healthReason(s,'grade',{expand:to})||(
   s.turn%4===3?'夜間休止':typeof Skills!=='undefined'&&Skills.raining(s)?Skills.stopWord(s):obstacle||(missing.length?'素材不足':''))
  return {t:s.site.terrace||null,expand:to,from,reason,materials,missing,minutes,hp:Math.ceil(minutes/18)+1,stress:Math.ceil(minutes/40)+1,steps:0,area}
 }
 function quote(s,op,input){
  const fail=reason=>({reason,minutes:0,hp:0,stress:0})
  if(op==='grade'&&input?.expand&&s?.site)return widen(s)
  if(!s?.site?.rise)return fail('ここは平地です')
  const old=s.site.terrace,build=op==='stairs'
  let t,steps=0
  if(build){
   if(!old)return fail('先に整地してください')
   const side=input?.side,x=input?.x
   if(!sides.includes(side)||!valid(x,(old.x||0)+1-old.w,(old.x||0)+old.w-1))return fail('位置を選んでください')
   if(old[side]!=null)return fail('設置済み')
   t={...old,[side]:x}
   steps=layout().stair({...s.site,terrace:t},side).steps
  }else{
   const limit=Math.floor(layout().extent(s.site))
   if(op!=='grade'||!valid(input?.w,old?.w||1,limit)||!valid(input?.d,old?.d||1,limit))return fail('範囲を選んでください')
   const {w,d,x=old?.x||0,z=old?.z||0}=input
   if(!valid(x,w-limit,limit-w)||!valid(z,d-limit,limit-d))return fail('位置を選んでください')
   if(old&&(Math.abs(x-(old.x||0))+old.w>w||Math.abs(z-(old.z||0))+old.d>d))return fail('整地済みの範囲を含めてください')
   const level=old?old.level||0:z
   t={w,d,north:old?.north??null,south:old?.south??null,...(x||z||level?{x,z,level}:{})}
   if(old&&t.w===old.w&&t.d===old.d)return fail('整地済み')
  }
  const cost=price(s.site,t),paid=price(s.site,old),materials={}
  for(const k of Object.keys(cost))if(cost[k]>paid[k])materials[k]=cost[k]-paid[k]
  const area=4*(t.w*t.d-(old?old.w*old.d:0))
  const minutes=build?15+steps*9:5*Math.ceil((14+area*.68+materials.sand*1.4+(materials.lumber||0)*2)/5)
  const missing=Object.keys(materials).filter(k=>(k==='stone'?s.stones?.length||0:s[k]||0)<materials[k])
  const reason=s.end?'冒険終了':game().healthReason(s,op,input)||(
   s.turn%4===3?'夜間休止':typeof Skills!=='undefined'&&Skills.raining(s)?Skills.stopWord(s):
   blocked(s,t)?'階段が岩や家具に重なります':missing.length?'素材不足':'')
  return {t,reason,materials,missing,minutes,hp:Math.ceil(minutes/18)+1,stress:Math.ceil(minutes/40)+1,steps,area}
 }
 function apply(s,op,input){
  const q=quote(s,op,input)
  if(q.reason)return false
  if(q.expand){
   s.wood-=q.materials.wood
   s.stones.splice(0,q.materials.stone);s.stone=s.stones.length
   s.site={...s.site,radius:q.expand}
   s.stress+=q.stress
   return '基地を広げました　'+Math.round(q.expand*20)/10+' m 四方'
  }
  const {stone=0,sand=0,lumber=0}=q.materials
  s.stones.splice(0,stone);s.stone=s.stones.length
  s.sand=(s.sand||0)-sand;s.lumber=(s.lumber||0)-lumber
  s.site={...s.site,terrace:q.t}
  // Flatten any old half-metre excavations within the work area only.
  for(const key of Object.keys(s.dug||{})){
   const [x,z]=key.split(',').map(n=>+n/2+.25)
   if(layout().onTerrace(s.site,x,z))delete s.dug[key]
  }
  s.stress+=q.stress
  return op==='grade'?'整地完了　'+q.t.w*2+' × '+q.t.d*2+' m':'階段を設置　'+q.steps+' 段'
 }
 function workSpot(s,op,input,start,trees){
  const q=quote(s,op,input),t=q.t,points=[]
  if(q.expand){
   const e=q.from+.4
   for(const [x,z] of [[0,e],[e,0],[-e,0],[0,-e],[e,e]])points.push({x,z})
  }else if(t&&op==='stairs'){
   const f=Layout.stair({...s.site,terrace:t},input.side)
   for(const u of [.25,.75,0])points.push({x:f.x,z:f.z+f.direction*u})
  }else if(t){
   for(const z of [t.d-.3,.3-t.d,0])for(const x of [0,t.w-.35,.35-t.w])points.push({x:x+(t.x||0),z:z+(t.z||0)})
  }
  for(const p of points){
   if(Layout.onRock(s.site,p.x,p.z))continue
   const path=Trail.pick(s,start,p,trees)
   if(path)return {x:path.at(-1)[0],z:path.at(-1)[1],faceX:p.x,faceZ:p.z,path}
  }
  return {x:start[0],z:start[1],faceX:start[0]+.72,faceZ:start[1],path:[start]}
 }
 function preview(t,side){
  const extent=Layout.extent(s.site),scale=56/extent,cx=t.x||0,cz=t.z||0
  const rect=(x,z,w,d,fill,stroke='none')=>'<rect x="'+(x-w/2)*scale+'" y="'+(z-d/2)*scale+'" width="'+w*scale+'" height="'+d*scale+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width=".8"/>'
  let top=rect(0,0,extent*2,extent*2,'#668459','#ecf4cc')
  top+=rect(cx,cz,t.w*2,t.d*2,'#dfbb80','#ffedab')
  for(let j=1-Math.ceil(extent);j<extent;j++)top+='<path d="M'+j*scale+' -56v112M-56 '+j*scale+'h112" stroke="#ffffff36" stroke-width=".5"/>'
  if(!side)top+='<circle cx="'+cx*scale+'" cy="'+cz*scale+'" r="3" fill="#b64220" stroke="white"/>'
  const plan=Layout.initial(s)
  for(const item of plan){
   const p=Layout.absolute(plan,item),[w,d]=Layout.dimensions(p)
   top+=rect(p.x,p.z,w,d,item.folding?'#945121':'#4a362c99','#FFF0CF')
  }
  if(s.site.loft)top+=rect(-3.375,-3.375,3.25,3.25,'#818583','#ddd')
  for(const k of sides)if(t[k]!=null){
   const f=Layout.stair({...s.site,terrace:t},k)
   for(let j=0;j<f.steps;j++)top+=rect(f.x,f.z+f.direction*(j+.5)*.5,2,.48,k===side?'#a85322':'#75422a','#ffe5ac')
  }
  const land={...s.site,terrace:t}
  // A side view above the original grade makes the amount of cut and fill legible.
  const from=-Math.max(extent,t.d-cz+Layout.stair(land,'north').run,t.d+cz+Layout.stair(land,'south').run),to=-from
  const project=(z,h)=>[96+z*83/to,55-h*18].join(',')
  const points=[]
  for(let i=Math.round(from*20);i<=to*20;i++){
   const z=i/20,x=z<cz?t.north:t.south
   points.push(project(z,Layout.terrain(land,x??cx,z)))
  }
  const old=z=>project(z,Layout.terrain({...land,terrace:null},0,z))
  return '<div class="terraceView"><svg data-earth-map viewBox="-64 -70 128 140" aria-hidden="true">'+top+'</svg><div><b>'+t.w*2+' × '+t.d*2+' m</b><svg viewBox="0 0 192 104" aria-hidden="true"><path fill="#bb895a" d="M13,100L'+points.join(' ')+'L179,100Z"/><path stroke="#ffdc91" stroke-width="3" fill="none" d="M'+points.join(' ')+'"/><path stroke="#fafffe" opacity=".7" stroke-dasharray="4 3" fill="none" d="M'+old(from)+'L'+old(-7)+' '+old(7)+' '+old(to)+'"/></svg><small><span>高低差</span> '+Math.abs(Layout.terrain({...land,terrace:null},cx,cz-t.d)-Layout.terrain({...land,terrace:null},cx,cz+t.d)).toFixed(2)+' m → 0 m</small></div></div>'
 }
 const sizeLabel=r=>Math.round(r*20)/10+' m 四方'
 // Plan of the plot before and after widening, with the furniture in place.
 function widenView(q){
  const from=q.from||Layout.extent(s.site),to=q.expand||from,scale=96/to/2
  const rect=(x,z,w,d,fill,stroke='none',dash='')=>'<rect x="'+(x-w/2)*scale+'" y="'+(z-d/2)*scale+'" width="'+w*scale+'" height="'+d*scale+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>'
  let svg=rect(0,0,to*2,to*2,'#8fae68','#fff3c4','4 3')+rect(0,0,from*2,from*2,'#668459','#ecf4cc')
  const plan=Layout.initial(s)
  for(const item of plan){
   const p=Layout.absolute(plan,item),[w,d]=Layout.dimensions(p)
   svg+=rect(p.x,p.z,w,d,item.folding?'#945121':'#4a362c99','#FFF0CF')
  }
  if(s.site.loft)svg+=rect(-3.375,-3.375,3.25,3.25,'#818583','#ddd')
  const area=r=>Math.round(4*r*r)
  return '<div class="terraceView widenView"><svg viewBox="-52 -52 104 104" aria-hidden="true">'+svg+'</svg><div><b>'+(q.expand?Math.round(from*20)/10+' → '+sizeLabel(to):sizeLabel(from))+'</b><small>'+(q.expand?'<span>面積</span> '+area(from)+' → '+area(to)+' ㎡':'最大まで広げました')+'</small></div></div>'
 }
 function open(){
  if(!s?.site||s.end||Planner.running||Journey.current||document.querySelector('#terrace'))return
  Life.close();CampNav.close()
  const d=document.createElement('dialog'),initial=s.site.terrace
  const limit=Math.floor(Layout.extent(s.site)),oldX=initial?.x||0,oldZ=initial?.z||0
  let op='grade',w=initial?.w??2,depth=initial?.d??2,side=initial?.north!=null?'south':'north',x=oldX,cx=oldX,cz=oldZ
  if(initial&&w===limit&&depth===limit)op='stairs'
  if(!s.site.rise)op='widen'
  d.id='terrace';d.setAttribute('aria-labelledby','earthTitle')
  d.innerHTML='<header><b id="earthTitle">'+icon('steps')+'整地・階段</b><button class="circle" data-earth="close" aria-label="閉じる">'+icon('x',18)+'</button></header><section></section>'
  document.body.append(d)
  const input=()=>op==='widen'?{expand:true}:op==='grade'?{w,d:depth,x:cx,z:cz}:{side,x}
  const range=(half,origin,old)=>[Math.max(half-limit,old?origin+old-half:-limit),Math.min(limit-half,old?origin-old+half:limit)]
  const horizontal=()=>range(w,oldX,initial?.w),vertical=()=>range(depth,oldZ,initial?.d)
  const clamp=(value,[lo,hi])=>Math.min(hi,Math.max(lo,Math.round(value)))
  const action=()=>op==='widen'?'grade':op
  const toggle=(id,title,on,disabled=false)=>'<button data-earth="'+id+'" aria-pressed="'+on+'" '+(disabled?'disabled':'')+'>'+title+'</button>'
  const adjust=(id,name,value,min,max,unit)=>'<div class="earthAdjust" role="group" aria-label="'+name+'"><span>'+name+'</span>'+
   '<button data-earth="'+id+'-" aria-label="減らす" '+(value<=min?'disabled':'')+'>'+icon('minus',20)+'</button><b>'+value+unit+'</b>'+
   '<button data-earth="'+id+'+" aria-label="増やす" '+(value>=max?'disabled':'')+'>'+icon('plus',20)+'</button></div>'
  function render(){
   const q=quote(s,action(),input()),stairs=op==='stairs',widening=op==='widen',p=q.t||initial||{w,d:depth,north:null,south:null}
   const price=Object.entries(q.materials||{}).map(([k,n])=>{
    const short=q.missing.includes(k)
    return '<button data-material="'+k+'" '+(short?'':'disabled')+'>'+Pictos.amount(k,(s[k]||0)+' / '+n,short)+(short?icon('next',15):'')+'</button>'
   }).join('')
   const hint=widening?'最大 28 × 28 m（784 ㎡）':stairs?'階段は整地面の端から外側に伸びます。':initial?'幅や奥行きを増やし、地図で広げる方向を選べます。':'地図をタップして整地の中心を選べます。'
   d.querySelector('section').innerHTML='<nav>'+toggle('grade','整地',op==='grade',!s.site.rise)+toggle('stairs','階段',stairs,!initial)+toggle('widen','基地を広げる',widening)+'</nav>'+
    (widening?widenView(q):preview(p,stairs?side:''))+
    (widening?'':stairs?'<nav>'+toggle('north','北・上り',side==='north')+toggle('south','南・下り',side==='south')+'</nav>'+
     adjust('lane','左右の位置',p[side]??x,initial[side]??(oldX+1-p.w),initial[side]??(oldX+p.w-1),' m')+'<small>'+Layout.stair({...s.site,terrace:p},side).steps+' <span>段</span> ・ 2 m</small>':
     adjust('width','幅',w*2,(initial?.w||1)*2,limit*2,' m')+adjust('depth','奥行き',depth*2,(initial?.d||1)*2,limit*2,' m')+
     '<div class="earthAxes">'+adjust('cx','↔',cx,...horizontal(),' m')+adjust('cz','↕',cz,...vertical(),' m')+'</div>')+
    '<small data-earth-hint>'+hint+'</small><div class="earthPrice">'+price+'</div>'+
    (q.minutes?actionImpact({...Game.estimate(s,action(),input()),...(q.reason?{hygiene:-Math.min(7,s.hygiene??100)}:{})}):'')+
    '<button class="go" data-earth="build" '+(q.reason?'disabled':'')+'>'+icon('hammer',18)+(q.reason||(widening?'基地を広げる':stairs?'階段を作る':'整地する'))+'</button>'
  }
  d.onclose=()=>d.remove()
  d.onkeydown=e=>e.stopPropagation()
  d.onclick=e=>{
   const map=e.target.closest('[data-earth-map]')
   if(map&&op==='grade'){
    const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(map.getScreenCTM().inverse())
    cx=clamp(pt.x*Layout.extent(s.site)/56,horizontal())
    cz=clamp(pt.y*Layout.extent(s.site)/56,vertical())
    render();return
   }
   const b=e.target.closest('button')
   if(!b||b.disabled)return
   const id=b.dataset.earth,k=b.dataset.material
   if(k){
    if(k==='lumber'){d.close();show('processMenu');return}
    const msg=Game.healthReason(s,k,0)||(s.turn%4===3?'夜間休止':Skills.blocked(s,k,0)?Skills.stopWord(s):'')
    if(msg){d.querySelector('[data-earth-hint]').textContent=msg;return}
    d.close();if(!perform(k,0))show('materialsMenu')
    return
   }
   if(id==='close'){d.close();return}
   if(id==='build'){
    if(quote(s,action(),input()).reason)return render()
    d.close();perform(action(),input());return
   }
   if(id==='grade'||id==='stairs'||id==='widen')op=id
   else if(sides.includes(id)){side=id;x=oldX}
   else{
    const step=id.endsWith('+')?1:-1
    if(id.startsWith('width'))w+=step
    if(id.startsWith('depth'))depth+=step
    if(id.startsWith('lane'))x+=step
    if(id.startsWith('cx'))cx+=step
    if(id.startsWith('cz'))cz+=step
    cx=clamp(cx,horizontal());cz=clamp(cz,vertical())
   }
   render()
  }
  render();d.showModal()
 }
 return {quote,apply,workSpot,open}
})()
if(typeof module!=='undefined')module.exports=Terrace
