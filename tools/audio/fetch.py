"""Downloads the recordings named in sources.json into $RAW, from the copy of Freesound that LAION published on Hugging Face
(it keeps each recording's own licence).   pip install pyarrow requests;  RAW=raw python3 tools/audio/fetch.py
With --doc it writes the credits table in docs/SOUND.md instead."""
import concurrent.futures as cf, io, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); BASE = 'https://huggingface.co/datasets/benjamin-paine/freesound-laion-640k/resolve/main/data/'
SOURCES = json.load(open(f'{HERE}/sources.json'))


class Remote(io.RawIOBase):
    """A file on the web, read a piece at a time."""
    def __init__(s, u):
        import requests
        s.S = requests.Session(); r = s.S.head(u, allow_redirects=True); r.raise_for_status(); s.u, s.n, s.p = r.url, int(r.headers['content-length']), 0
    def seekable(s): return True
    def readable(s): return True
    def tell(s): return s.p
    def seek(s, o, w=0): s.p = o + (0, s.p, s.n)[w]; return s.p
    def read(s, k=-1):
        k = s.n - s.p if k < 0 else k; b = s.S.get(s.u, headers={'Range': f'bytes={s.p}-{s.p + k - 1}'}).content; s.p += len(b); return b


def one(q, raw):
    import pyarrow.parquet as pq
    if any(f.startswith(f"{q['id']}.") for f in os.listdir(raw)): return
    b = pq.ParquetFile(Remote(BASE + q['file'])).read_row_group(q['group'], columns=['audio']).column(0)[q['row']].as_py()['bytes']
    open(f"{raw}/{q['id']}.{ {b'fLaC': 'flac', b'OggS': 'ogg', b'RIFF': 'wav'}.get(b[:4], 'mp3')}", 'wb').write(b); print(q['id'], q['title'])


def doc():
    p = f'{HERE}/../../docs/SOUND.md'; s = open(p, encoding='utf8').read(); a, z = '<!-- table -->', '<!-- end -->'
    name = lambda q: q['title'].rstrip('.').replace('|', '/')
    rows = '\n'.join(f"| [{name(q)}](https://freesound.org/people/{q['by']}/sounds/{q['id']}/) | {q['by']} | {q['licence']} |" for q in sorted(SOURCES, key=lambda q: (q['licence'], q['by'].lower(), q['id'])))
    open(p, 'w', encoding='utf8').write(s[:s.index(a) + len(a)] + '\n| Recording | By | Licence |\n|---|---|---|\n' + rows + '\n' + s[s.index(z):])


if __name__ == '__main__':
    if '--doc' in sys.argv: doc()
    else:
        raw = os.environ.get('RAW', 'raw'); os.makedirs(raw, exist_ok=True)
        with cf.ThreadPoolExecutor(6) as ex: list(ex.map(lambda q: one(q, raw), SOURCES))
