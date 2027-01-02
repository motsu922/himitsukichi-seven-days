'use strict'
// Only Hosting includes the standalone /z/ game. Keep the native bundle
// and its existing hosting-dist allowlist separate. Same origin gives
// Z read-only access to the camper's existing device-local save.
const fs=require('node:fs'),path=require('node:path')
require('./hosting.cjs')
const root=path.resolve(__dirname,'..'),out=path.join(root,'web-release')
const files=new Map()
function list(dir,prefix=''){
  if(!fs.lstatSync(dir).isDirectory())throw Error('Invalid directory: '+dir)
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    const name=prefix+entry.name,src=path.join(dir,entry.name)
    if(entry.isDirectory()&&entry.name==='assets')list(src,name+'/')
    else if(entry.isFile())files.set(name,src)
    else throw Error('Unexpected output '+name)
  }
}
list(path.join(root,'hosting-dist'))
// Mirror only runtime assets from motsu922/YAEIwithZ, revision 9f9ab4c.
const z=path.join(root,'z')
const html=fs.readFileSync(path.join(z,'index.html'),'utf8')
const game=['index.html','assets/LICENSE','assets/roundedmplus1c-OFL.txt','assets/mplusrounded1c-OFL.txt',
  'assets/round.ttf','assets/forest_ground_04.jpg','assets/aerial_grass_rock.jpg',
  'assets/rock_face_03.jpg','assets/bark_brown_01.jpg','assets/wood_table_001.jpg','assets/boss-guide.jpg',
  'assets/boss-charger.mp3','assets/boss-guard.mp3','assets/boss-hound.mp3','assets/boss-howler.mp3','assets/boss-spitter.mp3']
for(const [,name] of html.matchAll(/(?:src|href)="((?:assets\/)?[\w.-]+\.(?:js|css))"/g))game.push(name)
if(!game.includes('controls.js')||!game.includes('assets/three.min.js'))throw Error('Missing Z game scripts')
for(const name of game)files.set('z/'+name,path.join(z,name))
const folders=['','assets','z','z/assets']
for(const name of folders){
  const dir=path.join(out,name)
  if(!fs.existsSync(dir))fs.mkdirSync(dir)
  if(!fs.lstatSync(dir).isDirectory())throw Error('Invalid output '+name)
  for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    const relative=name?name+'/'+entry.name:entry.name
    if(entry.isDirectory()&&folders.includes(relative))continue
    if(!entry.isFile()||!files.has(relative))throw Error('Unexpected web file '+relative)
  }
}
for(const [name,from] of files){
  if(!fs.lstatSync(from).isFile())throw Error('Invalid source '+name)
  fs.copyFileSync(from,path.join(out,name))
}
console.log('Web release: '+files.size+' files including '+game.length+' for /z/')
