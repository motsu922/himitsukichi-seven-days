// A camp break uses the same rig and held objects at eye level and in orbit.
// Coordinates are relative to standing shoulders. Lower the gestures with the hips.
function CampMoment(i,p){
 const {sin,cos,PI,min,max}=Math
 const ease=v=>{v=min(1,max(0,v));return v*v*(3-2*v)}
 function pose(u,t){
  const settle=ease(u/.155)*ease((1-u)/.155)
  const move=ease(u/.11)*ease((1-u)/.11)
  const inhale=.5-.5*cos(PI*6*u)
  const bend=p.seat?settle:i===9?.79*settle:0
  const seated=p.sheltered?1:0
  const drop=.447*bend+.786*seated,back=.15*bend+.175*seated
  const hand=(x,y,z,k=move)=>[x,y-drop,z-back,k]
  const q={seated,bendDown:bend,lean:.075*seated,look:.12*sin(t*.79),focus:.02*cos(t),gaze:0}
  if(i===0||i===1){
   const lift=move*(.5-.5*cos(4*PI*u))**2
   const toast=i===1?sin(PI*min(1,u*4))**2:0
   q.tool=move>.6?'cup':'';q.angle=-.51*lift
   q.rightHand=hand(-.148+.111*lift,1.222+.149*lift+.19*toast,.405-.174*lift+.145*toast)
   if(i===0)q.leftHand=hand(.053-.029*lift,1.222+.135*lift,.411-.17*lift)
   q.focus=.27-.46*lift;q.gaze=i===1?-.16+.11*lift:-.49+.4*lift
  }else if(i===2||i===8){
   const sky=ease((u-.08)/.24)*ease((.96-u)/.2)
   q.focus=-sky*.66;q.look=.39*sin(t*.45)*sky
   q.gaze=i===2?-.82+1.78*sky:.14+.62*sky
   if(i===8)q.rightHand=hand(-.052,1.716,.222,sky)
  }else if(i===3||i===4){
   q.lean=(-.14+.038*cos(PI*6*u))*settle
   q.rightHand=hand(-.21,1.028,.426);q.leftHand=hand(.192,1.054,.39)
   q.focus=-.11*settle;q.gaze=-.23+.12*inhale
  }else if(i===5){
   q.focus=-.19*move;q.look=.36*sin(PI*4*u)
   q.rightHand=hand(-.162,1.596,.067,settle*(.8+.2*sin(t)))
   q.gaze=.07
  }else if(i===6){
   q.lean=-.09*inhale;q.focus=-.23*inhale
   for(const j of [-1,1])q[j<0?'rightHand':'leftHand']=hand(j*(.32+.34*inhale),.882+.53*inhale,.235+.107*inhale)
   q.gaze=-.21+.39*inhale
  }else if(i===7){
   const lift=ease(u/.2)*ease((1-u)/.21)
   q.look=.19*sin(PI*4*u);q.focus=-.32*lift;q.lean=-.095*lift
   for(const j of [-1,1])q[j<0?'rightHand':'leftHand']=hand(j*(.245+.26*sin(PI*lift))+.19*sin(PI*4*u)*lift, .87+1.037*lift,.218+.12*sin(PI*lift))
   q.gaze=-.16+.76*lift
  }else if(i===9){
   q.lean=.31*settle;q.focus=.36*move
   q.rightHand=hand(-.154,1.135+.048*cos(3*t),.578+.061*sin(3*t))
   q.leftHand=hand(.154,1.135+.048*sin(3*t),.578+.061*cos(3*t))
   q.gaze=-.73
  }else if(i===10){
   const a=Tablet.pose(7,u,t,!!seated)
   a.sketch=ease((u-.13)/.7)
   a.gaze=-.835;a.rightHand[2]+=.105;a.leftHand[2]+=.105
   return a
  }else if(i===11){
   const lift=(.5-.5*cos(PI*6*u))**2
   q.tool=move>.57?'snack0':''
   q.rightHand=hand(-.12+.086*lift,1.204+.19*lift,.371-.161*lift)
   q.leftHand=hand(.03,1.191,.352)
   q.focus=.29-.21*lift;q.gaze=-.59+.21*lift
  }
  return q
 }
 return {pose,dispose(){}}
}

// Orbit and eye-level drag angles are independent, including during a pause.
function MomentLook(actor){
 let pan=0,tilt=0
 const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
 function turn(dx,dy){pan-=dx*.006;tilt=clamp(tilt-dy*.005,-1.4,1.4)}
 function look(cam,x,y,z,sight,pose,blend){
  const crouch=pose.bendDown||0,sit=pose.seated||0
  const yaw=sight+pan+(pose.look||0)*.44*blend
  const pitch=clamp(-.09+((pose.gaze??-.09)+.09)*blend+tilt,-1.38,1.38)
  const reach=.06-.15*crouch-.175*sit+.26*(pose.lean||0)
  cam.position.set(x+reach*Math.sin(sight),y+1.595-.447*crouch-.786*sit+.008*Math.sin(2*(pose.step||0)),z+reach*Math.cos(sight))
  cam.lookAt(cam.position.x+Math.sin(yaw),cam.position.y+Math.tan(pitch),cam.position.z+Math.cos(yaw))
 }
 return {turn,look,hideHead:value=>actor.eyeView(value)}
}
