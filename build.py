"""Offline build: Python renders all markup, exports deterministic combinations."""
import json,os,sys,shutil,itertools
from pathlib import Path
from collections import Counter
from unittest.mock import patch
os.environ['JARI_MODE']='demo'
os.environ['JARI_ORIGIN']='https://origin.invalid'
base=Path(__file__).resolve().parent
sys.path.insert(0,str(base/'python'))
import app,data
from games import games,defaults
from presentation import introduction

def render(path):
    if path.startswith('/question/'):
        return app.page(path)[1]
    ev=data.Evidence('@@MODE@@')
    with patch.object(app,'snapshot',return_value=ev),patch.object(app,'context',return_value='@@CONTEXT@@'),patch.object(app,'facts',side_effect=lambda ev,k:'@@FACT:'+k+'@@'),patch.object(app,'provenance',return_value=''):
        html=app.page(path)[1]
    html=html.replace('제조사 사양만 적용','카테고리 자료').replace('질문별 AI 언급','모델별 AI 언급')
    html=html.replace('질문별 보기</h2>','질문별 보기 · 합성 예시</h2><p><a href="/question/family">가족 모임</a> · <a href="/question/quick">짧은 한 판</a></p>')
    if path=='/':
        html=html[:html.index('<div class="inputs">')]+'@@FORM@@'+html[html.index('<button class="button">'):]
        html=html[:html.index('<div id="result"')]+'@@RESULT@@'+html[html.index('<article><h2>배치 근거'):]
        html=html[:html.index('<ul>')]+'@@REASONS@@'+html[html.index('</ul>')+5:]
        html=html.replace('공통 모델별 언급률, 질문 언급','공통 모델별 언급률')
    return html

pages={path:render(path) for path in ['/',app.cat,*['/game/'+k for k in games],'/question/family','/question/quick']}
catalog={k:g._asdict() for k,g in games.items()}
choices=[]
for n in range(1,5):
    for group in itertools.combinations_with_replacement(games,n):
        gs=[games[k] for k in group]
        choices.append([list(group),dict(Counter(group)),sum(g.low for g in gs),sum(g.high for g in gs),max(g.minutes for g in gs)])
out=dict(pages=pages,catalog=catalog,choices=choices,fields=app.fields,defaults=defaults,intro=introduction())
(base/'generated.mjs').write_text('export default '+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
for p in (base/'python/share').glob('*.png'):
    shutil.copyfile(p,base/'public/share'/p.name)
print(len(pages),'routes,',len(choices),'candidate sets')
