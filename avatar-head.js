'use strict'

// All measurements are local to Camper's head joint. Build only the combinations
// actually worn, and bake the fixed details with the same dye ranges as the coat.
function AvatarHead({head,group,material,form,oval,seam,box,tube,hair,cap,batch,shortHair,longHair,plait,hairLink}){
 const T=THREE,{PI:pi,sin,cos,abs,max,min}=Math
 const styles=new Map(),hats=new Map()
 let current,hat
 for(const g of [shortHair,longHair,plait,hairLink])AvatarHair.bind(g)
 const tones=['#412a20','#493025',hair,'#39271f','#462d22',hair,'#482f23']
 const clamp=x=>min(1,max(0,x))
 const smooth=x=>(x=clamp(x),x*x*(3-2*x))
 const curve=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))

 // An elliptical, variable-height surface, also used for the upturned brim.
 function shell(parent,color,n,rows,point,repeats=1){
  const g=new T.BufferGeometry(),positions=[],uv=[],idx=[]
  for(let i=0;i<=rows;i++)for(let j=0;j<=n;j++){
   positions.push(...point(j/n,i/rows));uv.push(j/n*repeats,i/rows)
   const a=i*(n+1)+j
   if(i&&j)idx.push(a-n-2,a-n-1,a,a-n-2,a,a-1)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  const mesh=new T.Mesh(g,material(color))
  parent.add(mesh);return mesh
 }
 function strand(g,c,r,points,taper=.91,depth=.69){
  // The original guide points specify the silhouette. Smooth the longer
  // arcs with a few extra samples before tapering each bundle.
  if(points.length<8&&r>.0025){
   const spline=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
   points=spline.getPoints(points.length*3).map(p=>p.toArray())
  }
  return AvatarHair.lock(g,material(c),r,points,taper,depth)
 }
 function hairBatch(group){
  AvatarHair.prepare(group)
  batch(group)
  AvatarHair.bind(group)
 }
 function crown(g,style,free){
  const cropped=style==='crop',bob=style==='bob',wavy=style==='waves'
  const long=bob||wavy,swept=free&&(style==='classic'||long),pulled=style==='bun'||style==='ponytail'
  // Comb the front across a shallow side part, following the volume of the
  // skull instead of laying transverse tubes across the forehead.
  function surface(a,t,puff=0){
   const side=smooth((abs(a)-.55)/1.08),back=smooth((abs(a)-1.64)/1.06)
   const fringe=Math.exp(-(((a+.58)*2.21)**2)),part=Math.exp(-(((a-.34)*6)**2))
   const fringeY=(cropped?.158:swept?.157:.153)-side*(cropped?.056:.053)-.055*back
     +(swept?-.011*fringe+.006*part:.003*sin(4*a))+.0018*sin(9*a)+.0016*cos(16*a)+.0014*sin(31*a)
   // A continuous surface flows from crown to shoulder on the two long
   // cuts. The cut line curls under and the outer locks taper beyond it.
   const length=long?smooth((abs(a)-.71)/.39):0
   const ends=wavy?-.048+.009*cos(18*a)+.005*sin(7*a):.017+.006*cos(3*a)+.003*sin(19*a)
   const edge=fringeY+length*(ends-fringeY)
   const curl=sin(pi*clamp(t)),swirl=swept?(.34-a)*.79*smooth((t+.04)*1.82)*(1-smooth((abs(a)-.56)/1.28)):
    pulled?.49*sin(a)*smooth(t*1.84):.034*t
   const theta=a+swirl+(wavy?.084*sin(5*t+2*a):.035*sin(4*t+3*a))*curl
   const top=free?(cropped?.245:.255):.237
   const y=edge+(top-edge)*sin(t*pi*.5)
   const inward=(swept?.073:.139)*(1-smooth((t+.012)/(swept?.16:.32)))*(1-length)
   const r=(1-inward-.29*(1-length)*smooth((.127-y)/.095)*smooth((abs(a)-1.1)/.84))*
     Math.sqrt(max(0,1-clamp((y-.162)/(top-.162))**2))
   const bend=length*smooth((.188-y)/.113)
   const wave=wavy?bend*sin(42*y+2.4*sin(3*a)+.65):0
   const lift=(free?(cropped?.001:.003):0)+puff+.0008*cos(19*a+3*t)
     +(swept?(.009*fringe-.002*part)*curl:0)+bend*(.008+.002*sin(19*a)-.014*(1-smooth(t/.073)))+.009*wave
   return [(.089+lift)*sin(theta)*r+.005*wave,y+curl*lift*.55,(-.002-.008*t)+(.105+lift)*cos(theta)*r]
  }
  shell(g,hair,90,long?34:19,(a,t)=>surface(2*pi*(a-.5),t),6)
  // On capped styles only the hair at the temples and nape is exposed.
  const count=free||long?(cropped?59:62):27
  for(let i=0;i<count;i++){
   const a=(i+.21*sin(41*i))*2*pi/count-pi
   if(!free&&abs(a)<.87)continue
   const trailing=long&&abs(a)>.81
   const tip=(cropped?.011:trailing?.023:.018)*(.36+.64*(.5+.5*sin(17.5*i))),volume=free&&!cropped||trailing?.0021:.0006
   const width=(cropped?.0043:trailing?.0093:free?.0085:.0041)*(.86+.22*sin(i*2.7))
   strand(g,tones[i%tones.length],width,curve(trailing?26:free?15:8,t=>{
    const u=(free?.93:.36)*(1-t)-tip*t
    return surface(a+.077*sin(i*13+5*u)*sin(pi*t),u,volume*(.54+.46*sin(pi*t))-.0005)
   }),cropped?.84:trailing?.65:.96,.31)
  }
  if(!free)return
  if(swept)for(let i=0;i<27;i++){
   const j=i/26,end=long?-.82+1.16*j:-1.08+1.4*j
   const fall=.032+.087*(1-j)+.026*cos(i*3.9)
   const wispy=i%3===0
   strand(g,tones[(i+3)%7],wispy?.00091:.0047+.0015*sin(13*i),curve(18,t=>{
    const u=(.64+.075*cos(i))*(1-t)-fall*t
    const a=.23+(end-.23)*t*t+.11*sin(t*pi)*(j-.6)
    const extra=.0015+.004*sin(t*pi)+.006*t**3+.0015*cos(i*5+t)
    return surface(a,u,extra+(wispy?.0012:0))
   }),.989,.33)
  }
  // Fine, irregular tips catch the rim light along the forehead and profile.
  for(let i=0;i<(cropped?47:57);i++){
   const angle=i*2.4%(2*pi)-pi,fall=long&&abs(angle)>.8?.032+.021*cos(i*17):.005+.011*cos(i*17)
   strand(g,tones[(i+2)%7],cropped?.00049:.00071,curve(long?17:9,t=>{
    const u=.45*(1-t)-fall*t
    return surface(angle+.091*sin(i+3*t),u,(cropped?.002:.004)*sin(t*pi)+.0014)
   }),.98)
  }
  // Strays cross the boundary at different angles and sink back into the
  // skin at the temples, breaking the continuous edge of the underlayer.
  for(let i=0;i<55;i++){
   const a=1.27*sin(i*1.813),side=sin(i*11.9)
   if(long&&abs(a)>.76)continue
   strand(g,tones[i%7],.0005+.00014*side,curve(7,t=>{
    const u=.235*(1-t)-(.004+.012*(.5+.5*sin(i*2.8)))*t
    return surface(a+(.139*side+(swept?-.159:.041))*t*t,u,.0003+.0013*sin(i*4)+.0017*t)
   }),.979)
  }
 }
 function drape(g,waves){
  for(const j of [-1,1])for(let k=0;k<7;k++){
   strand(g,tones[k],k%2?.0029:.0012,curve(19,t=>{
    const curl=waves?.007*sin(10.2*t+.14*k+j):0
    return [j*(.059+.029*sin(2.6*t)+curl+.0013*k),.188-t*(waves?.238:.169)+.007*t*sin(k*1.5),
     .069-.021*t-.002*k-.6*curl+.006*sin(6*t+j)]
   }),waves?.94:.76)
  }
 }
 function tied(g,bun,free){
  for(const j of [-1,1]){
   for(let k=0;k<6;k++){
    const shift=.0028*k
    strand(g,tones[k],k===2?.0031:.0015,curve(13,t=>[
     j*(.064+.017*sin(t*2.36)+.002*sin(k+7*t)),.172-(.109+.011*sin(k))*t,
     .058-.02*t-shift+.007*sin(7*t+.29*k)]),.98)
   }
   for(let k=0;k<5;k++)strand(g,tones[k],.0036,[[.071*j,.165-k*.003,.052],[.085*j,.154-k*.005,-.003],[.062*j,.141-k*.009,-.075],[.013*j,.127-k*.006,-.109]])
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
  hairBatch(knot)
 }
 function cut(style,free){
  const g=group(head)
  g.name='hair-'+style
  crown(g,style,free)
  if(style==='bob'||style==='waves')drape(g,style==='waves')
  if(style==='ponytail'||style==='bun')tied(g,style==='bun',free)
  hairBatch(g)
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
