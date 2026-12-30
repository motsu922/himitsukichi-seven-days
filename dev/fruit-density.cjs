'use strict'
// Sample both generators at the same positions and viewing radius. Count
// clusters, not individual caps in a clump or berries on a branch.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
Object.assign(global,{THREE:require('../assets/three.min.js'),Field:require('../field.js'),Game:require('../game.js')})
const fungi=vm.runInThisContext(fs.readFileSync(__dirname+'/../fungi.js','utf8')+'\nFungi')({scene:new THREE.Scene(),ground:()=>0})
for(let area=0;area<4;area++){
 let nuts=0,caps=0,n=0,empty=0
 for(const seed of [0,311,28219]){
  Field.configure(seed)
  const state=Game.start(area,Field.survey(area,210,0))
  for(let X=-407;X<=407;X+=46)for(let Z=-409;Z<=409;Z+=46){
   if(Math.min(...Field.waterInfo(area,X,Z))<8)continue
   const at=new THREE.Vector3(X-state.site.x,0,Z-state.site.z)
   if(at.length()<24)continue
   state.turn=n%4*16
   const season=Game.season(state)
   fungi.frame({at,area,state,ultra:true})
   const count=Field.foraging(area,X-10,Z-10,season).filter(p=>p.id===0&&Math.hypot(p.x-X,p.z-Z)<=10).length
   nuts+=count
   if(!count)empty++
   caps+=fungi.subjects().filter(o=>o.object.position.distanceTo(at)<=10.001).length
   n++
  }
 }
 console.log(area,n,nuts,caps,Math.round(nuts/n*100)/100,Math.round(caps/n*100)/100,'sites with fruit',Math.round((1-empty/n)*100)+'%')
 assert(nuts>caps*1.15&&nuts>n*2.5)
}
