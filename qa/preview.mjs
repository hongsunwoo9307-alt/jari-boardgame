import {real} from './local.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
function events(){
 document.addEventListener('click',e=>{
  const a=e.target.closest('a');if(!a||e.defaultPrevented)return
  const raw=a.getAttribute('href')
  if(raw.startsWith('#')){e.preventDefault();document.getElementById(raw.slice(1))?.scrollIntoView();return}
  const u=new URL(a.href)
  if(u.hostname==='offline.invalid'){e.preventDefault();parent.go(u.pathname+u.search+u.hash)}
  else{a.target='_blank';a.rel='noopener'}
 })
 document.addEventListener('submit',e=>{e.preventDefault();parent.go('/?'+new URLSearchParams(new FormData(e.target))+'#result')})
}
async function run(bytes,real,events){
 const worker=(await import('data:text/javascript;base64,'+bytes)).default
 window.go=async path=>{
 const u=new URL(path,'https://offline.invalid/')
 const response=await worker.fetch(new Request(u),{DB:{prepare:()=>({first:()=>({saved:Date.now(),payload:JSON.stringify(real)})})}})
 document.querySelector('iframe').srcdoc=(await response.text()).replaceAll('실측 · 선별 캐시','12/27 기록 재현').replaceAll('GenRank API 실측 캐시','공개 화면 기록 재생').replaceAll('location.assign(','parent.go(').replaceAll('location.hash',JSON.stringify(u.hash)).replaceAll('location.search',JSON.stringify(u.search)).replace('<head>','<head><base href="https://offline.invalid/"><meta http-equiv="Content-Security-Policy" content="connect-src \'none\'; img-src data:; font-src data:">').replace('</body>','<script>('+events+')()</script></body>')
 }
 go('/?duration=60&carcassonne=1&dixit-2021-refresh=1')
}
const bytes=readFileSync('../dashboard/Jari-dashboard-scheduled.js').toString('base64')
const script='('+run+')("'+bytes+'",'+JSON.stringify(real)+','+events+')'
writeFileSync('../../Jari-v06-review.html','<!doctype html><meta charset="utf-8"><title>자리 있음 v0.6 · 2026-12-27 공개 기록 재현</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>iframe{position:fixed;inset:0;border:none;width:100%;height:100%}body{background:#0b0f12}</style><iframe title="자리 있음"></iframe><script>'+script.replaceAll('</script','<\\/script')+'</script>')
