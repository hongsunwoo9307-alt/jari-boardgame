from typing import NamedTuple
from itertools import combinations_with_replacement
from collections import Counter

class Game(NamedTuple):
    name:str
    edition:str
    sku:str
    low:int
    high:int
    age:int
    minutes:int
    aliases:tuple=()

    @property
    def source(self):
        return 'https://store.asmodee.com/products/'+next(k for k,v in games.items() if v==self)

games={
 'dixit-2021-refresh':Game('딕싯','Dixit 2021 Refresh','DIX01N',3,8,8,30,('Dixit',)),
 'splendor':Game('스플렌더','Splendor','SPL01',2,4,10,30,('Splendor',)),
 'azul':Game('아줄','Azul','NM6010',2,4,8,45,('Azul',)),
 'carcassonne':Game('카르카손','Carcassonne','ZM7810',2,5,7,45,('Carcassonne',)),
 'spot-it-classic-eco-sleeve-ml':Game('스팟 잇!','Spot It! Classic Eco Sleeve ML','SPR105ML',2,8,6,15,('Spot It!',)),
 'just-one-refresh':Game('저스트 원','Just One Refresh','JO-EN02',3,7,8,15,('Just One',)),
 'ticket-to-ride-europe':Game('티켓투라이드 유럽','Ticket to Ride Europe','DOW7202',2,5,8,45,('Ticket to Ride: Europe',)),
 'pandemic':Game('팬데믹','Pandemic','ZM7101',2,4,8,45,('Pandemic',))
}
defaults=dict(n=8,t=2,age=10,duration=60,**{k:int(i in (1,2,6)) for i,k in enumerate(games)})

from fractions import Fraction

def choose(available,previous,ev):
    def priority(pair):
        keys,_=pair
        return len(keys),len(set(keys)-previous)
    top=max(map(priority,available))
    candidates=[p for p in available if priority(p)==top]
    species={k for keys,_ in candidates for k in keys}
    common=set(ev.models)
    for k in species:
        common.intersection_update(ev.cells.get(k,{}))
    scores=[]
    if species<=ev.momentum.keys():
        scores.append(('평균 순위 변화',ev.momentum))
    if len(common)>=2:
        means={k:sum(Fraction(*ev.cells[k][m]) for m in common)/len(common) for k in species}
        scores.append((f'공통 모델 {len(common)}개 평균 언급률',means))
    if ev.total:
        scores.append(('질문별 언급 응답 수 평균',{k:ev.hits.get(k,0) for k in species}))
    remaining=candidates
    notes=[]
    for label,values in scores:
        if len(remaining)==1:
            break
        def metric(pair):
            group=set(pair[0])
            return sum(Fraction(values[k]) for k in group)/len(group)
        best=max(map(metric,remaining))
        winners=[p for p in remaining if metric(p)==best]
        val=f'{float(best):+.1f}계단' if '순위' in label else f'{float(best):.1%}' if '모델' in label else f'{float(best):.1f}건'
        notes.append(f'{label} {val}'+(' 동률' if len(winners)>1 else ' 우선'))
        remaining=winners
    if len(candidates)==1:
        notes.append('테이블 수와 새 종목 수를 우선하면 한 가지 배치만 가능해요.')
    elif len(remaining)>1:
        notes.append(('비교 근거 없음 · ' if not scores else '')+'예상 시간이 짧은 순, 이후 목록 순으로 선택')
    winner=min(remaining,key=lambda p:p[1])
    return winner,dict(count=len(candidates),reason=' → '.join(notes),alternatives=[p[0] for p in candidates if p!=winner][:3])

def plan(v,ev,trace=None):
    n,t,age,end=[v[k] for k in ('n','t','age','duration')]
    if not any(v[k] for k in games):
        return [],'보유 게임을 한 세트 이상 선택하세요.'
    pool=[k for k,g in games.items() if v[k] and g.age<=age]
    if not pool:
        return [],'최연소 참가자가 할 수 있는 게임을 추가하세요.'
    pool=[k for k in pool if games[k].minutes<=end]
    if not pool:
        return [],'시간이 부족해요. 진행 시간을 늘리거나 짧은 게임을 추가하세요.'
    choices=[]
    capacity=0
    for size in range(1,t+1):
        for keys in combinations_with_replacement(pool,size):
            if any(v[k]<c for k,c in Counter(keys).items()):
                continue
            hi=sum(games[k].high for k in keys)
            capacity=max(hi,capacity)
            if sum(games[k].low for k in keys)<=n<=hi:
                choices.append((keys,max(games[k].minutes for k in keys)))
    if not choices:
        return [],(f'최대 {capacity}자리로 {n-capacity}자리 부족해요. 테이블이나 게임 수량을 늘려 보세요.' if capacity<n else '게임별 최소 인원이 맞지 않아요. 더 적은 인원용 게임을 추가하세요.')
    rounds=[]
    previous=set()
    start=0
    while True:
        available=[p for p in choices if start+p[1]<=end]
        if not available:
            break
        (keys,d),why=choose(available,previous,ev)
        if trace is not None:
            trace.append(why)
        counts=[games[k].low for k in keys]
        for _ in range(n-sum(counts)):
            i=min((i for i,k in enumerate(keys) if counts[i]<games[k].high),key=counts.__getitem__)
            counts[i]+=1
        offset=len(rounds)
        tables=[]
        for k,c in zip(keys,counts):
            tables.append((k,[1+j%n for j in range(offset,offset+c)]))
            offset+=c
        rounds.append((start,start+d,tables))
        start+=d+5
        previous=set(keys)
    return rounds,''
