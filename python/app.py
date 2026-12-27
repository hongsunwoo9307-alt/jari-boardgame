from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import parse_qs,urlsplit
from html import escape as esc
from pathlib import Path
from games import games,defaults,plan
import os,re
from sharing import image
from host import arrange,toolbar
from presentation import provenance,introduction,controls,facts,context,explanation,scenarios
from data import snapshot,category,source

origin=os.getenv('JARI_ORIGIN','http://127.0.0.1:8768').rstrip('/')
if not re.fullmatch(r'https?://[a-zA-Z0-9.-]+(:[0-9]+)?',origin):
    raise ValueError('JARI_ORIGIN must be an HTTP(S) origin')
root=Path(__file__).parent
cat='/category/'+category
fields=[('n','참가 인원',2,24,'명'),('t','테이블',1,4,'개'),('age','최연소',1,100,'세'),('duration','진행 시간',15,240,'분')]
def spec(g):
    return f'{g.low}–{g.high}명 · {g.age}세 이상 · 약 {g.minutes}분'+(' 이내' if g.minutes==15 else '')
def link(k):
    return f'<a href="/game/{k}">{games[k].name}</a>'
def page(url):
    u=urlsplit(url)
    path=u.path
    kind,_,slug=path.lstrip('/').partition('/')
    params=parse_qs(u.query,keep_blank_values=True,max_num_fields=24)
    if path not in ('/',cat) and not (kind=='game' and slug in games or kind=='question' and slug):
        return 404,'페이지를 찾을 수 없습니다.'
    scenario=params.get('scenario',['base'])[0]
    if scenario not in scenarios:
        scenario='base'
    ev=snapshot(slug if kind=='question' else params.get('q',[''])[0],scenario)
    mode,qs,q=ev.mode,ev.questions,ev.q
    if kind=='question' and slug not in qs:
        return 404,'질문을 찾을 수 없습니다.'
    label=esc(qs.get(q,'제조사 사양만 적용'))
    def evidence(k):
        return facts(ev,k)+provenance(ev,k)
    questionlinks=''.join(f'<p><a href="/question/{s}">{esc(t)} ↗</a></p>' for s,t in qs.items())
    title='보드게임 모임 자리표와 교대 타이머'
    desc='보유한 보드게임과 인원, 나이, 시간에 맞춰 회차별 자리와 교대 시간을 계산하세요.'
    if path!='/':
        title=games[slug].name if kind=='game' else label if kind=='question' else '보드게임 및 퍼즐'
        desc=(title+' · '+games[slug].edition+' · '+spec(games[slug])+' · 판본별 사양과 배치 근거를 확인하세요.' if kind=='game'
              else title+' · 질문별 AI 언급과 보드게임별 참여 조건을 비교하세요.' if kind=='question'
              else '보드게임 8종의 주간 순위 변화와 모델별 언급률, 연령과 정원 조건을 비교하세요.')
        body=f'<article><small>BOARD GAME CLUB / 자료실</small><h1>{title}</h1><p>{desc}</p>'
        if kind=='game':
            g=games[slug]
            body+=f'<h2>{g.edition} · {g.sku}</h2><a href="{g.source}">Asmodee USA 제품 사양 ↗</a><p>{label} · {evidence(slug)}</p>'
        else:
            body+=f'<h2>{label}</h2>'+''.join(f'<div class="line">{link(k)} <span>{evidence(k)}</span></div>' for k in games)
        body+=f'{context(ev)}<h2>질문별 보기</h2>{questionlinks}<a class="button" href="/?q={q}">이 조건으로 진행표 열기</a></article>'
    else:
        v=defaults.copy()
        for k,_,lo,hi,_ in fields+[(k,None,0,4,None) for k in games]:
            val=params.get(k,[str(v[k])])[0]
            if not val.isdecimal() or len(val)>3 or not lo<=int(val)<=hi:
                return 400,'입력 범위를 확인하세요. <a href="/">초기화</a>'
            v[k]=int(val)
        trace=[]
        try:
            rounds,error,present=arrange(v,params.get('away',[]),ev,trace)
            host=toolbar(v['n'],present,params.get('start',['14:00'])[0],bool(rounds))
        except ValueError:
            return 400,'불참 번호는 참가자 중 최대 2명이며 시작 시각은 HH:MM입니다. <a href="/">초기화</a>'
        inputs=''.join(f'<label>{name}<span><input type=number name="{k}" min={lo} max={hi} value="{v[k]}" required>{unit}</span></label>' for k,name,lo,hi,unit in fields)
        stock=''.join(f'<div class="line"><div>{link(k)}<sub>{spec(g)}</sub></div><select aria-label="{g.name} 수량" name="{k}">'+''.join(f'<option value={i} {"selected" if i==v[k] else ""}>{i}개</option>' for i in range(5))+'</select></div>' for k,g in games.items())
        options=''.join(f'<option value="{s}" {"selected" if s==q else ""}>{esc(t)}</option>' for s,t in qs.items())
        nav=''.join(f'<a href="#round{i}">{i}회 <time>{a}–{b}분</time></a>' for i,(a,b,_) in enumerate(rounds,1))
        summary=f'{len(present)}명 전원 참여 · {len(rounds)}회 · 예상 여유 {v["duration"]-rounds[-1][1]}분' if rounds else '배치 조건을 조정하세요'
        sheet=''
        for i,(a,b,tables) in enumerate(rounds,1):
            sheet+=f'<section id="round{i}" data-offset="{a}"><h2><b>{i:02}</b> {a}–{b}분 <button type=button data-sec="{(b-a)*60}">▷ {b-a}분 시작</button></h2><div class="tables">'
            for j,(k,nums) in enumerate(tables):
                chairs=[f'<i>{n:02}</i>' for n in nums]
                cut=(len(nums)+1)//2
                sheet+=f'<div class="station" data-place="{i}-{chr(65+j)}" data-team="{",".join(f"{n:02}" for n in nums)}"><div>{"".join(chairs[:cut])}</div><strong><small>TABLE {chr(65+j)} · {len(nums)}명</small>{link(k)} <em>약 {games[k].minutes}분</em></strong><div>{"".join(chairs[cut:][::-1])}</div></div>'
            sheet+='</div>'+explanation(trace[i-1])+provenance(ev)+'</section>'
            if i<len(rounds):
                sheet+='<aside><button data-sec="300">↻ 교대 5분</button></aside>'
        reasons=''.join(f'<li>{link(k)} · '+(f'{g.age}세부터 가능' if v['age']<g.age else '진행 시간 초과' if g.minutes>v['duration'] else evidence(k))+'</li>' for k,g in games.items() if v[k])
        question_anchor=f'<a href="/question/{q}">{label}</a>' if q else ''
        body=f'''<main><form id="settings" action="/#result"><h2>모임 설정 <a href="/">초기화</a></h2><div class="inputs">{inputs}</div>
        {controls(ev,scenario)}<label>참고 질문<select name="q">{options or '<option>사양만 사용</option>'}</select></label>
        <details open><summary>보유 게임 <small>수량 선택</small></summary>{stock}</details>
        <button class="button">자리 다시 짜기 →</button></form>
        <div id="result" data-week="{ev.week}" data-mode="{mode}"><small>SEATING PLAN　 /　 {v["duration"]} MIN</small><div class="heading"><h1>오늘의 자리표</h1><button onclick="window.print()">인쇄 ↗</button></div>
        {introduction()}<p>{summary} <a class="edit" href="#settings">설정 변경 ↓</a></p>{host}<nav>{nav}</nav><div role="alert">{error}</div>{sheet}
        <article><h2>배치 근거</h2>{context(ev)}{question_anchor}<ul>{reasons}</ul>
        공식 인원·연령과 예상 시간, 보유 수량은 필수 조건입니다. 테이블 수와 새 종목 수가 같은 후보끼리 순위 변화, 공통 모델별 언급률, 질문 언급 순으로 비교합니다. 각 종목을 한 번씩 반영합니다. 번호는 참가자 번호입니다. 시간은 예상치이며 짧은 게임은 종료 후 다음 교대까지 쉽니다.</article></div></main>'''
    if scenario!='base' and mode.startswith('합성'):
        body=body.replace('href="/?q=',f'href="/?scenario={scenario}&amp;q=')
        body=re.sub(r'href="(/(?:game|question)/[a-zA-Z0-9_-]+)"',lambda m:f'href="{m[1]}?scenario={scenario}"',body)
    card='home' if path=='/' else 'q-'+slug if kind=='question' else slug
    if mode.startswith('실측 불가'):
        body='<p role="status">실측을 불러오지 못했습니다. 키 설정, 응답 지연 또는 빈 결과를 확인하세요. 제품 사양만 적용합니다.</p>'+body
    return 200,f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>{title} | 자리 있음</title><meta name="description" content="{mode} · {desc}"><meta property="og:title" content="{title} | 자리 있음">
    <meta property="og:description" content="{mode} · {desc}"><meta property="og:type" content="website"><meta property="og:url" content="{origin}{esc(path)}">
    <meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="{origin}{esc(path)}">
    <meta property="og:image" content="{origin}/share/{card}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="{title} · 자리 있음"><meta name="twitter:card" content="summary_large_image">
    <style>{(root/'style.css').read_text()}</style></head><body><header><a href="/"><svg width="29" height="29" viewBox="0 0 32 32" fill="currentColor"><rect x="5" y="1" width="22" height="14" rx="5"/><path d="M3 17h26v6h-3v8h-3v-8H9v8H6v-8H3z"/></svg> 자리 있음</a><a href="{cat}">게임 자료실 ↗</a><span>{mode}</span></header>
    {body}<footer><a href="{source}">출처: GenRank.com ↗</a> · {mode}<p>실제 API 연동 미검증 · 한국 베이비 및 키즈 하위 보드게임 및 퍼즐(products-baby-boardgames) 질문 범위입니다. AI 언급은 실제 재미·수요·현장 만족도·품질·판매량을 뜻하지 않습니다. 제품 사양은 Asmodee USA 기준입니다.</p></footer>
    <script>{(root/'timer.js').read_text()}</script><script>{(root/'host.js').read_text()}</script></body></html>'''

class Handler(BaseHTTPRequestHandler):
    def do_HEAD(self):
        self.do_GET()
    def do_GET(self):
        mime='text/html; charset=utf-8'
        try:
            path=urlsplit(self.path).path
            card=re.fullmatch(r'/share/([a-zA-Z0-9_-]{1,240})[.]png',path)
            if path=='/robots.txt':
                code,body,mime=200,'User-agent: *\nAllow: /\n','text/plain; charset=utf-8'
            elif card:
                blob=image(card[1])
                code,body,mime=(200,blob,'image/png') if blob else (404,b'Not found','text/plain')
            else:
                code,body=page(self.path)
        except ValueError:
            code,body=400,'입력을 확인하세요.'
        data=body.encode() if isinstance(body,str) else body
        self.send_response(code)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(data)))
        self.send_header('Referrer-Policy','no-referrer')
        self.send_header('Cache-Control','public, max-age=3600' if mime=='image/png' else 'no-cache')
        self.end_headers()
        if self.command!='HEAD':
            self.wfile.write(data)
    def log_message(self,*args):
        pass

if __name__=='__main__':
    ThreadingHTTPServer(('127.0.0.1',8768),Handler).serve_forever()
