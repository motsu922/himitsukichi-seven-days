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
 function look(cam,x,y,z,sight,pose,blend,lie=0,at=null){
  const crouch=pose.bendDown||0,sit=pose.seated||0
  const yaw=sight+pan+(pose.look||0)*.44*blend
  const pitch=clamp(-.09+((pose.gaze??-.09)+.09)*blend+1.2*lie+tilt,-1.38,1.38)
  const reach=.06-.15*crouch-.175*sit+.26*(pose.lean||0)
  cam.position.set(x+reach*Math.sin(sight),y+1.595-.447*crouch-.786*sit+.008*Math.sin(2*(pose.step||0)),z+reach*Math.cos(sight))
  // Lying down, the eyes are wherever the head rests, looking up.
  if(lie&&at)cam.position.lerp(at,lie)
  cam.lookAt(cam.position.x+Math.sin(yaw),cam.position.y+Math.tan(pitch),cam.position.z+Math.cos(yaw))
 }
 return {turn,look,hideHead:value=>actor.eyeView(value)}
}

// The watching moments of a hobby (hobby.js): a few steps out, crouch, and a
// close look through a magnifier at the very find the notebook will record.
const HobbyWatch=(()=>{
 const ease=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)}
 // Open ground near the edge of camp, the nearest first. Null falls back to
 // the place where the camper already stands.
 function spot(w,s,start,layout,trees,ground,sea){
  const pieces=layout.map(p=>[Layout.absolute(layout,p),Layout.dimensions(p)])
  // The wood and stone piles stand beside the furniture.
  for(const id of ['stock-wood','stock-stones']){const p=w.geo[id]?.userData;if(p)pieces.push([p,[p.w||1.2,p.d||1.2]])}
  const open=(x,z,m)=>pieces.every(([p,[a,b]])=>Math.abs(x-p.x)>a/2+m||Math.abs(z-p.z)>b/2+m)
  // Start on the side the player is looking from, so nothing hides the scene.
  const {az}=w.orbit()
  for(const r of [3.7,4.6,5.5])for(let n=0;n<8;n++){
   const a=az+.12+Math.ceil(n/2)*(n%2?1:-1)*Math.PI/9,x=r*Math.sin(a),z=r*Math.cos(a)
   if(!open(x,z,.75)||ground(x,z)<sea+.1)continue
   const path=Trail.pick(s,start,{x,z},trees)
   if(!path||!open(...path.at(-1),.3))continue
   const [px,pz]=path.at(-1)
   if(Math.abs(ground(px,pz)-ground(x,z))<.3)return {x:px,z:pz,faceX:x,faceZ:z,path}
  }
  return null
 }
 function activity(w,s,p,{k}){
  const id=Hobby.meet(s,k),{prefix,view}=Hobby.defs[k],name=Hobby.names[id]
  const fresh=!Hobby.notes(s,k)[id]
  const find=world?.fieldNotes?.specimen(prefix+id)||world?.fieldNotes?.specimen('slime-'+id)
  let base
  if(find){
   base=new THREE.Vector3(p.faceX,p.ground(p.faceX,p.faceZ),p.faceZ)
   find.root.position.copy(base);find.root.position.y+=find.flies?.8:find.lift
   find.root.rotation.y=p.angle+2.2
   find.root.visible=false;w.scene.add(find.root)
  }
  function pose(u,t){
   const settle=ease(u/.13)*ease((1-u)/.13),near=ease((u-.17)/.12)*ease((.93-u)/.1),lean=.5-.5*Math.cos(Math.PI*5*u)
   if(find){
    // A creature arrives while the camper searches; flowers were always there.
    const come=find.move?ease((u-.1)/.13):1,leave=find.move?ease((u-.9)/.1):0
    find.root.visible=u>0&&u<1&&come>.02&&leave<.98
    if(find.flies){
     find.root.position.set(base.x+(1-come)*1.3-leave*1.2+.05*Math.sin(t*1.3),base.y+.8+.05*Math.sin(t*2.1)+(1-come)*.7+leave*.9,base.z+(1-come)*.9+.05*Math.cos(t*1.1))
    }else if(find.move){
     const crawl=.13*Math.sin(t*.5)
     find.root.position.set(base.x+crawl*Math.sin(p.angle+2.2)+(1-come)*.4,base.y+find.lift,base.z+crawl*Math.cos(p.angle+2.2))
    }
    find.move?.(t,.5+.4*Math.sin(t*.9))
   }
   const drop=.447*settle*.94,back=.15*settle
   const hand=(x,y,z,v)=>[x,y-drop,z-back,v]
   return {
    task:u<.2?view:name+(fresh?'　初めて記録！':''),
    hat:p.hat,bendDown:.94*settle,lean:(.2+.06*lean)*settle,focus:(find?.flies?.1:.42)*settle,look:u<.2?.35*Math.sin(u*40)*settle:.05*Math.sin(t*.7),
    gaze:find?.flies?-.3:-.72,
    tool:near>.12?'loupe':'',angle:-.32,
    rightHand:hand(-.07,1.36+.03*lean,.42+.05*lean,near),
    leftHand:hand(.2,.86,.3,settle)
   }
  }
  return {pose,dispose(){find?.dispose()}}
 }
 return {spot,activity}
})()
