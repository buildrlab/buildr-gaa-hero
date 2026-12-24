# colours, grounds and team lists from tables in county championship pages and "List of ... clubs"
import re,json,collections as C
from merge import T,CT,lk,strip,key
from evid import tier
def cells(r):
  out=[]
  for ln in r.split('\n'):
    if ln[:1] in '|!' and not ln.startswith(('|}','|+','|-')):
      out+=re.split(r'\|\||!!',ln[1:])
  o=[]
  for c in out:
    c=re.sub(r'\[\[(File|Image)[^\]]*\]\]','',c);m=re.match(r'^[^\[\]{}|]*\|(?!\|)(.*)$',c,re.S);o.append(strip(m[1] if m else c))
  return o
def go():
  R=[]
  for t,s in T.items():
    if 'County' in t and 'List' not in t:continue
    c=[x for x in CT if re.search(r'\b'+x+r'\b',t)]
    if not c or not re.search('Football|Hurling|List|GAA',t) or re.search(r'Minor|Under|Ladies|Camogie',t):continue
    s=re.sub(r'<ref[^>]*/>|<ref.*?</ref>|<!--.*?-->','',s,flags=re.S)
    m=re.match(r'(202\d )?\w+ (.*)(Football|Hurling) Championship',t)
    for tb in re.findall(r'\{\|.*?\n\|\}',s,re.S):
      rs=re.split(r'\n\|-+[^\n]*',tb);h=None
      for r in rs:
        q=cells(r)
        lo=[x.lower() for x in q]
        if h is None:
          if any(x in ('team','club','teams','clubs','name') for x in lo) and any(x.startswith(('colour','ground','location','home','position in','code','championship titles')) for x in lo): h=lo
          continue
        if len(q)<2:continue
        d=dict(zip(h,q));n=next((d[k] for k in ('team','club','teams','clubs','name') if d.get(k)),'')
        if not n or len(n)>60:continue
        R.append(dict(c=c[0],n=n,col=next((v for k,v in d.items() if k.startswith('colour')),''),gr=next((v for k,v in d.items() if 'ground' in k),''),code=m and m[3].lower(),tier=m and tier((m[2]+m[3]).strip()),y=int(m[1]) if m and m[1] else 2025,t=t,cd=d.get('code','') or d.get('codes','')))
  return R
if __name__=='__main__':
  R=go();print(len(R),sum(bool(r['col']) for r in R),C.Counter(r['c'] for r in R if r['col']));print(R[::150])
  print(T['List of Gaelic games clubs in Mayo'][:1500])
