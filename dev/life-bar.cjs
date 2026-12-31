'use strict'
// 生活レベル's thin line at the top: what it shows, and that it shows once.
const assert=require('assert'),fs=require('fs')
let score=40
global.Game={comfort:()=>({score,bonus:0})}
global.CarePanel={count:()=>0}
const {read}=require('../life-bar')
let prior=0
for(score of [15,40,80,130,280,500]){
 const v=read({});assert(v.fill>prior&&v.fill<100);prior=v.fill
 assert(!/ノルマ|冬|あと/.test(v.hint));assert.equal(v.score,score)
}
const ui=fs.readFileSync(require.resolve('../ui.js'),'utf8'),page=fs.readFileSync(require.resolve('../index.html'),'utf8')
assert(!ui.includes('ComfortUI.gauge')&&ui.includes('LifeBar.update(s)'),'the score is shown in one place')
assert(page.includes('life-bar.js')&&page.includes('life-bar.css'))
console.log('life bar ok')
