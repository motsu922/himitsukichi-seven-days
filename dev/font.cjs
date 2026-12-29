const fs=require("fs")
async function font(name,file,chars){
 const q='https://fonts.googleapis.com/css2?family='+name+'&text='+encodeURIComponent([...new Set(chars)].join(''))
 const response=await fetch(q),css=await response.text()
 const url=css.match(/url\(([^)]+)\)/)?.[1]
 if(!url)throw Error(css)
 let r=await fetch(url)
 if(!r.ok)throw Error(r.status)
 fs.writeFileSync("assets/"+file+".ttf",Buffer.from(await r.arrayBuffer()))
}
font('Dela+Gothic+One','title','YAEI-Wild Camping Simulator GAME OVER0123456789')
const chars=fs.readdirSync(".").filter(n=>n==='index.html'||n.endsWith('.js')).map(n=>fs.readFileSync(n,'utf8')).join('').replace(/[\u0000-\u001f]/g,'')+"0123456789"
font('M+PLUS+Rounded+1c:wght@800','round',chars)
for(const f of ["delagothicone","roundedmplus1c"])fetch("https://raw.githubusercontent.com/google/fonts/main/ofl/"+f+"/OFL.txt").then(async r=>{if(r.ok)fs.writeFileSync('assets/'+f+'-OFL.txt',await r.text());else console.log(f,r.status)})

