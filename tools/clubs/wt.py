import json,glob,re,os,time,collections as C,fsspec,pyarrow.parquet as pq
from concurrent.futures import ProcessPoolExecutor,as_completed
U='https://huggingface.co/datasets/HuggingFaceFW/finewiki/resolve/main/data/enwiki/000_%05d.parquet'
def job(a):
  n,k,gs=a;p=f'wt/{n}_{k}.json'
  if os.path.exists(p):return
  fs=fsspec.filesystem('https',client_kwargs={'trust_env':True})
  for t in range(8):
    try:f=pq.ParquetFile(fs.open(U%n,block_size=1<<20));break
    except Exception:time.sleep(2+3*t)
  o={}
  for g,I in gs:
    for t in range(8):
      try:x=f.read_row_group(g,columns=['title','wikitext']);break
      except Exception:time.sleep(2+3*t)
    else: raise RuntimeError(f'{n} {g}')
    for i in I:
      r=x.slice(i,1).to_pylist()[0];o[r['title']]=r['wikitext']
  json.dump(o,open(p,'w'),ensure_ascii=False)
if __name__=='__main__':
  os.makedirs('wt',exist_ok=True)
  R=[x for f in glob.glob('parts/*.json') for x in json.load(open(f))]
  cl={x['title'] for x in json.load(open('cl.json'))}
  pat=re.compile(r'^(202[3456] )?[\w ]*(Senior|Intermediate|Junior|Premier|Championship)[\w ]*(Football|Hurling|Championship|League)')
  W=C.defaultdict(lambda:C.defaultdict(list));n=0
  for x in R:
    t=x['title']
    if t in cl or t.startswith('List of Gaelic games clubs') or re.search(r'\bGAA\b',t) or (pat.match(t) and not re.match(r'(18|19|200|201|202[012])',t)): W[x['file']][x['rg']].append(x['i']);n+=1
  jobs=[]
  for f,g in W.items():
    it=sorted(g.items());s=12
    jobs+=[(f,k,it[k:k+s]) for k in range(0,len(it),s)]
  print(n,sum(len(g) for g in W.values()),len(jobs),flush=True)
  with ProcessPoolExecutor(8) as p:
    for q in as_completed([p.submit(job,j) for j in jobs]):
      if q.exception():print(repr(q.exception())[:120],flush=True)
  print('DONE')
