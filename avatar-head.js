'use strict'

// All measurements are local to Camper's head joint. Build only the combinations
// actually worn, and bake the fixed details with the same dye ranges as the coat.
function AvatarHead({head,group,material,form,oval,seam,box,tube,hair,cap,batch}){
 const T=THREE,{PI:pi,sin,cos,abs,max,min}=Math
 const styles=new Map(),hats=new Map()
 let current,hat
 const tones=['#412a20','#493025','#32221b','#553427',hair,'#482f23','#462d22']
 const clamp=x=>min(1,max(0,x))
 const smooth=x=>(x=clamp(x),x*x*(3-2*x))
 const curve=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))

 // An elliptical, variable-height surface, also used for the upturned brim.
 function shell(parent,color,n,rows,point){
  const g=new T.BufferGeometry(),positions=[],uv=[],idx=[]
  for(let i=0;i<=rows;i++)for(let j=0;j<=n;j++){
   positions.push(...point(j/n,i/rows));uv.push(j/n,i/rows)
   const a=i*(n+1)+j
   if(i&&j)idx.push(a-n-2,a-n-1,a,a-n-2,a,a-1)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  const mesh=new T.Mesh(g,material(color))
  parent.add(mesh);return mesh
 }
 function strand(g,c,r,points,taper=.82){
  const m=seam(g,c,r,...points),geo=m.geometry,pos=geo.attributes.position
  const {path,tubularSegments:n,radialSegments:e}=geo.parameters,v=new T.Vector3()
  for(let i=0;i<=n;i++){
   const t=i/n,axis=path.getPointAt(t)
   for(let j=0;j<=e;j++){
    const k=i*(e+1)+j
    v.fromBufferAttribute(pos,k).lerp(axis,taper*t**3+.38*(1-t)**5)
    pos.setXYZ(k,v.x,v.y,v.z)
   }
  }
  geo.computeVertexNormals()
  return m
 }
 function crown(g,style,free){
  const cropped=style==='crop',bob=style==='bob',wavy=style==='waves'
  function surface(a,t,puff=0){
   const side=smooth((abs(a)-.59)/.92),back=smooth((abs(a)-1.59)/1.02)
   const edge=(bob?.134:cropped?.17:.158)-side*(bob?.027:cropped?.056:.054)-.055*back
     +.004*sin(a*8)+.003*cos(a*15)+.009*sin(3*a)*(wavy?1:.34)
   const u=sin(t*pi/2),top=cropped?.244:.254,y=edge+(top-edge)*u
   const nape=1-.25*smooth((.126-y)/.092)*smooth((abs(a)-1.1)/.87)
   const r=nape*Math.sqrt(max(0,1-clamp((y-.162)/(top-.162))**2))
   const lift=(free&&!cropped?.004:0)+puff+.0009*cos(23*a+4*t)
   return [(.089+lift)*sin(a)*r,y,(-.002-.009*t)+(.107+lift)*cos(a)*r]
  }
  shell(g,hair,60,15,(a,t)=>surface(2*pi*(a-.5),t))
  if(!free)return
  // Fine ridges flow from the crown to the hairline. Keep the close crop short.
  const n=cropped?46:35
  for(let i=0;i<n;i++){
   const a=i*2*pi/n-pi
   strand(g,tones[i%tones.length],cropped?.0014:.0035,curve(6,t=>{
    const u=.89*(1-t),sweep=style==='classic'||wavy?.35:cropped?.04:.16
    return surface(a-u*sweep+.03*sin(i+6*u),u,.0005)
   }),.63)
  }
  if(style==='classic'||wavy){
   for(let i=0;i<7;i++){
    const x=.008*i
    strand(g,tones[i],.009-.00053*i,[
     [.03+x/3,.236-.006*i,.054],[.012+x,.22-.005*i,.089-x*.39],
     [-.03+x,.199-.005*i,.103],[-.066+x*.5,.163-.004*i,.08+x*.46],
     [-.081+x*.55,.124+.002*i,.047+x*.66]])
   }
  }
 }
 function drape(g,waves){
  const span=pi-(waves?.87:.84)
  function point(u,t,offset=0){
   const a=pi+(2*u-1)*span,bend=waves?sin(t*10+3*u+.6):0
   const wave=waves?.012*bend+.003*sin(a*17):.003*sin(a*27+2*t)
   const radius=(.083+.015*sin(t*pi)+wave+offset)*(1-.145*smooth((t-.76)/.24))
   const bottom=waves?-.048+.009*cos(18*a):.013+.006*cos(3*a)+.002*sin(19*a)
   return [radius*sin(a)+.007*bend,bottom+(.169-bottom)*t,(radius+.016)*cos(a)-.009+.006*sin(a*8)*t]
  }
  // Curl the lower edge inwards so the cut reads from beneath as well.
  shell(g,hair,50,26,(u,v)=>point(u,abs(v*2-1),v<.5?-.017*smooth((.5-v)*11):0))
  for(let i=0;i<=26;i++){
   const u=i/26
   strand(g,tones[i%7],waves?.011:i%3?.004:.006,curve(7,v=>point(u,1-v,waves?.001:.002)),waves?.94:.48)
  }
  for(const j of [-1,1]){
   if(waves){
    strand(g,'#593829',.009,[[.053*j,.16,.071],[.081*j,.133,.062],[.076*j,.088,.072],[.094*j,.04,.042],[.085*j,.004,.057],[.103*j,-.043,.042]])
   }else{
    strand(g,'#513224',.014,[[.054*j,.165,.063],[.079*j,.123,.062],[.085*j,.061,.052],[.074*j,.014,.047]],.5)
   }
  }
 }
 function tied(g,bun,free){
  for(const j of [-1,1]){
   strand(g,'#482f23',.006,[[.066*j,.16,.062],[.079*j,.123,.049],[.081*j,.081,.039],[.073*j,.058,.046]])
   for(let k=0;k<4;k++)strand(g,tones[k],.005,[[.068*j,.155-k*.01,.057],[.086*j,.133-k*.007,-.003],[.062*j,.133-k*.015,-.075],[.013*j,.127-k*.006,-.109]])
  }
  const knot=group(g,0,free?(bun?.222:.179):bun?.063:.082,free?(bun?-.062:-.102):-.091)
  oval(g,hair,0,free?knot.position.y-.018:.09,knot.position.z+.012,.04,.042,.034)
  if(bun){
   if(!free)knot.scale.y=.79
   oval(knot,hair,0,.014,-.022,.063,.052,.056)
   for(let i=0;i<6;i++){
    const y=i*.014-.024,r=.057-.003*(i-2.5)**2
    seam(knot,tones[i],.010,...curve(14,t=>{
     const a=t*2*pi+i
     return [sin(a)*r,y+.009*sin(a*2+i),-.022+cos(a)*r*.9]
    }))
   }
   seam(knot,'#c29d60',.003,[-.054,.005,-.038],[-.024,.039,-.07],[.025,.055,-.048],[.057,.038,0])
  }else{
   oval(knot,'#41362b',0,0,-.014,.032,.031,.024)
   tube(knot,'#c29d60',0,0,-.03,.027,.008,.027).rotation.x=pi/2
   for(let i=0;i<12;i++){
    const a=2*pi*i/12
    strand(knot,tones[i%7],.015,[
     [.008*sin(a),0,-.032],[.021*sin(a),.001+.016*cos(a),-.067],
     [.012+.024*sin(a),-.057+.015*cos(a),-.094],[.006+.024*sin(a),-.129,-.112+.017*cos(a)],
     [-.023+.021*sin(a),-.211+.018*cos(3*a),-.127+.013*cos(a)]])
   }
   g.userData.tail=knot
  }
  batch(knot)
 }
 function cut(style,free){
  const g=group(head)
  g.name='hair-'+style
  crown(g,style,free)
  if(style==='bob'||style==='waves')drape(g,style==='waves')
  if(style==='ponytail'||style==='bun')tied(g,style==='bun',free)
  batch(g)
  return g
 }
 function knit(g){
  form(g,cap,[[.126,.093,.113,-.006],[.182,.104,.12,-.006],[.222,.095,.112,-.008],[.259,.074,.08,-.014],[.281,.039,.042,-.023],[.284,.011,.014,-.029]],.023)
  form(g,cap,[[.129,.103,.118,-.006],[.135,.108,.124,-.006],[.174,.108,.125,-.006],[.18,.104,.12,-.006]],.009)
  for(let i=0;i<62;i++){
   const a=i*pi/31
   seam(g,i%2?'#9d3e20':'#943d20',.0011,[.104*sin(a),.13,.12*cos(a)-.006],[.108*sin(a),.15,.125*cos(a)-.006],[.108*sin(a),.176,.124*cos(a)-.006])
  }
  for(let i=0;i<6;i++){
   const a=i*pi/3
   seam(g,'#9d3e20',.0017,[.103*sin(a),.183,.12*cos(a)-.006],[.095*sin(a),.223,.112*cos(a)-.008],[.074*sin(a),.26,.081*cos(a)-.014],[0,.286,-.028])
  }
  box(g,'#d9b07c',0,.154,.121,.046,.027,.004)
  seam(g,'#614230',.0018,[-.015,.149,.124],[-.005,.16,.124],[.002,.152,.124],[.008,.157,.124],[.015,.149,.124])
 }
 function sunHat(g,wide){
  const w=wide?.197:.149,d=wide?.211:.165
  const edge=(a,t,offset=0)=>{
   const h=wide?-.013+.033*sin(a)**4+.007*cos(3*a):-.028+.004*sin(5*a)+.005*cos(a)
   return [(.093+(w-.093)*t)*sin(a),.158+h*t**1.3+offset,-.006+(.109+(d-.109)*t)*cos(a)]
  }
  shell(g,cap,56,12,(u,v)=>edge(2*pi*u,min(v/.42,(1-v)/.42,1),.006*smooth((v-.42)/.16)-.003))
  for(const t of wide?[.96,1]:[.39,.58,.77,.96,1]){
   seam(g,t===1?'#8e3d1f':'#9d3e20',t===1?.0027:.00095,...curve(24,u=>edge(2*pi*u,t,t===1?0:.003)))
  }
  form(g,cap,wide?
   [[.154,.105,.121,-.006],[.18,.105,.12,-.006],[.227,.094,.111,-.008],[.256,.084,.101,-.01],[.261,.066,.088,-.01],[.255,.046,.067,-.01]]:
   [[.15,.109,.126,-.006],[.169,.108,.125,-.006],[.237,.093,.113,-.006],[.254,.089,.108,-.006],[.256,.084,.101,-.006]],.013)
  form(g,wide?'#614230':'#943d20',[[.159,.11,.127,-.006],[.163,.111,.128,-.006],[wide?.191:.173,.108,.125,-.006]],.006)
  if(wide){
   box(g,'#cda96b',0,.176,.122,.039,.023,.004)
   box(g,'#614230',0,.176,.125,.03,.014,.003)
   box(g,'#cda96b',-.008,.176,.127,.021,.003,.003)
  }else{
   seam(g,'#9d3e20',.0017,...curve(24,u=>[.091*sin(2*pi*u),.246,.111*cos(2*pi*u)-.006]))
   for(const j of [-1,1])for(const z of [-.025,.025]){
    oval(g,'#cda96b',.099*j,.204,z,.004,.007,.007)
    oval(g,'#322923',.102*j,.204,z,.003,.004,.004)
   }
  }
 }
 function wear(settings){
  const style=['crop','bob','ponytail','bun','waves'].includes(settings?.hair)?settings.hair:'classic'
  const kind=['none','beanie','bucket','wide'].includes(settings?.headwear)?settings.headwear:'cap'
  const free=kind==='none',classic=style==='classic'
  if(current)current.visible=false
  if(hat)hat.visible=false
  current=hat=null
  if(!classic||free){
   const key=style+(free?'-bare':'')
   if(!styles.has(key))styles.set(key,cut(style,free))
   current=styles.get(key);current.visible=true
  }
  if(!free&&kind!=='cap'){
   if(!hats.has(kind)){
    const g=group(head)
    g.name='headwear-'+kind
    if(kind==='beanie')knit(g)
    else sunHat(g,kind==='wide')
    batch(g);hats.set(kind,g)
   }
   hat=hats.get(kind);hat.visible=true
  }
  return {classic,cap:kind==='cap'}
 }
 function sway(t,step,walk){
  const tail=current?.userData.tail
  if(!tail)return
  tail.rotation.z=.045*sin(t*2.4)+walk*.21*sin(step-.6)-head.rotation.z*.65
  tail.rotation.x=.045*cos(t*2)+walk*(.17+.105*cos(step*2))-.67*head.rotation.x
 }
 return {wear,sway}
}
