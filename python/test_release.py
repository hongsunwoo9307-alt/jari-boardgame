import io,json,os,re,struct,threading,unittest
from unittest.mock import patch
from urllib.request import build_opener,ProxyHandler,Request
from urllib.parse import urlsplit
from urllib.error import HTTPError
from collections import Counter
import app,data

class Release(unittest.TestCase):
    def test_first_http(self):
        server=app.ThreadingHTTPServer(('127.0.0.1',0),app.Handler)
        threading.Thread(target=server.serve_forever,daemon=True).start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        local='http://127.0.0.1:'+str(server.server_port)
        def read(path,method='GET'):
            with build_opener(ProxyHandler({})).open(Request(local+path,method=method),timeout=3) as r:
                self.assertNotIn('noindex',r.headers.get('X-Robots-Tag','').lower())
                return r.read(),r.headers
        titles,descriptions,images=set(),set(),set()
        with patch.dict(os.environ,JARI_MODE='demo'),patch('data.fetch') as fetch:
            paths=['/',app.cat]+['/game/'+k for k in app.games]+['/question/'+k for k in data.demo]
            self.assertEqual(read('/robots.txt')[0],b'User-agent: *\nAllow: /\n')
            for path in paths:
                raw,h=read(path)
                self.assertEqual(h.get_content_type(),'text/html')
                html=raw.decode().split('<script>')[0]
                self.assertNotIn('noindex',html.lower())
                self.assertIn('index,follow',html)
                self.assertIn('합성 데모',html)
                self.assertIn('2026-12-20 시작 주',html)
                self.assertIn(data.source,html)
                self.assertIn(f'rel="canonical" href="{app.origin}{path}"',html)
                if path=='/':
                    self.assertIn('가족 모임',html)
                    self.assertIn('사용법 예시',html)
                    self.assertIn('01 · 02 · 03 · 04',html)
                    self.assertIn('id="settings"',html)
                    self.assertIn('class="station"',html)
                titles.add(re.search('<title>(.*?)</title>',html)[1])
                descriptions.add(re.search('name="description" content="([^"]+)"',html)[1])
                url=re.search('property="og:image" content="([^"]+)"',html)[1]
                self.assertTrue(url.startswith(app.origin+'/share/'))
                png,h=read(urlsplit(url).path)
                self.assertEqual(h.get_content_type(),'image/png')
                self.assertEqual(struct.unpack('>II',png[16:24]),(1200,630))
                images.add(png)
                self.assertEqual(read(path,'HEAD')[0],b'')
            for collection in (titles,descriptions,images):
                self.assertEqual(len(collection),len(paths))
            for path in ('/game/missing','/question/unknown','/share/unknown.png'):
                with self.assertRaises(HTTPError) as e:
                    read(path)
                self.assertEqual(e.exception.code,404)
            fetch.assert_not_called()

    def test_week_rollover(self):
        now=[10]
        calls=Counter()
        def fake(req,timeout):
            u=urlsplit(req.full_url)
            action=u.path.split('/')[-1]
            calls[action]+=1
            r,m=data.fixture('base')
            week='2026-12-27' if now[0]>=3600 else '2026-12-20'
            if action=='runs':
                obj=dict(runs=[dict(status='completed',scope='national',week_start=week)])
            elif action=='rankings':
                obj=dict(r,week_start=week)
                obj['rankings'][2]['slug']='아줄'
            elif action=='matrix':
                self.assertNotIn('week=',u.query)
                obj=dict(m,window=dict(from_week='2026-12-06' if now[0]>=3600 else '2026-11-29',to_week=week))
            elif action=='questions':
                obj=dict(questions=[dict(status='active',slug='family-ko',text='테스트 질문')])
            else:
                obj=dict(week_start=week,responses=[dict(status='ok',entities=[])])
            return io.BytesIO(json.dumps(obj).encode())
        with patch.dict(os.environ,JARI_MODE='live',GENRANK_API_KEY='test-only'),patch('data.cache',{}),patch('data.build_opener') as opener,patch('data.time.monotonic',side_effect=lambda:now[0]):
            opener.return_value.open.side_effect=fake
            first=app.page('/game/azul')[1]
            self.assertIn('/ko-kr/e/%EC%95%84%EC%A4%84',first)
            self.assertIn('/ko-kr/q/family-ko',first)
            self.assertIn('2026-12-20 시작 주',first)
            self.assertNotIn('test-only',first)
            now[0]=90
            app.page('/')
            self.assertEqual(sum(calls.values()),6)
            now[0]=3620
            new=data.snapshot('')
            self.assertEqual(new.week,new.window[-1])
            self.assertEqual(new.week,'2026-12-27')
            self.assertEqual(calls,Counter(runs=2,rankings=2,matrix=4,questions=2,results=2))
