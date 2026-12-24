# championship evidence per club: (code, tier, year, weight)
import re,json,collections as C
from merge import T,W,CT,red,lk,key,fold,clean
def tier(g):
  g=g.lower()
  if re.search(r'premier senior|^senior$|senior football|senior hurling',g) and 'senior a' not in g and 'senior b' not in g:return 1
  if 'senior a' in g:return 1.4
  if 'senior b' in g:return 1.6
  if 'premier intermediate' in g:return 1.8
  if 'intermediate a' in g or 'lower intermediate' in g:return 2.3
  if 'intermediate' in g:return 2
  if 'premier junior' in g:return 2.6
  if 'junior b' in g or 'junior 2' in g:return 3.5
  if 'junior c' in g:return 4
  if 'junior' in g:return 3
  if 'club football' in g:return 1.2
RD={}
def rd(t):
  t=t.strip();t=t[:1].upper()+t[1:]
  if t not in RD:RD[t]=red(t)
  return RD[t]
def rows(s):
  for r in re.split(r'\n\|-|\n\*|\n#',s): yield r
def scan():
  E=C.defaultdict(list);NAMES=C.defaultdict(list)
  for t,s in T.items():
    m=re.match(r'(202\d )?('+'|'.join(CT)+r') (.*)(Football|Hurling) Championship$',t)
    if not m or re.search(r'Minor|Under|Ladies|Reserve|Camogie|City|Divis',t):continue
    co=m[2];code=m[4].lower();g=tier((m[3]+m[4]).strip())
    if g is None: continue
    s=re.sub(r'<ref[^>]*/>|<ref.*?</ref>|<!--.*?-->','',s,flags=re.S)
    if m[1]:
      y=int(m[1]);cnt=C.Counter()
      for x in re.findall(r'\[\[([^\]|#]+)(?:[#|][^\]]*)?\]\]',s):cnt[rd(x)]+=1
      for k,v in cnt.items():
        if k in W and v>=2 and co in W[k]['_c']:E[k].append((code,g,y,'team'))
      continue
    i=re.search(r'^(=+)[^=\n]*(teams|clubs|participat)[^=\n]*=+\s*$',s,re.M|re.I);span=(0,0)
    if i and not re.search('listed|wins|success',i[0],re.I):
      j=re.search(r'^={2,%d}[^=]'%len(i[1]),s[i.end():],re.M);span=(i.end(),i.end()+(j.start() if j else 6000))
      sec=s[span[0]:span[1]]
      for x in re.findall(r'\n\|[^\n]*?\[\[(?!File|Image)([^\]|#]+)|\n\*\s*\[\[([^\]|#]+)',sec):
        k=rd(x[0] or x[1])
        if k in W and co in W[k]['_c']:E[k].append((code,g,2025,'team'))
    body=s[:span[0]]+s[span[1]:]
    for r in rows(body):
      ys=[int(y) for y in re.findall(r'\b((?:19|20)\d\d)\b',lk(r))]
      L=[rd(x) for x in re.findall(r'\[\[(?!File|Image)([^\]|#]+)',r)];L=[x for x in L if x in W and co in W[x]['_c']]
      if not L or not ys: continue
      if len(ys)<=2:
        E[L[0]].append((code,g,ys[0],'win'))
        for x in L[1:3]:
          if x!=L[0]:E[x].append((code,g,ys[0],'final'))
      elif len(set(L))==1: # roll of honour line: club then its years
        for y in ys:E[L[0]].append((code,g,y,'win'))
  return E
if __name__=='__main__':
  E=scan();print(len(E))
  for k in ['Cuala GAA','Ballygunner GAA','Kilcoo GAC','Dingle GAA','Slaughtneil GAC','Loughmore–Castleiney GAA','Corofin GAA']:
    k=red(k);print(k,sorted(set(E.get(k,[])),key=lambda x:-x[2])[:12])
