'use strict'
const assert=require('node:assert/strict')
global.Game=require('../game')
global.CampScore=require('../camp-score')
const {read}=require('../life-bar')
const s=Game.start(0)
assert.equal(read(s).score,0)
s.joys={best:70,days:[{d:0,score:28.5}]}
assert.equal(read(s).score,28.5)
assert.equal(read(s).best,70)
assert(read(s).fill>40&&read(s).fill<41)
s.joys.days[0].score=91
assert.equal(read(s).fill,100)
s.turn=4
assert.equal(read(s).score,0)
assert.equal(read(s).best,70)
console.log('Daily YP bar and record OK')
