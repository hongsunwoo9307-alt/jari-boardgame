import unittest,os
from unittest.mock import patch
from urllib.error import HTTPError
import app,data
from games import games,defaults,plan

class Test(unittest.TestCase):
    def test_schedules(self):
        for n in range(2,25):
            for age in (6,7,8,10):
                v=dict(defaults,n=n,age=age,t=4,duration=160)
                v.update({k:1 for k in games})
                rows,error=plan(v,data.Evidence("test"))
                last=-5
                for a,b,tables in rows:
                    self.assertEqual(a,last+5)
                    last=b
                    self.assertLessEqual(b,160)
                    self.assertLessEqual(len(tables),4)
                    self.assertEqual(sorted(x for k,team in tables for x in team),list(range(1,n+1)))
                    for k,team in tables:
                        g=games[k]
                        self.assertTrue(g.low<=len(team)<=g.high and g.age<=age and g.minutes<=b-a)
                        self.assertLessEqual(sum(key==k for key,_ in tables),v[k])
    def test_constraints(self):
        blank={k:0 for k in games}
        for override in [blank,dict(age=4),dict(n=24),dict(duration=15),dict(blank,**{'dixit-2021-refresh':1,'n':2})]:
            self.assertTrue(plan({**defaults,**override},data.Evidence("test"))[1])
        v={**defaults,**blank,'azul':2}
        self.assertEqual(len(plan(v,data.Evidence("test"))[0][0][2]),2)
        self.assertEqual(app.page('/?n=99')[0],400)
    def test_backoff(self):
        with patch.dict(os.environ,JARI_MODE='live',GENRANK_API_KEY='test-only'),patch('data.blocked',0),patch('data.build_opener') as op:
            op.return_value.open.side_effect=HTTPError('',429,'',{'Retry-After':'999'},None)
            for _ in range(2):
                self.assertIn('실측 불가',data.snapshot('').mode)
            self.assertEqual(op.call_count,1)
    def test_cache(self):
        with patch.dict(os.environ,GENRANK_API_KEY='test-only'),patch('data.cache',{}),patch('data.build_opener') as op:
            op.return_value.open.return_value.__enter__.return_value.read.return_value=b'{"rankings":[{}]}'
            for _ in range(2):
                data.fetch('categories/test/rankings',week='2026-12-20')
            self.assertEqual(op.call_count,1)
    def test_choices(self):
        s,a,t='splendor','azul','ticket-to-ride-europe'
        for scenario,expected in [('base',(s,a)),('models',(s,t)),('week',(s,t)),('empty',(s,a))]:
            trace=[]
            rows,msg=plan(defaults,data.snapshot('',scenario),trace)
            self.assertEqual(trace[0]['count'],3)
            self.assertEqual(tuple(k for k,_ in rows[0][2]),expected)
            self.assertEqual([len(team) for k,team in rows[0][2]],[4,4])
            self.assertEqual(set(trace[0]['alternatives']+[expected]),{(s,a),(s,t),(a,t)})
            self.assertLessEqual(rows[-1][1],60)
            self.assertFalse(msg)
    def test_missing(self):
        r,m=data.fixture('base')
        r['rankings'][1]['previous_rank']=None
        r['rankings'][2]['rank']=None
        m['rows'][6]['cells'][0]['trials']=0
        ev=data.parse(r,m,r['week_start'],'test')
        self.assertNotIn('splendor',ev.momentum)
        self.assertNotIn('azul',ev.ranks)
        self.assertNotIn('A',ev.cells['ticket-to-ride-europe'])
        self.assertIn('근거 없음',app.facts(ev,'ticket-to-ride-europe'))
        trace=[]
        self.assertTrue(plan(defaults,ev,trace)[0])
        self.assertIn('비교 근거 없음',trace[0]['reason'])
    def test_hard_limits(self):
        ev=data.snapshot('','week')
        for changes,excluded in [({'age':8},'splendor'),({'ticket-to-ride-europe':0},'ticket-to-ride-europe')]:
            rows,_=plan({**defaults,**changes},ev)
            self.assertNotIn(excluded,[k for k,_ in rows[0][2]])
        self.assertFalse(plan(dict(defaults,duration=44),ev)[0])
    def test_live_contract(self):
        from urllib.parse import urlsplit,parse_qs
        import json
        r,m=data.fixture('models')
        week=r['week_start']
        calls=[]
        def fake(req,timeout):
            u=urlsplit(req.full_url)
            p=parse_qs(u.query)
            self.assertEqual(u.netloc,'www.genrank.com')
            self.assertEqual(p['language'],['ko'])
            calls.append((u.path,p))
            if u.path.endswith('/runs'):
                obj={'runs':[dict(scope='national',week_start=week,status='completed'),dict(scope='national',week_start='2026-12-27',status='running')]}
            elif u.path.endswith('/rankings'):
                self.assertEqual(p['week'],[week])
                obj=r
            elif u.path.endswith('/matrix'):
                self.assertNotIn('week',p)
                obj=dict(m,rows=[row for row in m['rows'] if row['id'] in p['pin']])
            elif u.path.endswith('/questions'):
                obj=dict(questions=[dict(slug='sample',text='질문',status='active')])
            else:
                obj=dict(week_start=week,responses=[dict(status='ok',entities=[dict(role='answer',name='아줄')]*2)])
            from io import BytesIO
            return BytesIO(json.dumps(obj).encode())
        with patch.dict(os.environ,JARI_MODE='live',GENRANK_API_KEY='test-only'),patch('data.cache',{}),patch('data.build_opener') as op:
            op.return_value.open.side_effect=fake
            ev=data.snapshot('')
            self.assertEqual(ev.hits,{'azul':1})
            self.assertEqual(ev.window,('2026-11-29','2026-12-20'))
            self.assertEqual(plan(defaults,ev)[0][0][2][1][0],'ticket-to-ride-europe')
            html=app.page('/')[1]
            self.assertNotIn('test-only',html)
            self.assertNotIn('합성 데모',html)
            self.assertEqual([len(p['pin']) for path,p in calls if path.endswith('/matrix')],[5,3])
            self.assertEqual(len(calls),6)
    def test_no_key(self):
        with patch.dict(os.environ,JARI_MODE='live',GENRANK_API_KEY=''),patch('data.fetch') as fetch:
            html=app.page('/')[1]
            self.assertIn('8명 전원 참여',html)
            self.assertIn('근거 없음',html)
            self.assertNotIn('DEMO-02',html)
            fetch.assert_not_called()
    def test_down(self):
        r,m=data.fixture('base')
        with patch.dict(os.environ,JARI_MODE='live',GENRANK_API_KEY='test-only'),patch('data.fetch',side_effect=[dict(runs=[dict(scope='national',status='completed',week_start=r['week_start'])]),r,OSError()]):
            ev=data.snapshot('')
            self.assertEqual(ev.ranks,{})
            self.assertTrue(plan(defaults,ev)[0])

if __name__=='__main__':
    unittest.main()
