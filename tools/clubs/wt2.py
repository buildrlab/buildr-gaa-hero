import json,glob,re,csv,urllib.parse as up,collections as C
import wt
from concurrent.futures import ProcessPoolExecutor
CT="Antrim Armagh Carlow Cavan Clare Cork Derry Donegal Down Dublin Fermanagh Galway Kerry Kildare Kilkenny Laois Leitrim Limerick Longford Louth Mayo Meath Monaghan Offaly Roscommon Sligo Tipperary Tyrone Waterford Westmeath Wexford Wicklow".split()
T=json.load(open('T.json'));want=set()
for x in csv.DictReader(open('/home/user/ryanmcg2203/gaapitchfinder/gaapitchfinder_data.csv',encoding='utf-8-sig')):
  if x['Wikipedia']:want.add(up.unquote(x['Wikipedia'].split('/wiki/')[1]).replace('_',' ').split('#')[0])
want|={m.strip() for m in re.findall(r'\[\[([^|\]#]+)',T['List of Gaelic games clubs in Ireland'])}
pat=re.compile(r'(202[2345] )?('+'|'.join(CT)+r') .*(Football|Hurling) (Championship|League)s?$|.* (GAA|GAC|GFC|CLG|HC|HC|GAA Club|Hurling Club)( \([\w ]+\))?$|202[45] ('+'|'.join(CT)+') county .* season|(Ulster|Munster|Leinster|Connacht|All-Ireland) (Senior|Intermediate|Junior) Club .*')
W=C.defaultdict(lambda:C.defaultdict(list));n=0
for f in glob.glob('tt/*.json'):
  fn=int(f.split('/')[1].split('_')[0])
  for g,ts in json.load(open(f)):
    for i,t in enumerate(ts):
      if t not in T and (t in want or pat.match(t)): W[fn][g].append(i);n+=1
jobs=[]
for f,g in W.items():
  it=sorted(g.items())
  jobs+=[(f,f'x{k}',it[k:k+8]) for k in range(0,len(it),8)]
if __name__=='__main__':
  print(n,len(jobs),flush=True)
  with ProcessPoolExecutor(8) as p:list(p.map(wt.job,jobs))
  for f in glob.glob('wt/*_x*.json'):T.update(json.load(open(f)))
  json.dump(T,open('T.json','w'),ensure_ascii=False);print('DONE',len(T), 'Cuala GAA' in T)
