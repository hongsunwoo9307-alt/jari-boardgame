import re

def arrange(v,absences,ev,trace):
    from games import plan
    if len(absences)>2 or any(not re.fullmatch('[1-9][0-9]?',s) for s in absences):
        raise ValueError
    away=set(map(int,absences))
    if len(away)!=len(absences) or any(i>v['n'] for i in away):
        raise ValueError
    present=[i for i in range(1,v['n']+1) if i not in away]
    if len(present)<2:
        return [],'배치 불가 · 남은 인원이 2명 미만입니다.',present
    rows,error=plan(dict(v,n=len(present)),ev,trace)
    result=[]
    for start,end,tables in rows:
        mapped=[(key,[present[i-1] for i in ids]) for key,ids in tables]
        if sorted(i for _,ids in mapped for i in ids)!=present:
            return [],'배치 불가 · 전원 참여를 확인할 수 없습니다.',present
        result.append((start,end,mapped))
    return result,('배치 불가 · '+error if error else ''),present

def toolbar(n,present,start,ready):
    if not re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d',start,re.ASCII):
        raise ValueError
    checks=''
    for i in range(1,n+1):
        attr='checked' if i not in present else 'disabled' if n-len(present)>=2 else ''
        checks+=f'<label><input type="checkbox" form="settings" name="away" value="{i}" {attr}> {i:02}</label>'
    active='open' if n!=len(present) else ''
    roster='' if ready else '<p>남은 참가자 번호　'+(' · '.join(f'{i:02}' for i in present) or '없음')+'</p>'
    return f"""<div id="host">
    <div class="hostbar"><label>시작 <input form="settings" type="time" name="start" id="start" required value="{start}"></label>
    <button id="copy" type="button" {'disabled' if not ready else ''}>공지 복사</button></div>
    <output aria-live="polite" id="feedback"></output>
    <textarea id="manual" readonly hidden aria-label="복사용 공지"></textarea>
    <details {active}><summary>당일 불참 · {n-len(present)}명 <small>최대 2명</small></summary>
    <p>번호를 누르면 즉시 다시 배치합니다. 다시 누르면 복귀합니다.</p>
    <div class="roll">{checks}</div></details>{roster}
    <p id="difference" aria-live="polite"></p></div>"""
