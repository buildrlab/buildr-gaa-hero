import re,json,collections as C,unicodedata as U
from build import G,W,T,CT,E,strip,key,fold,clean,sim,wkeys,disp,OV
from merge import lk
from evid import rd,rows
import tabs
for k,g in G.items():
  if g['w'] and g['w'] not in W: g['w']=''
for c,n,code in [('Galway','Williamstown','Football'),('Galway',"St Gabriel's",'Football'),('Dublin','Rosmini Gaels','Football'),('Dublin','Na Gaeil Aeracha','Mixed'),('Dublin','Bank of Ireland','Football'),('Tipperary','Ballyporeen','Football')]:
  G[c,n]=dict(n=n,c=c,p=[],code=code,codes={code},w='',src='draw')
PAL=dict(W='ffffff',K='17181c',R='c8202c',G='127a3c',D='0b4f2a',B='1f4fae',N='14264f',S='6db6e8',Y='f4c414',A='f2a11c',O='f0651f',M='751a32',P='5b2b8c',T='8d9298',Q='19a7a0',I='e58fb0')
rgb=lambda h:[int(h[i:i+2],16) for i in (0,2,4)]
gap=lambda a,b:(2*(a[0]-b[0])**2+4*(a[1]-b[1])**2+3*(a[2]-b[2])**2)
def near(h):
  h=h.strip().lower().strip('#')
  if re.fullmatch('[0-9a-f]{3}',h):h=''.join(c*2 for c in h)
  if not re.fullmatch('[0-9a-f]{6}',h):return None
  import colorsys
  r=rgb(h);hh,l,s=colorsys.rgb_to_hls(*[x/255 for x in r]);hh*=360
  if l>.93:return 'W'
  if l<.09:return 'K'
  if s<.14:return 'W' if l>.8 else 'K' if l<.25 else 'T'
  if hh<14 or hh>=340:return 'M' if l<.29 or (hh>=335 and l<.33) else 'I' if l>.75 else 'R'
  if hh<30:return 'M' if l<.2 else 'O'
  if hh<44:return 'A'
  if hh<70:return 'Y'
  if hh<165:return 'D' if l<.17 else 'G'
  if hh<188:return 'Q'
  if hh<215:return 'S' if l>.55 else 'B'
  if hh<250:return 'N' if l<.24 else 'S' if l>.72 else 'B'
  if hh<300:return 'P'
  return 'M' if l<.35 else 'I'
WORDS=[(r'royal blue|dark blue','B'),(r'navy( blue)?','N'),(r'(sky|light|pale|saxon|baby|powder)[ -]?blue|\bsky\b','S'),(r'maroon|wine|claret|burgundy','M'),(r'(bottle|dark) green','D'),(r'blue|azure','B'),(r'green|emerald','G'),(r'amber|saffron','A'),(r'yellow|gold(en)?|primrose','Y'),(r'orange|tangerine','O'),(r'purple|violet','P'),(r'red|scarlet|crimson|cherry','R'),(r'white','W'),(r'black','K'),(r'gr[ea]y|silver','T'),(r'pink','I'),(r'teal|turquoise|aqua','Q')]
def words(s):
  s=s.lower();o=[]
  for p,l in WORDS:
    for m in re.finditer(r'(?<![a-z])(?:'+p+')',s):
      o.append((m.start(),l));
    s=re.sub(r'(?<![a-z])(?:'+p+')',lambda m:'#'*len(m[0]),s)
  r=[]
  for _,l in sorted(o):
    if l not in r:r.append(l)
  return r
def pword(p): # colour word glued in a pattern name
  m=re.search(r'lightblue|sky|navy|maroon|white|black|yellow|gold|amber|orange|purple|green|blue|red',p);return {'lightblue':'S','sky':'S','navy':'N','maroon':'M','white':'W','black':'K','yellow':'Y','gold':'Y','amber':'A','orange':'O','purple':'P','green':'G','blue':'B','red':'R'}[m[0]] if m else None
def shape(p):
  if re.search(r'offaly',p):return 'hoops'
  if re.search(r'horizontal|hoophigh',p):return 'chest' if 'hoophigh' in p else 'hoop'
  if re.search(r'hoop',p):return 'hoops'
  if 'sash' in p:return 'sash'
  if re.search(r'shoulder|sholder|upper|vtop|v_top|_mayo',p):return 'chest' if 'mayo' in p else 'shoulders'
  if re.search(r'3_stripes|sides|collar|neck|seam|oneills|adidas|piping|lines|pinstripe',p):return 'plain'
  if re.search(r'stripes|vertical',p):return 'stripes'
  if 'half' in p:return 'halves'
def tshape(s):
  s=s.lower()
  for p,o in((r'hoops|hooped','hoops'),(r'\bhoop|\bband','hoop'),(r'sash|diagonal','sash'),(r'stripes','stripes'),(r'halves|half','halves'),(r'sleeves','sleeves'),(r'shoulders|yoke','shoulders')):
    if re.search(p,s):return o
CKIT={}
src=open('/tmp/lead/src/data/teams.ts').read();CR={}
for m in re.finditer(r"\['(\w+)', '([^']+)', '[^']*', '\w+', '(\w+)', '\w+', (\d+), (\d+), k\((W|'#\w+'), (W|'#\w+')",src):
  f=lambda x:'W' if x=='W' else near(x.strip("'")) or 'W'
  CR[m[2]]=(m[1],m[3],int(m[4]),int(m[5]),f(m[6]),f(m[7]))
R=tabs.go();TB=C.defaultdict(list)
for r in R:TB[r['c']].append(r)
mx=T['List of Gaelic games clubs in Mayo']
for r in re.split(r'\n\|-',mx):
  cs=re.findall(r'[Cc]olor box\|([\w ]+)',r);n=re.search(r'\n\|\s*(.+)',r);sp=re.search(r'\n\| *(Football|Hurling|Dual)',r);dv=re.search(r'\n\| *(Senior|Intermediate|Junior)',r)
  if n and cs:TB['Mayo'].append(dict(c='Mayo',n=strip(n[1]),col=' and '.join(cs),gr='',code=None,tier=None,y=2016,t='List of Gaelic games clubs in Mayo',cd=sp[1] if sp else ''))
for m in re.finditer(r'\n\| ([^\n|]+)\n\| ?(Senior|Intermediate|Junior A)',T['Sligo GAA']):
  TB['Sligo'].append(dict(c='Sligo',n=m[1].strip(),col='',gr='',code='football',tier={'S':1,'I':2,'J':3}[m[2][0]],y=2023,t='Sligo GAA',cd=''))
# this year's published grades, and the latest county winners
GA=json.load(open('gradealias.json'));cur=None
for ln in open('grades.txt'):
  ln=ln.strip()
  if ln[:1]=='@':cur=ln[1:].split()[:3]
  elif ln:
    q,x=ln.split(' ',1)
    for n in x.split(';'):TB[cur[0]].append(dict(c=cur[0],n=GA.get(cur[0],{}).get(n,n),col='',gr='',code=cur[1],tier=float(q),y=int(cur[2]),t='grades',cd='',ev='team'))
for ln in open('wins.txt'):
  y,code,_,x=ln.strip().split(' ',3)
  for z in x.split(';'):
    c,n=z.split('=');TB[c].append(dict(c=c,n=GA.get(c,{}).get(n,n),col='',gr='',code=code,tier=1,y=int(y),t='grades',cd='',ev='win'))
USED=set()
# codes given in Wikipedia's list
L=T['List of Gaelic games clubs in Ireland'];BC=C.defaultdict(list);cur=None
for ln in L.split('\n'):
  m=re.match(r'^===?=?\s*\[*(\w+) GAA',ln)
  if re.match(r'^===[^=]',ln): cur=next((c for c in CT if re.search(r'\b'+c+r'\b',ln)),None)
  if re.match(r'^==[^=]',ln):cur=None
  if ln.lstrip().startswith('*') and cur:
    m=re.search(r'\((H|F|D)\)',ln);k=re.search(r'\[\[([^|\]#]+)',ln);BC[cur].append((strip(re.sub(r'\((H|F|D)\)','',ln)).strip('* '),rd(k[1]) if k else '',m[1] if m else '','defunct' in ln.lower()))
# provincial and All-Ireland club titles
HN=C.defaultdict(list)
for t,s in T.items():
  m=re.match(r'(All-Ireland|Munster|Leinster|Ulster|Connacht) (Senior|Intermediate|Junior) Club (Football|Hurling) Championship$',t)
  if not m:continue
  s=re.sub(r'<ref[^>]*/>|<ref.*?</ref>|<!--.*?-->','',s,flags=re.S)
  for r in rows(s):
    ys=re.findall(r'\b(20\d\d)\b',lk(r));ls=[x for x in (rd(x) for x in re.findall(r'\[\[(?!File|Image)([^\]|#]+)',r)) if x in W]
    if ys and ls and len(ys)<=3: HN[ls[0]].append((m[3].lower(),m[1]=='All-Ireland',m[2],int(ys[0])))
BASE={1:57,1.2:55,1.4:54,1.6:52,1.8:52,2:50,2.3:48,2.6:46,3:44,3.5:42,4:40}
MAN=json.load(open('manual.json'))
def one(g):
  c=g['c'];I=W.get(g['w']) or {};o=dict(c=c,src=[g['src']])
  a=disp(g['n'],c)
  if g['w']:
    t=clean(re.sub(r'\([^)]*\)','',g['w']));o['w']=g['w'];nm=t if not re.search(r'^(CLCG|CPG)|[a-z]{3}ʼ',t) else a
  else:nm=a
  nm=MAN['name'].get(f'{c}:{nm}',nm).replace('ʼ',"'");nm=re.sub(r'\s+',' ',nm).replace(' , ',', ');nm=re.sub(r' - ','-',nm);nm=re.sub(r'\s*/\s*','/',nm);o['n']=nm
  o['aka']=a if sim(key(a),key(nm))<.72 and fold(a).lower()!=fold(nm).lower() else ''
  tb=[r for r in TB[c] if sim(key(r['n']),key(nm))>=.93 or sim(key(r['n']),key(a))>=.93]
  USED.update(id(r) for r in tb)
  bl=[b for b in BC[c] if (g['w'] and b[1]==g['w']) or sim(key(b[0]),key(nm))>=.97 or sim(key(b[0]),key(a))>=.97]
  o['listed']=bool(bl)
  # ground
  pit=[re.sub(r'(\s*GAA)? Grounds?$|\s*\((New|Main|Old)\)$| GAA( Field| Pitch| pitch| stadium)?$','',p,flags=re.I) if re.search(r'^(\w+ ){0,3}GAA',p) and not re.search(r'park|páirc|field$',p,re.I) else p for p in g['p'] if not re.search(r'GAA( Club)?$|Club( Grounds)?$|^(GAA|Pitch|Main|Top|Second|Training|Juvenile|Astro)|Second Pitch|Main Pitch|Defunct|School',p,re.I) and len(p)<48]
  gr=strip(I.get('grounds','')) or '';gr=re.split(r',|;| and |\(|/|&| – ',gr)[0].strip(' .\'"')
  if len(gr)<4 or re.search('http|^GAA|unknown',gr,re.I):gr=''
  o['g']=pit[0] if pit else gr or next((r['gr'] for r in tb if r['gr']),'')
  o['g']=re.sub(r'\s*\((New|Main|Old|Shared|Camogie)\)$','',o['g']);o['g']=re.sub(r'(\s+(GAA|GAC|CLG|Gaa))?\s+(Grounds?|Pitch(es)?|Clubhouse|stadium|Stadium)(, (.*))?$',r'',o['g'],flags=re.I) if not re.search('^Tuam Stadium',o['g']) else o['g']
  o['g']=re.sub(r'\s+(GAA|GAC|Gaa)( Field)?$|^The sportsfield$|^Pitch$|\b(Main|Second|Top)$|( Park) Pitch \w+$',r'\3',o['g']) .strip()
  if re.search(r'^(Harps|Second|Top|Main|Harps Main|GAA|Club|Community)$',o['g']):o['g']=''
  # colours
  txt=strip(I.get('colours',''));tx=words(txt)
  if not tx:
    r=next((r for r in tb if words(r['col'])),None)
    if r:txt=r['col'];tx=words(txt)
  body=near(I.get('body','') or '');p=re.sub(r'[ _]+','_',(I.get('pattern_b','') or '').lower());sh=shape(p) if p else None
  arm=near(I.get('leftarm','') or '');ar2=near(I.get('rightarm','') or '')
  if body and tx and body not in tx and not {body}&{'A','Y','O'} & ({'Y','A','O'} if set(tx)&{'Y','A','O'} else set()) and not (body in 'BNS' and set(tx)&set('BNS')) and not (body in 'GD' and set(tx)&set('GD')) and not(body in 'RM' and set(tx)&set('RM')): body=None;sh=None
  o['col']=bool(tx or body);o['pat']=bool(body or tshape(txt))
  if o['col']:
    A=body or tx[0];ts=tshape(txt)
    fam=lambda x,y:x==y or {x,y}<={'Y','A'} or {x,y}<={'G','D'} or {x,y}<={'B','N'} 
    pc=pword(p) if p and sh else None
    rest=[x for x in tx if not fam(x,A)]
    if body:
      b=pc if pc and pc!=A else None
      if sh in(None,'plain') and arm and arm==ar2 and arm!=A and not fam(arm,A): sh='sleeves';b=arm
      if b is None:b=rest[0] if rest else next((x for x in(near(I.get(q,'') or '') for q in('shorts','socks','leftarm')) if x and x!=A),'W' if A!='W' else 'K')
      if sh is None: sh=ts or 'plain'
    else: b=rest[0] if rest else('W' if A!='W' else 'K');sh=ts or 'plain'
    cc=next((x for x in rest if x!=b),'') if sh in('hoops','thirds') or 'offaly' in p else ''
    sl=arm if arm and arm==ar2 and arm!=A and sh not in('sleeves',) else ''
    so=near(I.get('shorts','') or '') if body else None;sk=near(I.get('socks','') or '') if body else None
    o['kit']=(A,b,sh,so or 'W',sk or A,cc,sl)
  else:
    q=CR[c];o['kit']=(q[4],q[5] if q[5]!=q[4] else 'W','plain','W',q[4],'','')
  # codes and strength
  ev=[(x[0],x[1],x[2],x[3]) for x in E.get(g['w'],[])]+[(r['code'],r['tier'],r['y'],r.get('ev','team')) for r in tb if r['code'] and r['tier']]
  s=I.get('_txt','');i=s.find("'''");lead=s[i:i+1500] if i>=0 else s[-1500:]
  cs=set()
  for e in ev:
    if e[2]>=2000:cs.add(e[0])
  only=re.search(r'sister club|only (hurling|football)|exclusively|hurling[- ]only|football[- ]only|does not (play|field)|no (hurling|football)',lead,re.I)
  if s and not(only and cs):
    if re.search(r'\bhurling\b',lead,re.I) and not re.search(r'\bhurling\b[^.]{0,60}(defunct|folded|ceased)',lead,re.I):cs.add('hurling')
    if re.search(r'football',lead,re.I) and 'ladies' not in lead[:lead.lower().find('football')][-12:].lower():cs.add('football')
  for b in bl:
    if b[2]:cs|={'H':{'hurling'},'F':{'football'},'D':{'hurling','football'}}[b[2]]
  for r in tb:
    if r['cd']:cs|={'h':{'hurling'},'f':{'football'},'d':{'hurling','football'}}.get(r['cd'][0].lower(),set())
  for x in g['codes']:
    cs|={'Hurling':{'hurling'},'Football':{'football'},'Mixed':{'hurling','football'}}.get(x,set())
  if re.search(r'hurling|camogie|\bHC\b',(g['w']or'')+g['n'],re.I) and not cs:cs={'hurling'}
  m=MAN['codes'].get(f'{c}:{nm}')
  if m:cs=set(m)
  o['kc']=bool(cs);cs=cs or({'hurling'} if c=='Kilkenny' else {'football'});o['codes']=sorted(cs)
  o['r']={};o['tier']={}
  for code in cs:
    cr=CR[c][2 if code=='football' else 3] or 45;adj=max(-5,min(3.5,(cr-74)*.18))
    e=[x for x in ev if x[0]==code];rec=[(code,r['tier'],r['y'],r['ev']) for r in tb if r['t']=='grades' and r['code']==code] or [x for x in e if x[2]>=2023] or [x for x in e if x[2]>=2018]
    if rec:
      t=min(x[1] for x in rec);
      if t>=1.6 and any(x[3]=='win' and x[1]==t and x[2]>=2022 for x in rec):b=BASE[t]+2
      else:b=BASE[t]
    elif any(x[2]>=2005 for x in e):t=min(x[1] for x in e if x[2]>=2005);b=BASE[t]-3
    else:t=None;b=45
    yw={x[2] for x in e if x[3]=='win' and x[1]<=1 and x[2]>=2014};yf={x[2] for x in e if x[3]=='final' and x[1]<=1 and x[2]>=2014}-yw
    b+=min(6,sum(.5+.09*(y-2013) for y in yw))+min(2,.4*len(yf))
    h={x for x in HN.get(g['w'],[]) if x[0]==code and x[2]=='Senior' and x[3]>=2014};b+=min(7,sum((2.4 if x[1] else 1.1)*(.5+.05*(x[3]-2014)) for x in h))
    if t is None and not e:adj*=.5
    v=MAN['rate'].get(f'{c}:{nm}:{code}');o['r'][code]=v or int(round(max(38,min(72,b+adj))));o['tier'][code]=t
  return o
OUT=[one(g) for g in G.values()]

# same club twice under different spellings
def nk(o): return o['c'],re.sub(r'[^a-z]','',fold(o['n']).lower())
MRG={('Dublin','stoliverplunketteoghanruadh'):('Dublin','stoliverplunkettseoghanruadh'),('Offaly','strynaghshurling'):('Offaly','strynaghs'),('Galway','fathergriffinseireog'):('Galway','fathergriffins'),('Armagh','clanneireannlurgan'):('Armagh','clanneireann')}
SEP={('Dublin','roundtowers'),('Dublin','stpatricks')};D={};PL={}
for g,o in zip(G.values(),OUT):
  k=nk(o);k=MRG.get(k,k)
  if k in SEP:
    pl={'Round Towers Clondalkin':'Clondalkin','Round Towers Lusk':'Lusk','Palmerstown':'Palmerstown','St Patricks , Donabate':'Donabate','St Patricks , Palmerstown':'Palmerstown'}.get(g['n'],'?');o['n']=o['n']+', '+pl;k=(k[0],k[1]+pl)
  if k in D:
    a=D[k];a,b=(a,o) if (('w' in a),a['col'],a['kc'])>=(('w' in o),o['col'],o['kc']) else (o,a)
    a['g']=a['g'] or b['g'];
    if b['kc'] and b.get('w'): a['codes']=sorted(set(a['codes'])|set(b['codes']));a['r']={**b['r'],**a['r']};a['tier']={**b['tier'],**a['tier']}
    D[k]=a
  else:D[k]=o
OUT=list(D.values())
OUT.sort(key=lambda o:(o['c'],fold(o['n']).lower()))
if __name__=='__main__':
  print('NOTFOUND',[(r['c'],r['n'],r['code'][0]) for L in TB.values() for r in L if r['t']=='grades' and id(r) not in USED])
  json.dump(OUT,open('clubs.json','w'),ensure_ascii=False)
  n=len(OUT);print(n,{k:sum(1 for o in OUT if f(o)) for k,f in dict(col=lambda o:o['col'],pat=lambda o:o['pat'],codes=lambda o:o['kc'],ground=lambda o:o['g'],tier=lambda o:any(o['tier'].values()),both=lambda o:len(o['codes'])==2,aka=lambda o:o['aka']).items()})
  for code in('football','hurling'):
    X=sorted([(o['r'][code],o['n'],o['c']) for o in OUT if code in o['r']],reverse=True);print(code,len(X),X[:28]);print(C.Counter(x[0]//4*4 for x in X))
  d=C.Counter((o['c'],o['n']) for o in OUT);print('DUP',[k for k,v in d.items() if v>1])
