// Reuse the vector fire in the wordmark. A square, full-bleed icon is
// supplied to both iOS and the home-screen web app; the OS masks the edges.
const {chromium}=require('playwright'),fs=require('node:fs')
const logo=fs.readFileSync('ui.js','utf8').match(/<path fill="#ff893c" d="M105 65[\s\S]*?<\/g>/)[0]
const pine=(x,y,h)=>'<path transform="translate('+x+' '+y+') scale('+h/52+')" d="M0 -52L-7 -35L-3 -36L-10 -23L-6 -24L-13 -9L-2 -11V4H2V-11L14 -9L6 -24L10 -23L3 -36L7 -35Z"/>'
const svg=`<svg viewBox="0 0 160 160" xmlns="http://www.w3.org/2000/svg">
<defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#071f31"/><stop offset=".7" stop-color="#276554"/><stop offset="1" stop-color="#11514d"/></linearGradient>
 <radialGradient id="halo"><stop stop-color="#ff9a32" stop-opacity=".6"/><stop offset="1" stop-color="#feac3b" stop-opacity="0"/></radialGradient>
</defs>
<path fill="url(#sky)" d="M0 0H160V160H0Z"/>
<circle fill="#f9c872" cx="79" cy="83" r="58" opacity=".12"/>
<circle cx="80" cy="90" r="70" fill="url(#halo)"/>
<path fill="#ffda82" d="M109 21Q110 28 116 29Q110 30 109 37Q108 30 102 29Q108 28 109 21M46 42Q47 46 51 47Q47 48 46 52Q45 48 41 47Q45 46 46 42"/>
<g fill="#ffecbb">${[[27,27],[38,58],[63,16],[129,52],[121,38],[60,33],[84,14],[143,25],[22,61],[131,15],[53,24],[17,42]].map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(i%2+1)*.65+'"/>').join('')}</g>
<path fill="#326957" d="M0 69L32 95L55 81L84 93L137 69L160 81V160H0Z"/>
<g fill="#1b5149">${[4,28,41,113,132,149].map((x,i)=>pine(x,123,[59,46,36,35,43,65][i])).join('')}</g>
<g fill="#0c342f">${[3,21,139,159].map((x,i)=>pine(x,137,[96,57,59,92][i])).join('')}
<path d="M0 111 Q80 145 160 110V160H0Z"/></g>
<ellipse fill="none" stroke="#56907a" stroke-width="1" cx="80" cy="125" rx="48" ry="8" opacity=".65"/>
<g transform="translate(-56.2 35) scale(1.06)">${logo}</g>
<path fill="#ffd078" d="M91 47Q90 43 95 37Q99 45 91 47M62 57Q55 53 58 48Q64 50 62 57"/>
</svg>`
;(async()=>{
 const b=await chromium.launch({headless:true,...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{})})
 try{
  const p=await b.newPage()
  await p.setContent('<style>body{margin:0}svg{display:block;width:100%}</style>'+svg)
  for(const n of [180,192,512,1024]){
   await p.setViewportSize({width:n,height:n})
   const path=n===1024?'ios/YAEI/Assets.xcassets/AppIcon.appiconset/AppIcon.png':'assets/app-icon-'+n+'.png'
   fs.mkdirSync(require('node:path').dirname(path),{recursive:true})
   const data=await p.screenshot({path})
   if(data[25]!==2||data.readUInt32BE(16)!==n)throw Error('Expected opaque RGB icon')
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
