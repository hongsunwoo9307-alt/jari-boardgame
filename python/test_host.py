import os,unittest,re
from unittest.mock import patch
from urllib.error import HTTPError
import app,data,host

class HostTests(unittest.TestCase):
    def test_roster(self):
        for missing in (['1'],['3','7'],['7','8']):
            rows,error,active=host.arrange(dict(app.defaults,duration=150),missing,data.snapshot(''),[])
            self.assertFalse(error)
            self.assertGreater(len(rows),1)
            self.assertEqual(active,[i for i in range(1,9) if str(i) not in missing])
            for a,b,tables in rows:
                self.assertEqual(sorted(i for k,team in tables for i in team),active)
        for q in ('away=9','away=1&away=1','away=1&away=2&away=3','start=25:99'):
            self.assertEqual(app.page('/?'+q)[0],400)
        html=app.page('/?n=2&away=1')[1]
        self.assertIn('배치 불가',html)
        self.assertIn('남은 참가자 번호　02',html)
        self.assertNotIn('class="station"',html)
        self.assertIn('id="copy" type="button" disabled',html)
    def test_failure_and_secret(self):
        secret='JARI_private_test_7429'
        paths=['/',app.cat]+['/game/'+k for k in app.games]+['/question/'+q for q in data.demo]
        for code in (429,500):
            with patch.dict(os.environ,JARI_MODE='live',GENRANK_API_KEY=secret),patch('data.cache',{}),patch('data.blocked',0),patch('data.build_opener') as mock:
                mock.return_value.open.side_effect=HTTPError('',code,secret,{'Retry-After':'90'},None)
                all_html=[app.page(path)[1] for path in paths]
                self.assertIn('8명 전원 참여',all_html[0])
                self.assertIn('실측 불가',all_html[0])
                self.assertNotIn('합성 데모',all_html[0])
                self.assertEqual(mock.call_count,1)
                self.assertNotIn(secret,''.join(all_html))
        for p in list(app.root.glob('*.js'))+list(app.root.glob('*.css'))+list((app.root/'share').glob('*.png')):
            self.assertNotIn(secret.encode(),p.read_bytes())
        with patch.dict(os.environ,JARI_MODE='demo',GENRANK_API_KEY=secret),patch('data.fetch') as mock:
            for path in paths:
                html=app.page(path)[1]
                self.assertNotIn(secret,html)
                self.assertIn('합성 데모',html)
            mock.assert_not_called()
    def test_cached_label(self):
        r,m=data.fixture('base')
        from io import BytesIO
        import json
        week=r['week_start']
        fixtures=[dict(runs=[dict(scope='national',status='completed',week_start=week)]),r,m,m,dict(questions=[])]
        with patch.dict(os.environ,JARI_MODE='live',GENRANK_API_KEY='private__cached__test'),patch('data.cache',{}),patch('data.build_opener') as mock:
            mock.return_value.open.side_effect=[BytesIO(json.dumps(o).encode()) for o in fixtures]
            one=app.page('/')[1]
            two=app.page('/')[1]
            self.assertIn('새로 조회',one)
            self.assertIn('캐시 사용',two)
            self.assertNotIn('private__cached__test',one+two)
            self.assertEqual(mock.call_count,5)
