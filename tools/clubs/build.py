import re,json,csv,unicodedata as U,urllib.parse as up,collections as C,difflib,sys
from merge import T,W,CT,red,lk,strip,key,fold,clean,STOP
from evid import scan,rd
PF='/home/user/ryanmcg2203/gaapitchfinder/gaapitchfinder_data.csv'
E=scan()
A=[x for x in csv.DictReader(open(PF,encoding='utf-8-sig')) if x['File']=='Ireland']
NOT=re.compile(r'Centre of Excellence|LGFA|Garvaghey|Ladies|Juvenile|College|University|School|Camogie|^Rosmini|Setanta \(',re.I)
BOARD=lambda n,c:clean(n).lower() in (c.lower(),'connacht','county '+c.lower())
OV=json.load(open('over.json'))
DEF=re.compile(r"(is|was) a (defunct|former)|now[- ]defunct|\bdefunct\b",re.I)
def wkeys(t): return key(re.sub(r'\([^)]*\)','',t))
byc=C.defaultdict(list)
for t,I in W.items():
  for c in I['_c'][:1]: byc[c].append(t)
def sim(a,b):
  a=[x for x in a if x];b=[x for x in b if x]
  A1=[x for x in a if x not in STOP] or a;B1=[x for x in b if x not in STOP] or b
  if set(A1)==set(B1):return 1
  s=difflib.SequenceMatcher(None,' '.join(sorted(A1)),' '.join(sorted(B1))).ratio()
  if set(A1)<=set(B1) or set(B1)<=set(A1): s=max(s,.80+.15*min(len(A1),len(B1))/max(len(A1),len(B1)))
  return s
PAT=re.compile(r"^(St |Naomh |Fr |Seán |Sean |Wolfe |Patrick |Michael |Robert |John |Henry |Kevin |Pearse|Emmet|Sarsfield|Davitt|Shane |Owen |Eoghan |O'|Laurence|Watty|William|Thomas|Redmond|Phelim|Roger|Art |Brian |Heber|First |Erin's|Éire |Lámh|Tír|Clann|Clan |Na |Plunkett|Sigerson|Kickham|McQuillan|Oisín|Ruairí|Peadar|Cuch|Cúch|Wanderers|Wild|Tadhg|Ógra|Beann|Fontenoy|An |Aghaderg)")
SOLO=('Clann','Clan ','Tír','Éire Óg','Na Fianna, Coal')
def disp(n,c):
  n=n.replace(' ,',',')
  m=re.match(r"^(.*?),\s*(.+)$",n)
  if not m:return n
  a,b=m[1].strip(),m[2].strip()
  prov_u=c in 'Antrim Armagh Cavan Derry Donegal Down Fermanagh Monaghan Tyrone'.split()
  if prov_u and re.match(PAT,a) and b not in ('Belfast','Lurgan','Newry','Armagh','Craigavon') and not a.startswith(('Clann','Clan ','Tír','Erin','Éire Óg')): return f'{b} {a}'
  return f'{a}, {b}'
ENT=[];seen={}
for x in A:
  n,c=x['Club'],x['County']
  if NOT.search(n) or BOARD(n,c): continue
  if re.search(r'^(Tyrone|Louth|Meath|Down|Donegal|Cork|Kerry|Derry|Wexford|Dublin|Armagh) (GAA|Training|County)',n): continue
  cn=clean(n);ov=OV['skip'].get(c,[])
  if cn in ov: continue
  t=rd(up.unquote(x['Wikipedia'].split('/wiki/')[1]).replace('_',' ').split('#')[0]) if x['Wikipedia'] else ''
  if t not in W or c not in W[t]['_c']: t=''
  ENT.append(dict(n=cn,c=c,p=[x['Pitch'].strip()] if x['Pitch'].strip() else [],code=x['Code'],w=t,src='map',lat=float(x['Latitude']),lon=float(x['Longitude'])))
# match the unlinked to wiki pages
used=C.defaultdict(set)
for e in ENT:
  if e['w']:used[e['c']].add(e['w'])
FZ=[]
for e in ENT:
  k=f"{e['c']}:{e['n']}"
  if k in OV['wiki']: e['w']=OV['wiki'][k] and rd(OV['wiki'][k]);continue
  if e['w']:continue
  best=sorted(((sim(key(e['n']),wkeys(t)),t) for t in byc[e['c']] if t not in used[e['c']]),reverse=True)[:2]
  alt=sorted(((sim(key(e['n']),key(strip(W[t].get('club gaa','')) or t)),t) for t in byc[e['c']] if t not in used[e['c']]),reverse=True)[:1]
  b=max(best[:1]+alt,default=(0,''))
  if b[0]>=.86: e['w']=b[1];used[e['c']].add(b[1]);b[0]<1 and FZ.append((e['c'],e['n'],b[1],round(b[0],2)))
  elif b[0]>.6: FZ.append(('??',e['c'],e['n'],b[1],round(b[0],2)))
# collapse duplicates
G={};DIFF=[]
for e in ENT:
  k=(e['c'],e['w'] or ' '.join(key(e['n'])))
  if k in G:
    g=G[k];DIFF.append((e['c'],g['n'],e['n'])) if sim(key(g['n']),key(e['n']))<.9 else 0;g['p']+=[p for p in e['p'] if p not in g['p']];g['codes'].add(e['code'])
    if len(e['n'])<len(g['n']) and False:g['n']=e['n']
  else: e['codes']={e['code']};G[k]=e
# wiki clubs that the map lacks: need life after 2022 in a championship
extra=[];lost=[]
for c in CT:
  have={k[1] for k in G if k[0]==c}
  for t in byc[c]:
    if t in have: continue
    s=W[t]['_txt'];ev=[e for e in E.get(t,[]) if e[2]>=2022]
    nm=clean(re.sub(r'\([^)]*\)','',t))
    if (ev or any(t.startswith(x) for x in OV.get('force',[]))) and not DEF.search(s[:2500]) and nm not in OV['skip'].get(c,[]):
      G[c,t]=dict(n=nm,c=c,p=[],code='',codes=set(),w=t,src='wiki');extra.append((c,nm))
    else: lost.append((c,nm))
if __name__=='__main__':
  print(len(G),'extra',len(extra),extra);print('FUZZY',[x for x in FZ if x[0]!='??']);print('UNSURE',[x[1:] for x in FZ if x[0]=='??']);print('LOST',lost)
  print(C.Counter(k[0] for k in G)); print('with wiki',sum(1 for g in G.values() if g['w']))
