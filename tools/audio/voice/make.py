"""Speaks a list of lines with Chatterbox, on an ordinary processor. usage: gen.py <engine> <voice> <jobs.json> <outdir>  jobs: [[id,text,exag,cfg,seed],..]
The words come from the first Chatterbox model (int8, for speed) and the sound from the Turbo one."""
import os;os.environ['HF_HUB_DISABLE_XET']='1'
import time,torch,sys,json,warnings;warnings.filterwarnings('ignore');torch.set_num_threads(int(os.environ.get('T','4')))
import soundfile as sf
e,v,j,o=sys.argv[1:5];os.makedirs(o,exist_ok=True)
if e=='turbo':
    from chatterbox.tts_turbo import ChatterboxTurboTTS as C
    m=C.from_pretrained('cpu');f=m.norm_loudness;m.norm_loudness=lambda *a,**k:f(*a,**k).astype('float32')
else:
    from chatterbox.tts import ChatterboxTTS as C;m=C.from_pretrained('cpu')
if e=='mix':
    import librosa
    from chatterbox.models.s3gen import S3Gen;from safetensors.torch import load_file;from huggingface_hub import hf_hub_download
    g=S3Gen(meanflow=True);g.load_state_dict(load_file(hf_hub_download('ResembleAI/chatterbox-turbo','s3gen_meanflow.safetensors')),strict=True);g.eval();m.s3gen=g;m.DEC_COND_LEN=int(5.2*24000)
    inf=g.inference;g.inference=lambda speech_tokens,ref_dict,**k:inf(speech_tokens=torch.cat([speech_tokens,torch.tensor([4299]*3)]),ref_dict=ref_dict,n_cfm_timesteps=2)

Q=os.environ.get('BF')
if Q:
    t=m.t3.tfmr
    if Q=='bf':t.to(torch.bfloat16)
    else:t=m.t3.tfmr=torch.ao.quantization.quantize_dynamic(t,{torch.nn.Linear},dtype=torch.qint8)
    f=t.forward
    def fw(*a,**k):
        if Q=='bf' and k.get('inputs_embeds') is not None:k['inputs_embeds']=k['inputs_embeds'].to(torch.bfloat16)
        r=f(*a,**k)
        if Q=='bf':
            r.last_hidden_state=r.last_hidden_state.float()
            if r.hidden_states is not None:r.hidden_states=tuple(h.float() for h in r.hidden_states)
        return r
    t.forward=fw
m.prepare_conditionals(f'ref_{v}.wav');T=time.time();A=0
for id,text,ex,cfg,seed in json.load(open(j)):
    p=f'{o}/{id}.wav'
    if os.path.exists(p):continue
    torch.manual_seed(seed);kw={} if e=='turbo' else dict(exaggeration=ex,cfg_weight=cfg)
    try:w=m.generate(text,**kw)
    except Exception as x:print('FAIL',id,x,flush=True);continue
    sf.write(p,w[0].numpy(),m.sr);A+=w.shape[-1]/m.sr;print(id,f'{w.shape[-1]/m.sr:.1f}s tot {time.time()-T:.0f}s total rtf {(time.time()-T)/A:.1f}',flush=True)
