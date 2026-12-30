// Each cut lives on the original torso and arm joints. Make it only when worn,
// keeping the same skeleton, arm reach, backpack and hand grips for every outfit.
function AvatarClothes({T,torso,shell,limbs,group,form,oval,box,tube,seam,material,batch,coat,teal,pants,skin,cream,leather}){
 const styles=new Map(),sides=[-1,1],brass='#cda96b',denim='#35424a',light='#76a189',dark='#1b3b37'
 shell.name='Outfit-shell'
 const sleeves=limbs.map(({upper,elbow,fore,wrist})=>({
  joints:[upper,elbow,fore,wrist],trim:[...upper.children,...fore.children],
  original:[upper,elbow,fore,wrist].map(o=>[o.geometry,o.material])
 }))

 // A woven tartan tile. We dye the yarns before adding the fine cream threads
 // so even a charcoal shirt keeps a readable pattern.
 function tartan(){
  const n=128,data=new Uint8Array(n*n*4),map=new T.DataTexture(data,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
  const fabric=material(coat).clone(),yarn=new T.Color(cream),last=new T.Color(0,0,0)
  fabric.map=map;fabric.color.set(0xffffff)
  function dye(){
   const color=material(coat).color
   if(last.equals(color))return
   last.copy(color)
   const stripe=v=>v<12?.30:v<17?.91:v<21?.38:v>55?.60:1.18
   const thread=v=>v<=1?.64:v>34&&v<38?.38:0
   for(let i=0;i<n*n;i++){
    const x=Math.abs(i%n-64),y=Math.abs((i/n|0)-64)
    const twill=(i%n+(i/n|0))%4<2?.63:.37
    const value=stripe(x)*twill+stripe(y)*(1-twill)
    const line=Math.max(thread(x),thread(y))
    data[i*4]=255*Math.min(1,color.r*value*(1-line)+yarn.r*line)
    data[i*4+1]=255*Math.min(1,color.g*value*(1-line)+yarn.g*line)
    data[i*4+2]=255*Math.min(1,color.b*value*(1-line)+yarn.b*line)
    data[i*4+3]=255
   }
   map.needsUpdate=true
  }
  return {fabric,dye}
 }
 function repeat(g,x,y){
  const uv=g.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*x,uv.getY(i)*y)
  return g
 }
 function make(style){
  const hood=style==='hoodie',plaid=style==='plaid',vest=style==='vest',rolled=plaid||vest
  const g=group(torso),trim=group(g),check=plaid?tartan():null
  g.name='Outfit-'+style
  const ease=hood?1.07:vest?1.035:1
  const hem=hood||style==='overalls'?.127:.145
  const outline=[[-.024,.184,hem],[.018,.19,hem],[.06,.184,.134],[.13,.17,.124],[.2,.173,.126],[.27,.182,.135],[.33,.19,.143],[.41,.204,.138],[.474,.22,.12],[.51,.198,.108],[.536,.15,.09],[.56,.087,.074]]
   .map(([y,w,d])=>[y,w*ease,d*ease])
  const shirt=form(g,coat,outline,hood?.031:.018)
  if(plaid){
   repeat(shirt.geometry,8,4.25)
   shirt.material=check.fabric
  }
  // Tailor the bib, pockets and collar to the actual curve of the shirt.
  // Rows run from hem to shoulder. A negative face wraps across the back.
  function point(x,y,lift=.008,face=1){
   let i=1
   while(i<outline.length&&outline[i][0]<y)i++
   const [ay,aw,ad]=outline[i-1],[by,bw,bd]=outline[Math.min(i,outline.length-1)]
   const f=by===ay?0:(y-ay)/(by-ay),w=aw+(bw-aw)*f,d=ad+(bd-ad)*f
   return [x,y,face*(d*Math.sqrt(Math.max(0,1-(x/w)**2))+lift)]
  }
  function panel(c,rows,lift=.008,face=1){
   const geo=new T.BufferGeometry(),pos=[],uv=[],idx=[],steps=12
   const last=rows.length-1
   // Turn the fabric in at the edges so no gaps open up when viewed side-on.
   rows=[rows[0],...rows,rows[last]]
   rows.forEach(([y,left,right],i)=>{
    for(let j=0;j<=steps+2;j++){
     const t=Math.max(0,Math.min(1,(j-1)/steps)),x=left+(right-left)*t
     const edge=!i||i===rows.length-1||!j||j===steps+2
     pos.push(...point(x,y,edge?-.003:lift,face));uv.push(x*3,y*3)
     if(i&&j){
      const a=i*(steps+3)+j,b=a-steps-3
      if(face>0)idx.push(b-1,b,a,b-1,a,a-1)
      else idx.push(b-1,a,b,b-1,a-1,a)
     }
    }
   })
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   geo.setIndex(idx);geo.computeVertexNormals()
   const obj=new T.Mesh(geo,material(c));obj.castShadow=obj.receiveShadow=true;trim.add(obj)
  }
  const stitch=(c,r,points,lift=.013,face=1)=>seam(trim,c,r,...points.map(([x,y])=>point(x,y,lift,face)))
  const snap=(x,y,lift=.02,r=.008,c=brass)=>oval(trim,c,...point(x,y,lift),r,r,.004)
  function pocket(x,y,width,height,c,flap){
   const side=Math.sign(x),p=group(trim,...point(x,y,vest?.023:.014))
   p.rotation.y=side*(vest?.36:.31)
   const w=width/2,h=height/2
   box(p,c,0,0,0,width,height,vest?.038:.015)
   const z=vest?.021:.009
   box(p,flap,0,h-.018,z,width+.004,.041,.009)
   seam(p,vest?dark:cream,.0017,[-w+.006,h-.041,z],[-w+.006,-h+.012,z],[0,-h+.005,z],[w-.006,-h+.012,z],[w-.006,h-.041,z])
   oval(p,brass,0,h-.027,z+.006,.007,.007,.004)
   batch(p)
  }
  if(hood){
   // Pooled hood, rolled opening, hanging drawcords and a kangaroo pocket.
   form(trim,coat,[[.288,.043,.034,-.13],[.317,.098,.059,-.14],[.388,.16,.083,-.137],[.461,.181,.106,-.116],[.505,.179,.109,-.107],[.555,.154,.1,-.08],[.596,.111,.081,-.039]],.038)
   form(trim,teal,[[.51,.115,.112,.012],[.545,.146,.136,.008],[.57,.142,.127,.002],[.592,.112,.102,-.002]],.025)
   form(trim,teal,[[-.026,.195,.14],[.016,.202,.148],[.027,.204,.15]],.013)
   panel(coat,[[.037,-.146,.146],[.115,-.158,.158],[.158,-.13,.13],[.22,-.087,.087],[.23,-.078,.078]],.019)
   stitch(light,.003,[[-.079,.228],[0,.228],[.079,.228]],.02)
   for(const j of sides){
    seam(trim,coat,.023,[j*.04,.532,.137],[j*.128,.551,.081],[j*.159,.546,-.049],[j*.125,.532,-.185],[0,.52,-.226])
    seam(trim,teal,.004,[j*.023,.292,-.158],[j*.051,.327,-.192],[j*.088,.433,-.218],[j*.101,.506,-.209])
    oval(trim,brass,j*.047,.537,.145,.012,.012,.006)
    const y=.355+.026*j
    seam(trim,cream,.004,[j*.047,.537,.15],[j*.032,.474,.153],[j*.042,.411,.164],[j*.052,y,.166])
    tube(trim,leather,j*.052,y-.01,.166,.006,.023,.006)
    stitch(teal,.009,[[j*.151,.113],[j*.118,.162],[j*.088,.213]],.022)
    stitch(light,.002,[[j*.144,.107],[j*.109,.159],[j*.079,.212]],.026)
   }
   box(trim,leather,.077,.065,.142,.05,.022,.008).rotation.y=.32
   stitch(cream,.003,[[.084,.338],[.101,.355],[.115,.34],[.129,.348],[.14,.338]])
  }else if(style==='swim'){
   // A plain rash guard for bathing (user's ask, Dec 30): a fitted top in the
   // jacket's colour with a high round neck and a stripe down each side.
   form(trim,coat,[[.53,.1,.094],[.556,.092,.087],[.585,.084,.08]],.02)
   form(trim,teal,[[.578,.087,.083],[.592,.083,.079]],.012)
   for(const j of sides)stitch(teal,.009,[[j*.176,.03],[j*.18,.2],[j*.19,.33],[j*.2,.43]],.004)
  }else if(vest){
   // Sand jersey, deep V and four gusseted tackle pockets with snap flaps.
   panel(cream,[[.255,-.004,.004],[.33,-.041,.041],[.41,-.076,.076],[.48,-.102,.102],[.53,-.113,.113],[.557,-.086,.086]])
   form(trim,'#bcad8b',[[.536,.095,.094,.008],[.555,.096,.091,.009],[.566,.081,.078,.01]])
   stitch(dark,.009,[[0,.006],[0,.074],[0,.156],[0,.265]])
   stitch(brass,.002,[[0,.006],[0,.074],[0,.156],[0,.265]],.021)
   snap(0,.254,.024,.01)
   for(const j of sides){
    stitch(teal,.011,[[j*.004,.255],[j*.046,.331],[j*.08,.41],[j*.107,.48],[j*.113,.53]],.012)
    stitch(dark,.007,[[j*.168,.217],[j*.179,.328],[j*.191,.406],[j*.208,.471]],.006)
    pocket(j*.09,.127,.134,.142,teal,coat)
    pocket(j*.106,.307,.094,.111,coat,'#527c6e')
    const x=.133*j
    box(trim,leather,x,.398,.122,.023,.041,.014).rotation.y=j*.5
    seam(trim,brass,.003,[x-.011,.387,.128],[x-.013,.375,.132],[x,.37,.134],[x+.013,.375,.132],[x+.011,.387,.128],[x-.011,.387,.128])
   }
   for(let j=0;j<3;j++)box(trim,j===1?cream:'#da7033',.064+j*.024,.121,.168-j*.009,.013,.038,.013).rotation.z=-.25
   panel(teal,[[.318,-.155,.155],[.358,-.171,.171],[.43,-.162,.162],[.466,-.14,.14]],.014,-1)
   stitch(light,.004,[[-.146,.33],[0,.33],[.146,.33]],.019,-1)
  }else if(plaid){
   // Button placket and turned-down collar, open over a cotton undershirt.
   panel(teal,outline.slice(0,-4).map(([y])=>[y,-.013,.013]))
   panel(cream,[[.428,-.001,.001],[.485,-.044,.044],[.54,-.084,.084],[.557,-.081,.081]],.012)
   form(trim,teal,[[.536,.093,.088],[.566,.079,.078]],.018)
   for(let i=0;i<6;i++)snap(0,.032+i*.076,.016,.008,cream)
   for(const j of sides){
    const rows=[[.42,.104,.109],[.47,.036,.119],[.524,.072,.13],[.552,.079,.095]]
    panel(teal,rows.map(([y,a,b])=>[y,...(j<0?[-b,-a]:[a,b])]),.023)
    stitch(light,.003,[[j*.076,.545],[j*.036,.472],[j*.105,.422]],.026)
    stitch(teal,.004,[[0,.443],[j*.12,.438],[j*.184,.449]],.012,-1)
   }
   pocket(.09,.316,.108,.116,coat,teal)
  }else{
   // Dungarees share the trouser dye, down to the rear crossed braces.
   form(trim,teal,[[.536,.095,.092,.004],[.56,.085,.084,.008],[.566,.08,.08,.01]])
   form(trim,pants,[[-.031,.19,.142],[.011,.196,.145],[.061,.197,.144],[.094,.186,.137],[.12,.18,.135]],.018)
   const bib=[[.086,-.17,.17],[.127,-.161,.161],[.192,-.139,.139],[.276,-.128,.128],[.366,-.121,.121]]
   panel(pants,bib,.015)
   panel(denim,[[.167,-.055,.055],[.192,-.084,.084],[.27,-.084,.084],[.293,-.084,.084]],.022)
   stitch(cream,.002,[[-.079,.28],[0,.28],[.079,.28]],.026)
   stitch(cream,.002,[[-.078,.268],[-.078,.199],[0,.173],[.078,.199],[.078,.268]],.026)
   box(trim,leather,.046,.25,.154,.044,.022,.008).rotation.y=.19
   for(const j of sides){
    stitch(cream,.002,bib.map(([y,,x])=>[j*(x-.006),y]),.017)
    const band=[[.339,.09],[.401,.106],[.47,.122],[.508,.127],[.534,.119]]
    panel(pants,band.map(([y,x])=>[y,j*x-.024,j*x+.024]),.018)
    seam(trim,pants,.024,[j*.126,.504,.106],[j*.126,.534,.071],[j*.12,.548,0],[j*.12,.535,-.073],[j*.117,.493,-.113])
    const back=[[.095,-.132],[.188,-.083],[.312,0],[.42,.076],[.474,.108],[.509,.119]]
    panel(pants,back.map(([y,x])=>[y,j*x-.024,j*x+.024]),j===1?.014:.021,-1)
    snap(j*.09,.34,.025,.012)
    const buckle=group(trim,...point(j*.103,.393,.024));buckle.rotation.y=j*.37
    for(const l of sides){
     box(buckle,brass,l*.024,0,0,.005,.031,.006)
     box(buckle,brass,0,l*.015,0,.05,.005,.006)
    }
    batch(buckle)
   }
  }
  batch(trim)

  // Keep the joint meshes in place, changing just the cut and the material.
  // Rolled shirts expose a tapered forearm down to the hand instead of a cuff.
  const arms=sleeves.map(({joints:[upper,,fore],original},i)=>{
   const a=group(upper),b=group(fore)
   const shapes=original.map(pair=>pair.slice())
   const sleeve=form(a,coat,[[-.624,.014,.025],[-.605,.043,.046],[-.558,.062,.067],[-.47,.075,.078],[-.31,.077,.079],[-.16,.074,.073],[.04,.071,.069],[.17,.066,.066],[.31,.074,.073],[.42,.064,.066],[.49,.061,.061]],.022)
   shapes[0][0]=sleeve.geometry;sleeve.removeFromParent()
   if(rolled){
    const c=vest?cream:teal
    if(plaid)shapes[0]=[repeat(sleeve.geometry,4,2.9),check.fabric]
    else shapes[0][1]=material(cream)
    shapes[1][1]=material(c)
    const radius=form(b,skin,[[-.48,.052,.054],[-.28,.059,.056],[-.066,.052,.05],[.105,.044,.042],[.31,.035,.034],[.46,.032,.032]])
    shapes[2]=[radius.geometry,radius.material];radius.removeFromParent()
    form(b,c,[[-.5,.068,.067],[-.39,.075,.075],[-.29,.066,.069],[-.24,.067,.066]],.017)
    form(b,vest?'#bcad8b':coat,[[-.346,.071,.074],[-.32,.073,.074],[-.263,.071,.069]],.017)
    shapes[3]=[new T.CylinderGeometry(i?.8:.44,i?.86:.44,.58,18),material(i?leather:skin)]
    batch(b)
   }else{
    form(b,teal,[[.255,.062,.061],[.312,.063,.059],[.43,.049,.046]],.016)
    form(b,light,[[.283,.064,.063],[.301,.064,.063]])
    batch(b)
   }
   return {shapes,trim:[a,b]}
  })
  return {g,arms,check}
 }
 return name=>{
  if(!['hoodie','vest','plaid','overalls','swim'].includes(name))name='shell'
  if(name!=='shell'&&!styles.has(name))styles.set(name,make(name))
  const current=styles.get(name)
  current?.check?.dye()
  shell.visible=!current
  for(const style of styles.values()){
   style.g.visible=style===current
   for(const arm of style.arms)for(const part of arm.trim)part.visible=style.g.visible
  }
  sleeves.forEach(({joints,trim,original},i)=>{
   for(const part of trim)part.visible=!current
   const shapes=current?.arms[i].shapes||original
   joints.forEach((joint,j)=>{[joint.geometry,joint.material]=shapes[j]})
  })
 }
}
