'use strict'
// 生活レベル's thin line at the top: what it shows, and that it shows once.
const assert=require('assert'),fs=require('fs')
let score=40,quota={n:1,need:80,left:36}
global.Game={comfort:()=>({score,bonus:0}),quotaInfo:()=>quota}
global.CarePanel={count:()=>0}
const {read}=require('../life-bar')
let v=read({})
assert(v.need===80&&!v.met&&!v.soon&&v.fill>40&&v.fill<50&&v.mark>85&&v.mark<90)
quota.left=5;assert(read({}).soon)
score=80;v=read({});assert(v.met&&!v.soon&&v.fill>=v.mark)
score=400;v=read({});assert(v.met&&v.fill<=100&&v.mark<v.fill&&v.mark>0)
quota={n:0,need:0,left:30,grace:true};score=30;v=read({});assert(!v.met&&!v.soon&&!v.mark&&/ノルマなし/.test(v.hint))
quota=null;assert(read({}).fill===30)
const ui=fs.readFileSync(require.resolve('../ui.js'),'utf8'),page=fs.readFileSync(require.resolve('../index.html'),'utf8')
assert(!ui.includes('ComfortUI.gauge')&&ui.includes('LifeBar.update(s)'),'the score is shown in one place')
assert(page.includes('life-bar.js')&&page.includes('life-bar.css'))
console.log('life bar ok')
