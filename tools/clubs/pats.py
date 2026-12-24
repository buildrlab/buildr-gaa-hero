import collections as C,re
from build import G,W,strip
for k,g in list(G.items()):
  if g['w'] and g['w'] not in W: print('BAD',k,g['w']);g['w']=''
P=C.Counter();bad=[];nocol=0;n=0
for g in G.values():
  if not g['w']:continue
  I=W[g['w']];n+=1
  P[re.sub(r'[ _]+','_',I.get('pattern_b','').strip().lower())]+=1
  b=I.get('body','').strip().lower().strip('#')
  if not re.fullmatch('[0-9a-f]{6}',b): bad.append((g['n'],b,strip(I.get('colours',''))[:40]))
  if not strip(I.get('colours','')):nocol+=1
print(n,len(P),nocol,len(bad),bad[:30]);print('; '.join(f'{k}:{v}' for k,v in P.most_common(420)))
