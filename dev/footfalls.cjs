'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const T=require('../assets/three.min.js')
const hits=[],scene=new T.Scene()
const audio={foot:(side,x,z,weight)=>hits.push({side,x,z,weight})}
const Camper=vm.runInNewContext(fs.readFileSync(require.resolve('../camper.js'),'utf8')+'\nCamper',{THREE:T,CampAudio:audio})
const actor=Camper(),{root,pose}=actor
scene.add(root)
const pi=Math.PI
// placeBoot pivots about a heel 89 mm behind and 118 mm below the ankle.
const heel=new T.Vector3(0,-.118,-.089),strike=-.19
const ankleLift=.118*Math.cos(strike)-.089*Math.sin(strike)
const ankleShift=.118*Math.sin(strike)-.089*(1-Math.cos(strike))
function frame(t,step,z,settings={}){
 root.position.set(7,1,z)
 pose(t,{step,walk:1,...settings})
}
function reset(){
 pose(0)
 hits.length=0
}

// Running the same walk at 3x must move the sounds to the correct frames
// without changing the number of steps, their sides or their strength.
function walk(rate){
 reset()
 const stride=.66,speed=1.85
 let prior=0
 for(let frameIndex=0;frameIndex<=120/rate;frameIndex++){
  const t=frameIndex*rate/60,z=t*speed,step=z*pi/stride
  frame(t,step,z)
  assert.equal(hits.length,Math.floor(step/pi+.5))
  if(hits.length>prior){
   const {side,x,z:at,weight}=hits.at(-1),foot=actor.feet[(side+1)/2]
   // A frame can land partway through the heel-to-sole transition. The
   // ankle blends linearly while the foot rotates along an arc.
   const pivot=heel.clone().applyQuaternion(foot.quaternion).add(foot.position)
   assert.ok(Math.abs(pivot.y)<.0003,'heel off ground by '+pivot.y)
   assert.ok(foot.rotation.x<0&&foot.position.y>.118,'expected a rolling heel strike')
   assert.equal(x,7+foot.position.x)
   assert.equal(at,z+foot.position.z)
   assert.ok(weight>0&&weight<=1)
   prior=hits.length
  }
 }
 assert.deepEqual(hits.map(v=>v.side),[1,-1,1,-1,1,-1])
 return hits.map(v=>v.weight.toFixed(5))
}
const normal=walk(1)
root.visible=false // First-person camera
assert.deepEqual(walk(3),normal)
root.visible=true

// Sample the contact instant and flat support exactly for each foot.
for(const side of [1,-1]){
 reset()
 const step=(side>0?.5:1.5)*pi,foot=actor.feet[(side+1)/2]
 frame(0,step-.05,0)
 frame(.02,step,.01)
 assert.equal(hits.length,1)
 assert.equal(hits[0].side,side)
 assert.ok(Math.abs(foot.rotation.x-strike)<1e-8)
 assert.ok(Math.abs(foot.position.y-ankleLift)<1e-8)
 assert.ok(Math.abs(hits[0].z-.01-.33-ankleShift)<1e-8)
 frame(.18,step+.5*pi,.34)
 assert.equal(hits.length,1)
 assert.ok(Math.abs(foot.position.y-.118)<=Number.EPSILON)
}

// Uphill and downhill gait offsets are applied in the rotated camp frame.
reset()
root.rotation.y=pi/2
const hike={grade:-.6,effort:.8,stride:.207,height:(x,z)=>-.6*z}
frame(0,pi/2-.25,-4,{hike,load:'wood'})
frame(.05,pi/2,-3.92,{hike,load:'wood'})
assert.equal(hits.length,1)
const reach=hike.stride+ankleShift,lateral=.104+.042*hike.effort-.021
assert.ok(Math.abs(hits[0].x-7-reach)<1e-8)
assert.ok(Math.abs(hits[0].z+3.92+lateral)<1e-8)
assert.ok(Math.abs(actor.feet[1].rotation.x-strike+Math.atan(hike.grade))<1e-8)
assert.ok(hits[0].weight>+normal[0]&&hits[0].weight<=1)
root.rotation.y=0

for(const settings of [{walk:0},{grounded:false},{seated:1},{chair:1},{slumber:{lie:1,closed:1}},{collapse:.32}]){
 reset()
 frame(0,1,1,settings);frame(.07,1.65,1.1,settings)
 assert.equal(hits.length,0)
}
reset()
frame(0,1,1);frame(.06,1.7,1) // blocked against a wall
frame(.06,1.7,1);frame(.06,4.8,1.4) // paused
frame(.01,8,1.8) // time moved backwards
frame(.02,.5,2);frame(3,2,2.2) // a new segment and a long seek
frame(3.1,5,120) // teleport across camp
assert.equal(hits.length,0)

// An encounter moves the whole guest group. No visitor boots enter the mix.
const guest=new T.Group()
scene.add(guest);guest.add(root)
reset()
frame(0,1,1);frame(.08,1.7,1.1)
assert.equal(hits.length,0)
console.log('Footfalls: synced boot contacts at 1x and 3x, slopes, first person, pauses, jumps, sleeping and NPC exclusion passed.')
