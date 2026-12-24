"""Some takes hold a name twice, or some of the next one. This cuts them at their quietest places and keeps the part that is one clean
name, in ach/ and axh/. Run in the folder the voices are made in, after heard.py."""
import json,glob,os,re,numpy as np,soundfile as sf,torch;os.environ['HF_HUB_DISABLE_XET']='1';torch.set_num_threads(1)
from transformers import Wav2Vec2ForCTC,Wav2Vec2CTCTokenizer
from torchaudio.functional import forced_align,merge_tokens
from scipy.signal import resample_poly
from best import L
M=Wav2Vec2ForCTC.from_pretrained('facebook/wav2vec2-base-960h').eval();T=Wav2Vec2CTCTokenizer.from_pretrained('facebook/wav2vec2-base-960h');V=T.get_vocab()
H=json.load(open('heard.json'));S=json.load(open('say.json'));R={'c':{},'x':{}};n_=0;was=0
for k in 'cx':
    os.makedirs(f'a{k}h',exist_ok=True)
    if os.path.exists(f'a{k}h/r.json'):was=os.path.getmtime(f'a{k}h/r.json');R[k]={n:v for n,v in json.load(open(f'a{k}h/r.json')).items() if v['w']==S.get(n)}  # only the new takes, then
for d in sorted(glob.glob('a[cx]*/')):
    if d[2]=='h':continue
    for n,v in json.load(open(d+'r.json')).items():
        if not isinstance(v,dict) or v['w']!=S.get(n):continue
        f=f'{d}{n}.wav';w=L(v['w'])
        if os.path.getmtime(f)<was:continue
        if len(L(H[f][0]))-len(w)<3:continue
        x,sr=sf.read(f);m=int(.03*sr);e=np.convolve(x*x,np.ones(m)/m,'same');a,b=int(.22*len(x)),int(.8*len(x));n_+=1
        C=[]
        for _ in range(3):
            g=e[a:b].copy()
            for c in C:g[max(0,c-a-int(.08*sr)):max(0,c-a+int(.08*sr))]=9
            C.append(a+int(np.argmin(g)))
        for c in C:
            for z in(x[:c],x[c:]):
                if len(z)<.18*sr:continue
                z=z.copy();ez=np.convolve(z*z,np.ones(m)/m,'same');q=np.where(ez>ez.max()*2e-3)[0];z=z[max(0,q[0]-int(.012*sr)):q[-1]+int(.03*sr)];p,r=int(.006*sr),int(.03*sr);z[:p]*=np.linspace(0,1,p);z[-r:]*=np.linspace(1,0,r)
                y=np.pad(resample_poly(z,16000,sr),1600).astype('float32');y=(y-y.mean())/(y.std()+1e-7)
                with torch.inference_mode():G=M(torch.tensor(y)[None]).logits
                h=T.decode(G[0].argmax(-1));ids=[V[c_] for c_ in re.sub("[^A-Z']",'',v['w'].upper())]
                if G.shape[1]<len(ids)+4:continue
                al,s=forced_align(G.log_softmax(-1),torch.tensor([ids]),blank=0);sc=float(np.mean([t.score for t in merge_tokens(al[0],s[0].exp())]))
                from difflib import SequenceMatcher as Q
                tot=sc+.3*Q(None,L(h),w).ratio()-.1*max(0,len(L(h))-len(w)-2);o=R[d[1]].get(n)
                if o is None or tot>o['tot']:
                    sf.write(f'a{d[1]}h/{n}.wav',z,sr);R[d[1]][n]=dict(w=v['w'],score=round(sc,2),secs=round(len(z)/sr,2),tot=tot);H[f'a{d[1]}h/{n}.wav']=[h,os.path.getmtime(f'a{d[1]}h/{n}.wav')]
for k in 'cx':json.dump(R[k],open(f'a{k}h/r.json','w'),ensure_ascii=False)
json.dump(H,open('heard.json','w'));print(n_,len(R['c']),len(R['x']))
