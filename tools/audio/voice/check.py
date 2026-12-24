"""Writes down what a listener would hear in each line, to find the ones to record again."""
import sys,os,glob,json,re;os.environ['HF_HUB_DISABLE_XET']='1'
from faster_whisper import WhisperModel;import soundfile as sf,numpy as np;from scipy.signal import resample_poly;from difflib import SequenceMatcher as D
P=json.load(open('piece.json'));Q=json.load(open('qa.json')) if os.path.exists('qa.json') else {}
w=WhisperModel('small.en',device='cpu',compute_type='int8',cpu_threads=2)
N={'45':'forty five','65':'sixty five','40':'forty','35':'thirty five','35 minutes':'thirty five minutes','50':'fifty'}
norm=lambda s:re.sub(r'\s+',' ',re.sub(r"[^a-z0-9' ]",' ',re.sub(r'\b\d+\b',lambda m:N.get(m[0],m[0]),s.lower().replace('-',' ').replace('’',"'")))).strip()
for d in sys.argv[1:]:
    for f in sorted(glob.glob(d+'/*.wav')):
        k=os.path.basename(f)[:-4];m=os.path.getmtime(f)
        if k not in P or (k in Q and Q[k][3]>=m):continue
        x,r=sf.read(f);y=resample_poly(x,16000,r).astype('float32')
        t=' '.join(s.text.strip() for s in w.transcribe(y,beam_size=2,condition_on_previous_text=False)[0]);a,b=norm(P[k]['say']),norm(t);Q[k]=[round(D(None,a.replace(' ',''),b.replace(' ','')).ratio(),2),t,round(len(x)/r,2),m]
        if Q[k][0]<.9:print(k,Q[k][0],Q[k][2],'|',P[k]['say'],'|',t,flush=True)
json.dump(Q,open('qa.json','w'),ensure_ascii=False);print(len(Q))
