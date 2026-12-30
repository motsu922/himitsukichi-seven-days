'use strict'
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const THREE=require('../assets/three.min.js'),Field=require('../field.js'),Game=require('../game.js')
const Fungi=vm.runInNewContext(fs.readFileSync(require.resolve('../fungi.js'),'utf8')+'\nFungi',{THREE,Field,Game})
const scene=new THREE.Scene(),specimens=Fungi({scene,ground:()=>0})
const samples=new Map()
for(const area of [0,1,2,3]){
 const state=Game.start(area,Field.survey(area,210,0))
 for(let season=0;season<4;season++){
  state.turn=season*4*Game.seasonDays
  assert.equal(Game.season(state),season)
  for(let x=-100;x<110;x+=9)for(let z=-100;z<111;z+=11){
   const at=new THREE.Vector3(x-state.site.x,0,z-state.site.z)
   const data={area,state,at,ultra:true}
   specimens.frame(data)
   for(const item of specimens.subjects().filter(e=>e.id.startsWith('slime-'))){
    assert.equal(area,0)
    assert(season<3)
    assert(item.rare&&item.foodId==null&&item.latin)
    const pos=item.object.position,rx=pos.x+state.site.x,rz=pos.z+state.site.z
    assert(Field.canopyAt(area,rx,rz)>=.04)
    const d=Math.min(...Field.waterInfo(area,rx,rz))
    assert(d>=3.5&&d<=75)
    if(samples.has(item.id))continue
    const geometry=item.object.geometry
    for(const a of ['position','normal','color'])assert(geometry.attributes[a].array.every(Number.isFinite))
    specimens.reset()
    specimens.frame(data)
    const again=specimens.subjects().find(e=>e.key===item.key)
    assert.equal(again.id,item.id)
    assert(again.object.position.equals(pos))
    samples.set(item.id,[rx,rz])
   }
  }
 }
}
assert.equal(samples.size,3)
specimens.reset()
assert.equal(scene.getObjectByName('Fungi').children.length,0)
console.log('Photographic deadwood specimens in shaded lowlands:',Object.fromEntries(samples))
