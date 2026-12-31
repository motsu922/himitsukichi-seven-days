const fs=require('fs')
const read=p=>fs.readFileSync(p,'utf8')
const embed=p=>'data:'+({'png':'image/png','webp':'image/webp','ttf':'font/ttf','wav':'audio/wav','mp3':'audio/mpeg','jpg':'image/jpeg'})[p.split('.').pop()]+';base64,'+fs.readFileSync(p).toString('base64')
let html=read('index.html').replace(/<link rel="(?:manifest|icon|apple-touch-icon)"[^>]*>\s*/g,'').replace(/\?v=[a-z0-9-]+(?=">)/g,'')
html=html.replace(/<link rel="stylesheet" href="([\w-]+\.css)">/g,(_,name)=>'<style>'+read(name).replace(/url\((assets\/[^)]+)\)/g,(_,p)=>'url('+embed(p)+')')+'</style>')
html=html.replace(/<script src="([^"]+)"><\/script>/g,(_,p)=>{
 let script=read(p)
 if(p==='first-camp.js')script=script.replace(/'assets\/camp_\w+\.jpg'/g,k=>"'"+embed(k.slice(1,-1))+"'")
 if(p==='world.js')script=script.replace(/'assets\/[\w_]+\.jpg'/g,k=>"'"+embed(k.slice(1,-1))+"'")
 if(p==='wildlife-audio.js'||p==='camp-audio.js')script=script.replace(/'assets\/[a-z-]+\.wav'/g,k=>"'"+embed(k.slice(1,-1))+"'")
 if(p==='echo.js')script=script.replace("'assets/yahoo.wav'",()=>JSON.stringify(embed('assets/yahoo.wav')))
 if(p==='camp-bgm.js')script=script.replace(/'assets\/bgm-\w+\.mp3'/g,k=>fs.existsSync(k.slice(1,-1))?"'"+embed(k.slice(1,-1))+"'":k)
 if(p==='ui.js'){
 script=script.replace("'assets/'+k+'.wav'",()=>JSON.stringify({fire:embed('assets/fire.wav'),rain:embed('assets/rain.wav')})+'[k]')

 }
 return '<script>'+script.replace(/<\/script/gi,'<\\/script')+'</script>'
})
html=html.replace('</body>',()=>'<template id="licenses">'+['LICENSE','roundedmplus1c-OFL.txt','delagothicone-OFL.txt'].map(p=>read('assets/'+p).replaceAll('<','&lt;')).join('\n')+'</template></body>')
fs.writeFileSync('秘密基地シミュレーター.html',html)
