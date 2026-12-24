import sys,re,os,time,json,fsspec,pyarrow.parquet as pq
from concurrent.futures import ProcessPoolExecutor
U='https://huggingface.co/datasets/HuggingFaceFW/finewiki/resolve/main/data/enwiki/000_%05d.parquet'
def job(a):
  n,lo=a;p=f'tt/{n}_{lo}.json'
  if os.path.exists(p):return
  fs=fsspec.filesystem('https',client_kwargs={'trust_env':True});o=[]
  for t in range(8):
    try:f=pq.ParquetFile(fs.open(U%n,block_size=1<<16));break
    except Exception:time.sleep(2+3*t)
  for g in range(lo,min(lo+53,f.metadata.num_row_groups)):
    for t in range(8):
      try:x=f.read_row_group(g,columns=['title']);break
      except Exception:time.sleep(1+2*t)
    else: raise RuntimeError
    o.append((g,x['title'].to_pylist()))
  json.dump(o,open(p,'w'))
if __name__=='__main__':
  with ProcessPoolExecutor(8) as p:list(p.map(job,[(n,l) for n in range(15) for l in range(0,430,53)]))
