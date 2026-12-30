'use strict'
// Build an allowlisted static tree. Do not deploy the source checkout,
// Firebase config, Firestore rules, tests or locally generated screenshots.
const fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'..'),out=path.join(root,'hosting-dist')
const html=fs.readFileSync(path.join(root,'index.html'),'utf8')
const files=new Set(['index.html','finds.html','privacy.html','support.html','tokushoho.html','assets/finds.webp','manifest.webmanifest','sw.js'])
for(const [,file] of html.matchAll(/(?:src|href)="((?:assets\/)?[a-zA-Z0-9_.-]+\.(?:css|js))(?:\?[^"]*)?"/g))files.add(file)
for(const asset of [
 'LICENSE','roundedmplus1c-OFL.txt','delagothicone-OFL.txt','round.ttf','title.ttf',
 'app-icon-180.png','app-icon-192.png','app-icon-512.png',
 'camp_lodge.jpg','camp_river.jpg','camp_forest.jpg','meals.webp',
 'aerial_grass_rock.jpg','bark_brown_01.jpg','forest_ground_04.jpg','rock_face_03.jpg','wood_table_001.jpg',
 'camp.wav','field-chime.wav','crickets.wav','fire.wav','rain.wav','tombi.wav','uguisu.wav','yahoo.wav'
])files.add('assets/'+asset)
// Background music is optional. Ship whichever of the three tracks exist.
for(const name of ['bgm-day.mp3','bgm-stroll.mp3','bgm-night.mp3'])if(fs.existsSync(path.join(root,'assets',name)))files.add('assets/'+name)
if(!files.has('ui.js')||!files.has('assets/three.min.js'))throw Error('Incomplete game manifest')
for(const dir of [out,path.join(out,'assets')]){
 if(!fs.existsSync(dir))fs.mkdirSync(dir)
 if(!fs.lstatSync(dir).isDirectory())throw Error('Unexpected output directory')
 for(const item of fs.readdirSync(dir)){
  const entry=path.join(dir,item)
  if(entry===path.join(out,'assets'))continue
  if(!files.has(path.relative(out,entry).split(path.sep).join('/'))||!fs.lstatSync(entry).isFile())throw Error('Unexpected hosting output: '+item)
 }
}
// Keep public contact details out of the source history and iPhone package.
const addressFile=path.join(__dirname,'support-email.local')
const email=(process.env.YAEI_SUPPORT_EMAIL||(fs.existsSync(addressFile)?fs.readFileSync(addressFile,'utf8'):'')).trim()
if(email&&!/^[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email))throw Error('Invalid support email')
let size=0
for(const file of files){
 const from=path.join(root,file)
 if(!fs.lstatSync(from).isFile())throw Error('Missing asset '+file)
 const to=path.join(out,file)
 if(file==='support.html'&&email){
  const page=fs.readFileSync(from,'utf8').replace(/<a data-support-email [^>]*>[^<]*<\/a>/g,'<a data-support-email href="mailto:'+email+'">'+email+'</a>')
  if((page.match(/href="mailto:/g)||[]).length!==2)throw Error('Check both contact links')
  fs.writeFileSync(to,page)
 }else fs.copyFileSync(from,to)
 size+=fs.statSync(to).size
}
console.log('Hosting: '+files.size+' files, '+(size/1048576).toFixed(1)+' MiB')
