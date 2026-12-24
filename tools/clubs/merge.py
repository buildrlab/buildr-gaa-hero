# joins pitch finder (A), Wikipedia club pages (C) and Wikipedia's list of clubs (B)
import json,re,csv,unicodedata as U,urllib.parse as up,collections as C,difflib
CT="Antrim Armagh Carlow Cavan Clare Cork Derry Donegal Down Dublin Fermanagh Galway Kerry Kildare Kilkenny Laois Leitrim Limerick Longford Louth Mayo Meath Monaghan Offaly Roscommon Sligo Tipperary Tyrone Waterford Westmeath Wexford Wicklow".split()
T=json.load(open('T.json'))
def fold(s): return ''.join(c for c in U.normalize('NFD',s) if not U.combining(c))
DROP=re.compile(r"\b(C\.?L\.?G\.?|G\.?A\.?A\.?|G\.?A\.?C\.?|G\.?F\.?C\.?|H\.?C\.?|G\.?F\.?A\.?C\.?|Gaelic Football Club|Gaelic Athletic Club|Hurling Club|Hurling & Camogie Club|Hurling and Camogie Club|Football Club|Camogie Club|GAA Club|Club)\b\.?")
def clean(s):
  s=s.replace('’',"'").replace('‘',"'").replace('`',"'");s=DROP.sub('',s);s=re.sub(r'\([^)]*\)','',s);s=re.sub(r'\s+',' ',s).strip(' ,-–/');return re.sub(r'\bSt\.? ','St ',re.sub(r'\bSaint ','St ',s))
STOP={'the','of','and','og','na','naomh','st','gaels','gaa','club'}
def key(s):
  s=fold(clean(s)).lower().replace("'s","s").replace("'",'');s=s.replace('&',' ');return re.sub(r'[^a-z0-9 ]',' ',s).split()
def red(t):
  s=T.get(t)
  for _ in range(3):
    m=re.match(r'\s*#redirect\s*\[\[([^\]|#]+)',s or '',re.I)
    if not m:break
    t=m[1].strip();s=T.get(t)
  return t
lk=lambda s:re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]',r'\1',s)
def strip(s): return re.sub(r'\s+',' ',lk(re.sub(r"<ref[^>]*/>|<ref.*?</ref>|<!--.*?-->|\{\{[^{}]*\}\}|'''?",' ',re.sub(r'<br ?/?>',', ',s),flags=re.S))).strip(' ,|')
W={}
for t,s in T.items():
  m=re.search(r'\{\{\s*Infobox GAA club\b',s)
  if not m: continue
  b=s[m.start():m.start()+7000];d=0
  for i in range(len(b)-1):
    if b[i:i+2]=='{{':d+=1
    if b[i:i+2]=='}}':
      d-=1
      if d<=0 and i>5:b=b[:i];break
  q=re.sub(r'<ref[^>]*/>|<ref.*?</ref>|<!--.*?-->','',b,flags=re.S)
  I={}
  for m in re.finditer(r'\|\s*([\w ]+?)\s*=((?:\[\[[^\]]*\]\]|\{\{[^{}]*\}\}|[^|])*)',q): I.setdefault(m[1].strip(),m[2].strip())
  co=strip(I.get('county',''));cc=[c for c in CT if re.search(r'\b'+c+r'\b',co)]
  if not cc: cc=[c for c in CT if f'({c})' in t]
  I['_c']=cc;I['_t']=t;I['_txt']=s;W[t]=I
if __name__=='__main__':
  print(len(W),C.Counter(tuple(I['_c']) for I in W.values() if len(I['_c'])!=1).most_common(12))
  A=[x for x in csv.DictReader(open('/home/user/ryanmcg2203/gaapitchfinder/gaapitchfinder_data.csv',encoding='utf-8-sig')) if x['File']=='Ireland']
  by=C.defaultdict(list)
  for x in A:
    t=red(up.unquote(x['Wikipedia'].split('/wiki/')[1]).replace('_',' ').split('#')[0]) if x['Wikipedia'] else ''
    by[x['County']].append((clean(x['Club']),'' if not t else '*' if t in W else '?',x['Code'][:1]))
  for c in CT: print('##',c,len(by[c]),'; '.join(sorted(n+a+(':'+k if k else '') for n,a,k in by[c])))
