const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const Game=require('../game.js'),Salvage=require('../salvage.js'),RareFurniture=require('../rare-furniture.js')
// Drive the actual animation callbacks with a synthetic clock. No renderer
// is needed for the collision, scoring, power and cooldown checks.
let frame,dialog,uses=0,seed=453
const canvas=new Proxy({},{get:()=>()=>{}})
class Element{
 constructor(){this.children=[];this.dataset={};this.ids={};this.classList={add(){},remove(){}}}
 append(...children){this.children.push(...children)}
 prepend(...children){this.children.unshift(...children)}
 replaceChildren(){this.children=[]}
 querySelector(id){if(id==='.ptSource')return this.children[25];return this.ids[id]??=new Element()}
 setAttribute(){}
 getContext(){return canvas}
 remove(){}
 showModal(){dialog=this;this.open=true}
 close(){this.open=false;this.onclose()}
}
const document={body:new Element(),createElement:()=>new Element(),querySelector:()=>dialog?.open?dialog:null}
const s=Game.start(0),messages=[]
const globals={YaeiLocale:{translate:s=>s},document,Game,Salvage,RareFurniture,s,Layout:{initial:p=>p.layout},notice:m=>messages.push(m),
 icon:require('../camp-icons').icon,
 Math:Object.assign(Object.create(Math),{random:()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}),
 requestAnimationFrame:f=>{frame=f;return 1},cancelAnimationFrame:()=>{frame=null},
 perform(op,k,queued,index){
  assert.deepEqual([op,k,queued,index],['device',s.layout[0].type,false,0])
  assert(Appliances.act(s,k));uses++
 }}
const src=['appliances','pastimes'].map(k=>fs.readFileSync(require.resolve('../'+k+'.js'),'utf8')).join('\n')
const {Appliances,Pastimes}=vm.runInNewContext(src+';({Appliances,Pastimes})',globals)
for(const k of ['RFshogi','RFchess','RFdart','RFfoosball','gameConsole','pinball']){
 const watts=k==='pinball'?18:k==='gameConsole'?16:0
 for(let i=0;i<(k==='pinball'?60:1);i++){
  const old=uses
  Object.assign(s,{stress:70,layout:[{type:k}],wattHours:0,deviceAt:{}})
  if(watts){
   Pastimes.open(0)
   assert.match(messages.pop(),/充電/);assert(!dialog?.open)
  }
  s.wattHours=watts
  const get=id=>dialog.querySelector('#pt'+id),finish=()=>get('Finish').onclick()
  Pastimes.open(0);finish();get('Close').onclick()
  assert.equal(uses,old);assert.equal(s.wattHours,watts)
  Pastimes.open(0);get('Retry').onclick()
  if(k==='RFshogi'||k==='RFchess'){
   const cells=get('Stage').children[0].children
   cells[1].onclick();assert(get('Finish').disabled)
   cells[k==='RFshogi'?13:9].onclick()
  }else{
   const act=get('Controls').children[k==='gameConsole'?1:0]
   for(let t=0;t<60000&&get('Finish').disabled;t+=80){
    if(!t||k==='pinball'&&act.textContent.includes('球')||['RFfoosball','RFdart'].includes(k)&&t%800===0)act.onclick()
    frame?.(t+1)
   }
  }
  assert(!get('Finish').disabled,k+' '+get('Score').textContent)
  finish();finish();assert.equal(uses,old+1);assert.equal(s.wattHours,0)
  assert(s.stress<70);assert.equal(frame,null)
  Pastimes.open(0);assert.match(messages.pop(),/次の時間帯/)
 }
}
console.log('Six activities, cancellation, retries, pinball drainage, power, cooldown and single credit passed')
