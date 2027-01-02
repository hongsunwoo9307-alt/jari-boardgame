// node build-dashboard-scheduled.mjs /path/to/jari-boardgame
import {build,version} from 'esbuild'
import {resolve} from 'node:path'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const pin='f2f44f4c8205c497ed11cd22e2c953c5c977b36c'
const cwd=resolve(process.argv[2]||'..')
const hashes={
  "worker.mjs": "34749aa1961c5413662a5a674b895301280e1e10b634fe0b94a450327338033f",
  "bag.mjs": "11872afa1bbccecd69afdd032480236d5a1ec7538a5c8dd577207708a694d466",
  "reunion.mjs": "4d16f4723cdb56471b7fc0992de733f388cb88e9d4830c24d79d6015bfbb77ef",
  "decisions.mjs": "47b3da28d0897cbeaa676092af23bd1b3163cec2ab3ec890c19d645cda379c67",
  "compare-week.mjs": "c3b54ec82284113a37d39c46235c8396f1cf67b4a2c586e4f5a1c4d0907b1ba8",
  "reality.mjs": "4a6198f8637f2c2d13a20b70d1fc64cb86b26ee4670b6b4e01cda6664fe1b2bb",
  "generated.mjs": "f3d643891ddcaa9c040e2da837b6741eb17594fd8ce763ac6abae1d3e4a6a586",
  "sync.mjs": "45bb69b57bb6c2ea7d023fceb4027496d1583eb12944a6076a7b19dd52e7eac8",
  "public/share/azul.png": "002b25a2006f7383f36f496b380c52395b6b4e8568d600c10e6a7acf9c50bd07",
  "public/share/carcassonne.png": "c76184e532f91dd9834f8503b6db7322e1b1a5aba2e8dcb34a2fbfa3ef2415d2",
  "public/share/dixit-2021-refresh.png": "b91e4076f624217abb37b862ae6238c265354e96f8eea5f396c366dbff5f9152",
  "public/share/home.png": "9dad0222392fd9e31809b3feab3dbde9ded845deded8a6691020202d60851c1f",
  "public/share/just-one-refresh.png": "3de85e216340416f0261c1d7e4ca8e928748a9a7fb145fd298d51fe8753aaa4f",
  "public/share/pandemic.png": "002a16f393b95e7334b0cbfb5e4cfbec0fe374b575697d8e8cc6c13d17900f56",
  "public/share/products-baby-boardgames.png": "c761bc4d01e77d2ce349fe40d25601a95f549e1a9dd4e70e03a4fd7332e6a130",
  "public/share/q-family.png": "685d76ed8cb4d769872b52f0523fdaaadcd64eefbf95a7d27dc07c08fd87fba1",
  "public/share/q-quick.png": "f56aafe80a05b56a396a6eaa5d345eeffb33cfcf889e3125f8c62b0ed03bc166",
  "public/share/questions.png": "e96c09d852a8d19be6e0491a81aa3f68cf282925df9ebbe199de33806cab6f73",
  "public/share/splendor.png": "f407a8580510c8ec85fac684c9bb36a33568b155c6b1bc9e66d324dca0cff7f4",
  "public/share/spot-it-classic-eco-sleeve-ml.png": "c877bce873f696a55fc2ad48df5ff36e310ab36c67345337bbd7eea710da4695",
  "public/share/ticket-to-ride-europe.png": "451684224648b60287e7284e31489801dd87f6980bec43c63e7917fd814ad85c",
  "neon.mjs": "f1930af39cd9efa681619c8792420c14565e7949ba0de9b97d4760a2d5accb9f"
}
function read(file){
 const raw=readFileSync(resolve(cwd,file))
 assert.equal(createHash('sha256').update(raw).digest('hex'),hashes[file],file)
 return raw
}
assert.equal(version,'0.28.2')
const paths=Object.keys(hashes).filter(k=>k.endsWith('.png'))
assert.equal(paths.length,13)
const images={}
for(const file of paths){
  assert.match(file,/^public\/share\/[a-z0-9-]+\.png$/)
  const bytes=read(file)
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
  images[file.slice(6)]=bytes.toString('base64').match(/.{1,2048}/g)
}
const code=`
import original from './worker.mjs'
const images=${JSON.stringify(images)}
export default {
  scheduled: original.scheduled,
  async fetch(request,env,ctx){
    const path=new URL(request.url).pathname
    if((request.method==='GET'||request.method==='HEAD')&&Object.hasOwn(images,path)){
      const encoded=images[path].join('')
      const headers={'Content-Type':'image/png','Cache-Control':'public, max-age=3600',
        'Content-Length':String(encoded.length/4*3-(encoded.endsWith('==')?2:encoded.endsWith('=')?1:0)),
        'X-Content-Type-Options':'nosniff'}
      if(request.method==='HEAD')return new Response(null,{headers})
      const raw=atob(encoded), bytes=new Uint8Array(raw.length)
      for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
      return new Response(bytes,{headers})
    }
    return original.fetch(request,env,ctx)
  }
}`
const files=new Map(Object.keys(hashes).filter(k=>k.endsWith('.mjs')).map(k=>['./'+k,read(k)]))
const output=await build({
  stdin:{contents:code,sourcefile:'adapter.mjs'},platform:'browser',target:'es2022',
  plugins:[{name:'pinned',setup(b){
    b.onResolve({filter:/.*/},({path})=>{assert(files.has(path));return {path,namespace:'git'}})
    b.onLoad({filter:/.*/,namespace:'git'},({path})=>({contents:files.get(path),loader:'js'}))
  }}],
  bundle:true,format:'esm',charset:'utf8',write:false,legalComments:'none',lineLimit:4096,
  banner:{js:'// Jari v0.6 | base '+pin+' | fetch + scheduled | weekly comparison'},
  footer:{js:'// END JARI '+pin}
})
const bytes=output.outputFiles[0].contents
writeFileSync('Jari-dashboard-scheduled.js',bytes)
console.log('bytes',bytes.length,'gzip',gzipSync(bytes,{level:9}).length,'SHA256',createHash('sha256').update(bytes).digest('hex'))
