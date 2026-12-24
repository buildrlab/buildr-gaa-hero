import fsspec,pyarrow.parquet as pq,json,re,sys,time
from concurrent.futures import ProcessPoolExecutor
U='https://huggingface.co/datasets/HuggingFaceFW/finewiki/resolve/main/data/enwiki/000_%05d.parquet'
K=re.compile(r'GAA|Gaelic|Hurl|hurl|Camogie|Inter-county')
def job(a):
  n,lo,hi=a
  import os
  if os.path.exists(f'parts/{n}_{lo}.json'): return n
  fs=fsspec.filesystem('https',client_kwargs={'trust_env':True});out=[]
  for tr in range(8):
    try:
      f=pq.ParquetFile(fs.open(U%n,block_size=1<<20),pre_buffer=True);break
    except Exception as e: err=e;time.sleep(2+3*tr)
  for g in range(lo,min(hi,f.metadata.num_row_groups)):
    for tr in range(5):
      try: t=f.read_row_group(g,columns=['title','url','wikidata_id','date_modified','infoboxes']);break
      except Exception as e:
        time.sleep(2+3*tr)
    else: print('FAIL',n,g,flush=True);continue
    for i,r in enumerate(t.to_pylist()):
      if K.search(r['infoboxes'] or '') or K.search(r['title']): out.append(dict(r,file=n,rg=g,i=i))
  json.dump(out,open(f'parts/{n}_{lo}.json','w'),ensure_ascii=False)
  return n
if __name__=='__main__':
  jobs=[(n,l,l+53) for n in range(15) for l in range(0,430,53)]
  from concurrent.futures import as_completed
  with ProcessPoolExecutor(6) as p:
    for q in as_completed([p.submit(job,j) for j in jobs]):
      try:q.result()
      except Exception as e:print(repr(e)[:150])
