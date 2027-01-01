// A grade of .5 means 50 cm of rise per horizontal metre. Sample the
// undug surface so a single shovel hole or a deck edge cannot trigger a climb.
const Hiking=(()=>{
 const {sin,cos,min,max,abs,PI}=Math
 const clamp=x=>min(1,max(0,x))
 const smooth=x=>clamp(x)**2*(3-2*clamp(x))
 function grade(surface,x,z,yaw){
  if(max(abs(x),abs(z))<=Layout.radius)return 0
  const dx=.55*sin(yaw),dz=.55*cos(yaw)
  return (surface(x+dx,z+dz)-surface(x-dx,z-dz))/1.10
 }
 function pace(g){
  const h=abs(g)
  return 1-(g>0?.55:.38)*smooth((h-.14)/.58)-.115*smooth((h-.72)/.64)
 }
 function cadence(g){
  return PI/.66*(1+.35*smooth((abs(g)-.14)/.37)+.32*smooth((abs(g)-.51)/.55))
 }
 function fit(pose,surface,x,z,yaw,s){
  if(!pose.walk)return
  const g=grade(surface,x,z,yaw),h=abs(g)
  if(h<.06)return
  const dx=sin(yaw),dz=cos(yaw),y=surface(x,z)
  const height=(side,reach)=>surface(x+dz*side+dx*reach,z-dx*side+dz*reach)-y
  const uphill=g>0,step=pose.step,walk=pose.walk
  const effort=smooth((h-.14)/.32)*walk
  const scramble=smooth((g-.44)/.20)*walk
  const descent=uphill?0:effort,heave=sin(step)**2
  const brace=smooth((h-.22)/.09)*walk
  // Downhill the knees give a little with each step and the body stays
  // nearly upright; a deep crouch with a backward lean read as sitting on
  // air (Dec 30 playtest).
  const squat=effort*(uphill?.23:.08)+scramble*.48+(uphill?.13:.04)*effort*heave
  pose.bendDown=squat
  pose.lean=effort*(uphill?.285:-.06)+.59*scramble+(uphill?.055:.03)*effort*sin(2*step)
  pose.focus=(pose.focus||0)+(uphill?.055:.22)*effort-.30*scramble
  pose.look=(pose.look||0)*(1-.74*effort)
  const stride=.33*PI/.66/cadence(g)
  // Lift the swinging boot higher only when stepping up onto the slope.
  pose.hike={grade:g,effort,scramble,height,stride,climb:uphill?.095:.015}
  if(!brace)return
  // The stick plants with the opposite boot. During the support half-cycle
  // the tip recedes by the actual stride length, then swings clear of rocks.
  const side=pose.rightHand?1:-1,phase=-side*sin(step),swing=max(0,-side*cos(step))
  const sweep=Math.asin(phase)*2/PI
  const lateral=side*(.395+.055*descent)
  const forward=(uphill?.24:.32)+stride*sweep
  const tip=[lateral,height(lateral,forward)+.016+.155*swing,forward]
  const reach=.28+.12*phase+.245*scramble
  const grip=[side*.31,1.02-.23*squat+.095*swing+.1*g*phase-.106*scramble,reach,brace]
  grip[1]=min(1.2,max(.67,tip[1]+.41,min(grip[1],tip[1]+1.07)))
  pose[side===-1?'rightHand':'leftHand']=grip
  pose.hike.pole={side,tip,brace}
  if(s&&typeof CampScore!=='undefined'&&CampScore.owns(s,'poles'))pose.hike.pole.carbon=true
  if(side===1)return // The other hand is carrying the water bucket.
  const reachOut=.69-stride*.75*sweep
  const rock=height(.265,reachOut)+.072+.14*max(0,-cos(step))
  // Downhill the free arm rides a little out from the hip for balance,
  // not raised forward at chest height.
  const arm=[.41+.06*descent,.86+.03*descent+(.08-.03*descent)*phase,.19-(.22-.1*descent)*phase]
  const hand=[.265,min(.94,max(.25,rock)),reachOut]
  pose.leftHand=[...arm.map((v,i)=>v+(hand[i]-v)*scramble),brace]
 }
 return {grade,pace,cadence,fit}
})()
if(typeof module!=='undefined')module.exports=Hiking
