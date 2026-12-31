'use strict'
// Coordinates are in metres relative to the current spot, never the player.
const Mowing=(()=>{
 const radius=5.4,n=6,tau=2*Math.PI
 const game=()=>typeof Game!=='undefined'?Game:require('./game.js')
 const clock=()=>typeof CampClock!=='undefined'?CampClock:require('./camp-clock.js')
 function patch(s){
  const p=s?.mown
  return p&&clock().minutes(s)<p.until?p:null
 }
 function center(s){
  if(!game().hasTent(s)&&!s.built?.includes(0))return null
  const layout=typeof Layout!=='undefined'?Layout:require('./layout.js')
  const p=layout.initial(s).find(f=>f.type==='shelter')
  return p?{x:p.x,z:p.z}:null
 }
 function reason(s){
  if(!center(s))return '先にテントを設営しよう'
  if(s.site?.cave)return '洞窟の中では草刈りは不要です'
  if(patch(s))return '草はまだ短いです'
  if(s.turn%4===3)return '草刈りは明るい時間に'
  if(game().weather(s).rain)return '雨が上がるまで待とう'
  return ''
 }
 function apply(s,minutes){
  s.mown={...center(s),until:clock().minutes(s)+minutes+3*1440}
 }
 function inside(p,x,z){
  if(!p)return false
  const a=x-p.x,b=z-p.z
  if(a*a+b*b>radius*radius)return false
  if(p.done==null||p.done>=n)return true
  const angle=(Math.atan2(a,b)+tau+tau/(2*n))%tau
  return angle*n<p.done*tau
 }
 // Try each swath from the previous one, keeping both feet and the
 // sickle clear of walls, rocks, the hearth and stored materials.
 function route(s,start,trees,extra){
  if(reason(s))return null
  const home=center(s),path=Trail.nearby(s,start,trees,extra),stops=[]
  let from=start,back
  const covered=Layout.clearanceMask(Layout.initial(s))
  for(let j=0;j<n;j++){
   for(const [r,delta] of [[3.75,0],[4.1,.35],[3.8,-.35],[3,.18],[2.6,-.22]]){
    const a=j*tau/n+delta,point=d=>[home.x+d*Math.sin(a),home.z+d*Math.cos(a)]
    const at=point(r),face=point(r+.72)
    if(covered(...at)||covered(...face)||Resources.rock(s,...at)||Resources.rock(s,...face))continue
    const walk=path(from,at,face)
    if(!walk)continue
    const homePath=path(at,start)
    if(!homePath)continue
    stops.push({kind:'mow',x:at[0],z:at[1],faceX:face[0],faceZ:face[1],path:walk,sector:j})
    from=at;back=homePath
    break
   }
  }
  if(!stops.length)return null
  for(const [j,p] of stops.entries()){
   p.number=j+1;p.total=stops.length
   p.done=stops[j+1]?.sector??n
   p.home=home
  }
  return {stops,back}
 }
 function activity(w,p){
  let cut=false
  return {pose(u){
   const ease=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
   const weight=ease(u/.18)*ease((1-u)/.16),phase=6*Math.PI*u
   const sweep=-Math.cos(phase),lift=Math.max(0,-Math.sin(phase))
   if(!cut&&u>=.48){w.trimGrass({...p.home,done:p.done});cut=true}
   return {tool:'sickle',angle:2.52-lift*.34,rightGrip:1,work:weight,
    bendDown:.77*weight,focus:.83*weight,look:.18*sweep,twist:.29*sweep*weight,
    shift:(-.06+.067*sweep)*weight,lean:.15*weight,forward:.065*weight,
    rightHand:[-.19+.26*sweep,.51+.11*lift,.41+.11*Math.sin(phase),weight],
    leftHand:[.29,.76,.24,weight]}
  },dispose(){}}
 }
 return {patch,inside,reason,apply,route,activity}
})()
if(typeof module!=='undefined')module.exports=Mowing
if(typeof YaeiLocale!=='undefined')YaeiLocale.rows({
 '草刈り':['Mow grass','割草','풀 베기','ตัดหญ้า','Cortar a erva'],
 'テント周りの草刈り':['Mow around the tent','清理帐篷周围的杂草','텐트 주변 풀 베기','ตัดหญ้ารอบเต็นท์','Cortar a erva à volta da tenda'],
 '鎌で草を刈る':['Cutting grass with a sickle','用镰刀割草','낫으로 풀 베는 중','ใช้เคียวตัดหญ้า','A cortar a erva com uma foice'],
 'テント周りの草を刈った':['Mowed around the tent','清理了帐篷周围的杂草','텐트 주변 풀을 베었다','ตัดหญ้ารอบเต็นท์แล้ว','Erva cortada à volta da tenda'],
 '先にテントを設営しよう':['Pitch a tent first','请先搭帐篷','먼저 텐트를 치세요','กางเต็นท์ก่อน','Monta a tenda primeiro'],
 '洞窟の中では草刈りは不要です':['No mowing needed inside a cave','洞穴中无需割草','동굴에서는 풀을 벨 필요가 없어요','ในถ้ำไม่ต้องตัดหญ้า','Não é preciso cortar erva na gruta'],
 '草はまだ短いです':['The grass is still short','草还很短','아직 풀이 짧아요','หญ้ายังสั้นอยู่','A erva ainda está curta'],
 '草刈りは明るい時間に':['Mow in daylight','请在白天割草','낮에 풀을 베세요','ตัดหญ้าตอนกลางวัน','Corta a erva de dia'],
 '雨が上がるまで待とう':['Wait for the rain to stop','请等雨停','비가 그칠 때까지 기다리세요','รอให้ฝนหยุดก่อน','Espera que pare de chover'],
 '刈った草は3日後に伸びます':['Grass grows back in 3 days','草会在3天后重新长出','3일 뒤 풀이 다시 자랍니다','หญ้าจะงอกใหม่ใน 3 วัน','A erva volta a crescer em 3 dias'],
 '草を刈る場所まで通れません':['No path to the grass','无法到达草地','풀밭에 갈 수 없어요','ไปไม่ถึงสนามหญ้า','Sem caminho até à relva']
})
