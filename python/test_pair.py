import io,json,os,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
from datetime import datetime,timezone
from email.utils import format_datetime
from urllib.parse import parse_qs,urlsplit
from urllib.error import HTTPError
import app,data,verify_pair as vp

def stamp(day):
    return datetime.fromisoformat(day).replace(tzinfo=vp.KST).timestamp()

class Response(io.BytesIO):
    def __init__(self,obj,headers=None):
        super().__init__(json.dumps(obj).encode())
        self.headers=headers or {}

class PairTests(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path=Path(tmp.name)/'local'/'state.sqlite3'
        self.now=stamp('2026-12-27T12:00')
        def start(p):
            self.addCleanup(p.stop)
            return p.start()
        start(patch.object(vp,'state_path',return_value=self.path))
        start(patch.dict(os.environ,JARI_MODE='pair',GENRANK_API_KEY='mock-server-value'))
        start(patch.object(vp.time,'time',side_effect=lambda:self.now))
        self.request=start(patch.object(vp,'build_opener')).return_value.open
        self.r,self.m=data.fixture('base')
    def test_kst(self):
        self.assertEqual(vp.limits(stamp('2026-12-26T23:59:59')),(30,1000,10000))
        self.assertEqual(vp.limits(stamp('2026-12-27T00:00')),(10,100,10000))
        self.assertEqual(vp.limits(stamp('2026-12-28T00:00')),(30,1000,10000))
        self.assertEqual(vp.limits(stamp('2027-01-20T00:00')),(10,100,1000))
    def test_pair_only(self):
        self.request.side_effect=[Response(self.r),Response(self.m)]
        with patch('data.build_opener') as full:
            self.assertIn('저장된 근거 없음',app.page('/')[1])
            self.assertIn('검증 완료',vp.verify())
            self.assertIn('추가 요청 없음',vp.verify())
            for path in ('/','/game/azul',app.cat,'/?scenario=models'):
                body=app.page(path)[1]
                self.assertIn('검증 캐시',body)
                self.assertNotIn('mock-server-value',body)
                self.assertNotIn('합성 데모',body)
            full.assert_not_called()
        self.assertNotIn(b'mock-server-value',self.path.read_bytes())
        self.assertEqual(self.request.call_count,2)
        for call,endpoint in zip(self.request.call_args_list,['rankings','matrix']):
            req=call.args[0]
            self.assertEqual(req.full_url.split('?')[0],vp.BASE+endpoint)
            query=parse_qs(urlsplit(req.full_url).query)
            self.assertEqual(query['language'],['ko'])
            if endpoint=='matrix':
                self.assertEqual(query['pin'],['demo-'+k for k in vp.CURATED])
                self.assertNotIn('week',query)
        self.now+=7*86400
        self.assertFalse(vp.cached().week)
    def test_no_key(self):
        with patch.dict(os.environ,GENRANK_API_KEY=''):
            self.assertIn('요청 없음',vp.verify())
        with patch.dict(os.environ,JARI_MODE='demo'):
            self.assertIn('요청 없음',vp.verify())
        self.request.assert_not_called()
    def test_quota(self):
        self.request.return_value=Response(self.r,{'X-Quota-Remaining':'0'})
        self.assertIn('생략',vp.verify())
        self.assertEqual(self.request.call_count,1)
    def test_no_match(self):
        self.request.return_value=Response(dict(self.r,rankings=[]))
        self.assertIn('생략',vp.verify())
        self.assertEqual(self.request.call_count,1)
    def test_429_restart(self):
        self.request.side_effect=HTTPError('',429,'',{'Retry-After':'90000'},None)
        self.assertIn('429',vp.verify())
        self.now+=89999
        self.assertIn('추가 요청 없음',vp.verify())
        self.assertEqual(self.request.call_count,1)
        self.assertIn('8명 전원 참여',app.page('/')[1])
        self.assertFalse(vp.cached().week)
    def test_503_date_and_cached(self):
        until=format_datetime(datetime.fromtimestamp(self.now+86400+90000,timezone.utc),usegmt=True)
        self.request.side_effect=[Response(self.r),Response(self.m),Response(self.r),HTTPError('',503,'',{'Retry-After':until},None)]
        vp.verify()
        self.now+=86400
        self.assertIn('90000초',vp.verify())
        self.now+=89999
        self.assertIn('추가 요청 없음',vp.verify())
        self.assertEqual(self.request.call_count,4)
        self.assertTrue(vp.cached().week)
        self.assertEqual(vp.retry_seconds('invalid',self.now),300)
    def test_midnight(self):
        self.now=stamp('2026-12-26T23:59:57')
        self.request.side_effect=TimeoutError()
        vp.verify()
        self.now+=5
        self.assertIn('추가 요청 없음',vp.verify())
        self.assertEqual(self.request.call_count,1)
