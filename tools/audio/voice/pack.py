"""Finishes the recorded speech and packs it for the game: public/audio/say.bin (every line), who/<name>.bin (a surname or county, calm
then excited), shout.bin (voices from the stand and the field) and voice.json, which says where everything is.
  LAB=<folder the voices were made in> python3 tools/audio/voice/pack.py"""
import concurrent.futures as cf, glob, hashlib, json, os, re, shutil, subprocess, sys
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from scipy.signal import butter, sosfiltfilt, resample_poly
LAB = os.environ.get('LAB', 'lab'); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../public/audio'); SR = 24000
key = lambda k: hashlib.md5(k.encode()).hexdigest()[:10]
J = lambda f: json.load(open(f'{LAB}/{f}'))


def read(f):
    x, r = sf.read(f); x = x if x.ndim == 1 else x.mean(1); return resample_poly(x, SR, r) if r != SR else x


def rms(x, w=.03):
    n = int(w * SR); e = np.sqrt(np.convolve(x * x, np.ones(n) / n, 'same') + 1e-12); return e


def finish(x, to, hall=0):
    """A lip mic in a gantry: rumble out, a little presence, evened out the way a desk compressor does, then set to a level."""
    x = sosfiltfilt(butter(2, 95, 'high', fs=SR, output='sos'), x); pres = sosfiltfilt(butter(1, [2200, 5200], 'band', fs=SR, output='sos'), x); x = x + .28 * pres
    e = rms(x); k = np.where(e > e.max() * .02)[0]; x = x[max(0, k[0] - int(.015 * SR)):k[-1] + int(.05 * SR)]; e = rms(x)
    ref = np.sqrt(np.mean(e[e > e.max() * .15] ** 2)); g = np.where(e > ref, (ref / e) ** .45, 1.) ; g = np.where(e < ref * .5, np.minimum((ref * .5 / np.maximum(e, ref * .05)) ** .25, 1.6), g); n = int(.02 * SR); g = np.convolve(np.pad(g, n, 'edge'), np.ones(2 * n + 1) / (2 * n + 1), 'valid'); x = x * g
    e = rms(x); ref = np.sqrt(np.mean(e[e > e.max() * .15] ** 2)); x = x / ref * 10 ** (to / 20); x = np.where(abs(x) > .7, np.sign(x) * (.7 + .28 * np.tanh((abs(x) - .7) / .28)), x)
    a, b = int(.004 * SR), int(.03 * SR); x[:a] *= np.linspace(0, 1, a); x[-b:] *= np.linspace(1, 0, b); return x


def span(x, q):
    """Only the words, without a stray breath or syllable after them."""
    return x[max(0, int((q[6] - .15) * SR)):int((q[7] + .28) * SR)] if len(q) > 7 else x


def mp3(x, kbps=40):
    raw = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', f'{kbps}k', '-codec:a', 'libmp3lame', '-map_metadata', '-1', '-id3v2_version', '0', '-f', 'mp3', '-'], input=raw, stdout=subprocess.PIPE, check=True).stdout


def bank(items, kbps):
    """[(name, sound)] to one blob and its index."""
    with cf.ThreadPoolExecutor(4) as ex: E = list(ex.map(lambda q: mp3(q[1], kbps), items))
    blob, idx = b'', {}
    for (n, x), d in zip(items, E): idx[n] = [len(blob), len(d), round(len(x) / SR, 2)]; blob += d
    return blob, idx


if __name__ == '__main__':
    jobs = J('jobs.json'); alias = J('alias.json'); qc = J('qc.json'); say = []; miss = []; poor = []
    for k, p in jobs['pieces'].items():
        d = f"l{p['v']}"; T = sorted(((qc[f][0], f) for f in qc if f.startswith(d) and os.path.basename(f)[:10] == key(k) and os.path.exists(f'{LAB}/{f}')), reverse=True)  # the clearest take
        if not T: miss.append(k); continue
        if T[0][0] < .5: poor.append((T[0][0], p['say']))
        say.append((k, finish(span(read(f'{LAB}/{T[0][1]}'), qc[T[0][1]]), -19 + 3.5 * max(0, p['x'] - .3))))
    print('least clear:', sorted(poor))
    blob, idx = bank(say, 32); open(f'{OUT}/say.bin', 'wb').write(blob); print('lines', len(say), 'missing', len(miss), len(blob) // 1000, 'kB'); print(miss[:40])
    D = f'{OUT}/who'; shutil.rmtree(D, ignore_errors=True); os.makedirs(D); best = {}
    for kind in 'cx':  # calm and excited: the take that lined up best, and is no longer than the name should be
        for d in sorted(glob.glob(f'{LAB}/a{kind}*/')):
            for n, v in json.load(open(d + 'r.json')).items():
                if isinstance(v, dict) and os.path.exists(f'{d}{n}.wav'): q = v['score'] - 1.5 * max(0, v['secs'] - .3 - .08 * len(v['w'])) - (.5 if v['secs'] < .1 + .03 * len(v['w']) else 0); best[kind, n] = max(best.get((kind, n), (-9, '')), (q, f'{d}{n}.wav'))
    names = sorted({n for _, n in best}); weak = [n for n in names if max(best.get(('c', n), (-9,))[0], best.get(('x', n), (-9,))[0]) < .2]; print('weak names, left out:', weak)

    def one(n):
        c, l = best.get(('c', n), (-9, '')), best.get(('x', n), (-9, ''))
        if n in weak: return None
        c, l = (c if c[0] > .2 else l)[1], (l if l[0] > .2 else c)[1]
        A, B = mp3(finish(read(c), -18.5), 32), mp3(finish(read(l), -16.5), 32); open(f'{D}/{n}.bin', 'wb').write(A + B); return n, [len(A), len(B)]
    with cf.ThreadPoolExecutor(4) as ex: who = dict(filter(None, ex.map(one, names)))
    sys.path.insert(0, LAB); import unicodedata
    slug = lambda s: re.sub(r'^-|-$', '', re.sub(r'[^a-z]+', '-', re.sub(r"['’]", '', ''.join(c for c in unicodedata.normalize('NFD', s) if not unicodedata.combining(c)).lower())))
    same = {a: b for a, b in alias.items() if a not in who and b in who}; lost = [n for n in jobs['names'] if slug(n) not in who and slug(n) not in same]
    print('names', len(who), 'files', sum(sum(v) for v in who.values()) // 1000, 'kB; without one:', len(lost), lost[:30])
    json.dump({'v': hashlib.md5(open(f'{OUT}/say.bin', 'rb').read()).hexdigest()[:6] + str(len(who)), 'say': idx, 'who': who, 'same': same}, open(f'{OUT}/voice.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); print('voice.json', os.path.getsize(f'{OUT}/voice.json') // 1000, 'kB')
    qs = J('qs.json'); sh = [(os.path.basename(f)[:-4], finish(span(read(f'{LAB}/{f}'), qs[f]), -18)) for f in sorted(qs) if qs[f][0] >= .25]
    if sh: blob, idx = bank(sh, 32); open(f'{OUT}/shout.bin', 'wb').write(blob); p = f'{OUT}/index.json'; I = json.load(open(p)); I['shout'] = idx; json.dump(I, open(p, 'w'), separators=(',', ':')); print('shouts', len(sh), len(blob) // 1000, 'kB')
