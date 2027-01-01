// Keep the player's orbit untouched. Resolve obstructions on the temporary
// camera point only, in the same local metres as the expedition and terrain.
// The handful of structural bounds is rebuilt when camp geometry changes.
// No per-frame traversal of furniture meshes, meshes of leaves or cave faces.
function CampCamera(w,terrain,state){
 const {abs,min,max,sin,cos,atan2,hypot,sqrt,exp}=Math
 const layout=typeof Layout!=='undefined'?Layout:require('./layout.js')
 let boxes=[],caves=[],remaining,lastRoots,lastSite,lastLayout,lastBuilt
 const cutaways=new Set()
 let rise=0,trim=0,lastTime=-1,previousX,previousZ,moving=false
 function rebuild(s,roots){
  boxes=[];caves=[]
  lastSite=s.site;lastLayout=s.layout;lastRoots=roots;lastBuilt=s.built
  const put=(x,z,w,d,y,top,key,roof)=>boxes.push({x,z,a:w/2,b:d/2,y,top,key,roof})
  if(s.site.loft)put(-3.375,-3.375,3.62,3.62,-.6,2.15+(s.site.rise||0)*.5,'loft')
  const list=layout.initial(s),solved=new Set()
  list.forEach((p,i)=>{
   const type=p.type
   if(!['shelter','cottage','wall','roof','tarp','sauna','deck'].includes(type)&&!layout.flies?.[type])return
   const base=layout.support(s.site,list,p),key='extra'+i
   solved.add(type==='shelter'?type:key)
   const shape=(x,z,a,b,low,high,id=key,roof)=>{
    const [dx,dz]=layout.rotate(x,z,p.r)
    put(p.x+dx,p.z+dz,p.r%2?b:a,p.r%2?a:b,base+low,base+high,id,roof)
   }
   if(type==='deck'){shape(0,0,2,2,-.05,.05);return}
   if(type==='wall'){shape(0,0,2,.28,0,1.61);return}
   if(type==='sauna'){shape(0,0,3.9,3.9,0,2.8,'saunaShell'+i);return}
   if(layout.flies?.[type]){
    // A newer tarp: its poles, and the fly as a thin roof over the dry part.
    const f=layout.flies[type],[,,hw,hd]=layout.shade({...p,r:0})
    for(const [a,b] of f.poles)shape(a,b,.1,.1,0,f.height,key,{x:p.x,z:p.z,r:Math.max(hw,hd)})
    shape(0,0,hw*2,hd*2,f.height*.62,f.height+.05,key,{x:p.x,z:p.z,r:Math.max(hw,hd)})
    return
   }
   if(type==='roof'||type==='tarp'){
    // The clear space under a fly is a passage, not a solid building.
    const wide=type==='tarp',r=wide?2:1,edge=wide?1.92:.94
    const bounds={x:p.x,z:p.z,r}
    for(const a of [-edge,edge])for(const b of [-edge,edge])
     shape(a,b,.112,.112,0,wide?2.31:2.15,key,bounds)
    for(const sign of [-1,1])shape(sign*r/2,0,r,2*r,2.096,wide?2.88:2.51,key,bounds)
    return
   }
   if(type==='shelter'&&!s.built?.includes(6)){
    if(p.folding)shape(0,0,2.84,2.78,0,1.54,'camp')
    else{
     shape(0,-1.77,4,.14,0,3.06,'camp')
     for(const sign of [-1,1]){
      shape(sign*1.54,0,1,4,0,1.71,'shelterRoof')
      shape(sign*.52,0,1.07,4,1.47,3.22,'shelterRoof')
     }
    }
    return
   }
   const cabin=type==='cottage',width=cabin?p.cw||4:4.5,depth=cabin?p.cd||4:4
   const rear=cabin?key:'camp',cover=cabin?'cottageRoof'+i:'shelterRoof'
   const x=width/2-.31,z=depth/2,wing=x-.68
   shape(0,.31-z,width-.53,.21,0,2.3,rear)
   for(const sign of [-1,1]){
    shape(sign*x,-.16,.22,depth-.73,0,2.3,cover)
    shape(sign*(.68+wing/2),z-.64,wing,.21,0,2.3,cover)
   }
   shape(0,0,width,depth,2.17,2.39+min(1.86,width*.3),cover)
  })
  remaining=Object.entries(roots).filter(([key])=>!solved.has(key)).map(([,o])=>o)
  if(typeof Field!=='undefined'&&typeof CampCave!=='undefined'){
   for(const p of Field.landmarks(s.map)){
    if(p.kind!=='cave'||!Resources.allowed(s.site,p))continue
    const x=p.x-s.site.x,z=p.z-s.site.z,y=terrain.earth(x,z)
    // Follow the four openings used by the path planner; keep the
    // transparent vault and wall cutaways in charge once we're inside.
    const walls=CampCave.obstacles(x,z).map(q=>({x:q.x,z:q.z,a:q.w/2,b:q.d/2,y:y-2,top:y+9.6}))
    walls.push({x,z,a:16.4,b:16.4,y:y+7.5,top:y+19.6})
    caves.push({x,z,walls})
   }
  }
 }
 function reset(){
  lastTime=-1;rise=trim=0;moving=false;cutaways.clear()
 }
 function correct(eye,pos,dt,locked=false){
  cutaways.clear()
  const s=state()
  if(!s?.site)return
  const roots=w.roots()
  if(roots!==lastRoots||s.site!==lastSite||s.layout!==lastLayout||s.built!==lastBuilt)rebuild(s,roots)
  const dx=pos.x-eye.x,dz=pos.z-eye.z,dy=pos.y-eye.y
  const run=hypot(dx,dz),d=hypot(run,dy)
  if(run<.001||d<.48)return
  const ux=dx/run,uz=dz/run,pitch=atan2(dy,run),slope=dy/run
  // Never turn a low orbit into an overhead shot. Taper the assistance
  // as the user tilts up, leaving deliberately high angles untouched.
  const limit=max(0,min(.34,(.84-pitch)*.65))
  const now=performance.now()*.001
  const snap=lastTime<0||now-lastTime>.65||abs(eye.x-previousX)+abs(eye.z-previousZ)>5
  dt=min(.1,max(0,dt??now-lastTime))
  previousX=eye.x;previousZ=eye.z;lastTime=now
  let climb=0,inset=0,hardRise=0,hardTrim=0
  // Expand by enough to keep the near plane clear even at the edges.
  // The additional approach margin lets damping start before contact.
  const pad=.16,extra=.16
  const actor=w.actor.root.position
  // The camp aim can sit under a roof even while the camper stands in
  // front of it. Fade only parts between the camera and the camper.
  function cut(p){
   if(!p.key||cutaways.has(p.key))return
   const chest=actor.y+1.12
   const x=pos.x-actor.x||1e-7,y=pos.y-chest||1e-7,z=pos.z-actor.z||1e-7
   const x0=(p.x-p.a-actor.x)/x,x1=(p.x+p.a-actor.x)/x
   const y0=(p.y-chest)/y,y1=(p.top-chest)/y
   const z0=(p.z-p.b-actor.z)/z,z1=(p.z+p.b-actor.z)/z
   if(max(0,min(x0,x1),min(y0,y1),min(z0,z1))<=min(1,max(x0,x1),max(y0,y1),max(z0,z1)))
    cutaways.add(p.key)
  }
  function avoid(entry,exit,p){
   if(exit<.32||entry>run+extra||exit<entry)return
   const far=min(run,exit),near=max(.2,entry)
   const bottom=p.y-pad,top=p.top+pad
   // A cover directly above the target has no leading edge to climb
   // over. Solving its slope with a near-zero run used to pin pitch at 82°.
   if(entry<.32){cut(p);return}
   const a=eye.y+near*slope,b=eye.y+far*slope
   if(min(a,b)>top+extra||max(a,b)<bottom-extra)return
   const angle=atan2(top+extra-eye.y,near)
   const physical=entry<=run&&exit>=run&&pos.y>=bottom&&pos.y<=top
   if(!locked&&near>1.6&&(angle>1.07||near>.82*run)){
    const cut=max(0,d-max(1.52,(near-.16)*d/run))
    inset=max(inset,cut)
    if(physical)hardTrim=max(hardTrim,cut)
   }else{
    if(angle-pitch>limit)cut(p)
    const delta=max(0,min(limit,angle-pitch))
    climb=max(climb,delta)
    if(physical)hardRise=max(hardRise,delta)
   }
  }
  function test(p){
   const x=p.x-eye.x,z=p.z-eye.z,a=p.a+pad,b=p.b+pad
   if(abs(x)>a+abs(dx)+extra||abs(z)>b+abs(dz)+extra)return
   if(p.key){
    const mesh=w.geo[p.key]
    if(mesh?.visible===false||mesh?.material?.transparent&&mesh.material.opacity<.8)return
    const r=p.roof
    if(r&&abs(actor.x-r.x)<r.r&&abs(actor.z-r.z)<r.r)return
   }
   const u=abs(ux)<1e-7?1e-7:ux,v=abs(uz)<1e-7?1e-7:uz
   const x0=(x-a)/u,x1=(x+a)/u,z0=(z-b)/v,z1=(z+b)/v
   avoid(max(min(x0,x1),min(z0,z1)),min(max(x0,x1),max(z0,z1)),p)
  }
  for(const p of boxes)test(p)
  for(const cave of caves){
   if(max(abs(actor.x-cave.x),abs(actor.z-cave.z))<12)continue
   if(max(abs(eye.x-cave.x),abs(eye.z-cave.z))>d+19)continue
   for(const p of cave.walls)test(p)
  }
  // Instanced vegetation already clears the line of sight in its shader.
  // Intervene only near the lens so passing a distant trunk never pulls
  // the camera in. At fixed zoom, rotate above the near edge instead.
  function rim(x,z,r,y,top){
   if(abs(pos.x-x)>r+.43||abs(pos.z-z)>r+.43||pos.y>top+pad||pos.y<y-.35)return
   const a=x-eye.x,b=z-eye.z,side=a*uz-b*ux,reach=r+.32
   if(abs(side)>reach)return
   const along=a*ux+b*uz,near=along-sqrt(max(0,reach*reach-side*side))
   if(near<=.3||near>run+.08)return
   const inside=(pos.x-x)**2+(pos.z-z)**2<(r+.09)**2
   if(locked){
    const delta=max(0,min(limit,Math.acos(min(1,near/d))-pitch))
    climb=max(climb,delta)
    if(inside)hardRise=max(hardRise,delta)
   }else{
    const cut=max(0,d-near*d/run)
    inset=max(inset,cut)
    if(inside)hardTrim=max(hardTrim,cut)
   }
  }
  for(const p of terrain.treeSubjects())rim(p.x,p.z,min(.32,.08+.037*p.radius),p.baseY,p.baseY+p.radius*1.67)
  const rocks=terrain.cameraRocks?.()
  if(rocks)for(const p of rocks)rim(p.x,p.z,p.r,p.y,p.y+p.h)
  // Enter quickly, ease out more slowly, and do not save the temporary
  // correction in camera preferences. Wall time keeps x3 and pause steady.
  const smooth=(a,b)=>snap||abs(a-b)<.0003?b:a+(b-a)*(1-exp(-dt*(b>a?19:6)))
  rise=min(limit,max(hardRise,smooth(rise,climb)))
  trim=locked?0:max(hardTrim,smooth(trim,inset))
  moving=rise!==climb||trim!==inset
  if(!rise&&!trim)return
  const a=pitch+rise,length=max(min(1.24,d),d-trim),flat=length*cos(a)
  pos.x=eye.x+ux*flat;pos.y=eye.y+sin(a)*length;pos.z=eye.z+uz*flat
 }
 return {correct,reset,cutaways,get moving(){return moving},get remaining(){return remaining}}
}
if(typeof module!=='undefined')module.exports=CampCamera
