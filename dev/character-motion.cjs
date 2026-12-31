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
// Exercise the actual weighted vertices, not just the joint transforms.
// A world-space contact has to hold through acceleration and steering on
// terrain with both longitudinal and cross slope.
const {rig}=actor
assert.equal(rig.chains.length,4)
assert(new Set(rig.skeleton.bones.map(b=>b.name)).size===rig.skeleton.bones.length)
const neck=root.getObjectByName('CamperNeck')
assert(neck.isSkinnedMesh&&neck.skeleton===rig.skeleton)
function deformed(m,i){
 const q=v().fromBufferAttribute(m.geometry.attributes.position,i)
 return m.applyBoneTransform(i,q).applyMatrix4(m.matrixWorld)
}
function checkWeights(){
 let parts=0
 root.traverse(m=>{
  if(m.skeleton!==rig.skeleton)return
  parts++
  const {skinIndex:index,skinWeight:w,position:p}=m.geometry.attributes
  assert(w.count===p.count&&index.count===p.count)
  for(let i=0;i<p.count;i++){
   const base=4*i
   let sum=0
   for(let j=0;j<4;j++){
    const value=w.array[base+j]
    assert(value>=0&&value<=1&&index.array[base+j]<rig.skeleton.bones.length)
    sum+=value
   }
   assert(Math.abs(sum-1)<1e-6)
  }
 })
 assert(parts>=10)
}
function checkSeams(){
 for(const {skins:[a,b]} of rig.chains){
  const n=37,start=a.geometry.attributes.position.count-n
  for(let j=0;j<n;j++)assert(deformed(a,start+j).distanceTo(deformed(b,j))<1e-6)
 }
}
const height=(x,z)=>.21*z-.13*x+.02*sin(2.3*x+z)
let curves=0,drift=0,clearance=0,track=[]
for(let i=0;i<=540;i++){
 const t=i/90,d=1.31*t+.08*sin(t*3.1),yaw=.57*t+.09*sin(t*6),step=d*PI/.695+.07*sin(t*7)
 root.rotation.y=yaw
 const advance=i?d-track.distance:0
 track.distance=d
 root.position.x+=advance*sin(yaw);root.position.z+=advance*cos(yaw)
 root.position.y=height(root.position.x,root.position.z)+.012
 actor.pose(t,{step,walk:1,groundAt:height})
 root.updateMatrixWorld(true)
 for(const [n,l] of limbs.entries()){
  const {hip,knee,ankle,plant,foot}=l
  const upper=knee.position.clone().sub(hip),lower=ankle.clone().sub(knee.position)
  for(const segment of [upper,lower])assert(Math.abs(segment.length()-.406)<1e-6)
  const angle=upper.angleTo(lower)*180/PI
  assert(angle>=rig.limits.knee[0]-1e-6&&angle<=rig.limits.knee[1]+1e-6)
  const phase=(step/PI+(n?1.5:.5))%2
  if(phase<.18||phase>.76){track[n]=null;continue}
  assert.equal(plant.weight,1)
  const pos=foot.getWorldPosition(v()),rot=foot.getWorldQuaternion(new THREE.Quaternion())
  if(!track[n]){track[n]={pos,rot};curves++}
  drift=Math.max(drift,pos.distanceTo(track[n].pos))
  assert(rot.angleTo(track[n].rot)<1e-6)
  let gap=Infinity
  for(const [x,z] of [[-.048,-.05],[.048,-.05],[-.048,.139],[.048,.139],[0,-.09],[0,.18]]){
   const p=v(x,-.121,z).applyQuaternion(rot).add(pos)
   gap=Math.min(gap,p.y-height(p.x,p.z))
  }
  clearance=Math.max(clearance,Math.abs(gap))
 }
 if(i%60===0)checkSeams()
}
assert(curves>=10&&drift<1e-6&&clearance<1e-6)
root.position.set(0,0,0);root.rotation.y=0
for(const settings of [{},{gender:'female',swim:true},{gender:'male',pants:'#3c4d50'}]){
 actor.outfit(settings)
 actor.pose(1,{bendDown:.63,look:.02,lean:.32})
 root.updateMatrixWorld(true)
 assert(limbs.every(l=>!l.plant.weight))
 checkWeights();checkSeams()
 const last=neck.geometry.attributes.position.count-1
 const collar=deformed(neck,0),jaw=deformed(neck,last)
 actor.pose(1,{bendDown:.63,look:5,lean:.32,focus:-4})
 root.updateMatrixWorld(true)
 assert(deformed(neck,0).distanceTo(collar)<1e-6)
 assert(deformed(neck,last).distanceTo(jaw)>.015)
 const head=rig.skeleton.bones.find(b=>b.name==='Head')
 const relative=body.matrixWorld.clone().invert().multiply(head.matrixWorld)
 const euler=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromRotationMatrix(relative.extractRotation(relative)))
 assert(Math.abs(euler.y)<=rig.limits.neck[1]*PI/180+1e-6)
 assert(Math.abs(euler.x)<=rig.limits.neck[0]*PI/180+1e-6)
}
console.log('Weighted body, continuous joints, neck limits and hillside contacts',{curves,drift,clearance})
