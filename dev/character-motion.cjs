'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const assert=require('node:assert/strict'),THREE=require('../assets/three.min.js')
const source=fs.readFileSync(path.join(__dirname,'..','camper.js'),'utf8')
 .replace('return {root,pose,eyeView','return {body,limbs,root,pose,eyeView')
const actor=vm.runInNewContext(source+';Camper()',{THREE})
const {root,body,limbs}=actor,v=(...a)=>new THREE.Vector3(...a)
const {PI,sin,cos}=Math
let plants=0,maxSlip=0,maxTravel=0,previous=[]
function sample(t,q){
 actor.pose(t,q)
 for(const [i,l] of limbs.entries()){
  const p=l.hand.position
  const shoulder=v(.181*l.side,.467,0).applyMatrix4(body.matrix)
  assert(p.distanceTo(shoulder)<=.699)
  assert(Math.abs(l.elbow.position.distanceTo(p)-.326)<1e-6)
  for(const bone of [l.upper,l.fore,l.thigh,l.shin,l.foot,l.palm]){
   assert(Math.abs(bone.quaternion.length()-1)<1e-6)
  }
  if(previous[i]){
   const travel=previous[i].distanceTo(l.elbow.position)
   maxTravel=Math.max(maxTravel,travel)
   assert(travel<.044,'elbow jumped '+travel+' at '+t)
  }
  previous[i]=l.elbow.position.clone()
 }
}
// Sample complete support phases at walking and hiking speeds, in both
// world axes. In the flat part of the step, the shoe must stay planted.
for(const speed of [1.2,1.85,3.6])for(const yaw of [0,1.18]){
 previous=[]
 root.rotation.y=yaw
 const contact=[]
 for(let i=0;i<480;i++){
  const t=i/120,d=t*speed,step=d*PI/.66
  root.position.set(d*sin(yaw),0,d*cos(yaw))
  sample(t,{step,walk:1,load:speed===1.85?'wood':''})
  for(const [n,l] of limbs.entries()){
   const q=(step/PI+(n?1.5:.5))%2
   const at=l.foot.getWorldPosition(v())
   if(q<.18||q>.76){contact[n]=null;continue}
   assert(Math.abs(at.y-.118)<1e-6)
   if(!contact[n]){contact[n]=at;plants++}
   maxSlip=Math.max(maxSlip,at.distanceTo(contact[n]))
  }
 }
}
assert(plants>60&&maxSlip<1e-6)
previous=[]
for(let n=0;n<=480;n++){
 const t=n/120,u=sin(PI*t/4)**2
 sample(t,{bendDown:.79*u,lean:.65*u,reachForward:.076*u,
  rightHand:[-.33+.31*u,1-u,.77,u],leftHand:[.23,.78-.41*u,.91,u]})
}
// Sweep through the old elbow pole and fold the arms as the torso rises.
// The forearm must not flip when the spoon is put down.
for(const side of [-1,1]){
 previous=[]
 for(let i=0;i<=240;i++){
  const u=i/240,t=i/120
  const hand=[side*(.181-.12*u),1.376+.15*u,.19]
  sample(t,side===1?{leftHand:hand}:{rightHand:hand})
 }
 previous=[]
 for(let i=0;i<=240;i++){
  const u=sin(PI*i/240)**2
  sample(i/120,{legs:{},bendDown:u,leftHand:[.135,.995,.034,u],rightHand:[-.13,1.04,.061,u],
   elbows:{left:[.86,-.3,-.46,u],right:[-.86,-.3,-.46,u]}})
 }
}
for(const tool of ['knife','ladle','cup','spoon']){
 let last
 for(let i=0;i<=120;i++){
  const amount=sin(PI*i/120)**2,rx=tool==='cup'?1.7*amount:0
  const utensil=tool==='spoon'?new THREE.Quaternion().setFromEuler(new THREE.Euler(0,.76,-.38)):null
  actor.pose(i/60,{rightHand:[-.12,.93,.44],leftHand:[.11,.88,.38],kitchenHands:{tool,rx,amount,utensil}})
  const {detail,palm,hand,joint}=limbs[0],{mesh}=detail
  assert(!palm.visible&&mesh.visible&&mesh.parent===hand)
  if(last)assert(last.angleTo(mesh.quaternion)<.21,tool+' grip inversion')
  last=mesh.quaternion.clone()
  assert(joint.position.distanceTo(hand.position)<.112)
  if(i===60){
   const {geometry:g}=mesh
   assert(g.attributes.position.count>3000)
   for(const k of ['position','normal'])for(const target of g.morphAttributes[k]){
    assert(target.count===g.attributes.position.count&&target.array.every(Number.isFinite))
   }
   const handle=utensil?v(1,0,0).applyQuaternion(utensil):tool==='cup'?v(0,1,0):v(0,tool==='knife'?0:-.36,1)
   if(!utensil)handle.applyAxisAngle(v(1,0,0),rx)
   assert(handle.normalize().dot(v(1,0,0).applyQuaternion(mesh.quaternion))>.999)
  }
 }
}
// Turning from the chopping board to the carry tray must not reverse
// the wrist when two interpolated orientations pass 180 degrees apart.
let lastHands,maxTurn=0
for(let i=0;i<=90;i++){
 const u=sin(PI*i/90)**2,amount=u*u
 actor.pose(i/60,{rightHand:[-.07,.99,.42],leftHand:[.09,1.04,.6],
  kitchenHands:{tool:'knife',amount,brace:amount,rx:.09*u,carry:1-u}})
 root.updateMatrixWorld(true)
 const hands=limbs.map(l=>l.detail.mesh)
 for(const [side,m] of hands.entries()){
  if(lastHands)maxTurn=Math.max(maxTurn,lastHands[side].angleTo(m.quaternion))
  assert(!limbs[side].joint.visible)
  if(i===45){
   // The base of the wrist lies inside the sleeve, even on a bent arm.
   const base=v()
   for(let k=0;k<56;k++)base.add(m.getVertexPosition(k,v()))
   const world=m.localToWorld(base.divideScalar(56))
   assert(world.distanceTo(limbs[side].wrist.getWorldPosition(v()))<.025)
  }
 }
 if(i===45){
  const hand=hands[1]
  assert.equal(hand.userData.pads.length,4)
  for(const p of hand.userData.pads){
   const local=root.worldToLocal(hand.localToWorld(p.clone()))
   assert(local.x>.045&&local.y>.98&&local.y<1.01)
  }
 }
 lastHands=hands.map(m=>m.quaternion.clone())
}
assert(maxTurn<.25,'knife to tray wrist flip '+maxTurn)
actor.pose(0,{})
assert(limbs.every(l=>l.palm.visible&&!l.detail.mesh.visible))
console.log('Steps, elbow stability, cooking grips and spoon', {plants,maxSlip,maxTravel,maxTurn})
