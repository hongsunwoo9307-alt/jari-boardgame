"""Opt-in server check. One reservation, no retries, two fixed routes at most."""
import json, os, sqlite3, sys, time, math
from contextlib import closing
from dataclasses import asdict
from datetime import datetime, timedelta, timezone, date
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request,build_opener
import data

KST=timezone(timedelta(hours=9))
BASE='https://www.genrank.com/api/v2/categories/'+data.category+'/'
CURATED=('splendor','azul','ticket-to-ride-europe','dixit-2021-refresh','carcassonne')
def limits(now):
    d=datetime.fromtimestamp(now,KST).date()
    contest=d<=date(2027,1,19)
    if contest and d.weekday()!=6:
        return 30,1000,10000
    return 10,100,10000 if contest else 1000

def retry_seconds(value,now):
    try:
        s=str(value).strip()
        if s.isascii() and s.isdecimal() and len(s)<=15:
            return max(60,int(s))
        when=parsedate_to_datetime(s)
        if when.tzinfo is None:
            raise ValueError
        return max(60,math.ceil(when.timestamp()-now))
    except (ValueError,TypeError,OverflowError,IndexError,OSError):
        return 300

def state_path():
    return Path.home()/'.jari-pair'/'state.sqlite3'

def connect(path):
    path.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
    db=sqlite3.connect(path,timeout=2)
    db.execute('CREATE TABLE IF NOT EXISTS state(id INTEGER PRIMARY KEY, until REAL, saved REAL, payload TEXT)')
    db.execute('INSERT OR IGNORE INTO state VALUES(1,0,0,NULL)')
    db.commit()
    return db

def reserve(db,now):
    # Commit before HTTP so a crash, parallel process or restart cannot replay the pair.
    tomorrow=(datetime.fromtimestamp(now,KST)+timedelta(days=1)).replace(hour=0,minute=0,second=0,microsecond=0)
    with db:
        return db.execute('UPDATE state SET until=? WHERE id=1 AND until<=?',
                          (max(tomorrow.timestamp(),now+120),now)).rowcount==1

def cached():
    fallback=data.Evidence('실측 불가 · 저장된 근거 없음')
    try:
        path=state_path()
        if not path.is_file():
            return fallback
        with closing(sqlite3.connect(path.as_uri()+'?mode=ro',uri=True,timeout=1)) as db:
            saved,payload=db.execute('SELECT saved,payload FROM state WHERE id=1').fetchone()
        if not payload or not 0<=time.time()-saved<7*86400:
            return fallback
        return data.Evidence(**json.loads(payload))
    except (OSError,sqlite3.Error,ValueError,TypeError):
        return fallback

def get(route,params,token):
    request=Request(BASE+route+'?'+urlencode(dict(language='ko',**params),doseq=True),
                    headers={'Authorization':'Bearer '+token,'Accept':'application/json'})
    with build_opener(data.NoRedirect).open(request,timeout=5) as response:
        return json.loads(response.read(5_000_000)),response.headers

def verify():
    if os.getenv('JARI_MODE')!='pair':
        return '검증 모드 아님 · 요청 없음'
    token=os.getenv('GENRANK_API_KEY','')
    if not token or not token.isascii() or not token.isprintable() or any(c.isspace() for c in token):
        return '서버 키 설정 확인 필요 · 요청 없음'
    with closing(connect(state_path())) as db:
        now=time.time()
        if not reserve(db,now):
            return '당일 검증 또는 대기 시간 적용 중 · 추가 요청 없음'
        try:
            ranking,h=get('rankings',{'limit':50},token)
            if any(int(h.get(k,'1'))<=0 for k in ('X-RateLimit-Remaining','X-Quota-Remaining','X-Quota-Month-Remaining')):
                return '남은 한도 없음 · 매트릭스 생략'
            if ranking['category']['key']!=data.category:
                raise ValueError
            week=data.sunday(ranking['week_start'])
            ids=data.match(ranking)
            pins=list(dict.fromkeys(ids[k] for k in CURATED if k in ids))
            if not pins:
                return '일치하는 게임 없음 · 매트릭스 생략'
            matrix,_=get('matrix',{'limit':1,'pin':pins},token)
            ranking=dict(ranking,rankings=[r for r in ranking['rankings']
                      if data.names.get(r['name'].casefold()) in CURATED])
            ev=data.parse(ranking,matrix,week,'실측 · 검증 캐시 · 질문 미조회')
            if not any(ev.cells.values()):
                return '유효한 모델 자료 없음 · 저장 생략'
            payload=json.dumps(asdict(ev),ensure_ascii=False)
            if token in payload:
                return '저장 중단'
            with db:
                db.execute('UPDATE state SET saved=?,payload=? WHERE id=1',(time.time(),payload))
            return f'검증 완료 · {week} 시작 주 · {len(ev.ranks)}종 순위 · 자동 재요청 없음'
        except HTTPError as e:
            received=time.time()
            wait=retry_seconds((e.headers or {}).get('Retry-After'),received)
            with db:
                db.execute('UPDATE state SET until=max(until,?) WHERE id=1',(received+wait,))
            return f'HTTP {e.code} · 최소 {wait}초 대기 및 당일 재요청 차단'
        except (OSError,ValueError,TypeError,KeyError,AttributeError,OverflowError,data.HTTPException):
            return '응답 지연 또는 자료 불일치 · 자동 재시도 없음'

if __name__=='__main__':
    if sys.argv[1:]!=['--once']:
        sys.exit('검증은 --once 옵션과 서버 pair 모드가 모두 필요합니다. 요청 없음')
    try:
        result=verify()
        print(result)
        sys.exit(0 if result.startswith('검증 완료') else 1)
    except (OSError,sqlite3.Error,RuntimeError):
        sys.exit('로컬 상태 저장 실패 · 자동 재시도 없음')
