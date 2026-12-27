import bundle from './generated.mjs'
const category='products-baby-boardgames'
const api='https://www.genrank.com/api/v2/categories/'+category+'/'
const shortlist=['splendor','azul','ticket-to-ride-europe','dixit-2021-refresh','carcassonne']
const names=new Map(shortlist.flatMap(k=>{
  const g=bundle.catalog[k]
  return [g.name,...g.aliases].map(name=>[name.toLowerCase(),k])
}))
const dayMs=86400000, offset=9*3600000
const positive=n=>Number.isSafeInteger(n)&&n>0
const sunday=s=>typeof s==='string' && /^\d{4}-\d\d-\d\d$/.test(s) && new Date(s).getUTCDay()===0 && new Date(s).toISOString().slice(0,10)===s
export function waitMs(header,now){
  const v=header?.trim()
  if(/^\d{1,12}$/.test(v))return Math.max(60000,Number(v)*1000)
  const date=Date.parse(v)
  return Number.isFinite(date)?Math.max(60000,date-now):300000
}
async function read(url,token,http){
  const res=await http(url,{headers:{Authorization:'Bearer '+token,Accept:'application/json'},redirect:'manual',signal:AbortSignal.timeout(5000)})
  if(!res.ok)throw Object.assign(new Error('upstream'),{status:res.status,retry:res.headers.get('Retry-After')})
  return [await res.json(),res.headers]
}
function pick(ranking){
  if(!sunday(ranking.week_start)||ranking.category.key!==category)throw Error()
  const rows=new Map()
  for(const row of ranking.rankings){
    const k=names.get(row.name.toLowerCase())
    if(k)rows.set(k,rows.has(k)?null:row)
  }
  return shortlist.flatMap(k=>{
    const r=rows.get(k),id=r?.id||r?.slug
    return typeof id==='string'&&id.length&&positive(r.rank)?[[k,r,id]]:[]
  })
}
function select(r,rows,m){
  const {from_week:from,to_week:to}=m.window
  if(m.category.key!==category||!sunday(from)||!sunday(to)||from>to)throw Error()
  const previous=sunday(r.previous_week)&&r.previous_week<r.week_start?r.previous_week:null
  const games={}
  for(const [k,row,id] of rows){
    const mr=m.rows.find(x=>x.id===id||x.slug===id)
    const cells=[]
    if(positive(mr?.rank))for(const c of mr.cells){
      const model=m.surfaces.find(s=>s.model_id===c.model_id)
      if(model&&typeof model.name==='string'&&positive(c.trials)&&Number.isSafeInteger(c.mentions)&&c.mentions>=0&&c.mentions<=c.trials)
        cells.push([String(c.model_id),model.name,c.mentions,c.trials])
    }
    games[k]={rank:row.rank,prior:previous&&positive(row.previous_rank)?row.previous_rank:null,cells,
      slug:typeof row.slug==='string'&&/^[\p{L}\p{N}_-]+$/u.test(row.slug)?row.slug:null}
  }
  if(!Object.values(games).some(g=>g.cells.length))throw Error()
  return {week:r.week_start,previous,from,to,method:String(r.methodology_version||''),games}
}
export async function sync(env,http=fetch,clock=Date.now){
  if(env.SYNC_ENABLED!=='yes'||!env.GENRANK_API_KEY||!env.DB)return 'disabled'
  const db=env.DB,now=clock(),day=Math.floor((now+offset)/dayMs)
  const week=day-new Date(day*dayMs).getUTCDay()
  const until=Math.max((day+1)*dayMs-offset,now+120000)
  // Single primary write. Concurrent triggers and restarts share the same reservation.
  const claim=await db.prepare('UPDATE jari SET day=?, blocked=? WHERE id=1 AND day<? AND blocked<=? AND edition<?')
    .bind(day,until,day,now,week).run()
  if(claim.meta.changes!==1)return 'blocked'
  try{
    const [ranking,h]=await read(api+'rankings?language=ko&limit=50',env.GENRANK_API_KEY,http)
    if(['X-RateLimit-Remaining','X-Quota-Remaining','X-Quota-Month-Remaining'].some(k=>h.has(k)&&Number(h.get(k))<=0))return 'quota'
    const rows=pick(ranking)
    if(!rows.length)return 'no-match'
    const query=new URLSearchParams({language:'ko',limit:'1'})
    for(const id of new Set(rows.map(x=>x[2])))query.append('pin',id)
    const [matrix]=await read(api+'matrix?'+query,env.GENRANK_API_KEY,http)
    const ev=select(ranking,rows,matrix)
    if(Date.parse(ev.week)>week*dayMs||Date.parse(ev.week)<(week-7)*dayMs)return "stale"
    const payload=JSON.stringify(ev)
    if(payload.includes(env.GENRANK_API_KEY)||payload.length>32000)return 'invalid'
    await db.prepare('UPDATE jari SET saved=?, payload=?, edition=? WHERE id=1 AND day=?').bind(now,payload,Math.floor(Date.parse(ev.week)/dayMs),day).run()
    return 'saved'
  }catch(e){
    const received=clock()
    await db.prepare('UPDATE jari SET blocked=max(blocked,?) WHERE id=1').bind(received+waitMs(e.retry,received)).run()
    return e.status===429?'limited':e.status===503?'unavailable':'failed'
  }
}
export async function cached(db,now=Date.now()){
  try{
    const row=await db.prepare('SELECT saved,payload FROM jari WHERE id=1').first()
    if(row?.payload&&now>=row.saved&&now-row.saved<7*dayMs)return JSON.parse(row.payload)
  }catch{}
  return null
}
