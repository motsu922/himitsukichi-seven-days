// The old road in 3D: a strip laid over the streamed land near the walker, the
// posts and rubbish beside it, the landing at the river, and now and then
// somebody walking past. Nothing here touches the save or a random stream.
function OldRoadView(w){
 const {abs,min,max,hypot,sin,cos,atan2,floor,ceil,round,PI}=Math
 const looks=[
  {top:'#7d8184',mid:'#6b7073',edge:'#978d74',line:'#e4e0d0',crack:'#43464a',post:'#ece9df',mark:'#d9552b'},
  {top:'#a59c89',mid:'#988f7d',edge:'#c9ad79',line:'#f0e8d0',crack:'#7a705f',post:'#8a6a45',mark:'#f0e8d0'},
  {top:'#b9c3ca',mid:'#8d979d',edge:'#d6e2ec',line:'',crack:'#7b868d',post:'#d9682c',mark:'#fff7e0'},
  {top:'#a8643f',mid:'#94532f',edge:'#7f5a37',line:'',crack:'#7a4226',post:'#7b5a38',mark:'#e9d6a8'}]
 let state=null,key='',parts=[],near=[],walker=null
 const id='oldRoad',extra='oldRoadSide'
 const noise=(a,b)=>{const v=sin(a*12.9898+b*78.233)*43758.5453;return v-floor(v)}
 function discard(name){const g=w.geo[name];if(g){g.removeFromParent();g.geometry.dispose();delete w.geo[name]}}
 function clear(){discard(id);discard(extra);near=[]}
 function reset(s){
  const old=state;state=s
  if(!s?.site){clear();key='';parts=[];gone();return}
  const road=OldRoad.road(s)
  // Camp metres; the same line the simulation walks to.
  const next=road?road.parts:[]
  if(old?.site?.x!==s.site.x||old?.site?.z!==s.site.z||old?.map!==s.map||parts.source!==next){
   parts=next.map(p=>p.map(([x,z])=>[x-s.site.x,z-s.site.z]));parts.source=next;key='';gone()
  }
 }
 function build(cx,cz){
  clear()
  const x0=(cx-2)*20,x1=(cx+2)*20,z0=(cz-2)*20,z1=(cz+2)*20
  const inside=([x,z])=>x>=x0&&x<=x1&&z>=z0&&z<=z1
  const look=looks[state.map],sea=-(state.site.h||1)-.08,ground=w.ground
  const today=OldRoad.spot(state),fresh=today&&!OldRoad.searched(state)
  let faces=0
  const pieces=[]
  parts.forEach((part,k)=>{
   let run=[]
   const close=()=>{if(run.length>1)pieces.push({k,run});run=[]}
   for(let i=0;i<part.length;i++){
    if(inside(part[i])){if(!run.length&&i)run.push(i-1);run.push(i)}
    else if(run.length){run.push(i);close()}
   }
   close()
  })
  for(const {k,run} of pieces){
   const part=parts[k],rows=[]
   for(let q=0;q<run.length;q++){
    const i=run[q],[x,z]=part[i],p=part[max(0,i-1)],n=part[min(part.length-1,i+1)]
    const len=hypot(n[0]-p[0],n[1]-p[1])||1
    rows.push({i,x,z,u:(n[0]-p[0])/len,v:(n[1]-p[1])/len})
   }
   near.push({k,rows})
   // One metre steps keep the slab on the ground mesh without gaps.
   const strip=[]
   for(let q=1;q<rows.length;q++){
    const a=rows[q-1],b=rows[q],steps=max(1,ceil(hypot(b.x-a.x,b.z-a.z)))
    for(let j=q===1?0:1;j<=steps;j++){const t=j/steps;strip.push({at:a.i+t,x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,u:a.u+(b.u-a.u)*t,v:a.v+(b.v-a.v)*t})}
   }
   const half=OldRoad.half,across=[-half-.62,-half,-half*.52,0,half*.52,half,half+.62]
   let last=null
   for(const c of strip){
    if(!inside([c.x,c.z])){last=null;continue}
    const ragged=.16*(noise(c.at*7.1,k)-.5)
    const row=across.map((o,j)=>{
     const outer=j===0||j===6,offset=outer?o+Math.sign(o)*ragged*2:j===1||j===5?o+ragged:o
     const x=c.x-c.v*offset,z=c.z+c.u*offset,h=ground(x,z)
     return [x,max(sea+.05,h)+(outer?-.03:j===1||j===5?.045:.075),z]
    })
    if(last)for(let j=0;j<6;j++){
     const rough=noise(round(c.at*4)*3.7+j,k+2),rut=j===1||j===4
     const color=j===0||j===5?look.edge:state.map>=2?(j===2||j===3?look.top:look.mid):noise(floor(c.at/2.6),j+k)>.83?look.mid:look.top
     w.quad(last[j],last[j+1],row[j+1],row[j],color,(rut?.95:1)*(.94+.12*rough));faces+=2
    }
    last=row
   }
   // Faded edge lines and cracks, broken up so the road looks long unrepaired.
   for(let q=1;q<strip.length;q++){
    const a=strip[q-1],b=strip[q],n=round(a.at*4)
    if(!inside([a.x,a.z])||!inside([b.x,b.z]))continue
    const mark=(o,h,color,shade,from=0,to=1)=>{
     const p=(c,d)=>{const x=c.x-c.v*d,z=c.z+c.u*d;return [x,max(sea+.05,ground(x,z))+(abs(d)>half*.52?.066:.088),z]}
     const s0={x:a.x+(b.x-a.x)*from,z:a.z+(b.z-a.z)*from,u:a.u,v:a.v},s1={x:a.x+(b.x-a.x)*to,z:a.z+(b.z-a.z)*to,u:b.u,v:b.v}
     w.quad(p(s0,o-h),p(s0,o+h),p(s1,o+h),p(s1,o-h),color,shade);faces+=2
    }
    if(look.line)for(const side of [-1,1])if(noise(n,side+k)>.36)mark(side*(half-.2),.045,look.line,.8+.25*noise(n,9))
    if(noise(n,31)>.7)mark((noise(n,5)-.5)*2.3,.016,look.crack,1,.1,.9)
    if(state.map!==2&&noise(n,77)>.72){
     // Grass pushing up through the middle and the edges.
     const o=noise(n,12)>.45?(noise(n,8)-.5)*.5:(noise(n,8)>.5?1:-1)*(half+.1),x=a.x-a.v*o,z=a.z+a.u*o,y=ground(x,z)+.05
     for(let m=0;m<5;m++){
      const f=noise(n,m+40)*6.3,r=.05+.07*noise(n,m),h=.1+.15*noise(m,n)
      w.tri([x+r*cos(f)-.018,y,z+r*sin(f)],[x+r*cos(f)+.018,y,z+r*sin(f)],[x+1.9*r*cos(f),y+h,z+1.9*r*sin(f)],m%2?'#6f8f45':'#8ea552',1);faces++
     }
    }
   }
  }
  if(faces){
   const mesh=w.flush(id,undefined,false)
   mesh.geometry.attributes.surfaceKind.array.fill(state.map===0?2:1)
  }
  let drawn=0
  for(const {k,rows} of near)for(const c of rows){
   const [x,z]=[c.x,c.z]
   if(!inside([x,z]))continue
   const beside=o=>{const a=x-c.v*o,b=z+c.u*o;return [a,ground(a,b),b]}
   if(c.i%8===3){
    const side=c.i%16===3?1:-1,[a,y,b]=beside(side*(OldRoad.half+.75)),tall=state.map===2?1.9:.92
    if(y>sea+.2){
     w.rod([a,y-.2,b],[a+.03*sin(c.i),y+tall,b],.052,look.post,.046,8)
     w.rod([a+.03*sin(c.i),y+tall-.24,b],[a+.03*sin(c.i),y+tall-.12,b],.058,look.mark,.058,8);drawn++
    }
   }
   // A rusty stretch of guard rail where the ground falls away.
   if(state.map<2&&c.i%13<3){
    for(const side of [-1,1]){
     const [a,y,b]=beside(side*(OldRoad.half+.9)),low=beside(side*(OldRoad.half+4))[1],next=[c.x+c.u*4,c.z+c.v*4]
     if(y-low<1||y<sea+.3)continue
     const e=[next[0]-c.v*side*(OldRoad.half+.9),next[1]+c.u*side*(OldRoad.half+.9)],ey=ground(...e)
     w.rod([a,y-.25,b],[a,y+.72,b],.055,'#8d8a80',.055,7)
     for(const h of [.5,.64])w.rod([a,y+h,b],[e[0],ey+h,e[1]],.05,h<.6?'#a8673f':'#b9b3a2',.05,6)
     w.rod([e[0],ey-.25,e[1]],[e[0],ey+.72,e[1]],.055,'#8d8a80',.055,7);drawn++
    }
   }
   if(c.i%9===5){const o=(c.i%2?1:-1)*(OldRoad.half+.6+.5*noise(c.i,3)),[a,y,b]=beside(o);if(y>sea+.2){litter(w,a,y,b,c.i,ground);drawn++}}
  }
  // The landing: a few planks and mooring posts where people cross by boat.
  if(state.map!==1)parts.forEach((part,k)=>{
   const e=part.at(-1),p=part.at(-4)
   if(!inside(e))return
   const len=hypot(e[0]-p[0],e[1]-p[1])||1,u=(e[0]-p[0])/len,v=(e[1]-p[1])/len
   for(let j=0;j<9;j++){
    const d=-.9+j*.42,x=e[0]+u*d,z=e[1]+v*d,y=max(ground(x,z)+.1,sea+.2)
    w.box(x,y,z,.36,.07,1.7,j%3?'#8a6742':'#775535',-atan2(v,u))
   }
   for(const [d,o] of [[-.8,-.9],[-.8,.9],[2.5,-.9],[2.5,.9]]){
    const x=e[0]+u*d-v*o,z=e[1]+v*d+u*o,y=max(ground(x,z),sea-.5)
    w.rod([x,y-.3,z],[x,max(y,sea)+.85,z],.075,'#5f452c',.065,8)
   }
   drawn++
  })
  if(fresh){
   const x=today.x-state.site.x,z=today.z-state.site.z
   if(inside([x,z])){OldRoadView.heap(w,x,z,ground,round(today.x+today.z));drawn++}
  }
  if(drawn)w.flush(extra)
 }
 // ---- Someone on foot. Same hiker as the passing visitors, walking from one
 // side of the view to the other on the far lane, only while the road is near.
 function gone(){walker?.guest.dispose();walker=null;next=0}
 let next=0,seen=0
 function pass(t,at){
  const hour=state.turn%4,weather=Game.weather(state)
  if(!near.length||hour===3||weather.w>=3||state.map===2&&weather.rain){if(walker)walker.guest.root.visible=false;return}
  let line=null,best=Infinity
  for(const p of near)for(const c of p.rows){const d=hypot(c.x-at.x,c.z-at.z);if(d<best){best=d;line=p}}
  if(best>44){if(walker&&t-seen>25)gone();else if(walker)walker.guest.root.visible=false;next=0;return}
  seen=t
  if(!next)next=t+(best<14?1.2:4)+3*noise(floor(t),4)
  if(!walker||walker.done){
   if(t<next)return
   const part=parts[line.k],home=line.rows.reduce((a,c)=>hypot(c.x-at.x,c.z-at.z)<hypot(a.x-at.x,a.z-at.z)?c:a)
   const from=noise(floor(t),7)>.5?1:-1,span=6
   let a=home.i-from*span,b=home.i+from*(span+2)
   a=max(1,min(part.length-4,a));b=max(1,min(part.length-4,b))
   if(abs(a-b)<5){next=t+20;return}
   const today=Game.roadside(state),side=today?Math.sign((today.x-state.site.x-home.x)*-home.v+(today.z-state.site.z-home.z)*home.u)||1:1
   const guest=walker?.guest||Encounter(w,state,'camper',w.ground)
   walker={guest,k:line.k,a,b,side,start:t,clock:t,d:0,step:0,done:false,total:abs(a-b)*4,wave:-1}
  }
  const m=walker,part=parts[m.k],dt=min(.2,max(0,t-m.clock));m.clock=t
  const place=d=>{
   const f=m.a+Math.sign(m.b-m.a)*d/4,i=max(0,min(part.length-2,floor(f))),u=f-i
   const [x,z]=part[i],[c,e]=part[i+1],len=hypot(c-x,e-z)||1
   return [x+(c-x)*u+(e-z)/len*.75*m.side,z+(e-z)*u-(c-x)/len*.75*m.side]
  }
  const [x,z]=place(m.d),[a,b]=place(m.d+.6),heading=atan2(a-x,b-z),y=w.ground(x,z)+.09
  const reach=hypot(at.x-x,at.z-z)
  // Give way, greet and walk on.
  const greeting=reach<3.6&&m.wave<0;if(greeting)m.wave=t
  const g=m.wave<0?0:max(0,min(1,(t-m.wave)/.3,(m.wave+3.2-t)/.4)),pace=1.18*(1-.93*g)
  m.d+=pace*dt;m.step+=pace*dt*PI/m.guest.stride
  if(m.d>=m.total){m.done=true;m.guest.root.visible=false;next=t+45+50*noise(floor(t),3);return}
  const root=m.guest.root,shown=max(0,min(1,m.d/2,(m.total-m.d)/2))
  root.visible=shown>.02
  root.traverse(o=>{if(o.isMesh&&o.material.userData.whole===undefined)o.material.userData.whole=o.material.opacity;if(o.isMesh)o.material.opacity=o.material.userData.whole*shown})
  root.position.set(x,y,z);root.rotation.set(0,heading,0)
  const turn=atan2(at.x-x,at.z-z)-heading,look=reach<9?max(-1,min(1,atan2(sin(turn),cos(turn)))):.15*sin(t*.7)
  m.guest.pose(g>0?1+(t-m.wave)*.9:9,1-g,m.step,look)
 }
 function frame(t,at,flat){
  if(!state?.site||!parts.length)return
  const cx=round(at.x/20),cz=round(at.z/20),want=[cx,cz,OldRoad.searched(state),floor((state.turn||0)/4)].join()
  if(want!==key){key=want;build(cx,cz);w.renderer.shadowMap.needsUpdate=true}
  for(const name of [id,extra])if(w.geo[name])w.geo[name].visible=!flat
  if(flat){if(walker)walker.guest.root.visible=false}else pass(t,at)
 }
 return {reset,frame,invite(){next=1},contains:(x,z)=>!!state&&OldRoad.contains(state,x,z),get walker(){return walker},get strip(){return near}}
}
// Rust, rubber and cardboard. Used beside the road and at the place to search.
OldRoadView.tyre=(w,x,y,z,r,lean=0)=>{
 const {sin,cos,PI}=Math,n=14
 for(let i=0;i<n;i++){
  const p=a=>[x+r*cos(a),y+.09+r*lean*(1+sin(a)),z+r*sin(a)*Math.sqrt(1-lean*lean)]
  w.rod(p(i*2*PI/n),p((i+1)*2*PI/n),.085,'#2c2d2d',.085,7)
 }
}
OldRoadView.sheet=(w,x,y,z,a,size=.5,rise=.16)=>{
 const {sin,cos}=Math,at=(u,v,h)=>[x+u*cos(a)-v*sin(a),y+h,z+u*sin(a)+v*cos(a)],n=6
 for(let i=0;i<n;i++){
  const u=(i/n-.5)*2*size,q=((i+1)/n-.5)*2*size,h=k=>.03+.028*(k%2)+rise*k/n
  w.quad(at(u,-size*.62,h(i)),at(u,size*.62,h(i)+.03),at(q,size*.62,h(i+1)+.03),at(q,-size*.62,h(i+1)),i%3?'#9a5a35':'#7d7f7c',1)
  w.quad(at(u,-size*.62,h(i)-.012),at(q,-size*.62,h(i+1)-.012),at(q,size*.62,h(i+1)+.018),at(u,size*.62,h(i)+.018),'#6f4328',1)
 }
}
OldRoadView.heap=(w,x,z,ground,seed)=>{
 const {sin,cos}=Math,p=(a,b)=>[x+a,ground(x+a,z+b),z+b],turn=seed*1.7
 const [a,y,b]=p(.34*cos(turn),.34*sin(turn));OldRoadView.tyre(w,a,y,b,.27)
 const [c,h,d]=p(-.42*cos(turn),-.42*sin(turn));OldRoadView.sheet(w,c,h,d,turn,.46)
 const [e,g,f]=p(.5*sin(turn),-.5*cos(turn))
 w.box(e,g+.17,f,.42,.34,.34,'#b98a55',turn);w.box(e,g+.345,f,.44,.02,.1,'#d9c49a',turn)
 const [i,j,k]=p(-.3*sin(turn),.45*cos(turn))
 w.rod([i,j+.05,k],[i+.62*cos(turn+1),j+.11,k+.62*sin(turn+1)],.03,'#8c928b',.03,7)
 w.rod([i-.18,j,k+.1],[i-.18,j+.2,k+.1],.075,'#5d7f86',.075,10)
}
function litter(w,x,y,z,seed,ground){
 const kind=seed%5,a=seed*2.1
 if(kind===0)OldRoadView.tyre(w,x,y-.05,z,.26,.3)
 else if(kind===1)OldRoadView.sheet(w,x,y-.02,z,a,.34,.05)
 else if(kind===2){w.box(x,y+.12,z,.34,.26,.28,'#ae8452',a);w.box(x+.2*Math.cos(a),y+.03,z+.2*Math.sin(a),.26,.02,.2,'#c49a66',a+.4)}
 else if(kind===3)for(const j of [0,1,2])w.rod([x+.13*j,y+.03,z+.1*Math.sin(j*3)],[x+.13*j+.1*Math.cos(a+j),y+.035,z+.1*Math.sin(j*3)+.1*Math.sin(a+j)],.033,['#c9573f','#8fa9ad','#dcd3b8'][j],.033,8)
 else{w.rod([x,y-.02,z],[x,y+.33,z],.14,'#4f7280',.15,12);w.rod([x,y+.33,z],[x,y+.345,z],.15,'#a4633c',.15,12)}
}
// At the place to look: crouch, lift the sheet, turn things over.
OldRoadView.activity=(w,s,stop)=>{
 const T=THREE,{sin,cos,PI,max,min}=Math,ease=v=>{v=max(0,min(1,v));return v*v*(3-2*v)}
 const reach=Math.hypot(stop.faceX-stop.x,stop.faceZ-stop.z)
 return {pose(u){
  const down=ease(u/.16)*ease((1-u)/.16),busy=down*ease((u-.12)/.1),swing=u*PI*7
  return {hat:s.bag.includes(8),bendDown:.72*down,lean:.5*down,focus:.32*down,look:.22*sin(swing*.5)*down,
   leftHand:[.2+.09*sin(swing),.34+.13*max(0,sin(swing)),.5+.07*cos(swing),busy],
   rightHand:[-.2+.09*sin(swing+1.3),.34+.13*max(0,sin(swing+2.2)),.5+.07*cos(swing+1),busy]}
 },dispose(){}}
}
// The whole road on the survey map, and where to put its name.
OldRoadView.region=(scene,m,save,from)=>{
 const parts=((save?.site&&OldRoad.road(save))||OldRoad.base(m)).parts
 if(!parts.length)return null
 let label=null
 for(const [width,lift,color] of [[6.4,2.2,'#4a453d'],[3.9,2.9,'#f3e3b8']]){
  const points=[]
  for(const part of parts){
   let last=null
   for(let i=0;i<part.length;i+=1){
    const [x,z]=part[i],p=part[Math.max(0,i-1)],n=part[Math.min(part.length-1,i+1)],len=Math.hypot(n[0]-p[0],n[1]-p[1])||1
    const row=[-1,1].map(o=>{const a=x-(n[1]-p[1])/len*o*width,b=z+(n[0]-p[0])/len*o*width;return [a,Math.max(0,Field.height(m,a,b))+lift,b]})
    if(last)points.push(...last[0],...last[1],...row[1],...last[0],...row[1],...row[0])
    last=row
    const d=Math.hypot(x-from.x,z-from.z)
    if(!label||d<label.d)label={kind:'road',x,z,d}
   }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3))
  const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}))
  mesh.name='region-old-road';scene.add(mesh)
 }
 const today=save&&Game.roadside(save)
 return today?{kind:'road',x:today.x,z:today.z}:label
}
