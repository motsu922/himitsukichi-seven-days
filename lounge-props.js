'use strict'
// Small things held or set down while unwinding (lounge.js). Each is one
// low-poly mesh made on first use, parented to the camper, and hidden again.
function LoungeProps(actor){
 const T=THREE,{sin,cos,PI,abs}=Math,kit=new T.Group(),made={},V=(...p)=>new T.Vector3(...p)
 kit.name='LoungeProps';actor.root.add(kit)
 const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,side:T.DoubleSide})
 const clear=new T.MeshStandardMaterial({vertexColors:true,roughness:.12,transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false})
 const forms={}
 const form=k=>forms[k]??=({box:()=>new T.BoxGeometry(),ball:()=>new T.SphereGeometry(1,10,7),tube:()=>new T.CylinderGeometry(1,1,1,12),cup:()=>new T.CylinderGeometry(1,.8,1,14,1,true),cone:()=>new T.CylinderGeometry(1,.55,1,12),ring:()=>new T.TorusGeometry(1,.17,6,14),disc:()=>new T.CircleGeometry(1,14)})[k]()
 // parts: [form, colour, position, size, rotation]
 function build(parts,mat=solid,shadow=true){
  const pos=[],nor=[],col=[],c=new T.Color(),m=new T.Matrix4(),q=new T.Quaternion()
  for(const [k,tint,p,s,r=[0,0,0]] of parts){
   const g=(form(k).index?form(k).toNonIndexed():form(k).clone()).applyMatrix4(m.compose(V(...p),q.setFromEuler(new T.Euler(...r)),V(...s)))
   pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);c.set(tint)
   for(let i=0;i<g.attributes.position.count;i++)col.push(c.r,c.g,c.b)
   g.dispose()
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  const o=new T.Mesh(g,mat);o.castShadow=shadow;return o
 }
 const wood='#9a6338',dark='#5d3b22',iron='#59646a',paper='#fbf1d8'
 // A cup with its drink as a separate surface, so the colour can change.
 function vessel(parts,r,h,y=.0,mat){
  const g=new T.Group(),top=new T.Mesh(new T.CircleGeometry(r,16),new T.MeshStandardMaterial({color:'#543',roughness:.2}))
  top.rotation.x=-PI/2;top.position.y=y+h;g.add(Array.isArray(parts)?build(parts,mat):parts,top);g.userData.liquid=top;return g
 }
 function drape(w,d,sag,tint,trim){
  // A blanket over the knees: a sheet that falls at the sides and the front.
  const g=new T.PlaneGeometry(w,d,14,12),p=g.attributes.position,col=[],a=new T.Color(tint),b=new T.Color(trim)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=-p.getY(i),flat=w*.34,front=d*.12
   // Lie flat over the thighs, then turn down at the sides and at the knees.
   const over=Math.max(0,abs(x)-flat),fall=sag?Math.max(0,z-front):0
   p.setXYZ(i,Math.sign(x)*(Math.min(abs(x),flat)+over*.28),-over*.94-fall*.93+.008*sin(x*31+z*9)+.03*(1-(x/flat)**2)*(over?0:1),Math.min(z,front)+fall*.3)
   const c=Math.round((x+w)*20)%6===0||Math.round((z+d)*20)%6===0?b:a;col.push(c.r,c.g,c.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals()
  const o=new T.Mesh(g,solid);o.castShadow=true;return o
 }
 let puff
 function steam(){
  if(!puff){const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),f=x.createRadialGradient(16,16,0,16,16,16);f.addColorStop(0,'rgba(255,255,255,.8)');f.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=f;x.fillRect(0,0,32,32);puff=new T.CanvasTexture(c)}
  const g=new T.Group();for(let i=0;i<4;i++)g.add(new T.Sprite(new T.SpriteMaterial({map:puff,transparent:true,depthWrite:false})));return g
 }
 const makers={
  titaniumMug:()=>vessel(actor.titaniumMug(),.057,.104),
  mug:()=>vessel([['cup','#f1e4c8',[0,.05,0],[.052,.1,.052]],['tube','#f1e4c8',[0,.006,0],[.042,.01,.042]],['ring','#f1e4c8',[.062,.05,0],[.026,.03,.03]],['ring','#b7532f',[0,.092,0],[.052,.052,.02],[PI/2,0,0]]],.047,.083),
  tin:()=>vessel([['cup','#bfc9c8',[0,.045,0],[.05,.09,.05]],['tube','#bfc9c8',[0,.005,0],[.041,.01,.041]],['ring','#7f8d8e',[.058,.047,0],[.022,.028,.02]]],.045,.074),
  bowl:()=>vessel([['cup','#46433d',[0,.042,0],[.072,.075,.072]],['tube','#2f2c28',[0,.006,0],[.034,.012,.034]],['ring','#6d675b',[0,.079,0],[.071,.071,.02],[PI/2,0,0]]],.064,.062),
  glass:()=>vessel([['cup','#e7f4f5',[0,.125,0],[.042,.075,.042]],['tube','#e7f4f5',[0,.05,0],[.005,.08,.005]],['tube','#e7f4f5',[0,.005,0],[.034,.008,.034]]],.036,.125,0,clear),
  iceglass:()=>{const g=vessel([['cup','#e7f7fa',[0,.065,0],[.043,.13,.043]],['tube','#e7f7fa',[0,.005,0],[.034,.01,.034]]],.038,.1,0,clear);g.add(build([['box','#f2fdff',[.012,.104,.006],[.026,.026,.026],[.4,.5,.2]],['box','#f2fdff',[-.015,.106,-.01],[.024,.024,.024],[.1,1,.5]],['tube','#e5694a',[.012,.14,-.012],[.004,.13,.004],[.2,0,-.24]]]));return g},
  cone:()=>build([['cone','#e7f7fa',[0,.03,0],[.05,.07,.05]],['ball','#f7fdff',[0,.085,0],[.06,.055,.06]],['ball','#e8556b',[0,.113,0],[.042,.033,.042]]]),
  spoon:()=>build([['tube','#cfd6d6',[0,.01,.0],[.004,.12,.004],[.9,0,0]],['ball','#f7fdff',[0,.05,.05],[.017,.012,.02]]]),
  nut:()=>build([['ball','#b06c35',[0,.0,.03],[.02,.018,.02]],['ball','#6d4023',[0,.015,.03],[.014,.01,.014]]]),
  snackbowl:()=>build([['cone','#3f7a6e',[0,.03,0],[.075,.06,.075]],...[0,1,2,3,4,5,6].map(i=>['ball',i%2?'#b06c35':'#d99a4d',[.04*cos(i*2.1),.065+(i%3)*.006,.04*sin(i*2.1)],[.021,.018,.021]])]),
  book:()=>{
   const g=new T.Group();g.add(build([...[-1,1].flatMap(j=>[['box','#7c2f2a',[.078*j,-.006,0],[.156,.012,.215],[0,0,.14*j]],['box',paper,[.075*j,.006,0],[.142,.016,.198],[0,0,.14*j]]]),...[-1,1].flatMap(j=>[0,1,2,3,4,5].map(i=>['box','#9a8a74',[.075*j,.0165,-.07+i*.026],[.1,.001,.004],[0,0,.14*j]]))]))
   const hinge=new T.Group(),leaf=build([['box',paper,[.07,0,0],[.138,.002,.196]]]);hinge.position.y=.02;hinge.add(leaf);g.add(hinge);g.userData.leaf=hinge;return g},
  notebook:()=>build([['box','#35605a',[0,0,0],[.17,.012,.22]],['box',paper,[0,.009,0],[.155,.008,.205]],...[0,1,2,3,4].map(i=>['box','#8d99a0',[-.01,.0135,-.07+i*.03],[.11-.02*(i%2),.001,.004]])]),
  pen:()=>build([['tube','#2c3e57',[0,.03,.02],[.005,.13,.005],[.6,0,-.25]],['tube','#d9b566',[0,-.025,-.016],[.003,.02,.003],[.6,0,-.25]]]),
  brush:()=>build([['tube',wood,[0,.02,.03],[.006,.2,.006],[1.05,0,0]],['ball','#d95f3b',[0,.075,.125],[.011,.011,.022],[-.5,0,0]]]),
  palette:()=>build([['tube','#b98249',[.05,.015,.03],[.1,.008,.075]],...['#d95f3b','#eec54a','#4b8f63','#4783a8','#f4ecd9'].map((c,i)=>['ball',c,[.05+.06*cos(i*1.1),.022,.03+.042*sin(i*1.1)],[.014,.006,.014]])]),
  fan:()=>build([['tube','#c99a55',[0,.0,.02],[.007,.15,.007]],['disc','#e8f0e2',[0,.15,.02],[.105,.095,1]],['disc','#4a90a0',[0,.14,.0215],[.06,.03,1]],['disc','#d95f3b',[.03,.185,.0215],[.02,.02,1]]]),
  leaf:()=>build([['ball','#cf5a27',[0,.09,.03],[.042,.055,.004]],['ball','#e08a35',[0,.1,.032],[.024,.035,.004]],['tube','#8b4a24',[0,.025,.03],[.003,.07,.003]]]),
  herb:()=>build([['tube','#5b7d3a',[0,.04,.03],[.003,.1,.003]],...[0,1,2,3].map(i=>['ball',i%2?'#7da14f':'#5f8a3f',[(i%2?1:-1)*.018,.045+i*.018,.03],[.02,.009,.006],[0,0,(i%2?1:-1)*.5]])]),
  petal:()=>build([['ball','#f6b6c6',[0,0,0],[.026,.005,.019]],['ball','#fde3ea',[.007,.003,0],[.014,.004,.011]]]),
  flake:()=>build([[ 'ball','#ffffff',[0,.03,.04],[.013,.013,.013]],['ball','#eaf6ff',[.025,.022,.055],[.009,.009,.009]],['ball','#ffffff',[-.02,.02,.02],[.009,.009,.009]]]),
  splash:()=>build([0,1,2,3,4,5,6].map(i=>['ball','#cfeefa',[.05*cos(i*2.4),.015+.03*abs(sin(i*3.1)),.05*sin(i*2.4)],[.0075,.012,.0075]]),clear,false),
  crumbs:()=>build([0,1,2,3,4,5].map(i=>['ball','#4d3423',[.03*cos(i*2.4),.02*i-.05,.03*sin(i*2.4)],[.009,.009,.009]])),
  chip:()=>build([['ring','#e8c08a',[0,0,0],[.014,.014,.02]]]),
  twig:()=>build([['tube','#c78f55',[0,.0,.02],[.012,.21,.012],[1.3,0,.1]],['ball','#e0b27a',[0,.028,.115],[.021,.011,.027]]]),
  knife:()=>build([['box',dark,[0,-.004,.01],[.016,.02,.075]],['box','#d5dcdc',[0,-.002,.085],[.004,.019,.08]]]),
  stick:()=>build([['tube','#76502f',[0,0,.33],[.009,.72,.007],[PI/2,0,0]]]),
  skewer:()=>build([['tube','#a77b48',[0,0,.3],[.006,.66,.006],[PI/2,0,0]],['ball','#f3e2c6',[0,0,.585],[.03,.03,.036]],['ball','#c98b4a',[0,.008,.615],[.025,.024,.02]],['ball','#f3e2c6',[0,0,.515],[.029,.029,.032]]]),
  yarnball:()=>build([['ball','#c65a4e',[0,.03,.03],[.058,.058,.058]],...[0,1,2,3].map(i=>['ring',i%2?'#e08a7a':'#a9443a',[0,.03,.03],[.057,.057,.03],[i*.8,i*1.1,0]])]),
  clay:()=>build([['cone','#a5785a',[0,.04,0],[.06,.08,.06]],['ring','#c29274',[0,.08,0],[.056,.056,.05],[PI/2,0,0]]]),
  cloth:()=>build([['box','#e6d9b8',[0,-.01,.02],[.07,.02,.1]]]),
  cloth2:()=>build([['box','#f4efe2',[0,.0,.0],[.34,.018,.24]],['box','#6fa3b8',[0,.0105,-.02],[.34,.003,.03]],['box','#6fa3b8',[0,.0105,.05],[.34,.003,.03]]]),
  coin:()=>build([['tube','#edc04e',[0,0,0],[.027,.005,.027]],['tube','#c78f24',[0,0,0],[.017,.0065,.017]]]),
  receiver:()=>build([['tube','#20201f',[0,.02,0],[.014,.17,.014],[.35,0,0]],['ball','#20201f',[0,.1,.0],[.03,.02,.03]],['ball','#20201f',[0,-.06,.03],[.03,.02,.03]]]),
  baton:()=>build([['tube','#f5ecd6',[0,.07,.05],[.004,.27,.004],[.8,0,0]],['ball',dark,[0,-.01,-.02],[.013,.013,.019]]]),
  piece:()=>build([['cone','#f4e6c6',[0,-.03,.035],[.012,.03,.018]],['ball','#f4e6c6',[0,-.008,.035],[.013,.013,.013]]]),
  pad:()=>build([['box','#ded8cc',[0,0,0],[.17,.024,.075]],['box','#2c2f33',[-.05,.014,0],[.035,.004,.011]],['box','#2c2f33',[-.05,.014,0],[.011,.004,.035]],['ball','#c8414b',[.04,.014,.01],[.01,.005,.01]],['ball','#c8414b',[.063,.014,-.006],[.01,.005,.01]]]),
  camera:()=>build([['box','#2d322d',[0,0,.05],[.12,.09,.06]],['tube','#838b93',[0,0,.1],[.034,.05,.034],[PI/2,0,0]],['tube','#152b34',[0,0,.127],[.027,.004,.027],[PI/2,0,0]]]),
  can:()=>build([['tube','#5c93a3',[0,-.06,.03],[.075,.13,.075]],['ring','#46727f',[0,.02,.03],[.06,.07,.05]],['tube','#5c93a3',[0,-.04,.14],[.013,.17,.013],[1.05,0,0]],['cone','#46727f',[0,.01,.22],[.034,.02,.034],[-2,0,0]]]),
  moth:()=>{const g=new T.Group();for(const j of [-1,1]){const w=build([['ball','#e9ddb7',[.026*j,0,0],[.026,.003,.018]]]);w.userData.side=j;g.add(w)}return g},
  blanket:()=>drape(.62,.78,1,'#a8483d','#efd9ab'),
  quilt:()=>drape(.8,1.1,0,'#3f6f78','#efd9ab'),
  steam
 }
 const used=new Set()
 function get(name,n){const key=name+n;let o=made[key];if(!o){o=made[key]=makers[name]();o.name='lounge-'+name;kit.add(o)}return o}
 const mouth=V(),mid=V()
 // list: what lounge.js asked for. show: 0..1 while hands change over.
 function frame(list,show,t,drink,pose){
  for(const o of used)o.visible=false
  used.clear()
  if(!list.length||show<=.02)return
  const R=actor.right.position,L=actor.left.position,count={}
  const extra=[]
  for(const p of [...list,...extra]){
   if(!makers[p.name])continue
   const titanium=p.name==='mug'&&drink.titanium
   const n=count[p.name]=(count[p.name]||0)+1,o=get(titanium?'titaniumMug':p.name,n)
   used.add(o);o.visible=true;o.rotation.set(0,0,0);o.scale.setScalar(Math.max(.02,show*(p.k==null?1:Math.max(.02,p.k))))
   const h=p.hand===1?L:R,m=p.hand||-1
   if(p.at==='mouth'){actor.mouth.getWorldPosition(mouth);actor.root.worldToLocal(mouth);o.position.copy(mouth).add(V(0,.0,.1))}
   else if(p.at)o.position.set(...p.at)
   else if(p.face){o.position.set(0,.3,-.735);o.rotation.set(PI+.12,0,0)}
   else if(p.lap){
    const lie=pose.slumber?.lie||0,hip=.909-.447*(pose.bendDown||0)-.786*(pose.seated||0)
    o.position.set(0,lie?.27:hip+(pose.seated>.6?.13:.105),lie?.32:-.15*(pose.bendDown||0)-.175*(pose.seated||0)+.3)
    if(pose.seated>.6)o.rotation.x=.12
   }else if(p.mid){o.position.copy(mid.copy(L).add(R).multiplyScalar(.5))}
   else o.position.copy(h).add(V(-m*.035,-.03,.05))
   switch(p.name){
    case 'mug':case 'tin':case 'glass':case 'iceglass':case 'bowl':
     o.rotation.x=-.95*(p.tip||0);o.rotation.z=p.sway||0;o.rotation.y=(p.spin||0)+(m>0?PI:0)
     if(p.mid)o.position.y-=.05
     if(p.at)o.rotation.y=1.2
     if(titanium){
      // Face the double handle out between cupped hands or towards the
      // holding hand. Keep the original mouth and table anchors.
      if(!p.at)o.rotation.y=p.mid?-PI/2:m<0?PI:0
      if(!p.mid&&!p.at)o.position.x-=m*.025
     }else o.scale.multiplyScalar(1.2)
     o.userData.liquid.material.color.set(p.name==='bowl'?'#7f9b3c':drink.color)
     if(p.steam&&(p.name==='bowl'||drink.hot)){const s=get('steam',9);used.add(s);s.visible=true;s.scale.setScalar(show);s.position.copy(o.position);s.position.y+=.1;drift(s,t)}
     break
    case 'steam':drift(o,t,p.at==='mouth'?1:0);break
    case 'book':
     if(p.face)break
     o.position.y+=.01;o.rotation.x=p.over?-1.75:.62;if(p.over)o.rotation.y=0
     if(p.over)o.rotation.x=PI-.05,o.position.y+=.0
     o.userData.leaf.rotation.z=.14+(PI-.28)*(p.turn||0);o.userData.leaf.visible=(p.turn||0)>.01;break
    case 'notebook':o.rotation.x=p.lap?.55:0;o.rotation.y=p.lap?0:.08;break
    case 'fan':o.rotation.set(-.25,m*.5,p.wag);break
    case 'leaf':case 'yarnball':o.rotation.y=p.spin||0;break
    case 'coin':o.rotation.x=p.spin;break
    case 'petal':
     if(p.fall!=null){const f=p.fall;o.position.y+=.03+f*.85;o.position.x+=.16*f*sin(t*2.6);o.position.z+=.1*f*cos(t*2);o.rotation.set(1.6*f*sin(t*3),t*f,1.2*f*cos(t*2.3))}
     break
    case 'splash':o.rotation.y=t*3;o.position.y+=.05+.02*sin(t*9);break
    case 'can':o.rotation.x=.45+.5*(p.tip||0);break
    case 'stick':case 'skewer':{
     const q=p.aim,dx=(q?.x??0)-o.position.x,dz=(q?.z??1)-o.position.z
     o.rotation.order='YXZ';o.rotation.set(-(p.lift||0),Math.atan2(dx,dz),p.spin||0);break}
    case 'clay':o.position.y-=.03;o.scale.y*=1+(p.squash||0);o.scale.x*=1-(p.squash||0);break
    case 'cloth2':o.scale.x*=Math.max(.42,1-.58*(p.fold||0));o.scale.y*=1+2*(p.fold||0);o.position.y-=.02;break
    case 'moth':for(const w of o.children)w.rotation.z=w.userData.side*(.2+.8*abs(sin(p.flap)));o.rotation.y=t*1.3;break
   }
  }
 }
 function drift(g,t,breath=0){
  g.children.forEach((q,i)=>{const u=(i/4+t*(breath?.9:.33))%1;q.position.set(.02*sin(t+i*2),.02+(breath?.05:.2)*u,.02*cos(t*.8+i)+(breath?.22*u:0));q.scale.setScalar(.04+.1*u);q.material.opacity=.36*sin(PI*u)})
 }
 function hide(){for(const o of used)o.visible=false;used.clear()}
 return {frame,hide,group:kit}
}
