"""Cuts each group of names into one file a name, by lining the words up with the sound. cut.py <folder of groups> <kc.json or kx.json> <folder for names>"""
import sys,os,json,re,numpy as np,soundfile as sf,torch
os.environ['HF_HUB_DISABLE_XET']='1';torch.set_num_threads(2)
from transformers import Wav2Vec2ForCTC,Wav2Vec2CTCTokenizer
from torchaudio.functional import forced_align,merge_tokens
from scipy.signal import resample_poly
src,jobs,out=sys.argv[1:4];os.makedirs(out,exist_ok=True)
M=Wav2Vec2ForCTC.from_pretrained('facebook/wav2vec2-base-960h').eval();V=Wav2Vec2CTCTokenizer.from_pretrained('facebook/wav2vec2-base-960h').get_vocab()
G=json.load(open('groups.json'));J={j[0]:j[1] for j in json.load(open(jobs))};R=json.load(open(out+'/r.json')) if os.path.exists(out+'/r.json') else {}
for gi,(gid,txt) in enumerate(J.items()):
    f=f'{src}/{gid}.wav'
    if not os.path.exists(f) or os.path.getmtime(f)<R.get(gid,0):continue
    x,sr=sf.read(f);y=resample_poly(x,16000,sr).astype('float32');y=(y-y.mean())/(y.std()+1e-7)
    W=[w.strip(' .!') for w in re.split(r'\.\.\.',txt)];slugs=G[int(gid[1:4])]
    assert len(W)==len(slugs),(gid,len(W),len(slugs))
    ids=[];own=[]
    for i,w in enumerate(W):
        for c in re.sub(r"[^A-Z']",'',w.upper().replace('É','E').replace('Á','A').replace('Ó','O')):ids.append(V[c]);own.append(i)
        ids.append(V['|']);own.append(-1)
    with torch.inference_mode():L=M(torch.tensor(y)[None]).logits.log_softmax(-1)
    if L.shape[1]<len(ids)+4:print(gid,'SHORT');continue
    a,s=forced_align(L,torch.tensor([ids]),blank=0);T=merge_tokens(a[0],s[0].exp());hop=len(y)/L.shape[1]/16000
    e=np.convolve(x*x,np.ones(int(.02*sr))/int(.02*sr),'same');sp=[];sc=[]
    for i in range(len(W)):
        t=[q for q,o in zip(T,own) if o==i];sp.append([t[0].start*hop,t[-1].end*hop]);sc.append(float(np.mean([q.score for q in t])))
    cuts=[0]
    for i in range(len(W)-1):
        a_,b_=int((sp[i][1]-.02)*sr),int((sp[i+1][0]+.03)*sr)
        if b_-a_<int(.04*sr):b_=a_+int(.04*sr)
        cuts.append(a_+int(np.argmin(e[a_:b_])))
    cuts.append(len(x));floor=np.percentile(e,5)
    for i,s_ in enumerate(slugs):
        z=x[cuts[i]:cuts[i+1]].copy();ez=e[cuts[i]:cuts[i+1]];th=max(ez.max()*2e-4,floor*3);k=np.where(ez>th)[0]
        if len(k)==0:continue
        k=k[(k>int((sp[i][0]-.12)*sr)-cuts[i])&(k<int((sp[i][1]+.2)*sr)-cuts[i])]
        if len(k)==0:continue
        a_=max(0,k[0]-int(.012*sr));b_=min(len(z),k[-1]+int(.03*sr));z=z[a_:b_]
        if len(z)<int(.05*sr):continue  # nothing there: it will be missing, and asked for again
        n=int(.006*sr);m=int(.025*sr);z[:n]*=np.linspace(0,1,n);z[-m:]*=np.linspace(1,0,m)
        edge=float(10*np.log10((e[cuts[i+1]-1 if i==len(slugs)-1 else cuts[i+1]]+1e-12)/ez.max()))
        sf.write(f'{out}/{s_}.wav',z,sr);R[s_]=dict(w=W[i],score=round(sc[i],2),secs=round(len(z)/sr,2),edge=round(edge),say=round(sp[i][1]-sp[i][0],2),g=gid)
    R[gid]=9e12
json.dump(R,open(out+'/r.json','w'),ensure_ascii=False);n=[v for v in R.values() if isinstance(v,dict)];print(len(n),'names; low',[(v['w'],v['score'],v['secs'],v['edge']) for v in n if v['score']<.5 or v['edge']>-18 or not .25<v['secs']<1.4])
