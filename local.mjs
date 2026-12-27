import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import worker from './worker.mjs'
createServer(async(req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1:8768')
 if(/^\/share\/[a-z0-9-]+\.png$/.test(url.pathname)){
   try{res.setHeader('Content-Type','image/png');res.end(readFileSync('public'+url.pathname));return}catch{}
 }
 const result=await worker.fetch(new Request(url,{method:req.method}),{})
 res.writeHead(result.status,Object.fromEntries(result.headers))
 res.end(await result.text())
}).listen(8768,'127.0.0.1')
