'use strict'
// Pin the SDK used by the iPhone build. Only the web edition imports from
// the CDN at run time. Keep the original license notices in the modules.
const fs=require('node:fs'),path=require('node:path')
const {createHash}=require('node:crypto'),{execFileSync}=require('node:child_process')
const base='https://www.gstatic.com/firebasejs/13.5.1/firebase-'
const digests={
 'app':'5e91c45ba27eba8764731a071d7892413bd3aede7d5ea3ad718bbb82c61b9115',
 'auth':'ff4b1670d5e7b94fb34f9cb5e74268bba34cbc7c3820898ff5c50dd7afeac2a7',
 'firestore':'a9df4ecad63a2aa65379214bbbca33a6bd750ceb0687f472b54716b10874b2a3',
 'license':'cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30'
}
const file=k=>k==='license'?'firebase-LICENSE.txt':'firebase-'+k+'.js'
const files=Object.keys(digests).map(file)
function bundle(dir){
 const cloud=path.join(dir,'cloud-save.js')
 const code=fs.readFileSync(cloud,'utf8')
 if(!code.includes(base))throw Error('Update pinned Firebase version and checksums')
 for(const [key,hash] of Object.entries(digests)){
  const url=key==='license'?'https://www.apache.org/licenses/LICENSE-2.0.txt':base+key+'.js'
  const cache=path.join(__dirname,hash+'.cache')
  const valid=data=>createHash('sha256').update(data).digest('hex')===hash
  let data=fs.existsSync(cache)?fs.readFileSync(cache):Buffer.alloc(0)
  if(!valid(data)){
   data=execFileSync('curl',['--fail','--silent','--show-error','--max-time','60','--retry','2',url],{maxBuffer:4*1024*1024})
   if(!valid(data))throw Error('Unexpected SDK checksum for '+key)
   fs.writeFileSync(cache,data)
  }
  const module=data.toString('utf8').replaceAll('from"'+base+'app.js"','from"./firebase-app.js"')
  fs.writeFileSync(path.join(dir,file(key)),key==='license'?module:'// YAEI bundles Firebase 13.5.1. Imports point to the local app module.\n'+module)
 }
 fs.writeFileSync(cloud,code.replace(base,'./firebase-'))
}
module.exports={files,bundle}
