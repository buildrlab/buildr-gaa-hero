"""How clearly each line is said: lines the words up with the sound (wav2vec2) and scores every letter. check.py <folder>...  Writes qc.json: {file: [score, worst word, that word's score, heard, seconds]}"""
import sys,os,json,re,glob,numpy as np,soundfile as sf
os.environ['HF_HUB_DISABLE_XET']='1'
import torch;torch.set_num_threads(2)
from transformers import Wav2Vec2ForCTC,Wav2Vec2CTCTokenizer
from torchaudio.functional import forced_align,merge_tokens
from scipy.signal import resample_poly
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lines import spoken
M=Wav2Vec2ForCTC.from_pretrained('facebook/wav2vec2-base-960h').eval();V=Wav2Vec2CTCTokenizer.from_pretrained('facebook/wav2vec2-base-960h').get_vocab();I={v:k for k,v in V.items()}
SH=sys.argv[1:]==['sh'];WORDS,OUT=('shp.json','qs.json') if SH else ('piece.json','qc.json')  # the shouts are held to less
P=json.load(open(WORDS));Q=json.load(open(OUT)) if os.path.exists(OUT) else {}
for d in sys.argv[1:]:
    for f in sorted(glob.glob(d+'/*.wav')):
        k=os.path.basename(f)[:-4]
        k=k if SH else k[:10]
        if k not in P or (f in Q and Q[f][5]>=os.path.getmtime(f)):continue
        x,r=sf.read(f);y=resample_poly(x,16000,r).astype('float32');y=(y-y.mean())/(y.std()+1e-7)
        W=re.sub(r"[^A-Z' ]",' ',spoken(P[k]['say']).upper().replace('-',' ').replace('’',"'").replace('40','FORTY')).split();ids=[];own=[]
        for i,w in enumerate(W):
            ids+=[V[c] for c in w]+[V['|']];own+=[i]*len(w)+[-1]
        with torch.inference_mode():L=M(torch.tensor(y)[None]).logits.log_softmax(-1)
        g=L[0].argmax(-1).tolist();h=''.join(I[c] for c,p in zip(g,[None]+g) if c!=p and c!=0).replace('|',' ').strip()
        if L.shape[1]<len(ids)+4:Q[f]=[0,'',0,h,len(x)/r,os.path.getmtime(f)];continue
        a,s=forced_align(L,torch.tensor([ids[:-1]]),blank=0);T=merge_tokens(a[0],s[0].exp());ws=[np.mean([t.score for t,o in zip(T,own) if o==i]) for i in range(len(W))];j=int(np.argmin(ws))
        hop=len(x)/r/L.shape[1];more=max(0,len(h)/len(P[k]['say'])-1.05)*1.5  # said twice, or something after it
        Q[f]=[round(float(np.mean(ws))-more,2),W[j],round(float(ws[j]),2),h,round(len(x)/r,2),os.path.getmtime(f),round(T[0].start*hop,2),round(T[-1].end*hop,2)]
json.dump(Q,open(OUT,'w'),ensure_ascii=False);print(len(Q))
