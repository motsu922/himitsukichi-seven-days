// Regenerate the field guide art from the playable models after changing Salvage.types.
const {chromium}=require('playwright')
const {pathToFileURL}=require('url')
;(async()=>{
 const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL,headless:true,args:['--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage()
  p.on('pageerror',e=>console.error(e.message))
  await p.goto(pathToFileURL(process.cwd()+'/秘密基地シミュレーター.html').href)
  const url=await p.evaluate(async()=>{
   const atlas=document.createElement('canvas'),ctx=atlas.getContext('2d')
   atlas.width=atlas.height=1280
   ctx.imageSmoothingQuality='high'
   if(Salvage.types.length>100)throw Error('Atlas full')
   for(const [i,key] of Salvage.types.entries()){
    const img=new Image()
    img.src=world.thumbnail(key);await img.decode()
    ctx.drawImage(img,(i%10)*128+3,Math.floor(i/10)*128+3,122,122)
   }
   return atlas.toDataURL('image/webp',.92)
  })
  const bytes=Buffer.from(url.split(',')[1],'base64')
  require('fs').writeFileSync('assets/finds.webp',bytes)
  console.log('Rendered discovery guide atlas',bytes.length)
 }finally{await b.close()}
})()
