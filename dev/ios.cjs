// Package exactly the web game's public resources, never the repository.
const fs=require('node:fs'),path=require('node:path')
require('./hosting.cjs')
const firebase=require('./ios-firebase.cjs')
const root=path.resolve(__dirname,'..')
const resources=path.join(root,'ios','YAEI'),dest=path.join(resources,'Game')
const source=path.join(root,'hosting-dist')
const icon=fs.readFileSync(path.join(resources,'Assets.xcassets','AppIcon.appiconset','AppIcon.png'))
if(icon.readUInt32BE(16)!==1024||icon.readUInt32BE(20)!==1024||icon[25]!==2)throw Error('Expected a 1024px RGB app icon')
function copy(dir=''){
 const target=path.join(dest,dir)
 if(!fs.existsSync(target))fs.mkdirSync(target)
 if(!fs.lstatSync(target).isDirectory())throw Error('Invalid Game folder')
 const files=fs.readdirSync(path.join(source,dir)).filter(name=>!['sw.js','camp-offline.js','manifest.webmanifest','support.html','privacy.html','tokushoho.html'].includes(name))
 for(const name of fs.readdirSync(target)){
  if(name==='.DS_Store')continue
  if(fs.lstatSync(path.join(target,name)).isSymbolicLink())throw Error('Unexpected link: '+name)
  if(!dir&&(firebase.files.includes(name)||name==='iphone-layout.css'))continue
  if(!files.includes(name))throw Error('Unexpected iOS resource: '+name)
 }
 for(const name of files){
  if(!dir&&name==='assets'){copy(name);continue}
  const file=path.join(source,dir,name),out=path.join(target,name)
  if(name==='index.html'){
   const html=fs.readFileSync(file,'utf8')
    .replace(/<link rel="manifest"[^>]*>\s*/g,'').replace(/<script src="camp-offline\.js[^"]*"><\/script>\s*/g,'')
    .replace('<html lang="ja">','<html lang="ja" data-native-viewport>')
    .replace('</head>','<link rel="stylesheet" href="iphone-layout.css">\n</head>')
   fs.writeFileSync(out,html)
  }else if(name==='support.js'){
   // Ship no Stripe URL or web return token verifier in the iPhone app.
   const js=fs.readFileSync(file,'utf8')
    .replace(/paymentLink:'[^']*'/,"paymentLink:''")
    .replace(/const tokenHash='[^']*'/,"const tokenHash=''")
    .replace(/legalPage:'[^']*',legalReady:true/,"legalPage:'',legalReady:false")
    .replace(/  \/\/ Paste the Stripe Payment Link[^\n]*/,'')
   if(/https:\/\/(?:buy|checkout)\.stripe\.com|tokushoho\.html/.test(js))throw Error('Web checkout in iOS game')
   fs.writeFileSync(out,js)
  }else fs.copyFileSync(file,out)
 }
}
copy()
fs.copyFileSync(path.join(root,'iphone-layout.css'),path.join(dest,'iphone-layout.css'))
firebase.bundle(dest)
const html=fs.readFileSync(path.join(dest,'index.html'),'utf8')
if(!html.includes('data-native-viewport')||!html.includes('iphone-layout.css'))throw Error('Missing iPhone layout')
if(/camp-offline|manifest\.webmanifest/.test(html))throw Error('Unnecessary web app metadata')
for(const [,file] of html.matchAll(/(?:src|href)="([^"?]+)(?:\?[^"]*)?"/g)){
 if(!fs.statSync(path.join(dest,file)).isFile())throw Error('Missing iPhone file: '+file)
}
console.log('iPhone game bundle ready for ios/YAEI.xcodeproj')
