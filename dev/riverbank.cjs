const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const Game=require('../game.js'),Field=require('../field.js'),Resources=require('../resources.js'),THREE=require('../assets/three.min.js')
const Riverbank=vm.runInNewContext(fs.readFileSync(require.resolve('../riverbank.js'),'utf8')+';Riverbank',{THREE,Field,Resources})

// Sample both banks, one metre back from the water. Neither the sea nor
// the lake is part of a river bend. All channel centres must remain clear.
let total=0,bars=0
for(const seed of [0,1,127,41306,324916,2147483647]){
 Field.configure(seed)
 for(const map of [0,1,2,3]){
  const [px,pz]=Field.pond(map)
  assert.equal(Field.gravel(map,px+74,pz),0)
  let east=0,west=0,partial=0
  for(let z=-497;z<=497;z++){
   const mid=Field.channel(map,z),width=-Field.waterInfo(map,mid,z)[0]
   const bend=Field.channel(map,z+12)+Field.channel(map,z-12)-2*mid
   for(const side of [-1,1]){
    assert.equal(Field.gravel(map,mid+side*(width-.1),z),0)
    const g=Field.gravel(map,mid+side*(width+1),z)
    assert(g>=0&&g<=1)
    if(map===1){assert.equal(g,0);continue}
    total++
    if(g>0)assert(side*bend>0)
    if(g>0&&g<1)partial++
    if(g>.5){bars++;if(side>0)east++;else west++}
   }
  }
  if(map!==1)assert(east&&west&&partial&&east+west<700)
 }
}
Field.configure(0)
const s=Game.start(0,Field.survey(0,-73,-157)),sea=Resources.waterY(s)
const before=JSON.stringify(s),scene=new THREE.Scene(),decorate=Riverbank.renderer({scene})
const x0=-40,z0=0,step=.5
const sample=Array.from({length:41},(_,i)=>Array.from({length:41},(_,j)=>Resources.surface(s,x0+i*step,z0+j*step)))
const geometry=new THREE.BufferGeometry(),positions=[]
sample.forEach((row,i)=>row.forEach((y,j)=>positions.push(x0+i*step,y,z0+j*step)))
positions.push(...Array(18).fill(0)) // Water quad follows the ground in each tile.
geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
const draw=()=>decorate(s,{geometry,name:'trail-2:0'},sea,step,sample,x0,z0)
const batch=draw(),uv=geometry.attributes.uv
assert(batch.isInstancedMesh&&batch.count>20&&batch.count<400)
assert(uv.array.every(v=>Number.isFinite(v)&&v>=0&&v<=1))
assert(uv.array.slice(-12).every(v=>v===0))
assert(uv.array.some((v,i)=>i%2&&v>.8&&uv.array[i-1]>.9))
assert(uv.array.some((v,i)=>i%2&&v<.2&&uv.array[i-1]>.9))
const matrix=new THREE.Matrix4()
for(let i=0;i<batch.count;i++){
 batch.getMatrixAt(i,matrix)
 const [x,y,z]=matrix.elements.slice(12,15)
 assert(y>=sea&&Field.gravel(0,x+s.site.x,z+s.site.z)>0)
}
const again=draw()
assert.deepEqual(again.instanceMatrix.array,batch.instanceMatrix.array)
assert.deepEqual(again.instanceColor.array,batch.instanceColor.array)
const tile=Resources.tile(s,-2,0,true)
assert.deepEqual(tile.stations,Resources.tile(s,-2,0).stations)
assert(tile.grass.every(({x,y,z})=>Resources.gravel(0,s.site,x,z,y-sea)<1))
assert.equal(JSON.stringify(s),before)
console.log('Inside bends',bars,'/',total,'bank samples, wet and dry shingle,',batch.count,'stable dry cobbles and unchanged resource slots passed')
