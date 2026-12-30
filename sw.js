'use strict'
const scope=self.registration.scope,home=new URL('index.html',scope).href
const store='yaei-static-v1:'+scope
const assets=[
 'app-icon-180.png','app-icon-192.png','app-icon-512.png','round.ttf','title.ttf','finds.webp',
 'camp_lodge.jpg','camp_river.jpg','camp_forest.jpg','aerial_grass_rock.jpg','meals.webp',
 'bark_brown_01.jpg','forest_ground_04.jpg','rock_face_03.jpg','wood_table_001.jpg',
 'camp.wav','field-chime.wav','crickets.wav','fire.wav','rain.wav','tombi.wav','uguisu.wav','yahoo.wav'
].map(name=>'assets/'+name)
const staticRequest=path=>new Request(new URL(path,scope),{
 cache:'no-cache',credentials:'omit',mode:'same-origin',redirect:'error'
})

// Only these public, credential-free requests ever write to Cache Storage.
// Store a new index last so a broken download leaves the previous game usable.
async function snapshot(install=false){
 const cache=await caches.open(store),page=await fetch(staticRequest(home))
 if(!page.ok)throw Error('Game unavailable')
 const html=await page.clone().text()
 if(!install&&html===await (await cache.match(home))?.text())return
 const files=new Set([...assets,'manifest.webmanifest','finds.html'])
 for(const [,path] of html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="((?:assets\/)?[\w.-]+\.(?:css|js)(?:\?v=[\w.-]+)?)"/g))files.add(path)
 if(!files.has('assets/three.min.js')||!html.includes('src="ui.js'))throw Error('Incomplete game')
 const requests=Array.from(files,staticRequest)
 await cache.addAll(requests)
 // Background music is optional: keep whichever tracks are published.
 for(const name of ['bgm-day.mp3','bgm-stroll.mp3','bgm-night.mp3']){
  const request=staticRequest('assets/'+name)
  if(await cache.add(request).then(()=>true,()=>false))requests.push(request)
 }
 await cache.put(home,page)
 const keep=new Set([home,...requests.map(r=>r.url)])
 for(const old of await cache.keys())if(!keep.has(old.url))await cache.delete(old)
}
self.addEventListener('install',e=>e.waitUntil(snapshot(true).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
let refresh
self.addEventListener('message',e=>{
 if(e.data!=='yaei-refresh')return
 refresh??=snapshot().catch(()=>{}).finally(()=>{refresh=null})
 e.waitUntil(refresh)
})

// Safari requests audio in byte ranges, even for locally stored sounds.
async function fallback(key,range,error){
 const saved=await (await caches.open(store)).match(key)
 if(!saved)throw error
 if(!range)return saved
 const parts=/^bytes=(\d+)-(\d*)$/.exec(range)
 if(!parts)return saved
 const data=await saved.blob(),from=Number(parts[1]),to=Math.min(Number(parts[2]||data.size-1),data.size-1)
 if(from>to)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+data.size}})
 return new Response(data.slice(from,to+1,data.type),{status:206,headers:{
  'Content-Range':'bytes '+from+'-'+to+'/'+data.size,'Content-Length':String(to-from+1),'Accept-Ranges':'bytes'
 }})
}
self.addEventListener('fetch',e=>{
 const r=e.request
 if(r.method!=='GET'||!r.url.startsWith(scope)||r.headers.has('Authorization'))return
 const path=r.url.slice(scope.length)
 const navigation=r.mode==='navigate'&&/^(?:index\.html)?(?:\?(?:build|v)=[\w.-]+)?$/.test(path)
 if(!navigation&&!/^(?:[\w.-]+\.(?:js|css)(?:\?v=[\w.-]+)?|manifest\.webmanifest|finds\.html|assets\/[\w.-]+\.(?:js|png|jpg|webp|ttf|wav|mp3))$/.test(path))return
 // No stale-while-revalidate. HTTP errors and new releases pass through;
 // offline fallback is only for the exact resource when the network fails.
 e.respondWith(fetch(r,{cache:'no-cache'}).catch(error=>fallback(navigation?home:r.url,r.headers.get('Range'),error)))
})
