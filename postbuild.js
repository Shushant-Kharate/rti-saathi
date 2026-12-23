import { readdirSync, writeFileSync, copyFileSync } from 'node:fs'
copyFileSync('THIRD-PARTY-NOTICES.txt', 'dist/THIRD-PARTY-NOTICES.txt')
const assets = [
  './',
  'index.html',
  'bird.svg',
  'manifest.webmanifest',
  'stamp.webp',
  ...readdirSync('dist/assets').map((x) => 'assets/' + x),
]
writeFileSync(
  'dist/sw.js',
  `
const prefix='rti-saathi:'+self.registration.scope+':'
const tag=prefix+'${Date.now()}'
self.addEventListener('install',e=>e.waitUntil(caches.open(tag).then(c=>c.addAll(${JSON.stringify(assets)}))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==tag).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(tag).then(c=>c.match(e.request,{ignoreVary:true,ignoreSearch:true})).then(r=>r||fetch(e.request)))
})`,
)
