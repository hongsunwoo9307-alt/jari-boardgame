// node build-dashboard-scheduled.mjs /path/to/jari-boardgame
import {build,version} from 'esbuild'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
const pin='6d553cdf84860a3865dfcece06ade56c48f20616'
const tree='ce27e96fd4cdefc5c551578338af771993375abe'
const cwd=resolve(process.argv[2]||'.')
const git=(...args)=>execFileSync('git',['--no-replace-objects',...args],{cwd})
const read=file=>git('show',pin+':'+file)
assert.equal(version,'0.28.2')
assert.equal(git('rev-parse',pin+'^{tree}').toString().trim(),tree)
const paths=git('ls-tree','-r','--name-only',pin,'public/share').toString().trim().split('\n')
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
const files=new Map(['worker.mjs','generated.mjs','sync.mjs'].map(k=>['./'+k,read(k)]))
const worker=readFileSync(resolve(cwd,'worker.mjs'))
assert.equal(createHash('sha256').update(worker).digest('hex'),'3607fb6643a5a5954f2290aea833bf4889fb0757a640d656bf77d773578bce74')
files.set('./worker.mjs',worker)
const output=await build({
  stdin:{contents:code,sourcefile:'adapter.mjs'},platform:'browser',target:'es2022',
  plugins:[{name:'pinned',setup(b){
    b.onResolve({filter:/.*/},({path})=>{assert(files.has(path));return {path,namespace:'git'}})
    b.onLoad({filter:/.*/,namespace:'git'},({path})=>({contents:files.get(path),loader:'js'}))
  }}],
  bundle:true,format:'esm',charset:'utf8',write:false,legalComments:'none',lineLimit:4096,
  banner:{js:'// Jari dashboard | '+pin+' | fetch + scheduled | live footer'},
  footer:{js:'// END JARI '+pin}
})
const bytes=output.outputFiles[0].contents
writeFileSync('Jari-dashboard-scheduled.js',bytes)
console.log('bytes',bytes.length,'gzip',gzipSync(bytes,{level:9}).length,'SHA256',createHash('sha256').update(bytes).digest('hex'))
