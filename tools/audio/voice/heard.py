"""Writes down what a speech recogniser hears in each name that cut.py cut out: heard.json {file: [text, when]}. Run it in the folder the
voices are made in."""
import json,glob,os,soundfile as sf,torch,numpy as np;os.environ['HF_HUB_DISABLE_XET']='1';torch.set_num_threads(1)
from transformers import Wav2Vec2ForCTC,Wav2Vec2CTCTokenizer
from scipy.signal import resample_poly
M=Wav2Vec2ForCTC.from_pretrained('facebook/wav2vec2-base-960h').eval();T=Wav2Vec2CTCTokenizer.from_pretrained('facebook/wav2vec2-base-960h')
H=json.load(open('heard.json')) if os.path.exists('heard.json') else {}
S=json.load(open('say.json'));F=[f for f in sorted(glob.glob('a[cx]*/*.wav')) if os.path.basename(f)[:-4] in S and (f not in H or H[f][1]<os.path.getmtime(f))];print(len(F))
for i,f in enumerate(F):
    x,r=sf.read(f);y=np.pad(resample_poly(x,16000,r),1600).astype('float32')
    y=(y-y.mean())/(y.std()+1e-7)
    with torch.inference_mode():H[f]=[T.decode(M(torch.tensor(y)[None]).logits[0].argmax(-1)),os.path.getmtime(f)]
    if i%300==0:json.dump(H,open('heard.json','w'))
json.dump(H,open('heard.json','w'));print('done',len(H))
