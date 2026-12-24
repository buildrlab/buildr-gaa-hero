import json,re,collections as C,sys
from gen import OUT,CR,W,strip,key,fold,sim,CT
import players
PL=dict(plain='p',hoop='h',hoops='H',stripes='s',chest='c',sleeves='l',sash='/',halves='v',shoulders='d',thirds='t')
slug=lambda n:re.sub(r'[^a-z0-9]+','-',fold(n).lower().replace("'",'').replace('ʼ','')).strip('-')
rowsby=C.OrderedDict();ids={}
for o in OUT:
  cid=CR[o['c']][0];s=slug(o['n']);assert (cid,s) not in ids,(cid,s);ids[cid,s]=o;o['id']=s
  a,b,sh,so,sk,c,sl=o['kit'];kit=a+(b or 'W')+PL[sh]+so+sk+(c or ('-' if sl else ''))+(sl or '')
  r=''.join(k[0]+str(o['r'][k]) for k in o['codes']);kn=(1 if o['kc'] else 0)+(2 if o['col'] else 0)+(4 if o['pat'] else 0)
  ir=strip((W.get(o.get('w') or '') or {}).get('irish','')).replace('|',' ');ir=re.split(r'\s*[(/,]',ir)[0];ir='' if len(ir)>44 or fold(ir).lower()==fold(o['n']).lower() else ir
  f=[o['n'],kit,r,str(kn),o['g'].replace('|',' '),ir,o['aka']];rowsby.setdefault(cid,[]).append('|'.join(f).rstrip('|'))
# county men to their clubs
AL=json.load(open('alias.json'))
def find(co,name):
  nm=AL.get(f'{co}:{name}',name)
  if nm is None:return None
  if ':' in nm: co,nm=nm.split(':',1)
  best=[]
  for (c,s),o in ids.items():
    if c!=co: continue
    v=max(sim(key(nm),key(x)) for x in [o['n'],o['aka'] or o['n']]);best.append((v,s))
  best.sort(reverse=True)
  if best and best[0][0]>=.84 and (len(best)<2 or best[1][0]<best[0][0]-.005):return co+':'+best[0][1]
  best2=[]
  for (c,s),o in ids.items():
    if c!=co and sim(key(nm),key(o['n']))==1:best2.append(c+':'+s)
  return None
men=C.defaultdict(dict);bad=C.Counter();conf=[];SRC={}
for (code,co,p),L in players.got.items():
  if re.match(r'^[A-Z] ',p) and max(L)[0]<2:continue
  L=sorted(L,key=lambda x:-x[0]);r=None
  for w,club,src in L:
    r=find(co,club.strip())
    if r:break
    bad[co,club]+=1
  if r:
    men[code,co][p]=r;SRC[code,co,p]=(r,src,w)
    o2={find(co,x[1].strip()) for x in L if x[0]>=1.5}-{None,r}
    if o2:conf.append((code,co,p,r,o2))
if __name__=='__main__':
  esc=lambda s:s.replace('\\','\\\\').replace('`','\\`')
  t="// Every GAA club the game knows, by county. Made by tools/clubs from the sources in docs/CLUBS.md: change those, not this.\n// name|kit|codes and ratings|known (1 codes, 2 colours, 4 pattern)|ground|Irish name|other name\n// kit: main colour, second colour, pattern, shorts, socks, third colour (- for none), sleeves. Letters are in clubs.ts.\nexport const CLUB_ROWS: Record<string, string> = {\n"
  for c,r in rowsby.items():t+=f"  {c}: `"+esc('\n'.join(r))+"`,\n"
  t+="};\n"
  open('out/src/data/clublist.ts','w').write(t)
  m="// Which club each county panel player plays for, where a published source says so. Names are spelled as in panels.ts.\n// A club in another county is written county:club. Players left out are the ones nobody could confirm. Sources: docs/CLUBS.md.\n"
  for code in('football','hurling'):
    m+=f"export const {code.upper()}_CLUBMEN: Record<string, string> = {{\n"
    for (cd,co),d in sorted(men.items()):
      if cd==code:
        g=C.defaultdict(list)
        for p,r in d.items():g[r[len(co)+1:] if r.startswith(co+':') else r].append(p)
        m+=f"  {co}: {json.dumps('; '.join(k+'='+', '.join(v) for k,v in sorted(g.items())),ensure_ascii=False)},\n"
    m+="};\n"
  open('out/src/data/clubmen.ts','w').write(m)
  json.dump([[*k,*v] for k,v in SRC.items()],open('mensrc.json','w'),ensure_ascii=False)
  print(len(t.encode()),len(m.encode()),sum(map(len,men.values())));print('UNRESOLVED',[(k,v) for k,v in bad.most_common()]);print('CONFLICT',conf)
