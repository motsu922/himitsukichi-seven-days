// East is +X on the survey. Clock interpolation never advances simulation turns.
function Daylight(w){
 const T=THREE,{sin,cos,PI,min,max}=Math,{scene,sun,sky,cam}=w
 const clamp=x=>max(0,min(1,x)),color=c=>new T.Color(c)
 // The four action periods are morning, noon, late afternoon and night.
 const keys=[
  [0,6,0xffc379,0xffeee0,0xffd9ac,2.2,1.58],
  [.48,9.1,0xffdfaa,0xe9f4ff,0xc2e0ee,2.59,1.58],
  [1,12,0xfff1d1,0xe3f1ff,0xb6d9ea,3.12,1.5],
  [1.6,16,0xffd591,0xffe9d4,0xffd4ab,2.41,1.46],
  [2,17,0xffab63,0xffe0c5,0xffba8b,2.12,1.41],
  [2.18,17.96,0xff7939,0xe3c2cc,0xf68c74,.97,1.18],
  [2.38,18.6,0xee6977,0xaa8dc9,0x825d91,.22,1],
  [2.65,20,0x8aaee2,0x859bd4,0x2a3b62,.38,.5],
  [3,22,0x719cde,0x8eaae4,0x1d3153,.39,.46],
  [3.45,4.45,0x718fd0,0x959dda,0x283862,.29,.58],
  [3.69,5.35,0xd3898e,0xc4a4cf,0x9a819f,.21,.98],
  [3.8,5.7,0xff984e,0xffbd98,0xfba583,.78,1.13],
  [4,6,0xffc379,0xffeee0,0xffd9ac,2.2,1.58]
 ].map(a=>a.map((v,k)=>k>=2&&k<=4?color(v):v))
 const fog=color(0),grey=color(0xbac8ce),cloudCover=color(0xd3e2ed)
 const moonBounce=color(0x475375),earthBounce=color(0xb8ac93),snowBounce=color(0xd7e5f9)
 const direction=new T.Vector3(),axis=new T.Vector3()
 let phase=0,prev=null,start=0,preview=0,initial=0,siteState=null
 const settings={direction,cloud:0,altitude:0,twilight:0,clarity:0,wet:false,subjectRange:0}
 // Measure from the camera's subject, not from the phone's screen shape.
 // Streamed terrain reaches at least 30 m beyond the walker. Finish the
 // blend within that bound even in clear weather so tiles never pop in.
 function air(distance){
  const layer=scene.fog
  if(!layer?.isFog)return
  // Country selection always shows a clear day, even after a rainy save.
  const clarity=siteState?settings.clarity:1,wet=siteState&&settings.wet
  settings.subjectRange=distance
  // In daylight only the final strip of streamed ground needs a blend.
  layer.near=max(2,distance-.6+24.6*clarity)
  layer.far=distance+26+4*clarity-(wet?7:0)
 }
 let lat=0,decl=0
 function set(s,played,map=s?.map??0){
  siteState=s
  const country=Game.countries[map]
  lat=country.lat*PI/180
  decl=country.declination[Game.season(s||{map,turn:0})]*PI/180
  if(s&&prev!==null&&!played&&s.turn===prev+1){
   start=CampTime.now()
  }else if(s?.turn!==prev||played)start=0
  prev=s?.turn??null;phase=prev||0;preview=0
 }
 function view(){
  if(preview){preview=0;return}
  preview=CampTime.now()
  initial=(phase%4===2?1.92:3.69)
 }
 function frame(ms,weather,trip){
  let t=phase
  if(start){
   const f=clamp((ms-start)/4500)
   t-=1-f*f*(3-2*f)
   if(f===1)start=0
  }
  if(trip)t=phase+trip.turnProgress
  // Match the watch dial even during small tasks and between orders.
  if(siteState&&typeof CampClock!=='undefined'){
   const job=Journey.current
   const minute=CampClock.visible(job?s:siteState,job)
   const hour=(minute-360)%1440/60+6
   const i=keys.findIndex(k=>(k[1]+(k[0]>3?24:0))>hour)
   if(i>0){
    const [a,from]=keys[i-1],[b,to]=keys[i]
    const low=from+(a>3?24:0),high=to+(b>3?24:0)
    t=a+(b-a)*(hour-low)/(high-low)
   }
  }
  if(preview){
   const elapsed=max(0,(ms-preview)/1000)
   if(elapsed>=24)preview=0
   else{
    // Hold on the horizon longer than on the midday part of the sky.
    const keyframes=[[0,3.69],[5,4],[9,5],[14,6],[19,6.37],[24,7.69]]
    const offset=(elapsed+(initial<2?13:0))%24
    const k=keyframes.findIndex(v=>v[0]>offset)
    const [a,b]=keyframes[k-1],[c,d]=keyframes[k]
    t=b+(d-b)*(offset-a)/(c-a)
   }
  }
  const u=(t+4)%4,j=keys.findIndex(k=>k[0]>u),l=keys[j-1],r=keys[j]
  const f=(u-l[0])/(r[0]-l[0])
  const h=l[1]+((r[1]-l[1]+24)%24)*f
  // East is +X and south is +Z. Use the regional latitude and a
  // representative declination per period; game hours are local solar time.
  const angle=(h-6)*PI/12,day=sin(lat)*sin(decl)+cos(lat)*cos(decl)*sin(angle)
  direction.set(cos(decl)*cos(angle),day,sin(lat)*cos(decl)*sin(angle)-cos(lat)*sin(decl)).normalize()
  const cover=weather.w===0?0:weather.w===1?.48:.89
  settings.cloud=cover;settings.altitude=direction.y
  // One low-sun window shared by the sky and aerial perspective. The
  // twilight persists briefly after sunset and fades away under heavy cloud.
  const smooth=T.MathUtils.smoothstep
  settings.twilight=smooth(day,-.19,.035)*(1-smooth(day,.09,.42))*(1-cover)**2
  // Strong wind also has an overcast sky, but no rain curtain.
  settings.wet=!!weather.rain||weather.w===2||weather.w===4
  // Keep the warm sky and shafts at low sun without bleaching whole
  // stands of trees for the first and last hours of a clear day.
  settings.clarity=smooth(day,-.35,-.14)*(settings.wet?0:cover===0?1:.86)
  const moon=day<-.16
  axis.copy(direction)
  if(moon)axis.negate()
  axis.y=max(.1,axis.y)
  sun.position.copy(sun.target.position).addScaledVector(axis.normalize(),15)
  sun.color.copy(l[2]).lerp(r[2],f).lerp(cloudCover,cover*.48)
  sun.intensity=(l[5]+(r[5]-l[5])*f)*(1-cover*.86)
  sky.color.copy(l[3]).lerp(r[3],f).lerp(cloudCover,cover*.57)
  sky.groundColor.copy(moonBounce).lerp(siteState?.map===2?snowBounce:earthBounce,clamp((day+.17)*3.8))
  sky.intensity=(l[6]+(r[6]-l[6])*f)*(1-cover*.09)
  fog.copy(l[4]).lerp(r[4],f).lerp(grey,cover*clamp(day*3+.68))
  scene.background.copy(fog)
  if(scene.fog)scene.fog.color.copy(fog)
  if(preview){
   const arc=PI*(clamp((h-8)/8)+clamp((h-20)/3.5))
   cam.position.set(-cos(arc)*12,8.3,3.8-sin(arc)*12)
   cam.lookAt(cos(arc)*6,7.3,sin(arc)*6)
   air(16)
   return (day<-.12?'星空':h<7.2?'日の出':h>16.7?'日没':'日差し')+'　'+String(Math.floor(h)%24).padStart(2,'0')+':'+String(Math.floor((h%1)*60)).padStart(2,'0')
  }
  return ''
 }
 return {frame,settings,set,view,air,get preview(){return !!preview}}
}
