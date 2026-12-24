import fsspec,pyarrow.parquet as pq,time
fs=fsspec.filesystem('https',client_kwargs={'trust_env':True})
u='https://huggingface.co/datasets/HuggingFaceFW/finewiki/resolve/main/data/enwiki/000_00000.parquet'
t=time.time();f=pq.ParquetFile(fs.open(u,block_size=1<<20));m=f.metadata
print(m.num_rows,m.num_row_groups,m.row_group(0).num_rows,time.time()-t)
for i in range(m.row_group(0).num_columns):
  c=m.row_group(0).column(i);print(c.path_in_schema,c.total_compressed_size,c.statistics and (str(c.statistics.min)[:40],str(c.statistics.max)[:40]))
