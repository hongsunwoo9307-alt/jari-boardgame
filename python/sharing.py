"""Build bundled social cards. Dynamic live questions use the same renderer."""
from pathlib import Path
from functools import lru_cache
import os,io
from games import games
from data import demo,category

directory=Path(__file__).parent/'share'
cards={'home':('보드게임 모임 자리표','모두가 참여하는 테이블과 회차별 진행표'),
       category:('보드게임 및 퍼즐','8종의 판본별 사양과 AI 언급 비교'),
       'questions':('보드게임 질문별 근거','게임별 언급과 전원 참여 조건 확인')}
cards.update({k:(g.name,f'{g.edition}  /  {g.sku}  ·  {g.low}–{g.high}명  ·  {g.age}세 이상') for k,g in games.items()})
cards.update({'q-'+k:(v,'합성 예시 질문  /  게임별 배치 근거') for k,v in demo.items()})

@lru_cache(maxsize=32)
def render(title,subtitle):
    from PIL import Image,ImageDraw,ImageFont
    im=Image.new('RGB',(1200,630),'#f5f0e3')
    d=ImageDraw.Draw(im)
    ink='#153f37'
    red='#ad4025'
    fontpath=os.getenv('JARI_FONT','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc')
    def font(n):
        return ImageFont.truetype(fontpath,n,index=1 if fontpath.endswith('.ttc') else 0)
    def write(x,y,t,n,c=ink):
        d.text((x,y),t,font=font(n),fill=c,anchor='lt')
    write(72,65,'자리 있음',38)
    write(823,75,'BOARD GAME CLUB',26,red)
    d.line((72,144,1128,144),ink,3)
    title=title if len(title)<30 else title[:28]+'…'
    size=62
    while d.textlength(title,font=font(size))>1040:
        size-=2
    write(72,201,title,size)
    write(74,316,subtitle,30)
    for x,c in [(74,'#d4e0cf'),(636,'#f5d8ba')]:
        for i in range(4):
            a=x+72+96*i
            d.rounded_rectangle((a,419,a+58,464),16,c,ink,2)
            write(a+13,427,'%02d'%(1+i+(4 if x>100 else 0)),22)
        d.rounded_rectangle((x,475,x+490,561),42,c,ink,3)
        write(x+188,500,'TABLE '+('A' if x<100 else 'B'),26)
    buf=io.BytesIO()
    im.save(buf,format='PNG')
    return buf.getvalue()

def image(name):
    if name in cards and not (name.startswith('q-') and os.getenv('JARI_MODE')=='live'):
        return (directory/(name+'.png')).read_bytes()
    if name.startswith('q-') and os.getenv('JARI_MODE')=='live':
        from data import snapshot
        ev=snapshot(name[2:])
        if name[2:] in ev.questions:
            try:
                return render(ev.questions[name[2:]],'한국 보드게임 질문  /  게임별 배치 근거')
            except (ImportError,OSError,ValueError):
                return image('questions')
    return None

if __name__=='__main__':
    directory.mkdir(exist_ok=True)
    for name,args in cards.items():
        (directory/(name+'.png')).write_bytes(render(*args))
