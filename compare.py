import random,sys,json
sys.path.insert(0,'python')
from games import games,defaults,plan
from data import Evidence,fixture
from host import arrange
rng=random.Random(803)
cases=[]
for i in range(250):
    v=dict(defaults,n=rng.randint(2,24),age=rng.randint(6,12),duration=rng.randint(15,240),t=rng.randint(1,4))
    v.update({k:rng.randint(0,4) for k in games})
    away=rng.sample(range(1,v['n']+1),rng.randint(0,2))
    rows,_,present=arrange(v,list(map(str,away)),Evidence('offline'),[])
    cases.append([v,present,rows])
print(json.dumps([cases,fixture('models')]))
