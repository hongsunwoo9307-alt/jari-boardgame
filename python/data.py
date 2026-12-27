import json, os, re, time, threading
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError
from urllib.parse import urlencode
from games import games

category='products-baby-boardgames'
source='https://www.genrank.com/ko-kr/c/'+category
cache={}
usage=threading.local()
blocked=0
lock=threading.Lock()
names={n.casefold():k for k,g in games.items() for n in (g.name,*g.aliases)}
demo={'family':'가족끼리 함께 즐길 게임은?', 'quick':'짧게 한 판 할 게임은?'}
keys=list(games)

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args):
        return None

def fetch(path,*,cache_week=None,**params):
    global blocked
    url='https://www.genrank.com/api/v2/'+path+'?'+urlencode(dict(language='ko',**params),doseq=True)
    key=(url,cache_week)
    now=time.monotonic()
    if key in cache and cache[key][0]>now:
        usage.hits=getattr(usage,"hits",0)+1
        return cache[key][1]
    if now<blocked:
        raise RuntimeError
    req=Request(url,headers={'Authorization':'Bearer '+os.environ['GENRANK_API_KEY']})
    try:
        with build_opener(NoRedirect).open(req,timeout=4) as response:
            obj=json.loads(response.read(5_000_000))
    except HTTPError as e:
        from verify_pair import retry_seconds
        wait=retry_seconds((e.headers or {}).get('Retry-After'),time.time())
        blocked=time.monotonic()+wait
        raise
    except (OSError,ValueError):
        blocked=now+60
        raise
    ttl=3600 if path=='runs' else 604800 if 'week' in params else 21600
    if not obj.get({'results':'responses','matrix':'rows'}.get(path.split('/')[-1],path.split('/')[-1])):
        ttl=300
    for k in list(cache):
        if cache[k][0]<=now:
            del cache[k]
    cache[key]=(now+ttl,obj)
    return obj

from datetime import date,timedelta
from dataclasses import dataclass,field
from http.client import HTTPException

@dataclass
class Evidence:
    mode:str
    week:str=''
    previous:str=''
    method:str=''
    window:tuple=()
    ranks:dict=field(default_factory=dict)
    momentum:dict=field(default_factory=dict)
    cells:dict=field(default_factory=dict)
    models:dict=field(default_factory=dict)
    questions:dict=field(default_factory=dict)
    q:str=''
    hits:dict=field(default_factory=dict)
    total:int=0
    entities:dict=field(default_factory=dict)

def sunday(s):
    d=date.fromisoformat(s)
    if d.weekday()!=6:
        raise ValueError
    return d.isoformat()

def positive(x):
    return type(x) is int and x>0

def match(ranking):
    ids={}
    for row in ranking['rankings']:
        k=names.get(row['name'].casefold())
        token=row.get('id') or row.get('slug')
        if k and isinstance(token,str) and token:
            ids[k]=token if k not in ids else None
    return {k:t for k,t in ids.items() if t}

def parse(ranking,matrix,week,mode):
    if ranking['week_start']!=week or any(x['category']['key']!=category for x in (ranking,matrix)):
        raise ValueError
    a,b=(sunday(matrix['window'][f]) for f in ('from_week','to_week'))
    if a>b or not ranking['rankings'] or not matrix['rows']:
        raise ValueError
    prev=ranking.get('previous_week')
    if prev and sunday(prev)>=week:
        raise ValueError
    ev=Evidence(mode,sunday(week),prev or '',str(ranking.get('methodology_version') or ''),(a,b))
    ids=match(ranking)
    for r in ranking['rankings']:
        k=names.get(r['name'].casefold())
        if k not in ids or not positive(r.get('rank')):
            continue
        ev.ranks[k]=r['rank']
        if mode.startswith('실측') and isinstance(r.get('slug'),str) and re.fullmatch(r'[\w-]+',r['slug']):
            ev.entities[k]=r['slug']
        if positive(r.get('previous_rank')) and prev:
            ev.momentum[k]=r['previous_rank']-r['rank']
    ev.models={s['model_id']:str(s['name']) for s in matrix['surfaces']}
    for r in matrix['rows']:
        k=next((k for k,t in ids.items() if t in (r.get('id'),r.get('slug'))),None)
        if k not in ev.ranks or not positive(r.get('rank')):
            continue
        ev.cells[k]={}
        for c in r['cells']:
            m,n,d=c['model_id'],c.get('mentions'),c.get('trials')
            if m in ev.models and type(n) is int and positive(d) and 0<=n<=d:
                ev.cells[k][m]=(n,d)
    return ev

def fixture(scenario):
    # Deliberately invented measurements, parsed through the same contract.
    cat={'key':category}
    ranking=dict(category=cat,week_start='2026-12-20',previous_week='2026-12-13',
                 methodology_version='DEMO-02',rankings=[])
    matrix=dict(category=cat,window=dict(from_week='2026-11-29',to_week='2026-12-20'),
                surfaces=[dict(model_id=m,name='모델 '+m) for m in 'AB'],rows=[])
    for i,k in enumerate(keys):
        rank=i+10
        gain=[0,4,2,0,1,0,2,1][i]
        counts=[(3,5),(8,6),(9,7),(4,4),(3,3),(5,4),(3,5),(3,4)][i]
        if scenario=='models' and i in (2,6):
            counts=(3,5) if i==2 else (9,7)
        if scenario=='week' and i==6:
            gain=7
        row=dict(id='demo-'+k,slug=k,name=games[k].name,rank=rank)
        ranking['rankings'].append(dict(row,previous_rank=rank+gain))
        matrix['rows'].append(dict(row,cells=[dict(model_id=m,trials=10,mentions=n) for m,n in zip('AB',counts)]))
    return ranking,matrix

def _snapshot(q,scenario='base'):
    if os.getenv('JARI_MODE','demo')!='live':
        if scenario=='empty':
            return Evidence('합성 데모 · 근거 없음')
        ranking,matrix=fixture(scenario)
        ev=parse(ranking,matrix,ranking['week_start'],'합성 데모 · 실제 순위 아님')
        ev.questions=demo
        ev.q=q if q in demo else 'family'
        ev.total=6
        ev.hits=dict(zip(keys,[5,4,3,1,2,1,2,1] if ev.q=='family' else [1,2,1,2,6,5,0,0]))
        return ev
    failure=Evidence('실측 불가 · 근거 없음')
    errors=(HTTPException,OSError,RuntimeError,ValueError,KeyError,TypeError,AttributeError,StopIteration,OverflowError)
    with lock:
        try:
            if not os.getenv('GENRANK_API_KEY'):
                return failure
            week=max(sunday(r['week_start']) for r in fetch('runs')['runs'] if r['status']=='completed' and r['scope']=='national' and r.get('language') in (None,'ko'))
            base='categories/'+category
            ranking=fetch(base+'/rankings',week=week,limit=50)
            tokens=list(dict.fromkeys(match(ranking).values()))
            if not tokens:
                return failure
            # Fixed, catalog-wide batches avoid per-user cache keys and sending inventory.
            matrices=[fetch(base+'/matrix',cache_week=week,limit=1,pin=tokens[i:i+5]) for i in range(0,len(tokens),5)]
            matrix=matrices[0].copy()
            if any(m['window']!=matrix['window'] or m['surfaces']!=matrix['surfaces'] or m['category']['key']!=category for m in matrices):
                return failure
            matrix['rows']=[row for m in matrices for row in m['rows']]
            ev=parse(ranking,matrix,week,'실측 · 한국 전국')
        except errors:
            return failure
        try:
            ev.questions={r['slug']:r['text'] for r in fetch(base+'/questions',cache_week=week,limit=8)['questions'] if r['status']=='active' and re.fullmatch('[a-zA-Z0-9_-]+',r['slug']) and isinstance(r['text'],str)}
            ev.q=q if q in ev.questions else next(iter(ev.questions))
            result=fetch('questions/'+ev.q+'/results',week=week)
            if result['week_start']!=week:
                return ev
            rows=[r for r in result['responses'] if r['status']=='ok']
            hits={}
            for row in rows:
                for k in {names.get(e['name'].casefold()) for e in row['entities'] if e['role']=='answer'}-{None}:
                    hits[k]=hits.get(k,0)+1
            ev.hits,ev.total=hits,len(rows)
        except errors:
            pass
        return ev


def snapshot(q,scenario='base'):
    if os.getenv('JARI_MODE')=='pair':
        from verify_pair import cached
        return cached()
    usage.hits=0
    ev=_snapshot(q,scenario)
    if ev.week and ev.mode.startswith('실측'):
        ev.mode+=' · '+('캐시 사용' if usage.hits else '새로 조회')
    return ev
