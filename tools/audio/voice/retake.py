"""Lists the lines worth recording again: retake.py <folder> <out.json> <below> <seed>..."""
import json,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lines import key,spoken
d,o,lim,*S=sys.argv[1:];J=json.load(open('jobs.json'))['pieces'];Q=json.load(open('qc.json'));out=[]
for k,p in J.items():
    if p['v']!=int(d[1]):continue
    i=key(k);b=max([q[0] for f,q in Q.items() if os.path.basename(f)[:10]==i and f.startswith(d)] or [0])
    if b<float(lim):
        for s in S:out.append([f'{i}_{s}',spoken(p['say']),round(min(.95,.4+.55*p['x']),2),round(.5-.1*p['x'],2),int(s)])
json.dump(out,open(o,'w'),ensure_ascii=False);print(len(out))
