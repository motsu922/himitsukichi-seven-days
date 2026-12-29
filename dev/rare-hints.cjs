const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
let data=null,time=1000000
const make=vm.runInNewContext(fs.readFileSync('field-notes.js','utf8')+'\nRareHints',{
 Date:{now:()=>time},localStorage:{getItem:()=>data,setItem:(_,value)=>{data=value}}
})
const first={id:'flora-lily',object:{},rare:true}
const second={id:'bug-rare',object:{},rare:true}
const hints=make(),otherTab=make()
assert(!hints.show({...first,rare:false},time))
assert(!hints.show({...first,id:'myth-ufo'},time))
assert(hints.eligible(first,time))
assert.equal(data,null)
assert(hints.show(first,time))
assert(!otherTab.show(second,time))
assert(hints.show({...first},time+=1000))
assert(!hints.eligible({...first,object:{}},time))
assert(!hints.show(first,time+=1600))
assert(!hints.show(first,time))
const reload=make()
assert(!reload.eligible(second,time+=297399))
assert(reload.show(second,++time))
reload.show(null)
assert(!reload.show(second,time))
time+=3600000
assert(!make().show(first,time))
assert(!make().show(second,time))
assert.deepEqual(JSON.parse(data).ids,[first.id,second.id])
const blocked=vm.runInNewContext(fs.readFileSync('field-notes.js','utf8')+'\nRareHints()')
assert(blocked.show(first,time))
assert(!blocked.show(second,time))
console.log('Rare hints respect 2.6 s duration, 5 min cooldown, species history, reloads, other tabs, private storage and mystery separation')
