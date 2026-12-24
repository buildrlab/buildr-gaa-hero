# joins team sheets (players/*.txt), Wikipedia squads and player pages to the game's panels
import json,re,glob,unicodedata as U,collections as C
def n(s): return re.sub(r'[^a-z]','',''.join(c for c in U.normalize('NFD',s.lower()) if not U.combining(c)))
def panels():
  s=open('/tmp/lead/src/data/panels.ts').read();a,b=s.split('export const HURLING_PANELS',1);P={}
  for code,x in(('football',a),('hurling',b)):
    for m in re.finditer(r"^  (\w+): '((?:[^'\\]|\\.)*)'",x,re.M):
      P[code,m[1]]=[y.strip() for y in re.split(r'[,|]',m[2].replace("\\'","'")) if y.strip()]
  return P
P=panels();got={}
def put(code,co,nm,club,src,w):
  L=P.get((code,co),[])
  m=[p for p in L if n(p)==n(nm)] or ([p for p in L if n(p)==n(nm).replace('sean','sean')])
  if not m and re.match(r'^\w ',nm): m=[]
  if not m:
    # initials-only panel names: match initial + surname if unique in that source
    m=[p for p in L if re.match(r'^[A-Z] ',p) and n(p[2:])==n(' '.join(nm.split()[1:])) and p[0]==nm[0]]
  for p in m: got.setdefault((code,co,p),[]).append((w,club,src))
sq=C.Counter()
unm=[]
for f in sorted(glob.glob('players/*.txt')):
  for l in open(f):
    l=l.strip()
    if l.startswith('@'): code,src=l[1:].split(' ')[:2];d=l.split()[-1]
    elif l.startswith('#'): co=l[1:]
    elif l:
      for e in l.split(';'):
        k,c=e.split('=');b=len(got);z=sum(map(len,got.values()));put(code,co,k,c,src,3 if d>='2026' else 2.5 if d>='2025' else 2)
        if sum(map(len,got.values()))==z: unm.append((code,co,k))
S=json.load(open('S.json'));lk=lambda s:re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]',r'\1',re.sub(r'<ref.*?(/>|</ref>)|<sup>.*?</sup>','',s))
for t,s in S.items():
  co=t.split(' county')[0].replace(' ','').lower();code='football' if 'football' in t else 'hurling'
  for m in re.finditer(r'\{\{\s*GAA squad player(.*?)\}\}\s*(?=\n|\{\{|$)',s,re.S):
    b=lk(m[1]);nm=re.search(r'name\s*=\s*([^|\n]*)',b);cl=re.search(r'club\s*=\s*([^|\n}]*)',b)
    if nm and cl and cl[1].strip(): put(code,co,re.sub(r'\(.*?\)','',nm[1]).strip(),cl[1].strip(),'https://en.wikipedia.org/wiki/'+t.replace(' ','_'),1.5);sq[t]+=1
for x in json.load(open('pl.json')):
  try:I=json.loads(x['infoboxes'])
  except:continue
  cl=[];cos=[]
  for q in I:
    d=q.get('data') or {}
    if re.match(r'Clubs?(\(s\))?$',q.get('title','').strip()): cl=[(k,v) for k,v in d.items() if k!='Years'] or cl
    if 'county(' in q.get('title','').lower() or 'nter-county' in q.get('title',''): cos+=[v for k,v in d.items()]
  for q in I:
    d=q.get('data') or {}
    if d.get('Club'):cl=[('',d['Club'])]
    if d.get('County'):cos.append(d['County'])
  cur=[v for k,v in cl if re.search(r'(present|[–-]\s*)$',k)] or [v for k,v in cl][-1:]
  nm=re.sub(r' \(.*','',x['title'])
  for (code,co) in P:
    if any(n(str(v)).startswith(co) for v in cos):
      for c in cur[:1]: put(code,co,nm,str(c),x['url'],1)
if __name__=='__main__':
  tot=0
  for k,L in P.items():
    miss=[p for p in L if (*k,p) not in got];tot+=len(L)-len(miss);print(*k,len(L)-len(miss),len(L),'| missing:',', '.join(miss))
  print(tot,sum(map(len,P.values())));print('unmatched sheet names',unm)
