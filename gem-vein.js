'use strict'
// Gems grow out of one rock in the cave (user's ask, Dec 31): each visit chips
// a little more away, the gem shows more of itself, and the last dig frees it.
// The rule and its progress are in game.js (vein); this file only draws it.
const GemVein=(()=>{
 const colors={crystal:['#dff6ff','#6fc4e8'],amethyst:['#a76ad8','#5a2a8a'],ruby:['#e2203f','#7d0a1c']}
 // The menu's picture of the rock: how far the gem is out tells the progress.
 // How far it shows after n visits: a clear first glimpse, then even steps.
 const grown=(n,need)=>n?.2+.8*n/need:0
 function art(k,n,need,size=52){
  const [light,dark]=colors[k]||colors.crystal,out=grown(n,need),up=13-15*out
  const gem=n?'<g transform="translate(16 '+(7+up).toFixed(1)+')" stroke="#283e38"><path d="M-7 14-9 4l3-5 4 4 1 11Z" fill="'+dark+'"/><path d="M7 14 9 5 6 0 2 4 1 14Z" fill="'+dark+'"/><path d="M-4 15V2L0-5l4 7v13Z" fill="'+light+'"/><path d="M0-5v20" stroke="#ffffff99" fill="none"/></g>':''
  return '<svg class="veinArt" width="'+size+'" height="'+size+'" viewBox="0 0 32 32" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+
   '<path d="M3 27 5 15l6-5 9-1 7 6 2 12Z" fill="#7f8a86" stroke="#283e38"/>'+gem+
   '<path d="M3 28V20l5-4 4 3 4-2 4 3 4-4 5 4v8Z" fill="#a6afa6" stroke="#283e38"/><path d="m8 22 3 2m9-1 3-1" stroke="#6d7772" fill="none"/>'+
   (n===need-1?'<path d="M4 6v4m-2-2h4M27 4v4m-2-2h4" stroke="#ffd45a" fill="none"/>':'')+'</svg>'
 }
 // The rock itself, a waist-high boulder whose front opens step by step.
 // +Z is the side the camper works from.
 function rock(T,seed=1){
  const root=new T.Group(),made=[],{sin,cos,PI,max,min}=Math
  root.name='GemVein'
  let h=(seed*2654435761>>>0)||7
  const rand=()=>{h=Math.imul(h^(h>>>15),0x2c1b3c6d);h=(h^(h>>>13))>>>0;return h/4294967296}
  const own=x=>{made.push(x);return x}
  const stone=own(new T.MeshStandardMaterial({color:'#8d948d',roughness:.95,flatShading:true}))
  const pale=own(new T.MeshStandardMaterial({color:'#b9b6a4',roughness:.9,flatShading:true}))
  const dark=own(new T.MeshStandardMaterial({color:'#3d4240',roughness:1,flatShading:true}))
  function lump(r,x,y,z,sx,sy,sz,material,parent=root){
   const g=own(new T.IcosahedronGeometry(r,1)),p=g.attributes.position,bumps=new Map()
   for(let i=0;i<p.count;i++){
    const id=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join()
    if(!bumps.has(id))bumps.set(id,.86+.26*rand())
    const b=bumps.get(id);p.setXYZ(i,p.getX(i)*b,p.getY(i)*b,p.getZ(i)*b)
   }
   g.computeVertexNormals()
   const m=new T.Mesh(g,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=m.receiveShadow=true;parent.add(m);return m
  }
  lump(.5,0,.36,-.1,1.1,1.02,.82,stone)
  lump(.3,-.46,.16,.02,1,.9,.9,stone);lump(.26,.47,.14,-.04,1,1,1,stone);lump(.24,.2,.66,-.24,1.2,.8,1,stone)
  // The hollow the gem sits in, and the shell of chips over it.
  const face=new T.Group();face.position.set(0,.56,.2);face.rotation.x=-.75;root.add(face)
  lump(.2,0,0,-.06,1.15,1.15,.45,dark,face)
  const shell=[]
  for(let i=0;i<10;i++){
   const a=i*2.4,r=i<3?.055:.15+.05*(i%2)
   const m=lump(.1,r*cos(a),r*sin(a),.03+(i<3?.045:0),1.05,1,.72,i%3?pale:stone,face)
   m.userData.home=m.position.clone();shell.push(m)
  }
  const gem=new T.Group();face.add(gem)
  const material=own(new T.MeshStandardMaterial({roughness:.16,metalness:.12,flatShading:true,emissiveIntensity:.5}))
  const shaft=own(new T.CylinderGeometry(.05,.055,.2,6).translate(0,.1,0)),tip=own(new T.ConeGeometry(.05,.085,6).translate(0,.2425,0))
  for(const [x,y,lean,turn,size] of [[0,0,0,0,1],[.052,.012,.34,-1.35,.7],[-.05,.018,.36,1.5,.76],[.008,-.055,.4,3.1,.58]]){
   const c=new T.Group();c.position.set(x,y,0);c.rotation.set(PI/2,0,0);c.scale.setScalar(size)
   const arm=new T.Group();arm.rotation.set(lean*cos(turn),turn,lean*sin(turn));c.add(arm)
   for(const g of [shaft,tip]){const m=new T.Mesh(g,material);m.castShadow=true;arm.add(m)}
   gem.add(c)
  }
  // out: 0 hidden in the rock, 1 ready to come free. lift takes it away.
  function set(k,out,free=false){
   const [light,glow]=colors[k]||colors.crystal
   material.color.set(light);material.emissive.set(glow)
   gem.visible=out>.01&&!free
   gem.position.set(0,0,-.27+.28*out)
   shell.forEach((m,i)=>{
    // The middle chips go first; the ring around the gem goes one by one.
    const gone=min(1,max(0,(out*11-i)*1.4))
    m.visible=gone<1;m.scale.setScalar(1-.75*gone);m.position.copy(m.userData.home)
   })
  }
  set('crystal',0)
  return {root,gem,face,material,set,dispose(){root.removeFromParent();for(const x of made)x.dispose()}}
 }
 // One visit: five swings of the pickaxe, then a closer look, or the gem.
 function activity(w,s,p){
  const T=THREE,{sin,cos,PI,max,min}=Math,v=Game.vein(s)||{k:'crystal',n:0,need:8,m:0}
  const ease=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
  const last=v.n+1>=v.need,r=rock(T,v.m+1),before=grown(v.n,v.need),after=grown(v.n+1,v.need)
  r.root.position.set(p.faceX,p.ground(p.faceX,p.faceZ)-.02,p.faceZ);
  // Turn the opened side from the camper towards the camera, so the gem shows.
  const side=p.angle+PI,off=w.orbit?w.orbit().az-side:0
  r.root.rotation.y=side+max(-1.15,min(1.15,Math.atan2(sin(off),cos(off))))
  w.scene.add(r.root);w.landmarks?.veil?.(true)
  const chip=new T.TetrahedronGeometry(.028),grit=new T.MeshStandardMaterial({color:'#b9b6a4',flatShading:true})
  const chips=new T.InstancedMesh(chip,grit,16),dot=new T.Object3D();chips.frustumCulled=false;w.scene.add(chips)
  // The freed gem is held up in both hands.
  const held=r.gem.clone();held.visible=false;held.scale.setScalar(1.15);w.scene.add(held)
  const hits=5,from=.06,to=.66,beat=(to-from)/hits,strike=.62
  function pose(u,t){
   const k=(u-from)/beat,i=Math.floor(k),f=k-i,on=u>from&&u<to
   const done=min(hits,max(0,Math.floor(k-strike+1)))
   const free=last&&u>.72
   r.set(v.k,before+(after-before)*done/hits*(last?.96:1),free)
   r.material.emissiveIntensity=1+.35*sin(t*3)
   // Raise slowly, drop fast, rest on the rock for a moment.
   const swing=!on?0:f<strike-.14?ease(f/(strike-.14)):f<strike?1-((f-strike+.14)/.14)**2:0
   const work=ease(u/.05)*ease((to+.05-u)/.05),look=ease((u-to)/.08)*ease((1-u)/.06)
   const lift=last?ease((u-.7)/.13):0
   const since=on&&f>=strike?(f-strike)*beat*9:9
   chips.visible=since<.62&&u>0&&u<1
   if(chips.visible)for(let j=0;j<16;j++){
    const a=j*2.4+i,q=.5+.9*((j*37+i*13)%10)/10,x=.55*sin(a)*q*since,z=-.25-.75*q*since,y=.62+1.5*q*since-4.4*since*since
    dot.position.set(p.faceX+(x*cos(p.angle)+(z)*sin(p.angle)),p.ground(p.faceX,p.faceZ)+max(.02,y),p.faceZ+(z*cos(p.angle)-x*sin(p.angle)))
    dot.rotation.set(a+since*9,a,since*7);dot.updateMatrix();chips.setMatrixAt(j,dot.matrix)
   }
   chips.instanceMatrix.needsUpdate=true
   const angle=1.62-1.72*swing,hand=[-.1-.05*swing,.98+.42*swing,.24+.02*swing]
   held.visible=free&&u<1
   if(held.visible){
    const y=.84+.42*lift,z=.4-.02*lift
    held.position.set(p.x+z*sin(p.angle),p.y+y,p.z+z*cos(p.angle));held.rotation.set(-PI/2,p.angle+.8*sin(t*1.1),0,'YXZ')
   }
   const q={
    task:u<to?'岩を掘る':last?Game.gems[v.k][0]+'を掘り出した！':v.n?'宝石がまた少し見えてきた':'岩から宝石が顔を出した',
    hat:p.hat,lean:.16*work*(1-swing)+.3*look*(last?0:1),focus:last?.24*look:.34*look+.12*work,bendDown:last?0:.32*look,look:last?0:.12*sin(t*1.4)*look,
    tool:work>.1?'pick':'',angle
   }
   if(work>.01){
    q.rightHand=[...hand,work]
    // The second hand slides along the same handle.
    const d=.17-.06*swing;q.leftHand=[hand[0]+.055,hand[1]+d*cos(angle),hand[2]+d*sin(angle),work]
   }else if(last){
    q.rightHand=[-.085,.8+.42*lift,.4,look];q.leftHand=[.085,.8+.42*lift,.4,look]
   }else{q.rightHand=[-.2,.62,.36,look];q.leftHand=[.2,.62,.36,look]}
   return q
  }
  return {pose,duration:last?11:9.5,dispose(){r.dispose();chips.removeFromParent();chip.dispose();grit.dispose();held.removeFromParent();w.landmarks?.veil?.(false,[r.root.position.x,r.root.position.z,r.root.rotation.y])}}
 }
 return {art,grown,rock,activity}
})()
if(typeof module!=='undefined')module.exports=GemVein
