// A jointed hiker, built in metres. +Z is forward; hands and feet solve to targets in body space.
// The bundled Three renderer increments its frame id between collecting
// meshes and drawing shadows. When a shadow pass is followed by a single
// direct render without lens effects it can skip that frame's skeleton upload.
// Clothing, limbs and the neck share one guard per rig, not per garment.
function camperSkinFrame(skeleton){
 let lastFrame=-1,lastVersion=-1
 return renderer=>{
  const frame=renderer.info.render.frame
  if(frame===lastFrame)return
  lastFrame=frame
  const texture=skeleton.boneTexture
  if(!texture)return
  if(texture.version===lastVersion)skeleton.update()
  lastVersion=texture.version
 }
}
function Camper(){
 const T=THREE,V=(...p)=>new T.Vector3(...p),pi=Math.PI,{sin,cos}=Math
 const materials={},geometries={}
 function group(parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g
 }
 function mesh(p,type,c,x,y,z,w,h,d){
  if(!geometries[type])geometries[type]=type==='ball'?new T.SphereGeometry(1,14,10):type==='box'?new T.BoxGeometry():type==='tuft'?new T.DodecahedronGeometry(1,0):new T.CylinderGeometry(type==='cone'?.76:1,1,1,12)
  const o=new T.Mesh(geometries[type],material(c))
  o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);o.castShadow=true;o.receiveShadow=true;return o
 }
 const oval=(...a)=>mesh(a[0],'ball',...a.slice(1)),box=(...a)=>mesh(a[0],'box',...a.slice(1)),tube=(...a)=>mesh(a[0],'tube',...a.slice(1))
 const root=group(),body=group(root),head=group(body,0,.622,.032),straps=group(body)
 const skin='#db9d79',hair='#382820',cap='#d1572e',coat='#3a7369',teal='#24453f',scarf='#ae5329',pants='#424b50',boot='#875737',strap='#302d28',cream='#f0dfbe',leather='#976237'
 // Tileable woven cloth, brushed leather and rough-grain timber. A shared seed keeps
 // finishes stable without touching the terrain generator or the simulation's random draws.
 let seed=701
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 function swatch(type){
  const size=192,data=new Uint8Array(size*size*4)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const a=x*2*pi/size,b=y*2*pi/size
   const fold=sin(6*a+1.6*sin(3*b+a))+.5*cos(14*a+4*b)
   const fleck=random()-.5
   let l
   if(type==='bark'){
    const grain=sin(28*a+2*sin(3*b+5*a)+.7*sin(12*a+b))
    l=193+27*grain+19*fold+74*fleck
   }else if(type==='hide')l=222+15*fold+45*fleck+9*sin(23*a+17*b)
   else{
    // Garment UVs wrap around the torso and cap, with the front at u=.5.
    // The sides and turned edges stay shaded when the weave mipmaps away.
    const panels=218+25*cos(2*a)-15*cos(b)
    const warp=sin(48*a)*cos(48*b),weft=cos(24*a-48*b)
    const diagonal=sin(6*b+2.6*sin(3*a+b)+.84*cos(8*a-2*b))
    const ridge=Math.max(0,diagonal)**6
    l=panels+12*fold+34*fleck+11*warp+10*weft-30*ridge+(x%16===0||y%16===0?12:0)
   }
   const v=Math.min(255,l),i=4*(x+y*size)
   data[i]=data[i+1]=data[i+2]=v;data[i+3]=255
  }
  const t=new T.DataTexture(data,size,size)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
  t.needsUpdate=true;return t
 }
 const fabric=swatch('cloth'),hide=swatch('hide'),bark=swatch('bark')
 function material(c){
  if(materials[c])return materials[c]
  const cloth=[cap,coat,teal,pants,scarf,strap,'#35424a','#2a534b','#45584d','#527c6e','#233038','#745039','#715137','#87613e','#40625b'].includes(c)
  const map=cloth?fabric:[boot,leather,'#855937','#ce8d3f'].includes(c)?hide:['#704127','#789132'].includes(c)?bark:null
  const metal=['#a19074','#b49362','#d0d8d3','#46525a','#978975','#c2d4cc','#527784','#cda96b','#465052'].includes(c)
  const roughness=metal?.38:c===skin?.62:map===hide?.59:cloth?.73:.87
  return materials[c]=new T.MeshStandardMaterial({color:c,map,bumpMap:map,bumpScale:map===bark?.012:map===hide?.004:.002,roughness,metalness:metal?.42:0})
 }
 // Bake fixed trim on each moving joint into vertex-coloured batches. No external model files.
 const dyedRanges=[]
 function batch(parent){
  const groups=new Map()
  for(const obj of parent.children){
   if(!obj.isMesh)continue
   const m=obj.material,key=[m.map?.id,m.metalness,m.roughness].join(',')
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(obj)
  }
  for(const objects of groups.values()){
   if(objects.length<2)continue
   const pos=[],normals=[],uv=[],colors=[],indices=[],ranges=[]
   for(const obj of objects){
    obj.updateMatrix()
    const g=obj.geometry.clone().applyMatrix4(obj.matrix),offset=pos.length/3,c=obj.material.color
    if(dyes.has(obj.material))ranges.push({mat:obj.material,start:offset,end:offset+g.attributes.position.count})
    pos.push(...g.attributes.position.array);normals.push(...g.attributes.normal.array)
    uv.push(...g.attributes.uv.array)
    for(let i=0;i<g.attributes.position.count;i++)colors.push(c.r,c.g,c.b)
    for(const i of g.index.array)indices.push(i+offset)
    obj.removeFromParent()
   }
   const g=new T.BufferGeometry(),attribute=(name,array,n)=>g.setAttribute(name,new T.Float32BufferAttribute(array,n))
   attribute('position',pos,3);attribute('normal',normals,3);attribute('uv',uv,2);attribute('color',colors,3)
   for(const range of ranges)dyedRanges.push({...range,color:g.attributes.color})
   g.setIndex(indices)
   const m=objects[0].material.clone();m.color.set(0xffffff);m.vertexColors=true
   const obj=new T.Mesh(g,m);obj.receiveShadow=obj.castShadow=true;parent.add(obj)
  }
 }
 const shade=new T.Mesh(new T.CircleGeometry(.225,32),new T.MeshBasicMaterial({color:0x1c2019,transparent:true,opacity:.26,depthWrite:false}))
 shade.rotation.x=-pi/2;shade.position.y=.015;root.add(shade)
 // Tapered elliptical sections give each garment a tailored profile. Clothing
 // keeps only a trace of its folds, so it reads as plainly as the face. Hats
 // and the pack hold their full texture.
 const stiff=new Set([head])
 function form(parent,c,rings,wrinkles=0){
  const o=cloth(parent,c,rings,wrinkles)
  if(!wrinkles)return o
  for(let p=parent;p;p=p.parent)if(stiff.has(p))return o
  const plain=cloth(parent,c,rings,0),v=V(),w=V()
  plain.removeFromParent()
  for(const name of ['position','normal']){
   const a=o.geometry.attributes[name],b=plain.geometry.attributes[name]
   for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i).lerp(w.fromBufferAttribute(b,i),.72)
    if(name==='normal')v.normalize()
    a.setXYZ(i,v.x,v.y,v.z)
   }
  }
  return o
 }
 function cloth(parent,c,rings,wrinkles){
  const shell=c===coat||c===pants||c==='#35424a'
  const g=new T.BufferGeometry(),pts=[],idx=[],uv=[],n=parent===head?48:shell?36:28
  if(shell){
   const rows=[]
   for(let k=1;k<rings.length;k++){
    const a=rings[k-1],b=rings[k],count=Math.ceil((b[0]-a[0])/(parent===body?.022:.045))
    for(let i=0;i<count;i++)rows.push(a.map((v,j)=>v+(b[j]-v)*i/count))
   }
   rings=[...rows,rings.at(-1)]
  }
  for(let k=0;k<rings.length;k++){
   let [y,w,d,z=0]=rings[k]
   for(let j=0;j<=n;j++){
    const a=2*pi*(j/n-.5),t=(y-rings[0][0])/(rings[rings.length-1][0]-rings[0][0])
    let q=1+wrinkles*(sin(5*a+k*.4)+.61*cos(9*a+k*.87))
    if(shell){
     // Fabric bunches at the waistband, elbow and boot top. Keep the
     // central zip and the joint openings smooth as the skeleton bends.
     const tension=parent===body?sin(a)**2*(1-t):.45+.55*t
     const fold=sin(9*pi*t+2.7*sin(a+.4)+1.3*cos(3*a-4*t))
     q=1+wrinkles*(.6*sin(5*a+4*t)+.33*cos(9*a+8*t)+tension*(1.35*fold-.63*fold*fold))
    }
    uv.push(j/n,t)
    pts.push(sin(a)*w*q,y+wrinkles*d*.61*cos(a*3+k),z+cos(a)*d*q)
    if(k>0&&j<n){
     let u=(k-1)*(n+1)+j,v=u+1
     idx.push(u,v,v+n+1,u,v+n+1,u+n+1)
    }
   }
  }
  for(let j=1;j<n-1;j++){
   const k=(n+1)*(rings.length-1)
   idx.push(0,j+1,j,k,k+j,k+j+1)
  }
  g.userData.columns=n+1
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
  for(let k=0;k<rings.length;k++){
   const a=k*(n+1),norm=g.attributes.normal
   const q=V().fromBufferAttribute(norm,a).add(V().fromBufferAttribute(norm,a+n)).normalize()
   norm.setXYZ(a,q.x,q.y,q.z);norm.setXYZ(a+n,q.x,q.y,q.z)
  }
  const o=new T.Mesh(g,material(c))
  o.receiveShadow=o.castShadow=true;parent.add(o);return o
 }
 function seam(p,c,r,...points){
  const curve=new T.CatmullRomCurve3(points.map(t=>V(...t)))
  const m=new T.Mesh(new T.TubeGeometry(curve,Math.max(8,points.length*3),r,6,false),material(c))
  p.add(m);m.castShadow=true;return m
 }
 oval(body,pants,0,.009,-.009,.177,.116,.128)
 // The throat widens into the jaw and the collar. The portrait paints it in the
 // skin of the current face.
 let neck=form(group(body),'#ce8c6b',[[.523,.06,.056,.004],[.565,.055,.053,.004],[.59,.053,.053,.006],[.612,.055,.056,.008],[.634,.055,.056,.011],[.655,.058,.057,.014],[.68,.063,.058,.012],[.705,.067,.058,.004]])
 neck.name='CamperNeck'
 const shellStart=body.children.length
 form(body,coat,[[-.026,.178,.121],[.015,.195,.137],[.04,.193,.135],[.078,.187,.12],[.119,.193,.137],[.154,.167,.12],[.217,.174,.129],[.265,.188,.133],[.324,.183,.143],[.42,.209,.137],[.476,.227,.118],[.51,.207,.111],[.56,.093,.081]],.027)
 form(body,teal,[[.482,.135,.115],[.525,.121,.111],[.583,.11,.099],[.591,.105,.097]],.04)
 // Gathered hood: a heavier rolled rim over the softer folds at the nape.
 form(body,'#2a534b',[[.332,.038,.025,-.132],[.345,.083,.048,-.128],[.382,.142,.074,-.124],[.424,.171,.085,-.118],[.451,.176,.078,-.126],[.486,.173,.084,-.125],[.513,.158,.077,-.114],[.536,.13,.066,-.096],[.558,.102,.042,-.078]],.033)
 form(body,teal,[[.449,.174,.081,-.127],[.467,.182,.092,-.125],[.487,.178,.09,-.124],[.503,.17,.083,-.121]],.015)
 seam(body,'#1b3b37',.004,[0,.335,-.159],[0,.373,-.196],[0,.418,-.21],[0,.451,-.209])
 seam(body,'#76a189',.003,[-.17,.49,-.143],[-.126,.466,-.192],[0,.456,-.217],[.126,.466,-.192],[.17,.49,-.143])
 for(const j of [-1,1]){
  seam(body,'#33645a',.005,[j*.016,.353,-.186],[j*.074,.389,-.195],[j*.138,.414,-.173],[j*.16,.434,-.155])
  seam(body,'#1b3b37',.006,[j*.212,.45,-.045],[j*.174,.39,-.088],[j*.117,.366,-.115],[j*.061,.36,-.134])
  seam(body,'#527c6e',.004,[j*.117,.355,-.115],[j*.142,.258,-.091],[j*.126,.159,-.084],[j*.153,.071,-.075],[j*.143,.014,-.095])
  seam(body,'#76a189',.002,[j*.19,.013,-.023],[j*.126,.018,-.108],[0,.014,-.142])
 }
 seam(body,scarf,.006,[-.018,.465,-.217],[-.012,.442,-.224],[0,.436,-.226],[.012,.442,-.224],[.018,.465,-.217])
 form(body,teal,[[-.022,.184,.131],[-.005,.194,.139],[.012,.197,.14]],.015)
 form(body,'#527c6e',[[.393,.21,.149],[.426,.226,.153],[.477,.243,.135],[.51,.222,.123],[.556,.128,.098]],.017)
 const zip=[[-.01,.136],[.04,.144],[.078,.13],[.119,.143],[.154,.129],[.217,.135],[.265,.142],[.324,.152],[.405,.154],[.477,.13],[.541,.121],[.58,.106]]
 seam(body,'#1b3b37',.009,...zip.map(([y,z])=>[0,y,z]))
 seam(body,'#978975',.0027,...zip.map(([y,z])=>[0,y,z+.007]))
 for(const j of [-1,1]){
  seam(body,'#294f46',.004,[j*.022,.39,.153],[j*.108,.4,.135],[j*.18,.42,.091],[j*.219,.467,.051])
  seam(body,'#76a189',.0016,[j*.022,.397,.155],[j*.108,.406,.136],[j*.18,.426,.092])
  seam(body,'#33645a',.006,[j*.126,.052,.105],[j*.151,.163,.064],[j*.155,.227,.059],[j*.175,.337,.052],[j*.199,.417,.072])
  seam(body,'#1b3b37',.008,[j*.144,.094,.094],[j*.113,.145,.103],[j*.078,.221,.124])
  box(body,'#cda96b',j*.079,.215,.132,.011,.026,.009).rotation.z=j*.42
 }
 const pocket=group(body,.088,.309,.127)
 pocket.rotation.y=.38
 box(pocket,'#315d56',0,0,0,.104,.125,.014)
 box(pocket,teal,0,.046,.011,.105,.022,.005)
 box(pocket,'#d48745',-.034,.028,.016,.011,.032,.009)
 seam(pocket,'#76a189',.0015,[-.046,.028,.009],[-.045,-.049,.009],[0,-.056,.01],[.045,-.049,.009],[.046,.028,.009])
 for(let i=0;i<13;i++){
  const t=i/12
  box(body,'#978975',.002*(i%2?1:-1),.243+.012*i,.149+.013*t,.009,.004,.003)
 }
 box(body,'#cda96b',0,.441,.155,.014,.036,.009)
 box(body,scarf,0,.415,.163,.009,.03,.007)
 for(const s of [-1,1]){
  seam(straps,strap,.029,[s*.158,.11,.058],[s*.149,.233,.084],[s*.132,.384,.116],[s*.151,.51,.054],[s*.141,.53,-.091],[s*.139,.36,-.161])
  box(straps,'#413f36',s*.136,.357,.139,.055,.067,.021).rotation.z=s*.12
  box(straps,'#978975',s*.136,.359,.152,.043,.01,.011)
 }
 seam(straps,strap,.013,[-.136,.335,.139],[0,.333,.154],[.136,.335,.139])
 box(straps,'#504d42',.021,.332,.162,.05,.031,.019)
 form(body,scarf,[[.565,.114,.11,.014],[.582,.12,.113,.014],[.598,.105,.104,.019],[.608,.099,.097,.016]],.042)
 seam(body,'#ce773e',.005,[-.111,.581,-.017],[-.072,.588,-.078],[.013,.584,-.101],[.084,.576,-.063],[.112,.589,-.01])
 seam(body,'#ce773e',.003,[-.106,.588,.046],[-.076,.577,.101],[.009,.587,.126],[.071,.599,.098],[.103,.583,.06])
 const shell=group(body)
 for(const piece of body.children.slice(shellStart,-1))shell.add(piece)
 const shortHair=group(head),longHair=group(head),plait=group(body)
 longHair.visible=plait.visible=false
 oval(shortHair,hair,0,.116,-.046,.085,.092,.073)
 for(let i=0;i<17;i++){
  const a=i*.18-1.44,x=.074*sin(a),z=-.036-.062*cos(a)
  const y=.104+random()*.012,h=.055+random()*.016,tilt=-.19*sin(a)+random()*.15
  const lock=oval(shortHair,[hair,'#412a20','#493025','#32221b'][i%4],x,y,z,.017,h,.021)
  lock.rotation.z=tilt
  // Sweep the outer layers towards the nape and taper their tips.
  const path=[[x-.008,.157,z-.014],[x+.004,.129,z-.02],[x+.008,.095,z-.02],[x-.007+h*tilt,y-h-.009,z-.008]]
  const curl=seam(shortHair,i%2?'#573727':'#301d17',.005,...path)
  const g=curl.geometry,p=g.attributes.position
  for(let row=0;row<=12;row++){
   const t=row/12,m=g.parameters.path.getPointAt(t)
   for(let j=0;j<7;j++){
    const n=row*7+j,v=V().fromBufferAttribute(p,n).lerp(m,t*t)
    p.setXYZ(n,v.x,v.y,v.z)
   }
  }
 }
 for(const j of [-1,1]){
  oval(shortHair,hair,j*.077,.132,.004,.012,.052,.035)
  for(let i=0;i<5;i++){
   const tone=['#43302a','#553427','#482f23','#39271f','#623b2c'][i]
   seam(longHair,tone,.012-i*.0014,[j*(.069+i*.003),.156,.051-.021*i],[j*(.084+i*.003),.098,.043-.022*i],[j*(.082+i*.003),.054,.041-.019*i],[j*(.091+i*.002),.02,.023-.012*i])
  }
  seam(longHair,'#513224',.004,[.058*j,.153,.083],[.071*j,.134,.077],[.079*j,.103,.053],[.069*j,.059,.069],[.071*j,.038,.058])
 }
 // Keep the target for eating and drinking on the moving jaw.
 const mouth=group(head,0,.046,.098)
 let aperture=1
 const classicCap=group(head)
 const crown=form(classicCap,cap,[[.148,.094,.113,-.005],[.163,.097,.115,-.005],[.201,.093,.11,-.008],[.229,.082,.095,-.008],[.247,.061,.07,-.009],[.26,.019,.025,-.01]],.018)
 tube(classicCap,'#8e3d1f',0,.157,-.005,.097,.013,.115)
 oval(classicCap,cap,0,.152,.113,.094,.009,.074).rotation.x=.125
 for(let j=0;j<6;j++){
  // Follow the wrinkled cloth itself so no stitching floats above the cap.
  const pos=crown.geometry.attributes.position,stride=pos.count/6,col=Math.round((j+.5)*(stride-1)/6)
  const panel=Array.from({length:6},(_,k)=>V().fromBufferAttribute(pos,k*stride+col))
  seam(classicCap,'#9d3e20',.0015,...panel.flatMap((v,k)=>k?[panel[k-1].clone().lerp(v,.5).toArray(),v.toArray()]:[v.toArray()]))
 }
 tube(classicCap,'#943d20',0,.262,-.01,.012,.006,.012)
 // Curved rear opening, canvas strap and small brass clasp.
 oval(classicCap,hair,0,.161,-.119,.041,.025,.006)
 seam(classicCap,'#8e3d1f',.003,[-.044,.155,-.112],[-.036,.178,-.116],[0,.189,-.121],[.036,.178,-.116],[.044,.155,-.112])
 seam(classicCap,cap,.006,[-.054,.157,-.104],[-.03,.157,-.122],[.01,.157,-.126],[.04,.157,-.116],[.054,.157,-.104])
 box(classicCap,'#cda96b',-.018,.157,-.13,.016,.016,.005)
 box(classicCap,'#8e3d1f',-.018,.157,-.133,.009,.008,.002)
 seam(classicCap,'#ffb873',.0011,[-.083,.151,.13],[-.058,.148,.166],[0,.145,.183],[.058,.148,.166],[.083,.151,.13])
 const badge=group(classicCap,0,.2,.109)
 badge.rotation.x=-.24
 tube(badge,'#eac07a',0,0,0,.022,.006,.022).rotation.x=pi/2
 tube(badge,teal,0,0,.003,.019,.004,.019).rotation.x=pi/2
 seam(badge,cream,.0017,[-.014,-.006,.006],[-.004,.007,.006],[.003,-.001,.006],[.008,.003,.006],[.014,-.006,.006])
 const pack=group(body,0,.278,-.217)
 stiff.add(pack)
 form(pack,'#715137',[[-.25,.119,.076],[-.223,.165,.098],[-.14,.176,.116],[-.088,.174,.112],[.078,.168,.119],[.178,.172,.102],[.219,.137,.086]],.034)
 form(pack,'#87613e',[[.122,.167,.128],[.153,.187,.138],[.222,.174,.12],[.25,.131,.081]],.022)
 oval(pack,'#855937',0,-.087,-.102,.137,.14,.051)
 for(const j of [-1,1]){
  seam(pack,strap,.014,[j*.1,.23,-.06],[j*.114,.134,-.116],[j*.108,-.03,-.139],[j*.104,-.187,-.114],[j*.089,-.23,-.077])
  box(pack,'#252729',j*.111,.076,-.141,.041,.053,.019)
  box(pack,'#a19074',j*.111,.072,-.151,.031,.009,.007)
  tube(pack,'#525040',.164*j,-.116,0,.045,.175,.07)
 }
 const roll=group(pack,0,.278,0)
 tube(roll,'#40625b',0,0,0,.066,.418,.066).rotation.z=pi/2
 for(const j of [-1,1])tube(roll,strap,j*.113,0,0,.069,.032,.069).rotation.z=pi/2
 // Both hand shapes share the same grip centre. The palm pad sits to the
 // outside of the shaft and the fingertips wrap around its far side.
 function makeHand(parent,side){
  const open=group(parent),fist=group(parent)
  const knuckle='#d69572',nail='#ecc0a3',pad='#d99874'
  oval(open,skin,0,.002,0,.029,.055,.044)
  oval(open,pad,-side*.014,-.007,.009,.021,.035,.028)
  oval(fist,skin,side*.022,-.003,-.007,.029,.052,.039)
  oval(fist,skin,side*.008,-.004,-.029,.036,.043,.026)
  for(let i=0;i<4;i++){
   const z=(i-1.5)*.019,length=[.051,.061,.067,.059][i]
   const radius=[.0087,.0095,.0101,.0098][i],y=z-.003
   oval(open,knuckle,side*.011,-.031,z,.013,.015,radius)
   oval(open,skin,-side*.001,-.034-length*.26,z,.012,length*.37,radius).rotation.z=-.23*side
   oval(open,skin,-side*.015,-.032-length*.68,z,.011,length*.29,radius).rotation.z=-.68*side
   oval(open,nail,-side*.013,-.037-length*.79,z,.003,.007,radius*.69).rotation.z=-.68*side
   oval(fist,knuckle,side*.035,y,.014,.014,radius+.001,.015)
   oval(fist,skin,side*.018,y,.029,.023,radius,.012).rotation.y=-side*.38
   oval(fist,skin,-side*.011,y,.031,.016,radius,.011).rotation.y=side*.38
   oval(fist,skin,-side*.026,y,.015,.011,radius,.017).rotation.y=side*.55
   oval(fist,nail,-side*.036,y,.014,.0019,radius*.64,.007).rotation.y=side*.46
  }
  oval(open,skin,-side*.025,.003,.035,.016,.036,.015).rotation.z=-.77*side
  oval(open,skin,-side*.046,-.021,.043,.013,.022,.012).rotation.z=-.47*side
  oval(fist,skin,-side*.018,.027,-.022,.024,.017,.022).rotation.z=-.48*side
  oval(fist,skin,-side*.034,.029,.002,.013,.014,.025).rotation.x=.32
  oval(fist,nail,-side*.046,.027,.013,.002,.008,.008)
  return {open,fist}
 }
 // Keep a lightweight transform for trim, rolled cuffs and clothing
 // selection. The cut itself is drawn only by the skinned panels.
 function pattern(mesh){
  const pivot=group(mesh.parent)
  pivot.scale.copy(mesh.scale);mesh.removeFromParent()
  pivot.geometry=mesh.geometry;pivot.material=mesh.material
  return pivot
 }
 const limbs=[]
 for(const side of [-1,1]){
  const upper=pattern(form(root,coat,[[-.668,.018,.022],[-.612,.056,.06],[-.52,.076,.079],[-.425,.081,.084],[-.292,.082,.085],[-.084,.076,.077],[.207,.072,.072],[.29,.079,.08],[.411,.066,.067],[.5,.065,.067]],.037))
  const elbow=pattern(oval(root,coat,0,0,0,.068,.067,.069))
  const fore=pattern(form(root,coat,[[-.5,.064,.065],[-.41,.068,.067],[-.282,.073,.07],[-.181,.066,.067],[.047,.066,.071],[.154,.057,.057],[.255,.066,.06],[.38,.049,.042]],.047))
  form(upper,'#2a534b',[[-.19,.085,.087],[-.174,.087,.09],[-.078,.081,.084],[-.055,.079,.081]],.01)
  form(upper,'#c29d60',[[-.119,.085,.088],[-.1,.085,.088]],.01)
  form(fore,teal,[[.293,.061,.057],[.32,.063,.061],[.435,.054,.052]],.03)
  form(fore,'#527c6e',[[.402,.057,.055],[.417,.056,.054]])
  const hand=group(root),palm=group(hand)
  const {open,fist}=makeHand(palm,side)
  fist.visible=false
  const thigh=pattern(form(root,pants,[[-.52,.077,.086],[-.33,.098,.108],[-.12,.092,.105],[.14,.087,.092],[.21,.081,.085],[.37,.079,.086],[.49,.069,.069]],.029))
  const knee=pattern(oval(root,pants,0,0,0,.074,.071,.078))
  const shin=pattern(form(root,'#35424a',[[-.49,.068,.071],[-.33,.079,.077],[-.29,.078,.078],[-.02,.073,.077],[.16,.062,.062],[.245,.069,.071],[.32,.061,.064],[.386,.066,.066],[.45,.059,.054]],.049))
  oval(knee,'#233038',0,0,.58,.94,1.13,.53)
  const foot=group(root)
  form(foot,boot,[[-.088,.066,.135,.046],[-.049,.071,.139,.047],[-.012,.065,.116,.028],[.039,.063,.082,.006],[.087,.069,.081,0]])
  form(foot,'#282725',[[-.117,.069,.142,.048],[-.096,.073,.147,.048],[-.081,.072,.14,.047]])
  tube(foot,'#41362b',0,.082,0,.073,.031,.087)
  tube(foot,'#a87d4f',0,.071,0,.074,.006,.088)
  oval(foot,'#493b31',0,-.064,.126,.065,.037,.07)
  for(let j=-1;j<=1;j+=2){
   seam(foot,'#563723',.004,[.048*j,.068,.061],[.045*j,.014,.095],[.042*j,-.028,.142])
   seam(foot,'#cfa86b',.002,[.058*j,.061,.041],[.061*j,.002,.075],[.049*j,-.033,.146])
   for(let l=0;l<4;l++){
    const y=.057-l*.022,z=.073+l*.017
    oval(foot,'#b49362',j*.041,y,z,.0065,.0065,.0065)
    seam(foot,'#e1bd83',.003,[j*.041,y,z],[0,y-.011,z+.029],[-j*.041,y-.022,z+.017])
   }
  }
  for(let j=0;j<5;j++)box(foot,'#272122',0,-.112,j*.046-.045,.102,.017,.022)
  const wrist=tube(root,teal,0,0,0,.05,.059,.05)
  // The wrist spans both sides of the cuff, including rolled-up sleeves.
  const joint=oval(root,skin,0,0,0,.029,.061,.032)
  joint.name=side<0?'RightWrist':'LeftWrist'
  limbs.push({side,upper,elbow,fore,hand,palm,open,fist,thigh,knee,shin,foot,wrist,joint})
 }
 const up=V(0,1,0)
 function segment(o,a,b){
  o.position.copy(a).lerp(b,.5);o.scale.y=a.distanceTo(b)+.037
  o.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())
 }
 // All lengths are in metres. Hinge angles measure flexion from a straight
 // chain. Keep a small bend at full reach so the pole cannot flip at lockout.
 const limits={knee:[5,150],elbow:[10,160],neck:[55,74,38],wrist:56,sole:[32,18]}
 const rad=pi/180,clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
 const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)}
 const reachAt=(len,deg)=>2*len*cos(rad*deg/2)
 const legReach=reachAt(.406,limits.knee[0])
 function bend(a,b,guide,len,range){
  const axis=b.clone().sub(a),d=axis.length()
  if(d<.00001)axis.set(0,-1,0)
  axis.normalize()
  const reach=clamp(d,reachAt(len,range[1]),reachAt(len,range[0]))
  if(d!==reach)b.copy(a).addScaledVector(axis,reach)
  guide.addScaledVector(axis,-guide.dot(axis))
  if(guide.lengthSq()<1e-8)guide.set(Math.abs(axis.x)<.9?1:0,0,Math.abs(axis.x)<.9?0:1).cross(axis)
  return a.clone().lerp(b,.5).addScaledVector(guide.normalize(),Math.sqrt(len*len-reach*reach*.25))
 }
 // The root can turn or accelerate independently of the walk cycle. Keep
 // contacts in the terrain's frame, never in the rotating pelvis frame.
 const gaitState={time:NaN,step:0,drop:0,position:V()}
 const terrainFrame={position:V(),rotation:new T.Quaternion(),scale:V()}
 function locateFeet(){
  // Encounter actors can be carried by a translating/turning parent.
  if(root.parent&&!root.parent.isScene){
   root.updateWorldMatrix(true,false)
   root.matrixWorld.decompose(terrainFrame.position,terrainFrame.rotation,terrainFrame.scale)
  }else{
   terrainFrame.position.copy(root.position);terrainFrame.rotation.copy(root.quaternion)
   terrainFrame.scale.copy(root.scale)
  }
 }
 const soleSamples=[[-.048,-.05],[.048,-.05],[-.048,.139],[.048,.139],[0,-.09],[0,.18]]
 const probe=V(),local=V(),headingQ=new T.Quaternion(),slopeQ=new T.Quaternion(),angles=new T.Euler()
 for(const l of limbs)l.plant={point:V(),rotation:new T.Quaternion(),cycle:null,weight:0}
 function fitSole(point,rotation,groundAt,scale){
  const x=point.x,z=point.z
  const h=(u,v)=>{
   probe.set(u,0,v).multiplyScalar(scale).applyQuaternion(rotation)
   return groundAt(x+probe.x,z+probe.z)??(point.y-.118*scale)
  }
  const pitch=clamp(-Math.atan2(h(0,.16)-h(0,-.08),.24*scale),-limits.sole[0]*rad,limits.sole[0]*rad)
  const bank=clamp(Math.atan2(h(.06,.04)-h(-.06,.04),.12*scale),-limits.sole[1]*rad,limits.sole[1]*rad)
  rotation.multiply(slopeQ.setFromEuler(angles.set(pitch,0,bank)))
  let y=-Infinity
  for(const [u,v] of soleSamples){
   probe.set(u,-.121,v).multiplyScalar(scale).applyQuaternion(rotation)
   const floor=groundAt(x+probe.x,z+probe.z)
   if(Number.isFinite(floor))y=Math.max(y,floor-probe.y)
  }
  // A cliff beside a boot is not a step onto its top.
  if(Number.isFinite(y))point.y=clamp(y,point.y-.31*scale,point.y+.31*scale)
 }
 function plantBoot(l,a,b,step,walk,groundAt,hike){
  const p=l.plant,phase=step/pi+(l.side<0?.5:-.5),cycle=Math.floor(phase/2),q=phase-2*cycle
  const scale=terrainFrame.scale.x,rot=l.foot.quaternion
  p.weight=0
  if(q>=1){p.cycle=null;return}
  const nominalZ=(hike?.stride??.33)*walk*(1-2*q)
  if(p.cycle!==cycle){
   p.cycle=cycle
   p.point.set(b.x,.118,nominalZ).multiplyScalar(scale).applyQuaternion(terrainFrame.rotation).add(terrainFrame.position)
   p.rotation.copy(terrainFrame.rotation).multiply(headingQ.setFromAxisAngle(up,l.side*.09))
   if(groundAt)fitSole(p.point,p.rotation,groundAt,scale)
   else if(hike){
    p.point.y+=clamp(hike.height(b.x,nominalZ),-.245,.30)*scale
    p.rotation.multiply(slopeQ.setFromEuler(angles.set(-Math.atan(hike.grade),0,0)))
   }
  }
  headingQ.copy(terrainFrame.rotation).invert()
  local.copy(p.point).sub(terrainFrame.position).applyQuaternion(headingQ).divideScalar(scale)
  headingQ.multiply(p.rotation)
  // Heel contact and toe-off blend back to the authored rolling motion.
  // Release an unreachable pivot instead of twisting a knee through a U-turn.
  const span=Math.hypot(local.x-a.x,local.z-a.z)
  const twist=2*Math.atan2(Math.abs(headingQ.y),Math.abs(headingQ.w))
  p.weight=smooth(q/.17)*smooth((1-q)/.23)*smooth(walk/.48)*
   (1-smooth((span-.49)/.18))*(1-smooth((twist-.78)/.57))
  b.lerp(local,p.weight);rot.slerp(headingQ,p.weight)
 }
 // Phase zero is the heel strike heard by footfall(). During support,
 // travel of the root exactly cancels travel of the sole. The ankle then
 // rolls around the toe before the knee carries the foot past the shin.
 function placeBoot(j,step,walk,hike,b){
  const q=((step/pi+(j<0?.5:-.5))%2+2)%2
  const swing=Math.max(0,q-1),hump=sin(pi*swing)**2
  const ease=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)}
  const roll=walk*(.51*(ease((q-.77)/.38)-ease((q-1.15)/.49))-
   .19*(1-ease(q/.17)+ease((q-1.55)/.34)))
  const pivot=roll<0?-.089:.184
  const dist=(hike?.stride??.33)*walk*(1-2*q+4*ease(swing))
  const effort=hike?.effort||0
  b.x+=j*(.042*effort+walk*(.017*hump-.021))
  b.z+=dist+.118*sin(roll)+pivot*(1-cos(roll))
  b.y+=pivot*sin(roll)+.118*(cos(roll)-1)+walk*hump*(.083+.027*cos(pi*swing)+(hike?.climb||0)*effort)
  const slope=hike?Math.atan(hike.grade):0
  if(hike)b.y+=Math.max(-.245,Math.min(.30,hike.height(b.x,b.z)))+.118*(1/cos(slope)-1)*walk
  return roll-slope*walk*(1-.56*hump)
 }
 // Work from the grip back to the shoulder. The collar can travel slightly
 // as the arm reaches, then the hand stops just short of full extension.
 // Keeping a bend at both limits prevents a sudden elbow inversion.
 function workArm(shoulder,hand,side,amount){
  const axis=hand.clone().sub(shoulder)
  const reach=axis.length()
  if(reach<.001)axis.set(side*.18,-.7,.65)
  axis.normalize()
  const slide=Math.min(.064,Math.max(0,reach-.622))*amount
  shoulder.addScaledVector(axis,slide)
  const d=Math.max(.167,Math.min(.648,reach-slide))
  hand.copy(shoulder).addScaledVector(axis,d)
  const along=(d*d+.309**2-.343**2)/(2*d)
  const across=Math.sqrt(Math.max(0,.309**2-along**2))
  // The elbow leads below and outside the ribs. Use a separate outward
  // component on a downward reach instead of crossing a pole at the hip.
  const guide=V(side*(.89+.24*Math.max(0,-side*axis.x)),-1.12,-.69+1.26*Math.max(0,axis.y-.41))
  guide.addScaledVector(axis,-guide.dot(axis))
  if(guide.lengthSq()<.0001)guide.set(side,0,0).addScaledVector(axis,-side*axis.x)
  return shoulder.clone().addScaledVector(axis,along).addScaledVector(guide.normalize(),across)
 }
 function sleeve(mesh,a,b){
  mesh.position.copy(a).lerp(b,.5);mesh.scale.y=a.distanceTo(b)+.037
  // Use the lateral axis for roll: a downward pointing sleeve is the
  // singular direction for setFromUnitVectors(+Y, arm).
  const y=b.clone().sub(a).normalize(),z=V(1,0,0).cross(y)
  if(z.lengthSq()<.0001)z.set(0,0,1).cross(y)
  z.normalize()
  const x=y.clone().cross(z)
  mesh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
 }
 const right=limbs[0].hand,tools={}
 // This pole is rooted at the ground contact, not parented to a swinging hand.
 const stick=group(root)
 stick.name='WalkingStick';stick.visible=false
 mesh(stick,'cone','#704127',0,.58,0,.026,1.14,.026)
 tube(stick,'#465052',0,.041,0,.022,.082,.022)
 tube(stick,'#d0d8d3',0,.086,0,.023,.012,.023)
 tube(stick,'#523426',0,.937,0,.027,.37,.027)
 for(let j=0;j<10;j++)tube(stick,j%3?'#96633e':'#bb8750',0,.77+j*.037,0,.029,.014,.029).rotation.z=.16
 oval(stick,'#bf874e',0,1.15,0,.032,.038,.032)
 let carbonPole
 function poleFinish(carbon){
  if(!!carbonPole?.visible===carbon)return
  if(!carbonPole){
   const g=carbonPole=group(stick),shaft='#202937',coral='#ff674c'
   g.name='CarbonPole'
   tube(g,'#465052',0,.043,0,.015,.086,.015)
   tube(g,shaft,0,.084,0,.055,.014,.055)
   tube(g,shaft,0,.438,0,.018,.721,.018)
   tube(g,coral,0,.687,0,.019,.205,.019)
   for(const y of [.334,.568,.795]){
    tube(g,'#465052',0,y,0,.024,.048,.024)
    tube(g,coral,0,y+.012,0,.025,.026,.025)
    tube(g,'#d0d8d3',0,y-.015,0,.025,.009,.025)
   }
   tube(g,shaft,0,.971,0,.029,.317,.029)
   for(let j=0;j<7;j++)tube(g,'#404a55',0,.852+.037*j,0,.031,.012,.031)
   oval(g,coral,0,1.138,0,.038,.039,.038)
   seam(g,shaft,.008,[0,1.126,0],[0,1.109,-.085],[0,.952,-.088],[0,1.067,-.026])
   batch(g)
  }
  for(const child of stick.children)child.visible=child===carbonPole?carbon:!carbon
 }

 // The hammer grip keeps its own leather colour when the boots are dyed.
 const grip=material(boot).clone()
 function tool(name){return tools[name]=group(right)}
 const axe=tool('axe')
 const sickle=tool('sickle')
 tube(sickle,'#916039',0,.204,0,.016,.594,.016)
 tube(sickle,'#45372f',0,.486,0,.019,.047,.019)
 for(let k=0;k<9;k++){
  const t=(k+.5)/9,a=t*1.73-.48
  const blade=box(sickle,k<6?'#748486':'#bac7bf',.17*(Math.sin(a)+.462),.496,.17*(.887-Math.cos(a)),.038,.007,.049-.044*t)
  blade.rotation.y=-a
 }
 tube(axe,'#704127',0,.193,0,.024,.694,.024)
 box(axe,'#46525a',0,.455,.043,.082,.133,.226)
 box(axe,'#d0d8d3',0,.455,.159,.066,.174,.048)
 const hammer=tool('hammer')
 hammer.name='ClawHammer'
 form(hammer,'#704127',[[-.069,.016,.019],[-.056,.019,.023],[.042,.016,.019],[.087,.013,.016],[.215,.012,.017],[.258,.015,.019],[.293,.013,.015]])
 tube(hammer,boot,0,-.002,0,.017,.104,.021).material=grip
 tube(hammer,'#a19074',0,.051,0,.017,.007,.021)
 tube(hammer,'#465052',0,.233,0,.017,.03,.022)
 // Forged cheek, neck and flat striking face at (0, .27, .088).
 box(hammer,'#465052',0,.27,-.001,.047,.049,.066)
 tube(hammer,'#46525a',0,.27,.049,.016,.042,.016).rotation.x=pi/2
 tube(hammer,'#978975',0,.27,.073,.022,.021,.022).rotation.x=pi/2
 tube(hammer,'#d0d8d3',0,.27,.0855,.021,.005,.021).rotation.x=pi/2
 for(const j of [-1,1]){
  const x=j*.0115
  box(hammer,'#46525a',x,.277,-.051,.022,.021,.049).rotation.x=-.18
  box(hammer,'#465052',x*1.14,.26,-.09,.018,.012,.048).rotation.x=-.63
  box(hammer,'#978975',x*1.17,.246,-.108,.016,.005,.012).rotation.x=-.66
 }
 const rod=tool('fish')
 tube(rod,'#7e451e',0,.76,0,.017,1.93,.017)
 tube(rod,strap,0,.035,0,.031,.36,.031)
 tube(rod,'#d99839',-.035,.121,0,.059,.069,.06).rotation.z=pi/2
 const bucket=tool('bucket')
 tube(bucket,'#527784',0,-.262,0,.151,.253,.15)
 tube(bucket,'#c2d4cc',0,-.151,0,.156,.024,.159)
 tube(bucket,'#6fd2ec',0,-.133,0,.137,.011,.137)
 for(let j of [-1,1])box(bucket,'#655338',j*.07,-.081,0,.021,.217,.023).rotation.z=j*.77
 const spoon=tool('spoon')
 tube(spoon,'#704127',0,-.105,0,.019,.416,.019)
 oval(spoon,'#704127',0,-.321,0,.045,.07,.026)
 for(let k=0;k<5;k++){
  const bite=tool('snack'+k)
  oval(bite,'#5c7c31',0,.045,0,.092,.047,.063)
  if(k===0)for(let j=0;j<4;j++)oval(bite,j%2?'#e34927':'#efb84a',.044*cos(j*1.6),.09,.03*sin(j*1.6),.037,.037,.037)
  else oval(bite,k===3?'#69406c':k===1?'#e8a339':'#a95b32',0,.111,0,.063,.098,.046)
 }
 // The stone pickaxe: a pointed head across the end of the handle.
 const pick=tool('pick')
 tube(pick,'#704127',0,.2,0,.019,.6,.019)
 for(const j of [-1,1]){
  const m=new T.Mesh(new T.ConeGeometry(.034,.22,6),material('#7d8683'))
  m.position.set(0,.447,j*.13);m.rotation.x=j*(pi/2+.14);m.castShadow=true;pick.add(m)
 }
 box(pick,'#7d8683',0,.455,0,.055,.066,.085);box(pick,'#a19074',0,.41,0,.05,.018,.05)
 // A round magnifier for the watching moments of a hobby (moment-view.js).
 const loupe=tool('loupe')
 tube(loupe,'#704127',0,.03,0,.013,.15,.013)
 tube(loupe,'#cda96b',0,.115,0,.011,.022,.011)
 const rim=new T.Mesh(new T.TorusGeometry(.055,.0085,8,28),material('#cda96b'))
 rim.position.y=.178;rim.castShadow=true;loupe.add(rim)
 const lens=new T.Mesh(new T.CircleGeometry(.05,24),new T.MeshStandardMaterial({color:'#dff4f5',transparent:true,opacity:.28,roughness:.05,metalness:.1,side:T.DoubleSide,depthWrite:false}))
 lens.position.y=.178;loupe.add(lens)
 const cup=tool('cup')
 tube(cup,cream,0,.048,.053,.076,.153,.075)
 tube(cup,'#874d26',0,.126,.053,.067,.007,.067)
 seam(cup,cream,.008,[-.071,.107,.053],[-.111,.099,.053],[-.12,.06,.053],[-.106,.024,.053],[-.071,.018,.053])
 // The tea break, coffee filter and drinking pose use the same shell.
 // Clone only its transform hierarchy. The actor keeps the shared batches.
 let mug
 function titaniumMug(){
  if(!mug){
   mug=group();mug.name='TitaniumMug'
   const body='#c2d4cc',edge='#d0d8d3',band='#527784'
   // Turn the profile back down inside the rim, ending at the inner floor.
   form(mug,body,[[0,.055,.055],[.005,.063,.063],[.115,.063,.063],
    [.118,.061,.061],[.118,.058,.058],[.011,.058,.058],[.008,.054,.054]])
   tube(mug,band,0,.014,0,.064,.011,.064)
   const lip=new T.Mesh(new T.TorusGeometry(.061,.0038,6,28),material(edge))
   lip.position.y=.117;lip.rotation.x=pi/2;mug.add(lip)
   box(mug,band,.062,.06,0,.008,.082,.042)
   for(const z of [-.013,.013]){
    seam(mug,edge,.0045,[.063,.097,z],[.1,.097,z],[.108,.083,z],[.108,.037,z],[.1,.025,z],[.063,.025,z])
    tube(mug,'#465052',.067,.06,z,.006,.079,.006)
   }
   batch(mug)
  }
  return mug.clone()
 }
 // The camp terminal pivots on the right grip. Local -Z is the lit screen.
 const tablet=tool('tablet'),display=group(tablet),fishLesson=group(display),trailLesson=group(display),diyLesson=group(display),gatherLesson=group(display),cookLesson=group(display)
 box(tablet,'#26333a',.143,.034,0,.291,.195,.019)
 box(tablet,'#46525a',.143,.034,.01,.281,.184,.006)
 box(tablet,'#275851',.143,.034,.014,.061,.051,.004)
 seam(tablet,'#e1ca8b',.003,[.121,.025,.017],[.14,.046,.017],[.15,.03,.017],[.158,.036,.017],[.165,.023,.017])
 for(const x of [.019,.035])oval(tablet,'#171e24',x,.109,.014,.006,.006,.002)
 box(display,'#092d43',.143,.034,-.01,.269,.168,.002)
 box(display,'#8bebdf',.143,.101,-.012,.243,.012,.001)
 for(let j=0;j<5;j++)box(display,'#d0eced',.084,.063-j*.019,-.012,.088-j%3*.018,.006,.001)
 box(display,'#5dcbe9',.143,-.034,-.012,.24,.007,.001)
 oval(fishLesson,'#72cdd7',.205,.026,-.013,.043,.022,.001)
 box(fishLesson,'#e2bd58',.159,.026,-.014,.017,.027,.001,0,.5)
 oval(fishLesson,'#032c3b',.23,.03,-.015,.004,.004,.001)
 box(diyLesson,'#fcbe68',.202,.026,-.013,.012,.083,.001).rotation.z=.45
 box(diyLesson,'#d3e9e8',.188,.062,-.014,.057,.021,.001).rotation.z=.45
 for(const side of [-1,1])oval(gatherLesson,'#8fe798',.2+.021*side,.045,-.014,.014,.031,.001).rotation.z=-.65*side
 box(gatherLesson,'#f3c65d',.2,.002,-.014,.008,.057,.001)
 // The little enamel pot matches the lesson card on the camp tablet.
 box(cookLesson,'#ff8559',.204,.013,-.014,.064,.031,.001)
 box(cookLesson,'#eee3c7',.204,.024,-.015,.089,.008,.001)
 oval(cookLesson,'#ffcf62',.204,.033,-.016,.034,.008,.001)
 for(const x of [.187,.204,.221])seam(cookLesson,'#eaf7e7',.0025,[x,.047,-.015],[x+.003,.055,-.015],[x-.003,.063,-.015],[x,.071,-.015])
 for(let j=0;j<4;j++){
  const x=j%2?.19:.224,y=j<2?.062:.009
  oval(trailLesson,'#e8c07f',x,y,-.013,.01,.018,.001).rotation.z=j%2?.35:-.35
 }
 // Sketchbook mode overlays the usual training screen. The lines grow
 // with the stylus so the same drawing can be seen from the player's eyes.
 const pad=group(tablet),strokes=[]
 box(pad,'#fff1cb',.143,.034,-.015,.268,.167,.002)
 const ink=(color,...points)=>strokes.push(seam(pad,color,.0021,...points.map(([x,y])=>[x,y,-.019])))
 ink('#587877',[.017,.031],[.07,.083],[.12,.05],[.165,.099],[.21,.068],[.265,.033])
 ink('#2f644d',[.017,.005],[.105,.009],[.173,.001],[.262,.005])
 ink('#b0492e',[.091,.009],[.137,.067],[.187,.004],[.091,.009])
 ink('#cf7539',[.137,.066],[.189,.061],[.229,.005],[.184,.005])
 ink('#96342a',[.119,.009],[.137,.042],[.149,.008])
 for(const [x,y] of [[.039,.029],[.068,.015],[.244,.012]]){
  ink('#326153',[x,y-.034],[x,y+.042],[x+.016,y+.003],[x-.016,y+.003],[x,y+.042])
 }
 oval(pad,'#ed9d40',.203,.086,-.018,.016,.016,.001)
 const touch=group(limbs[1].hand)
 oval(touch,skin,0,0,0,.036,.039,.041)
 for(let j=0;j<3;j++)oval(touch,skin,-.017+j*.017,-.025+.004*j,.025,.01,.025,.013).rotation.x=-.58
 seam(touch,skin,.009,[-.019,-.014,.021],[-.038,-.027,.039],[-.052,-.054,.055])
 oval(touch,skin,-.052,-.054,.055,.009,.009,.009)
 oval(touch,skin,-.028,-.003,-.023,.021,.012,.015)
 const bow=tool('bow')
 for(let j of [-1,1]){box(bow,leather,0,.25*j,-.109,.036,.57,.043).rotation.x=-.51*j;box(bow,cream,0,.23*j,-.28,.009,.49,.009)}
 const haul=group(body,0,.309,-.406),bundles={},poles=[]
 for(let kind of ['wood','bamboo','stone','fruit','fish','game']){
  const g=bundles[kind]=group(haul)
  if(kind==='wood'||kind==='bamboo'){
   const bamboo=kind==='bamboo'
   for(let j=0;j<3;j++){
    const pole=group(g,(j-1)*.126,.02,0);pole.rotation.z=-.43;poles.push(pole)
    if(bamboo){
     tube(pole,'#789132',0,0,0,.061,1.25,.061)
     tube(pole,'#bcc662',0,.625,0,.061,.01,.061)
     tube(pole,'#435321',0,.631,0,.046,.004,.046)
     for(const y of [-.48,-.18,.13,.46])tube(pole,'#bbc56a',0,y,0,.066,.025,.066)
    }else{
     const top=.4+random()*.11
     form(pole,'#704127',[[-.41,.054,.062],[-.278,.06,.07],[-.15,.062,.066],[0,.053,.054],[.23,.061,.06],[top,.056,.054]],.067)
     for(const sign of [-1,1])for(let band=0;band<3;band++){
      const d=.048-band*.013,y=sign===1?top:-.41
      tube(pole,band===1?'#bd8350':'#d9a66b',0,y+sign*.001*band,0,d,.003,d)
     }
     for(let n=0;n<3;n++){
      const a=n*.8-.9
      seam(pole,'#532f20',.003,[.048*sin(a),-.35,-.059*cos(a)],[.059*sin(a),-.19,-.067*cos(a)],[.048*sin(a),.046,-.054*cos(a)],[.062*sin(a),.26,-.053*cos(a)])
     }
    }
   }
   for(const n of [-1,1]){
    const wrap=group(g,.061*n,.133*n,-.008);wrap.rotation.z=-.43
    for(const y of [-.01,.005,.018])seam(wrap,y>0?'#c89b5f':'#dfb875',.008,[-.14,y,.068],[-.184,y,.005],[-.146,y,-.058],[.015,y,-.064],[.144,y,-.058],[.18,y,.004],[.136,y,.069])
    poles.push(wrap)
   }
  }else{
   box(g,'#ce8d3f',0,-.028,0,.41,.232,.166)
   for(const side of [-1,1]){
    box(g,strap,side*.142,-.028,-.087,.035,.229,.016)
    box(g,'#a19074',side*.142,.03,-.098,.042,.03,.009)
   }
   for(let j=0;j<4;j++)oval(g,kind==='game'?'#855840':kind==='stone'?'#8e8982':kind==='fish'?'#96beca':j%2?'#d44525':'#ffac11',j*.084-.123,.11,0,.066,kind==='fish'?.18:.069,.061)
  }
 }
 // A tied haul has two additional crossed strands and a knot on the outside.
 const lashing=group(haul)
 for(const side of [-1,1]){
  seam(lashing,'#d8b677',.011,[-.2,.125*side,.04],[-.205,.124*side,-.074],
   [-.13,.086*side,-.101],[0,0,-.112],[.13,-.086*side,-.101],[.205,-.124*side,-.074],[.2,-.125*side,.04])
  seam(lashing,'#b18d51',.009,[0,0,-.115],[side*.04,-.03,-.13],[side*.036,-.087,-.123])
 }
 oval(lashing,'#edcb8a',0,0,-.116,.029,.024,.018)
 lashing.visible=false
 // Preserve the original seam and panel contrast. Recolouring updates the existing
 // vertex buffers as well as the unbatched limbs, without extra draw calls.
 const dyes=new Map()
 function garment(part,base,tones){
  const luminance=material(base).color.getHSL({}).l
  for(const c of [base,...tones]){
   const mat=material(c)
   dyes.set(mat,{part,base,original:mat.color.clone(),ratio:mat.color.getHSL({}).l/luminance})
  }
 }
 garment('jacket',coat,[teal,'#2a534b','#527c6e','#1b3b37','#294f46','#76a189','#33645a','#315d56'])
 garment('pants',pants,['#35424a','#233038'])
 garment('cap',cap,['#8e3d1f','#9d3e20','#943d20','#ffb873'])
 garment('hairColor',hair,['#412a20','#493025','#32221b','#573727','#301d17','#43302a','#553427','#482f23','#39271f','#623b2c','#513224','#462d22','#523427','#38261e','#593829','#482c22'])
 garment('boots',boot,['#41362b','#a87d4f','#493b31','#563723'])
 // Sweep the plait across the shoulder. The nape follows the head, the lower
 // braid rides the jacket, so looking around doesn't swing it through the chest.
 oval(longHair,hair,0,.077,-.066,.095,.084,.065)
 for(let j=0;j<11;j++){
  const a=(j-5)*.25
  seam(longHair,j%2?'#462d22':'#523427',.013,[.077*sin(a),.137,-.012-.082*cos(a)],[.092*sin(a),.08,-.045-.078*cos(a)],[.078*sin(a)-.021,.031,-.048-.049*cos(a)],[-.092,.016,.001])
 }
 const strands=['#38261e','#593829','#482c22']
 for(let strand=0;strand<3;strand++){
  const nodes=[]
  for(let j=0;j<=22;j++){
   const t=j/22,a=t*10*pi+strand*2*pi/3
   nodes.push([-.114+.015*sin(a)*(1-.36*t)+.015*t,.572-.207*t,.104+.066*(1-(1-t)**3)+.009*cos(a*2)])
  }
  seam(plait,strands[strand],.011,...nodes)
 }
 tube(plait,'#c29d60',-.099,.363,.17,.019,.014,.019)
 oval(plait,hair,-.098,.34,.171,.014,.025,.013)
 const hairLink=group(plait)
 for(let i=0;i<4;i++)oval(hairLink,strands[i%3],i%2?.004:-.004,i*.25-.375,0,.023,.3,.02)
 if(typeof AvatarHair!=='undefined')for(const g of [shortHair,longHair,plait,hairLink])AvatarHair.prepare(g)
 for(const p of [shortHair,classicCap,lashing])batch(p)
 for(const p of [stick,body,longHair,plait,hairLink,pocket,head,badge,pack,roll,straps,touch,display,fishLesson,trailLesson,...limbs.flatMap(l=>[l.foot,l.open,l.fist,l.upper,l.fore]),...Object.values(tools),...poles,...Object.values(bundles)])batch(p)
 batch(shell)
 const styles=typeof AvatarHead==='function'?AvatarHead({head,group,material,form,oval,seam,box,tube,hair,cap,batch,shortHair,longHair,plait,hairLink}):null
 const portrait=typeof AvatarFace==='function'?AvatarFace(T,head):null
 // Apply surface maps once to the finished batches. A head and its polished
 // edge share UVs and one draw, separate from the handle and leather grip.
 if(globalThis.CampSurfaces){
  const finishes=new Set()
  for(const prop of [stick,axe,hammer,spoon,bucket]){
   for(const part of prop.children)if(part.isMesh)finishes.add(part.material)
  }
  for(const m of finishes){
   if(m.metalness){
    m.metalness=.71;m.roughness=.36
    CampSurfaces.detail(m,'steel',1)
   }else if(m.map===bark){
    m.bumpMap=null;m.roughness=.63
    CampSurfaces.detail(m,'wood',1)
   }
  }
 }
 display.traverse(obj=>{if(obj.isMesh)obj.material=new T.MeshBasicMaterial({vertexColors:true})})
 touch.visible=tablet.visible=false
 const nape=V(),tie=V(-.114,.572,.104)
 // Change clothing proportions, leaving all movement targets and tool mounts
 // in their original coordinate system.
 const torso=group(body)
 for(const mesh of [...body.children])if(mesh.isMesh||mesh===straps||mesh===pocket)torso.add(mesh)
 torso.add(shell)
 const dress=typeof AvatarClothes==='function'&&AvatarClothes({T,torso,shell,limbs,group,form,oval,box,tube,seam,material,batch,coat,teal,pants,skin,cream,leather})
 // Slim the sleeves and trousers to suit the head. Bones keep their length.
 const cuffs=limbs.flatMap(l=>[[l.upper,.77],[l.elbow,.77],[l.fore,.84],[l.wrist,.84],[l.thigh,.94],[l.shin,.94],[l.knee,.94]]).map(([obj,k])=>{
  const size=obj.scale.clone();size.x*=k;size.z*=k
  return [obj,size]
 })
 for(const l of limbs){l.foot.scale.set(.97,1,.97);l.palm.scale.setScalar(.96)}
 // Bathing wear: the rash guard above, knee-length shorts in the trouser
 // colour, bare shins and feet, and no cap. The saved outfit is untouched;
 // world.js switches this on only while bathing.
 const bare=material(skin),legParts=limbs.map(l=>({l,shin:l.shin.material,knee:l.knee.material,boots:[...l.foot.children]}))
 const calf=form(root,skin,[[-.49,.066,.068],[-.36,.068,.07],[-.2,.074,.077],[-.05,.073,.076],[.12,.063,.066],[.28,.053,.056],[.4,.048,.051],[.45,.049,.052]])
 calf.removeFromParent()
 for(const p of legParts){
  p.trousers=p.l.shin.geometry
  const sole=group(p.l.foot);sole.visible=false;p.sole=sole
  oval(sole,skin,0,-.07,.05,.05,.034,.1);oval(sole,skin,0,-.05,-.02,.045,.045,.05)
 }
 // Skeleton matrices are solved in camper space. Bind once per cut, then
 // stream only bone transforms; every garment shares one GPU bone palette.
 function makeRig(){
  const bones=[],inverse=[],I=new T.Matrix4(),frame=new T.Matrix4(),point=V(),one=V(1,1,1)
  const half=new T.Quaternion(),orientation=new T.Quaternion(),size=V()
  const down=new T.Quaternion().setFromAxisAngle(V(1,0,0),pi)
  function bone(name,parent,pivot=V()){
   const node=new T.Bone(),id=bones.length
   node.name=name;node.matrixAutoUpdate=false
   ;(parent?.node||root).add(node)
   bones.push(node);inverse.push(new T.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z))
   const back=new T.Matrix4()
   function move(at,q,scale=one){
    frame.compose(at,q,scale)
    if(parent)node.matrix.multiplyMatrices(parent.back,frame)
    else node.matrix.copy(frame)
    node.matrixWorldNeedsUpdate=true
    back.copy(frame).invert()
   }
   return {node,id,move,back}
  }
  const pelvis=bone('Pelvis'),chest=bone('Spine',pelvis,V(0,.37,0))
  const base=bone('Neck',chest,head.position),skull=bone('Head',base,head.position)
  const chains=[]
  for(const l of limbs)for(const arm of [false,true]){
   const side=l.side<0?'Right':'Left',len=arm?.326:.406
   const socket=arm?bone(side+'ShoulderCap',chest,V(0,-len,0)):null
   const top=bone(side+(arm?'Shoulder':'Hip'),arm?chest:pelvis,V(0,-len,0))
   const hinge=bone(side+(arm?'Elbow':'Knee'),top)
   const middle=bone(side+(arm?'SleeveFold':'TrouserFold'),top)
   const end=bone(side+(arm?'WristJoint':'Ankle'),hinge,V(0,len,0))
   const parts=arm?[l.upper,l.fore]:[l.thigh,l.shin]
   chains.push({l,arm,len,socket,top,hinge,middle,end,parts,skins:[]})
  }
  const skeleton=new T.Skeleton(bones,inverse),ensurePose=camperSkinFrame(skeleton)
  function weights(g,index,weight){
   g.setAttribute('skinIndex',new T.Uint16BufferAttribute(index,4))
   g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4))
  }
  function attach(parent,name,g,m,bind=I){
   const obj=new T.SkinnedMesh(g,m)
   obj.name=name;obj.castShadow=obj.receiveShadow=true
   // The same geometry can be standing, crawling or lying on its side.
   obj.frustumCulled=false
   obj.bind(skeleton,bind);obj.onBeforeRender=ensurePose;parent.add(obj)
   return obj
  }
  // Garment panels use different ring counts (bare calves, rolled sleeves).
  // Resample their circumference, closing both halves on the exact same
  // joint ring. A bisector bone there preserves volume in deep flexion.
  function panel(chain,distal){
   const {arm,parts,len,top,hinge,middle,socket,end}=chain,cut=parts[+distal]
   const g=cut.geometry,{position:p,uv}=g.attributes,cols=g.userData.columns
   const rows=p.count/cols,n=36,vertex=[],tex=[],tri=[],index=[],weight=[]
   const width=(arm?.051:.068)*parts[0].scale.x/(arm?.77:.94)
   for(let i=0;i<rows;i++){
    const seam=i===(distal?0:rows-1),offset=i*cols
    for(let j=0;j<=n;j++){
     const u=j/n,a=2*pi*(u-.5),f=u*(cols-1),k=offset+Math.min(cols-2,Math.floor(f)),mix=f-(k-offset)
     point.fromBufferAttribute(p,k).lerp(local.fromBufferAttribute(p,k+1),mix)
     let y=(point.y+(distal?.5:-.5))*(len+.037)
     if(seam)y=0
     if(arm&&distal)y-=.0185*smooth((y-.098)/.17)
     const edge=smooth(Math.abs(y)/.073)
     // Round the sleeve into the shoulder and tuck the cuff into the boot.
     const cap=arm&&!distal?smooth((-y-len+.115)/.185):0
     const tuck=!arm&&distal?smooth((y-len+.142)/.145):0
     const x=sin(a)*width,z=cos(a)*width
     vertex.push((x+(point.x*cut.scale.x-x)*edge)*(1-.17*tuck)-chain.l.side*.024*cap,
      y-.021*tuck,(z+(point.z*cut.scale.z-z)*edge)*(1-.17*tuck))
     tex.push(uv.getX(k)+(uv.getX(k+1)-uv.getX(k))*mix,uv.getY(k))
     const w=smooth(Math.abs(y)/(arm?.095:.119))
     const rim=cap+tuck
     index.push(middle.id,distal?hinge.id:top.id,(socket||end).id,0)
     weight.push(1-w,w*(1-rim),w*rim,0)
     if(i&&j){
      const v=i*(n+1)+j
      tri.push(v-n-2,v-n-1,v,v-n-2,v,v-1)
     }
    }
   }
   // Cap only the shoulder/hip and the cuff, never the shared hinge.
   const e=distal?(rows-1)*(n+1):0
   for(let j=1;j<n-1;j++)distal?tri.push(e,e+j,e+j+1):tri.push(0,j+1,j)
   const buf=new T.BufferGeometry()
   buf.setAttribute('position',new T.Float32BufferAttribute(vertex,3))
   buf.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
   buf.setIndex(tri);buf.computeVertexNormals()
   const normal=buf.attributes.normal
   for(let i=0;i<rows;i++){
    const start=i*(n+1)
    point.fromBufferAttribute(normal,start).add(local.fromBufferAttribute(normal,start+n)).normalize()
    for(const k of [start,start+n])normal.setXYZ(k,point.x,point.y,point.z)
   }
   const seam=distal?0:(rows-1)*(n+1)
   for(let j=0;j<=n;j++)normal.setXYZ(seam+j,sin(2*pi*(j/n-.5)),0,cos(2*pi*(j/n-.5)))
   weights(buf,index,weight)
   return buf
  }
  // Work in the original local UV space so recolouring a jacket or the
  // face does not need a second copy of the material or its colour buffer.
  function clothe(group,bind=I){
   for(const o of [...group.children]){
    o.updateMatrix()
    const to=new T.Matrix4().multiplyMatrices(bind,o.matrix)
    if(!o.isMesh){clothe(o,to);continue}
    if(o.isSkinnedMesh){o.bind(skeleton,to);o.onBeforeRender=ensurePose;continue}
    const g=o.geometry,index=[],weight=[],p=g.attributes.position
    for(let i=0;i<p.count;i++){
     const y=point.fromBufferAttribute(p,i).applyMatrix4(to).y
     const t=smooth((y-.025)/.36)
     index.push(pelvis.id,chest.id,0,0);weight.push(1-t,t,0,0)
    }
    weights(g,index,weight)
    const obj=attach(group,o.name,g,o.material,to)
    obj.position.copy(o.position);obj.quaternion.copy(o.quaternion);obj.scale.copy(o.scale)
    obj.visible=o.visible
    for(const child of [...o.children])obj.add(child)
    o.removeFromParent()
   }
  }
  const throat=neck.geometry,index=[],weight=[],p=throat.attributes.position
  for(let i=0;i<p.count;i++){
   const t=smooth((p.getY(i)-.556)/.128)
   // Quadratic falloff. The bottom row stays with the collar, the top
   // follows the jaw. The middle turns halfway without pinching the throat.
   index.push(chest.id,base.id,skull.id,0)
   weight.push((1-t)**2,2*t*(1-t),t*t,0)
  }
  weights(throat,index,weight)
  throat.addEventListener('dispose',()=>skeleton.dispose())
  const old=neck
  neck=attach(old.parent,old.name,throat,old.material);old.removeFromParent()
  function dressRig(){
   torso.updateMatrix()
   clothe(torso,torso.matrix)
   for(const c of chains)c.parts.forEach((part,i)=>{
    const old=c.skins[i],key=[part.geometry.id,part.scale.x,part.scale.z,c.parts[0].scale.x].join('/')
    if(old?.userData.cut===key){old.material=part.material;return}
    const g=panel(c,!!i)
    if(old){old.geometry.dispose();old.geometry=g;old.material=part.material}
    const obj=old||attach(root,(i?c.hinge:c.top).node.name+'Fabric',g,part.material)
    obj.userData.cut=key;c.skins[i]=obj
   })
  }
  function solve(){
   orientation.identity().slerp(body.quaternion,.76)
   pelvis.move(body.position,orientation)
   chest.move(point.set(0,.37,0).applyMatrix4(body.matrix),body.quaternion)
   point.copy(head.position).applyMatrix4(body.matrix)
   orientation.multiplyQuaternions(body.quaternion,head.quaternion)
   base.move(point,half.copy(body.quaternion).slerp(orientation,.5))
   skull.move(point,orientation,head.scale)
   for(const {arm,l,len,parts:[upper,lower],socket,top,hinge,middle,end} of chains){
    if(socket)socket.move(l.shoulder,orientation.copy(body.quaternion).multiply(down))
    const a=arm?l.shoulder:l.hip,b=arm?l.end:l.ankle,k=(arm?l.elbow:l.knee).position
    top.move(a,upper.quaternion,size.set(1,a.distanceTo(k)/len,1))
    hinge.move(k,lower.quaternion,size.set(1,k.distanceTo(b)/len,1))
    half.copy(upper.quaternion).slerp(lower.quaternion,.5)
    middle.move(k,half)
    if(!arm)l.knee.quaternion.copy(half).multiply(down)
    end.move(b,arm?l.palm.quaternion:orientation.copy(l.foot.quaternion).multiply(down))
   }
  }
  return {skeleton,chains,limits,dressRig,solve}
 }
 const rig=makeRig()
 // Narrow the shoulders more than the hem. Each garment is cut once, the first
 // time it is worn, together with the seams and straps that lie on it.
 function tailor(){
  root.updateMatrixWorld(true)
  const home=torso.matrixWorld.clone().invert(),shared=new Set(Object.values(geometries)),v=V()
  const ease=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x))
  torso.traverse(o=>{
   if(!o.isMesh||o.geometry.userData.cut)return
   if(shared.has(o.geometry))o.geometry=o.geometry.clone()
   const g=o.geometry,p=g.attributes.position
   g.userData.cut=true
   const to=home.clone().multiply(o.matrixWorld),back=to.clone().invert()
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(to)
    v.x*=.92-.04*ease(v.y/.3)-.05*ease((v.y-.3)/.19)
    v.applyMatrix4(back);p.setXYZ(i,v.x,v.y,v.z)
   }
   p.needsUpdate=true;g.computeBoundingSphere()
  })
 }
 function outfit(settings={}){
  const swim=!!settings?.swim
  if(swim)settings={...settings,headwear:'none',style:'swim'}
  const female=settings?.gender==='female'
  head.scale.setScalar(female?.97:1)
  const {classic,cap:showCap}=styles?.wear(settings)||{classic:true,cap:true}
  classicCap.visible=showCap
  portrait?.outfit(female,settings?.hairColor,showCap?1:settings?.headwear==='bucket'?2:settings?.headwear==='wide'?3:0)
  portrait?.neck(neck)
  shortHair.visible=classic
  longHair.visible=plait.visible=classic&&female
  torso.scale.set(female?.91:1,1,female?.893:.93)
  for(const [obj,size] of cuffs)obj.scale.set(size.x*(female?.93:1),obj.scale.y,size.z*(female?.95:1))
  for(const [mat,{part,base,original,ratio}] of dyes){
   const hex=settings?.[part]
   if(!/^#[0-9a-f]{6}$/i.test(hex)||hex===base)mat.color.copy(original)
   else{
    mat.color.set(hex).multiplyScalar(part==='hairColor'?1+.43*(ratio-1):ratio)
    for(const channel of ['r','g','b'])mat.color[channel]=Math.min(1,mat.color[channel])
   }
  }
  for(const {mat,start,end,color} of dyedRanges){
   const {r,g,b}=mat.color
   for(let i=start;i<end;i++)color.setXYZ(i,r,g,b)
   color.needsUpdate=true
  }
  if(dress)dress(settings?.style)
  tailor()
  for(const p of legParts){
   p.l.shin.geometry=swim?calf.geometry:p.trousers
   p.l.shin.material=swim?bare:p.shin;p.l.knee.material=swim?bare:p.knee
   if(swim){p.l.shin.scale.x*=.8;p.l.shin.scale.z*=.8;p.l.knee.scale.x*=.85;p.l.knee.scale.z*=.85}
   for(const c of p.l.knee.children)c.visible=!swim
   for(const c of p.boots)c.visible=!swim
   p.sole.visible=swim
  }
  rig.dressRig()
 }
 outfit()
 // One shot in normalized time. Pivot on the toes until the knees touch
 // down, then keep the shins still as the hips settle and the hands brace.
 function collapsePose(u){
  function ease(a,b){
   const v=Math.max(0,Math.min(1,(u-a)/(b-a)))
   return v*v*(3-2*v)
  }
  const falter=ease(0,.24),drop=ease(.23,.51),impact=ease(.46,.54)-ease(.54,.66)
  const fold=ease(.54,.8),sink=ease(.75,1),reach=ease(.33,.65)
  const boot=.09*falter+.91*drop
  const ankleY=.118*cos(boot)+.19*sin(boot),ankleZ=.19*(1-cos(boot))+.118*sin(boot)
  const shin=.22+.31*falter+1.38*drop,thigh=.22+.36*falter+.05*drop+.12*impact+.24*fold+.02*sink
  const kneeY=ankleY+.405*cos(shin),kneeZ=ankleZ+.405*sin(shin)
  const hip=kneeY+.405*cos(thigh),forward=kneeZ-.405*sin(thigh)
  const sway=sin(2*pi*falter)*.065-.08*impact+.045*fold
  body.position.set(.035*sway,hip,forward)
  body.rotation.set(.28*falter+.17*drop+.21*impact+.76*fold+.36*sink,-.09*falter+.17*fold,sway)
  head.rotation.set(.32*falter+.17*impact-.16*reach+.29*sink,-.18*falter-.14*fold,-sway-.09*sink)
  aperture=1-.97*ease(.1,.45)
  return {boot,ankleY,ankleZ,kneeY,kneeZ,hip,forward,reach,drop,fold,
   brace:[ease(.51,.73),ease(.56,.79)]}
 }
 const gait={time:NaN,phase:0,x:0,z:0},contact=V()
 function footfall(t,step,walk,hike,load){
  // The player is mounted directly on the scene. An encountered hiker is
  // nested in a group. Keep the player's steps audible in first person too.
  if(!(walk>.05)||!root.parent?.isScene||typeof CampAudio==='undefined'){
   gait.time=NaN
   return
  }
  const {x,z}=root.position,dt=t-gait.time,advance=step-gait.phase
  const moved=(x-gait.x)**2+(z-gait.z)**2
  // placeBoot starts the support phase at pi/2 + n*pi, including climbs.
  const land=Math.floor(step/pi+.5),previous=Math.floor(gait.phase/pi+.5)
  gait.time=t;gait.phase=step;gait.x=x;gait.z=z
  // A seek, pause, blocked walk or reset must not play missed steps. At a low
  // frame rate only the foot touching the ground in this frame can sound.
  if(!(dt>0&&dt<.5&&advance>0&&advance<2*pi&&land>previous&&moved>1e-9&&moved<4))return
  const side=land%2?1:-1,foot=limbs[side===1?1:0].foot
  contact.copy(foot.position).multiply(root.scale).applyQuaternion(root.quaternion).add(root.position)
  const speed=Math.sqrt(moved)/dt,downhill=Math.max(0,-(hike?.grade||0))
  const weight=Math.min(1,walk*(.51+.08*Math.min(5.5,speed)+(load?.1:0)+.22*downhill))
  CampAudio.foot(side,contact.x,contact.z,weight)
 }
 function pose(t,{walk=0,step=t*10,grounded=shade.visible,groundAt,bendDown=0,seated=0,chair=0,lesson=2,sketch=0,lean=0,look=0,focus=0,leftHand,rightHand,tool='',angle=0,load='',hat=false,hike,collapse,slumber,mouth:open=0,rightPalm,leftPalm,atMouth,
  work,shift=0,forward=0,twist=0,roll:tilt=0,workAim,footing,rightGrip=0,leftGrip=0,haulMode=0,bliss=0,eyesClosed=0,
  legs,elbows,slant=0,swivel=0,cock=0,balance=0,reachForward=0,seatFloor=0,kitchenHands,after}={}){
  const fall=collapse==null?null:collapsePose(collapse)
  const working=work!=null&&!fall&&!slumber&&!hike
  work=working?Math.max(0,Math.min(1,work)):0
  if(fall){walk=bendDown=seated=chair=0;leftHand=rightHand=hike=null;tool=load=''}
  const {drop=0,fold=0}=fall||{}
  shade.position.z=.37*drop+.31*fold
  shade.scale.set(1+.52*fold,1+.61*drop+1.24*fold,1)
  const pole=hike?.pole
  stick.visible=!!pole&&pole.brace>.03
  poleFinish(stick.visible&&!!pole.carbon)
  if(!fall){
   // A fast downstroke, then a slower return. Vary the time between blinks.
   const beat=(t+.38*sin(t*.92)+.16*sin(t*1.63))%4.27-3.1
   const x=Math.min(1,Math.abs(beat)/(beat<0?.09:.148))
   aperture=.05+.95*x*x*(3-2*x)
  }
  if(slumber)aperture*=1-.98*slumber.closed
  if(eyesClosed||bliss)aperture*=Math.max(.05,1-.95*eyesClosed-.16*bliss)
  straps.visible=pack.visible=!!load
  roll.visible=false
  if(tool==='flask'&&!tools.flask){
   const bottle=tools.flask=group(right)
   bottle.name='VacuumFlask'
   const coat='#267973',steel='#b4c8ca',boot='#223d42'
   form(bottle,coat,[[-.157,.042,.042],[-.15,.052,.052],[.067,.052,.052],[.088,.036,.036]]).position.z=.044
   tube(bottle,boot,0,-.149,.044,.054,.024,.054)
   tube(bottle,steel,0,.088,.044,.039,.014,.039)
   tube(bottle,boot,0,.103,.044,.042,.019,.042)
   tube(bottle,steel,0,.121,.044,.031,.023,.031)
   tube(bottle,'#122e34',0,.133,.044,.025,.002,.025)
   seam(bottle,'#dd682e',.005,[.038,.099,.043],[.081,.049,.065],[.073,-.037,.066],[.04,.082,.037])
   batch(bottle)
  }
  if(tool==='titaniumMug'&&!tools.titaniumMug){
   const g=tools.titaniumMug=group(right),shell=titaniumMug()
   shell.rotation.y=pi;shell.scale.setScalar(1.22);shell.position.set(.076,-.021,.053)
   tube(shell,'#93a04a',0,.103,0,.057,.003,.057)
   g.add(shell)
  }
  for(const k in tools)tools[k].visible=k===tool
  touch.visible=tablet.visible
  limbs[1].palm.visible=!touch.visible
  fishLesson.visible=lesson===2
  trailLesson.visible=lesson===3
  diyLesson.visible=lesson===4
  gatherLesson.visible=lesson===5
  cookLesson.visible=lesson===6
  pad.visible=lesson===7
  if(pad.visible)strokes.forEach((line,j)=>{
   const count=line.geometry.index.count
   line.geometry.setDrawRange(0,Math.min(count,Math.max(0,Math.floor((sketch*strokes.length-j)*count/3)*3)))
  })
  if(tools[tool])tools[tool].rotation.x=angle
  for(const k in bundles)bundles[k].visible=load===k||load==='mixed'&&['wood','stone'].includes(k)
  bundles.stone.position.y=load==='mixed'?-.23:0
  const extra=haulMode>1&&(load==='wood'||load==='stone')
  lashing.visible=extra&&haulMode===3
  lashing.rotation.z=load==='wood'?-.43:0
  haul.scale.setScalar(extra?(haulMode===3?1.2:1.12):1)
  if(extra)lean+=walk*(haulMode===3?.06:.11)
  const wave=sin(t*2.08+.17*sin(.8*t)),hip=.909-bendDown*.447-seated*.786-walk*(.014+.036*sin(step)**2)
  const stridePhase=walk*sin(step),support=walk*cos(step),swingScale=extra?.63:1
  if(!fall){
   const breath=1-.68*work
   const idle=(1-walk)*(1-work)*(1-bendDown)*(1-seated)
   const sway=idle*.018*sin(.78*t+.24*sin(t*.57))
   body.position.set(sway-.033*support+work*shift+balance,hip+.005*wave*breath,-.15*bendDown-.175*seated+work*forward+reachForward)
   const turn=.119*walk*sin(step-.17)*swingScale
   body.rotation.set(lean+.085*walk+.014*wave*breath+.018*walk*sin(step*2-.3),turn+work*twist,
    .027*support+.38*sway+work*tilt)
   head.rotation.set(focus-lean*.56+.018*wave*breath-.049*walk-.015*walk*sin(step*2-.52),
    look+.058*sin(t*.86)*breath-.74*turn,.023*cos(t*1.16)*breath-.022*support)
   if(work&&workAim){
    const view=V(...workAim).sub(body.position).applyQuaternion(body.quaternion.clone().invert()).sub(head.position)
    const pitch=Math.atan2(.106-view.y,Math.hypot(view.x,view.z))
    const turn=Math.atan2(view.x,Math.max(.15,view.z))
    head.rotation.x+=work*(Math.max(-.42,Math.min(.68,pitch*.72))-head.rotation.x)
    head.rotation.y+=work*(Math.max(-.55,Math.min(.55,turn*.69))-head.rotation.y)
    head.rotation.z-=work*tilt*.7
   }
  }
  const {lie=0,stretch=0,settle=0}=slumber||{}
  if(slumber){
   // Pivot at the hips. The head rests slightly raised as the shoulders
   // rise and fall. Keep the legs articulated independently of the torso.
   body.position.lerp(V(0,.137,-.015),lie)
   body.rotation.y*=1-lie;body.rotation.z*=1-lie
   body.rotation.x+=(-1.55+.023*(slumber.breath??sin(t*3.9))-body.rotation.x)*lie
   head.rotation.x+=(.14-head.rotation.x)*lie
   head.rotation.y+=.23*lie
   shade.scale.set(1+lie,1+2.85*lie,1)
  }
  // Lounging (lounge.js): lean to one side, turn at the waist, tip the head.
  if(!fall&&(slant||swivel||cock)){
   body.rotation.y+=swivel;body.rotation.z+=slant
   head.rotation.y-=swivel*.5;head.rotation.z+=cock-slant*.6
  }
  for(const [i,key] of ['x','y','z'].entries()){
   const max=limits.neck[i]*rad
   head.rotation[key]=clamp(head.rotation[key],-max,max)
  }
  styles?.sway(t,step,walk)
  if(plait.visible){
   head.updateMatrix()
   nape.set(-.092,.016,.001).applyMatrix4(head.matrix)
   segment(hairLink,nape,tie)
   hairLink.scale.y=nape.distanceTo(tie)
  }
  mouth.position.y=.046-.005*open
  portrait?.pose(t,aperture,open,look,focus,work,bliss)
  const stepping=walk>.001&&grounded&&!fall&&!slumber&&!seated&&!chair&&!legs&&!work
  if(stepping)locateFeet()
  const dt=t-gaitState.time
  const reset=!stepping||!(dt>=0&&dt<.55)||Math.abs(step-gaitState.step)>pi||
   gaitState.position.distanceToSquared(terrainFrame.position)>.8**2
  let lower=0
  for(const l of limbs){
   const j=l.side,stride=stridePhase*j
   const a=body.position.clone().add(V(.088*j,0,.013*stride))
   const b=V((.104+.115*seated)*j,.118,(hike?0:.092*j*bendDown)+.446*seated+.265*chair)
   if(chair){
    b.y+=seatFloor
    b.x+=j*.041*chair
    b.z+=chair*(.055-.057*j)
   }
   const pitch=walk?placeBoot(j,step,walk,hike,b):0
   let stance=0
   if(work&&!seated){
    // Step into a staggered stance. From here the pelvis moves over two
    // planted boots; changing knee flexion cannot drag either heel.
    a.copy(body.position).add(V(.088*j,0,0).applyAxisAngle(up,work*twist*.23))
    const stepIn=Math.max(0,Math.min(1,2*work-(j>0?1:0)))
    stance=stepIn*stepIn*(3-2*stepIn)
    b.x+=j*.062*stance
    b.z+=(j*.112-b.z)*stance
    b.y+=.036*sin(pi*stance)+(footing?.(b.x,b.z)||0)*stance
   }
   if(slumber){
    a.copy(body.position);a.x+=.088*j
    b.lerp(V(j*.128,.102,.789-.013*j),lie)
   }
   const knee=V(j*(.19+.28*seated-.35*lie+.18*work),seated,1-.86*seated)
   // Lounging places each foot and turns each knee: on a stool, crossed,
   // tucked in or stretched out. [x,y,z,weight,pitch,knee x,y,z]
   const rest=!fall&&legs&&(j<0?legs.right:legs.left)
   if(rest){
    b.lerp(V(rest[0],rest[1],rest[2]),rest[3])
    b.sub(a).clampLength(.2,.8).add(a)
    knee.lerp(V(rest[5],rest[6],rest[7]),rest[3])
   }
   l.foot.rotation.set(pitch,j*(.09+.11*stance),0,'YXZ')
   if(slumber)l.foot.rotation.x-=1.33*lie
   if(rest)l.foot.rotation.x+=(rest[4]-l.foot.rotation.x)*rest[3]
   if(reset){l.plant.cycle=null;l.plant.weight=0}
   if(stepping){
    plantBoot(l,a,b,step,walk,groundAt,hike)
    const available=legReach**2-(a.x-b.x)**2-(a.z-b.z)**2
    lower=Math.max(lower,a.y-b.y-Math.sqrt(Math.max(0,available)))
   }
   l.hip=a;l.ankle=b;l.pole=knee
  }
  // Resolve both legs before positioning the spine, eyes and hands. Drop
  // just enough to reach the lower boot; ease back up as support changes.
  gaitState.drop=Math.min(.23,Math.max(lower,reset?0:gaitState.drop-dt*.78))
  gaitState.time=stepping?t:NaN;gaitState.step=step;gaitState.position.copy(terrainFrame.position)
  body.position.y-=gaitState.drop
  body.updateMatrix()
  if(atMouth&&!fall){
   head.updateMatrix()
   atMouth(mouth.position.clone().applyMatrix4(head.matrix).applyMatrix4(body.matrix))
  }
  for(const l of limbs){
   const {side:j,hip:a,ankle:b,pole:knee}=l
   a.y-=gaitState.drop
   const k=bend(a,b,knee,.406,limits.knee)
   if(fall){
    a.set(j*.088,fall.hip,fall.forward)
    b.set(j*.104,fall.ankleY,fall.ankleZ)
    k.set(j*(.113+.05*fall.drop),fall.kneeY,fall.kneeZ)
   }
   sleeve(l.thigh,a,k);sleeve(l.shin,k,b);l.knee.position.copy(k);l.foot.position.copy(b)
   if(fall)l.foot.rotation.x=fall.boot
   const shoulder=V(.181*j,.467,0).applyMatrix4(body.matrix)
   // The upper arm leads the wrist. Keep the elbow a little more flexed
   // as it comes forward, with a shorter swing under a pack.
   const arc=-j*walk*sin(step-.23)*swingScale
   const sweep=.135+.48*arc+.034*wave
   const length=.606-.038*Math.max(0,arc)
   const target=shoulder.clone().add(V(j*(.056+.018*walk),-length*cos(sweep),length*sin(sweep)))
   target.lerp(shoulder.clone().add(V(.06*j,-.48,.205)),bendDown)
   const gesture=j===-1?rightHand:leftHand
   if(gesture)target.lerp(V(...gesture),gesture[3]??1)
   const guide=V(j*(.48+.19*walk),-.74,-1),elbow=elbows&&(j<0?elbows.right:elbows.left)
   if(elbow)guide.lerp(V(elbow[0],elbow[1],elbow[2]),elbow[3]??1)
   // Free arms keep their own gesture while lying down, within reach.
   if(legs&&!fall){
    target.sub(shoulder)
    // Sweep around the shoulder on the way from the lap to a folded
    // resting position. A straight interpolation can cross the joint.
    if(!slumber){
     // On a recline, bring the hands up past the face before putting
     // them behind the head. A direct path goes through the shoulder.
     if(elbow&&gesture){
      const w=gesture[3]??1
      const arc=Math.min(1,Math.max(0,elbow[1]*3))*w*w*(1-w)
      target.z+=1.24*arc
      target.y+=.72*arc
     }
     const tuck=Math.min(1,Math.max(0,(.345-target.length())/.26))
     target.z+=.172*tuck*tuck
     target.y-=.072*tuck*tuck
    }
    target.clampLength(.12,.622).add(shoulder)
   }
   if(slumber&&!slumber.free){
    target.lerp(V(j*.317,.086,-.198),settle)
    target.lerp(V(j*.134,.323,-.177+.08*j),lie)
    target.lerp(shoulder.clone().add(V(j*.196,.54,.136)),stretch)
    target.sub(shoulder).clampLength(0,.629).add(shoulder)
    guide.lerp(V(j*.67,.07,.67),lie)
   }
   if(fall){
    const brace=fall.brace[j<0?0:1]
    target.copy(shoulder).add(V(j*(.04+.12*fall.reach),-.604+.19*fall.reach,.086+.25*fall.reach))
    target.lerp(V(j*.255,.065,1.05-j*.085),brace)
    target.sub(shoulder).clampLength(0,.63).add(shoulder)
    guide.x+=j*brace
   }
   if(!working&&!fall&&!slumber){
    const axis=target.clone().sub(shoulder),length=axis.length()
    if(length<.001)axis.set(j*.3,-1,.45)
    axis.normalize()
    const slide=Math.min(.054,.72*Math.max(0,length-.599))
    shoulder.addScaledVector(axis,slide)
    target.copy(shoulder).addScaledVector(axis,Math.min(.644,Math.max(.115,length-slide)))
    // Carry the elbow plane around with the reach instead of projecting
    // a fixed world pole onto a nearly parallel arm. Both the spoon and
    // a hand returning to the chest can pass right through that pole.
    const basis=V(j*(.56+.16*walk),-1,0).normalize()
    basis.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,0,1),axis))
    if(elbow){
     // An authored resting pose can guide the elbow towards a knee or
     // armrest. Preserve a small outward component on very tight folds.
     guide.addScaledVector(axis,-guide.dot(axis))
     const amount=guide.dot(basis)
     guide.addScaledVector(basis,Math.max(.38-amount,0))
    }else guide.copy(basis)
   }
   const e=bend(shoulder,target,guide,working ? .316+.01*work : (fall||slumber ? .316 : .326),limits.elbow)
   if(work)e.lerp(workArm(shoulder,target,j,work),work)
   let end=target
   const culinary=kitchenHands&&!fall&&gesture
   if(culinary){
    end=cookingHand(l).fit(kitchenHands,gesture[3]??1,target,e)
   }else if(l.detail)l.detail.mesh.visible=false
   l.palm.visible=!culinary
   sleeve(l.upper,shoulder,e);sleeve(l.fore,e,end)
   l.elbow.position.copy(e);l.wrist.position.copy(e).lerp(end,culinary?.854:.77)
   l.hand.position.copy(target)
   l.wrist.quaternion.copy(l.fore.quaternion)
   l.joint.visible=!culinary
   l.joint.position.copy(e).lerp(end,.905)
   l.joint.scale.y=.116*e.distanceTo(end)+.014
   l.joint.quaternion.copy(l.fore.quaternion)
   const hammerGrip=tool==='hammer'&&j<0
   l.fist.visible=hammerGrip||(!working||work>.49)&&(j<0?rightGrip:leftGrip)>=.5
   l.open.visible=!l.fist.visible
   l.palm.rotation.x=tablet.visible?angle-.38:tool?angle-.5:-.17-.48*arc
   l.palm.rotation.y=0
   l.palm.rotation.z=tablet.visible?1.09:tool?j*.84:0
   const grip=j<0?rightPalm:leftPalm
   if(working){
    // Approach and release with the same wrist frame as the tool. Switching
    // from an empty hand to a hammer must not snap the wrist sideways.
    const rest=new T.Quaternion().setFromAxisAngle(V(1,0,0),-.11)
    if(hammerGrip||grip){
     const aim=hammerGrip?new T.Quaternion().setFromAxisAngle(V(1,0,0),angle):
      new T.Quaternion().setFromEuler(new T.Euler(...grip))
     l.palm.quaternion.copy(rest.slerp(aim,work))
     if(hammerGrip)tools.hammer.quaternion.copy(l.palm.quaternion)
    }else{
     const facing=new T.Quaternion().setFromUnitVectors(V(0,-1,0),target.clone().sub(e).normalize())
     l.palm.quaternion.copy(rest.slerp(facing,work))
    }
   }else if(grip&&!fall)l.palm.rotation.set(...grip)
   else if(hammerGrip)l.palm.rotation.set(angle,0,0)
   if(fall){
    l.palm.rotation.x-=1.26*fall.reach
    l.palm.rotation.z=j*.33*fall.reach
   }else if(stick.visible&&pole.side===j){
    stick.position.set(...pole.tip)
    stick.quaternion.setFromUnitVectors(up,target.clone().sub(stick.position).normalize())
    stick.scale.y=pole.brace
    l.palm.rotation.set(-.2,0,j*.98)
   }else if(hike?.scramble&&j===1)l.palm.rotation.x+=hike.scramble*1.15
   if(!grip&&!culinary&&!tool&&!stick.visible&&!fall&&!working&&!tablet.visible&&!load){
    const handAxis=V(0,-1,0).applyQuaternion(l.palm.quaternion)
    const along=end.clone().sub(e).normalize(),angle=handAxis.angleTo(along)
    if(angle>limits.wrist*rad){
     const turn=new T.Quaternion().setFromUnitVectors(handAxis,along)
     l.palm.quaternion.premultiply(new T.Quaternion().slerp(turn,1-limits.wrist*rad/angle))
    }
   }
   l.shoulder=shoulder;l.end=end
  }
  rig.solve()
  footfall(t,step,grounded&&!slumber&&!seated&&!chair?walk:0,hike,load)
  after?.({bendDown,seated,slumber})
 }
 function eyeView(active){body.visible=!active}
 function cookingHand(l){return l.detail??=KitchenHand(T,l,skin)}
 function cuttingPads(){return cookingHand(limbs[1]).contacts}
 const eyePoint=out=>head.localToWorld(out.set(0,.106,.094))
 return {root,pose,eyeView,rig,eyePoint,eyesVisible:()=>body.visible,shade,rod,right,left:limbs[1].hand,cuttingPads,mouth,outfit,titaniumMug,feet:limbs.map(l=>l.foot)}
}

// One deforming mesh per cooking hand. Local X runs along the handle
// from the little finger to the index, Y is the back of the hand. All poses
// share the same rings from inside the cuff through to the nail beds.
function KitchenHand(T,limb,skin){
 const V=(...a)=>new T.Vector3(...a),{sin,cos,PI,max,min}=Math,j=limb.side
 const palmSides=56,palmStride=palmSides+1,pads=[]
 function shape(pose){
  const spoon=pose==='spoon',knife=pose==='knife',brace=pose==='brace'
  const gripped=spoon||knife||pose==='grip'
  const pos=[],color=[],index=[],uv=[],seams=[],webs=new Map()
  const lastRing=28*palmStride
  // Split the last palm ring into four loops. Adjacent fingers share
  // their web, including the normal. No capped tubes poking out of a palm.
  function knuckle(f,h){
   const top=2+6*(3-f),bottom=palmSides-top
   if(h>=2&&h<=8||f===3&&h<2||f===0&&h<=12&&h>8)return [top+h-2]
   if(h>=12&&h<=18||f===3&&h>18)return [bottom+h-18]
   const a=h>8&&h<12?top+6:top
   return [a,palmSides-a,(a===top?(22-h)%20:h-8)/4]
  }
  // Walk the edge of the opening on the thumb side of the palm, from
  // the index side around the thenar pad. A shared rim hides the join.
  const thumbRim=h=>(h<=5||h>=35?22:h<15?27-h:h<=25?12:h-13)*palmStride+
   (h<=5?46-h:h<=15?41:h<25?26+h:h<=35?51:86-h)
  const flesh=new T.Color(skin),pad=new T.Color(0xd78c6c),nail=new T.Color(0xe7b097)
  // Elliptical cross sections in millimetres. Transport the transverse
  // axis along each finger, so the folds and nails curl with the digit.
  function loft(rows,n=14,thumb=false,manicure=false,digit=-1){
   const palm=!manicure
   if(palm){
    const sections=rows
    rows=Array.from({length:1+(sections.length-1)*4},(_,i)=>{
     const k=i>>2,t=(i%4)/4
     return sections[k].map((b,c)=>{
      const get=o=>sections[max(0,min(k+o,sections.length-1))][c]
      const a=get(-1),d=get(1),e=get(2)
      return b+.5*t*(d-a+t*(2*a-5*b+4*d-e+t*(3*(b-d)+e-a)))
     })
    })
   }
   const p=rows.map(a=>V(...a)),base=pos.length/3,frames=[]
   if(brace&&digit>=0)pads.push(p[p.length-3].clone().multiplyScalar(.001))
   let across=thumb?V(.12,.5,1):V(1,0,0)
   for(let k=0;k<p.length;k++){
    const tangent=p[min(p.length-1,k+1)].clone().sub(p[max(0,k-1)]).normalize()
    if(palm)across.set(1,0,0)
    const straighten=palm?min(1,max(0,(k-7)/10)):0
    across=across.clone().addScaledVector(tangent,-across.dot(tangent)*(1-straighten)).normalize()
    const back=tangent.clone().cross(across).normalize()
    const [,,,width,height,tone=1]=rows[k]
    frames.push({back,across})
    seams.push([pos.length/3,pos.length/3+n])
    for(let h=0;h<=n;h++){
     const a=h*2*PI/n
     let c=cos(a),s=sin(a)
     if(palm&&k>16){
      const t=(k-16)/12,i=min(h,n-h)
      const edge=i<2?.95+.05*cos(i*PI/4):i>26?-.95-.05*cos((28-i)*PI/4):.95*(14-i)/12
      c+=(edge-c)*t
      s=Math.sign(s)*Math.sqrt(max(0,1-c*c))
     }
     const u=k/(p.length-1),ridge=.5-.5*cos(4*PI*c+.29*sin(4*u))
     const backOfHand=palm?max(0,s)**2:0
     const tendon=backOfHand*ridge*(.61*sin(u*PI)+1.37*Math.exp(-(((u-.79)*9)**2)))
     const v=p[k].clone().addScaledVector(across,c*width).addScaledVector(back,s*height+tendon)
     if(thumb&&k<3){
      const a=thumbRim(h)
      const root=V().fromArray(pos,a*3).multiplyScalar(1000)
      const rim=p[3].clone().addScaledVector(across,rows[3][3]*c).addScaledVector(back,rows[3][4]*s)
      v.copy(root.lerp(rim,k/3))
      if(!k)webs.set('thumb'+h,[a,pos.length/3])
     }
     if(digit>=0&&k<=1){
      const [a,b=a,t=0]=knuckle(digit,h)
      const root=V().fromArray(pos,(lastRing+a)*3).lerp(V().fromArray(pos,(lastRing+b)*3),t).multiplyScalar(1000)
      if(k===0){
       v.copy(root)
       const key=a+':'+t
       if(!webs.has(key))webs.set(key,t?[]:[lastRing+a])
       webs.get(key).push(pos.length/3)
      }else{
       root.z+=8
       v.lerp(root,.44)
      }
     }
     pos.push(v.x*.001,v.y*.001,v.z*.001)
     uv.push(h/n,u)
     const flank=manicure?min(1,k/3)*(1-Math.abs(s))**2:0
     const blush=manicure?.19*sin(PI*u)**2:.27*backOfHand*ridge
     const joint=manicure&&(k===5||k===10)
     const tint=flesh.clone().lerp(pad,min(1,.49-.39*s+blush+(joint?.19:0)))
      .multiplyScalar(tone*(.896+.081*s+.074*tendon-.18*flank-(joint?.057:0)))
     if(thumb&&k<3)tint.lerp(new T.Color().fromArray(color,thumbRim(h)*3),1-k/3)
     if(digit>=0&&k===0){
      const [a,b=a,t=0]=knuckle(digit,h)
      tint.fromArray(color,3*(lastRing+a)).lerp(new T.Color().fromArray(color,3*(lastRing+b)),t)
     }
     color.push(tint.r,tint.g,tint.b)
     if(k&&h<n&&!(palm&&k>12&&k<=22&&h>=41&&h<51)){
      const f=base+(k-1)*(n+1)+h,g=f+1
      index.push(f,g,f+n+1,g,g+n+1,f+n+1)
     }
    }
   }
   const end=base+(p.length-1)*(n+1)
   for(let h=1;h<n-1;h++){
    if(palm)index.push(base,base+h+1,base+h)
    if(manicure)index.push(end,end+h,end+h+1)
   }
   if(!manicure)return
   const start=pos.length/3
   for(let k=0;k<5;k++){
    const a=p.length-6+k,{across,back}=frames[a],height=rows[a][4]
    for(let h=0;h<7;h++){
     const t=(h-3)/3,w=rows[a][3]*[.41,.64,.76,.77,.63][k]
     const v=p[a].clone().addScaledVector(across,w*t).addScaledVector(back,height*(1-.31*t*t)+.35)
     pos.push(v.x*.001,v.y*.001,v.z*.001)
     uv.push(h/6,k*.25)
     const tint=nail.clone().multiplyScalar((k===4?1.17:k===0?.8:1)*(1-.14*t*t))
     color.push(tint.r,tint.g,tint.b)
     if(h&&k){const u=start+7*k+h;index.push(u-8,u-1,u-7,u-1,u,u-7)}
    }
   }
  }
  const palm=gripped?
   [[-83,27,-79,29,23],[-66,23,-68,28,21],[-48,20,-57,27,20],[-34,20,-48,30,21],
    [-21,21,-39,34,21],[-10,23,-29,37,19],[-3,26,-18,39,16],[0,28,-9,40,13]]:
   [[brace?20:0,6,-115,29,23],[brace?11:0,4,-94,28,21],[0,3,-73,27,19],[0,4,-60,28,19],
    [0,5,-47,31,20],[0,4,-32,37,19],[0,4,-18,40,16],[0,3,-9,40,14]]
  loft(palm,palmSides)
  // With the fingertips folded under, the middle knuckle guides the
  // blade. The nails face the palm instead of pointing at the board.
  const tucked=[[-11,4,10],[0,2,10.5],[11,-2,10],[20,-7,9.5],[28,-13,9.6],[32,-18,9.4],[33,-22,9,.93],
   [33,-27,8.8],[32,-34,8.3],[31,-41,8.4],[29,-46,8,.92],[26,-50,7.8],[23,-53,7.6],[19,-55,7.4],[15,-56,6.9],[12,-56,5],[10,-55,.5]]
  for(let f=0;f<4;f++){
   const x=[-28,-10,10,29][f],thick=[.82,.95,1,.935][f],length=[.76,.94,1,.916][f]
   const splay=[-8,-2,2,7][f],setback=[-6,-1,2,0][f]
   const rows=brace?tucked:gripped?
    [[-10,28,9.6],[0,28,10.4],[9,27,9.9],[17,24,9.4],[22,19,9.6],[25,14,9.1],[27,10,8.7,.84],[27,4,8.45],
     [26,-3,8.1],[24,-10,8.4],[20,-16,7.8,.86],[16,-19,7.6],[11,-22,7.6],[7,-23,7.5],[3,-23,6.9],[0,-22,5.1],[-2,-22,.5]]:
    [[-10,4,9.6],[0,3,10.4],[10,1,9.9],[20,-1,9.4],[29,-4,9.6],[34,-6,9.1],[37,-8,8.7,.84],[40,-10,8.45],
     [46,-14,8.1],[50,-18,8.4],[53,-21,7.8,.86],[55,-24,7.6],[57,-27,7.6],[59,-30,7.5],[61,-33,6.9],[63,-36,5.1],[64,-39,.5]]
   loft(rows.map(([z,y,r,tone],k)=>{
    const q=k/(rows.length-1)
    const dx=gripped?-x*.092*q*q:splay*q
    const dy=gripped?y+.085*x*x/29:y-(3-f)*3*q*q
    const dz=gripped?z+setback*(1-q)*.42+(1-length)*17*q:z*length+setback
    const pad=r*thick*(1+.115*max(0,1-k/4))
    if(brace)return [x*.94+splay*q*.14,y+[9,1,0,3][f]*q,
     z*length+setback*(1-q*.57)+[-2,0,2,0][f]*sin(PI*q),pad,pad*.95,tone]
    if(knife){
     const fold=sin(q*PI)
     return [x*.943+[3,1,0,4][f]*q,dy+[1,0,-1,1.6][f]*fold-2*q*q,
      dz+[-3,-1,0,1.2][f]*fold+[6,4,1,3][f]*q*q,pad,pad*.96,tone]
    }
    if(spoon){
     // The index lies along the handle. The middle finger supports it
     // while the shorter fingers fold into the palm, away from the tip.
     const reach=q*q*(3-2*q)
     return [x+dx+[4,1,2,32][f]*reach,
      dy*(1-[.24,.32,.31,.72][f]*reach)+[0,0,-2,11][f]*reach,
      dz*(1-[.24,.27,.36,.51][f]*min(1,3*q))+[-6,-3,0,2][f]*q,
      pad,pad*.94,tone]
    }
    return [x+dx,dy,dz,pad,pad*.94,tone]
   }),20,false,true,f)
  }
  const thumb=gripped?
   [[-18,15,-40,13,14],[-3,10,-33,17,15],[12,4,-28,16,14],[22,-3,-25,13,12],[28,-12,-22,11,11],[30,-19,-19,10,10,.89],
    [29,-24,-14,10,10],[26,-28,-9,10,9.8],[23,-31,-5,9.8,9],[19,-33,-1,9.7,8.6],[15,-34,3,8.7,8],[12,-34,5,6,6],[10,-34,7,.6,.6]]:
   [[13,0,-49,13,14],[19,-5,-41,17,15],[26,-8,-32,16,14],[34,-11,-25,13,12],[41,-14,-18,11,11],[46,-16,-12,10,10,.89],
    [50,-18,-6,10,10],[53,-20,-1,10,9.8],[55,-22,4,9.8,9],[56,-24,9,9.7,8.6],[57,-26,13,8.7,8],[57,-28,17,6,6],[57,-29,20,.6,.6]]
  if(knife)thumb.splice(0,13,[-21,15,-36,13,14],[-9,9,-34,17,16],[2,1,-31,16,15],
   [11,-7,-28,14,14],[17,-14,-25,12,12],[23,-19,-22,11,11,.96],[29,-21,-19,10.8,10],
   [35,-22,-15,10.6,10],[41,-22,-12,10.2,9.4],[46,-22,-9,10,9],[50,-22,-6,9,8.4],
   [53,-22,-5,6,6],[55,-22,-4,.7,.7])
  if(brace)thumb.splice(0,13,[12,0,-48,13,14],[18,-6,-40,17,16],[25,-13,-35,16,15],
   [30,-20,-32,13,13],[32,-27,-29,11,11],[33,-33,-26,10,10,.94],[32,-38,-22,10.5,10],
   [30,-42,-18,10,10],[28,-45,-14,10,9.6],[26,-48,-10,10,9],[24,-50,-7,9,8.5],
   [22,-51,-5,6,6],[21,-51,-3,.6,.6])
  if(spoon)thumb.splice(4,9,[28,-6,-22,12,11],[32,-8,-19,11,10,.86],
   [36,-8,-16,10,10],[40,-8,-13,10,10],[44,-7,-11,10,9],[48,-5,-10,10,9],
   [51,-3,-9,9,8],[54,-1,-8,6,6],[56,1,-7,.6,.6])
  loft(thumb,40,true,true)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index);g.computeVertexNormals()
  const normal=g.attributes.normal
  for(const [a,b] of seams){
   const v=V().fromBufferAttribute(normal,a).add(V().fromBufferAttribute(normal,b)).normalize()
   for(const i of [a,b])normal.setXYZ(i,v.x,v.y,v.z)
  }
  for(const group of webs.values()){
   const n=V()
   for(const i of group)n.add(V().fromBufferAttribute(normal,i))
   n.normalize()
   for(const i of group)normal.setXYZ(i,n.x,n.y,n.z)
  }
  return g
 }
 const open=shape('open'),poses=(j<0?['grip','spoon','knife']:['brace']).map(shape)
 for(const key of ['position','normal'])open.morphAttributes[key]=poses.map(g=>g.attributes[key])
 const data=new Uint8Array(128*128*4)
 for(let i=0;i<128*128;i++){
  const u=i%128,v=i>>7
  const grain=sin(i*23.93)*sin(i*5.92)
  const fold=max(0,cos(.49*v+.77*sin(.147*u)))**12
  const a=245+8*grain-13*fold
  data.set([a,a-2*fold,a-3*fold,255],4*i)
 }
 const pores=new T.DataTexture(data,128,128)
 pores.wrapS=pores.wrapT=T.RepeatWrapping
 pores.generateMipmaps=true;pores.minFilter=T.LinearMipmapLinearFilter;pores.magFilter=T.LinearFilter;pores.needsUpdate=true
 // Only the wrist rings follow the forearm. This lets the hand turn
 // around a stationary handle without piercing the end of the sleeve.
 const palm=new T.Bone(),cuff=new T.Bone(),count=open.attributes.position.count
 const skinIndex=new Uint16Array(count*4),weight=new Float32Array(count*4)
 for(let i=0;i<count;i++){
  const t=max(0,1-Math.floor(i/palmStride)/11),w=t*t*(3-2*t)
  skinIndex[i*4+1]=1
  weight[i*4]=1-w;weight[i*4+1]=w
 }
 open.setAttribute('skinIndex',new T.Uint16BufferAttribute(skinIndex,4))
 open.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4))
 const mesh=new T.SkinnedMesh(open,new T.MeshStandardMaterial({vertexColors:true,map:pores,bumpMap:pores,bumpScale:.34,
  roughness:.56,side:T.DoubleSide}))
 mesh.add(palm,cuff)
 mesh.bind(new T.Skeleton([palm,cuff]),new T.Matrix4())
 mesh.onBeforeRender=camperSkinFrame(mesh.skeleton)
 mesh.name=j<0?'CookingRight':'CookingLeft'
 if(j>0)mesh.userData.pads=pads
 mesh.scale.x=-j;mesh.castShadow=mesh.receiveShadow=true
 mesh.visible=false
 const tucked=new T.Quaternion().setFromAxisAngle(V(0,1,0),-1.03)
 const contacts=pads.map(p=>p.clone().multiply(mesh.scale).applyQuaternion(tucked))
 limb.hand.add(mesh)
 function fit(mode,weight,target,elbow){
  mesh.visible=true
  const {tool,amount,rx=0,rz=0,utensil,carry,serve}=mode
  const right=j<0
  const t=right&&tool?min(1,amount*1.37):0,hold=t*t*(3-2*t)
  const squeeze=tool==='salt'?.82:tool==='pestle'?.93:1
  const brace=right?0:mode.brace||0,curl=hold*squeeze
  const pose=tool==='spoon'?1:tool==='knife'?2:0
  mesh.morphTargetInfluences.fill(0)
  mesh.morphTargetInfluences[right?pose:0]=right?curl:brace
  const lift=serve&&!right?1:Number(carry||0)
  const neutral=u=>new T.Quaternion().setFromEuler(new T.Euler(.25-.36*u,j*(-.22+.41*u),-j*(.30+2.09*u)))
  const rest=neutral(0)
  const idle=new T.Quaternion().setFromUnitVectors(V(0,0,1),target.clone().sub(elbow).normalize())
  mesh.quaternion.copy(idle.slerp(rest,weight))
  if(mode.fold){
   // Turn the fingertips inward as the foil edges meet over the food.
   const close=new T.Quaternion().setFromEuler(new T.Euler(.31,-j*.61,-j*.48))
   mesh.quaternion.slerp(close,mode.fold)
  }
  if(brace)mesh.quaternion.slerp(tucked,brace)
  if(hold){
   const horizontal=['knife','ladle','spatula','tongs'].includes(tool)
   const x=utensil?V(1,0,0).applyQuaternion(utensil):
    (horizontal?V(0,tool==='knife'?0:-.36,1):V(0,1,0)).normalize().applyEuler(new T.Euler(rx,0,rz))
   const dorsal=utensil?V(0,.84,.54):V(-1,tool==='knife'?-.27:horizontal?.49:0,0)
   const z=x.clone().cross(dorsal).normalize(),y=z.clone().cross(x)
   const goal=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
   mesh.quaternion.slerp(goal,hold)
  }
  // Roll toward the tray only as the fingers release. Blending directly
  // from a moving tray pose to the knife can reverse the shortest arc.
  if(lift)mesh.quaternion.premultiply(neutral(lift*weight*(1-max(hold,brace))).multiply(rest.invert()))
  // Aim the cuff at the heel of the palm, never at the handle itself.
  const pivot=V(-.045*curl,.004+.016*curl,-.066+.012*curl)
  const end=pivot.clone().multiply(mesh.scale).applyQuaternion(mesh.quaternion).add(target)
  const fore=elbow.clone().sub(end).applyQuaternion(mesh.quaternion.clone().invert()).multiply(mesh.scale).normalize()
  const axis=V(-.038*curl+.02*brace,.002+.005*curl,-.049+.024*curl).normalize()
  cuff.quaternion.setFromUnitVectors(axis,fore)
  cuff.position.copy(pivot).sub(pivot.clone().applyQuaternion(cuff.quaternion))
  return end
 }
 return {mesh,fit,contacts}
}
