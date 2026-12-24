import json,glob,re,collections as C,wt
from concurrent.futures import ProcessPoolExecutor
from wt2 import CT,T
pat=re.compile(r'(202[45] )?('+'|'.join(CT)+r'|London|New York) county (football|hurling) team( season)?$|('+'|'.join(CT)+') senior (football|hurling) team$')
W=C.defaultdict(lambda:C.defaultdict(list));names=[]
for f in glob.glob('tt/*.json'):
  fn=int(f.split('/')[1].split('_')[0])
  for g,ts in json.load(open(f)):
    for i,t in enumerate(ts):
      if t not in T and pat.match(t): W[fn][g].append(i);names.append(t)
jobs=[]
for f,g in W.items():
  it=sorted(g.items());jobs+=[(f,f'y{k}',it[k:k+4]) for k in range(0,len(it),4)]
if __name__=='__main__':
  print(len(names),names[:80])
  with ProcessPoolExecutor(6) as p:list(p.map(wt.job,jobs))
  S={}
  for f in glob.glob('wt/*_y*.json'):S.update(json.load(open(f)))
  json.dump(S,open('S.json','w'),ensure_ascii=False)
  for t in ['Wexford county hurling team','Monaghan county football team']:
    s=S.get(t,'');i=s.lower().find('current panel');i=i if i>=0 else s.lower().find('squad');print(t,s[i:i+1800])
