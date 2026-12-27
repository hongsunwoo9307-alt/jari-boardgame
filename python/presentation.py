from html import escape as esc
from games import games
from data import source

scenarios={'base':'기본 예시','models':'모델별 언급만 변경','week':'이전 순위만 변경','empty':'자료 없음'}

def controls(ev,scenario):
    if not ev.mode.startswith('합성'):
        return ''
    return '<label>합성 데이터 비교<select name="scenario">'+''.join(
        f'<option value="{s}" {"selected" if s==scenario else ""}>{t}</option>'
        for s,t in scenarios.items())+'</select></label>'

def facts(ev,k):
    rank=str(ev.ranks[k])+'위' if k in ev.ranks else '순위 근거 없음'
    if k in ev.momentum:
        rank=f'{ev.ranks[k]+ev.momentum[k]}위 → {rank} ({ev.momentum[k]:+d}계단)'
    else:
        rank+=' · 변화 근거 없음'
    lines=[]
    for m,name in ev.models.items():
        cell=ev.cells.get(k,{}).get(m)
        value=f'{cell[0]}/{cell[1]} ({cell[0]/cell[1]:.1%})' if cell else '근거 없음'
        lines.append(esc(name)+' '+value)
    detail='　'.join(lines) or '모델별 근거 없음'
    q=f'질문 언급 {ev.hits.get(k,0)}/{ev.total}' if ev.total else '질문 근거 없음'
    return f'{rank}<sub>{detail}</sub><sub>{q}</sub>'

def context(ev):
    dates='주차 및 모델 자료 근거 없음'
    if ev.week:
        dates=f'순위 주 시작일(KST) {ev.previous or "근거 없음"} → {ev.week} · 방법론 {esc(ev.method or "근거 없음")}<br>모델별 4주 자료 · 주 시작일 {ev.window[0]} ~ {ev.window[1]}'
    disclaimer='수치·날짜·모델명은 예시입니다. ' if ev.mode.startswith('합성') else ''
    return f'<div class="context"><b>{ev.mode}</b><p>{dates}</p><a href="{source}">출처: GenRank.com · 보드게임 및 퍼즐 ↗</a> · <a href="https://www.genrank.com/data/api">API 문서 ↗</a><p>{disclaimer}대상은 한국 전국 베이비 및 키즈 하위 질문의 AI 언급입니다. 지역 수요·품질·판매량을 나타내지 않습니다.</p></div>'

def explanation(trace):
    extra=' · '.join(' + '.join(games[k].name for k in keys) for keys in trace['alternatives'])
    other=f'<sub>다른 후보　{extra}</sub>' if extra else ''
    return f'<div class="reason">전원 참여 후보 {trace["count"]}개 중 선택　{trace["reason"]}{other}</div>'

def provenance(ev,k=None):
    from urllib.parse import quote
    if not ev.week:
        return '<sub>측정 근거 없음 · 제품 사양으로 계산</sub>'
    demo=ev.mode.startswith('합성')
    kind='합성 예시' if demo else '측정'
    links=[f'<a href="{source}">GenRank.com 카테고리 ↗</a>']
    if not demo and k in ev.entities:
        links.append(f'<a href="https://www.genrank.com/ko-kr/e/{quote(ev.entities[k],safe="")}">브랜드 ↗</a>')
    if not demo and ev.q and ev.total:
        links.append(f'<a href="https://www.genrank.com/ko-kr/q/{quote(ev.q,safe="")}">질문 ↗</a>')
    return f'<sub class="provenance">{kind} · {ev.week} 시작 주　'+' · '.join(links)+'</sub>'

def introduction():
    return """<div class="intro"><p>가족 모임에서 누가 어느 테이블에 앉을지 정해 보세요. 인원과 나이, 보유 게임 수량과 시간을 맞춘 뒤 전원이 참여할 수 있는 조합을 비교합니다.</p>
    <details id="example"><summary>고정 예시 배치표 보기 · 8명, 2테이블</summary>
    <table><caption>사용법 예시 · 아래 계산 결과와 별개입니다</caption>
    <thead><tr><th>탁자</th><th>게임</th><th>참가자 번호</th></tr></thead>
    <tbody><tr><th>A</th><td>스플렌더</td><td>01 · 02 · 03 · 04</td></tr>
    <tr><th>B</th><td>아줄</td><td>05 · 06 · 07 · 08</td></tr></tbody></table>
    <p>최연소 10세, 각 1세트, 60분 행사에서 약 45분을 함께 배정한 예시입니다.</p></details></div>"""
