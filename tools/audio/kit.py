"""Small helpers for cutting recordings: load, trim, fade, filter, level, and widen a mono recording to stereo."""
import glob, os
import numpy as np, soundfile as sf
from scipy.ndimage import uniform_filter1d
from scipy.signal import butter, fftconvolve, resample_poly, sosfiltfilt

SR = 32000
RAW = os.environ.get('RAW', 'raw')
db = lambda x: 10 ** (x / 20)


def load(i, a=0, b=None):
    f = glob.glob(f'{RAW}/{i}.*')[0]
    x, r = sf.read(f, always_2d=True)
    x = x.mean(1)
    x = x[int(a * r):None if b is None else int(b * r)]
    g = np.gcd(SR, r)
    return resample_poly(x, SR // g, r // g)


def fade(x, i=.004, o=.05):
    x = x.copy(); n, m = int(i * SR), int(o * SR)
    if n: x[:n] *= np.sin(np.linspace(0, np.pi / 2, n)) ** 2 if x.ndim == 1 else (np.sin(np.linspace(0, np.pi / 2, n)) ** 2)[:, None]
    if m: e = np.cos(np.linspace(0, np.pi / 2, m)) ** 2; x[-m:] *= e if x.ndim == 1 else e[:, None]
    return x


def filt(x, lo=None, hi=None, order=2):
    if lo: x = sosfiltfilt(butter(order, lo, 'high', fs=SR, output='sos'), x, axis=0)
    if hi: x = sosfiltfilt(butter(order, hi, 'low', fs=SR, output='sos'), x, axis=0)
    return x


def shelf(x, f, gain):
    """Lift or lower everything below f (gain in dB)."""
    low = sosfiltfilt(butter(1, f, 'low', fs=SR, output='sos'), x, axis=0)
    return x + low * (db(gain) - 1)


def rms(x): return float(np.sqrt(np.mean(np.square(x))) + 1e-9)
def loud(x, to=-20): return x * db(to) / rms(x)
def peak(x, to=-3): return x * db(to) / (np.abs(x).max() + 1e-9)
def soft(x, top=.89): return np.where(np.abs(x) < top * .7, x, np.sign(x) * (top * .7 + top * .3 * np.tanh((np.abs(x) - top * .7) / (top * .3))))


def hits(x, thr=-26, gap=.12, pre=.004, least=.02):
    """Where the separate knocks in a recording start and stop, loudest measured against the loudest."""
    h = SR // 200; e = np.sqrt(uniform_filter1d(x ** 2, h))[::h]; q = e > e.max() * db(thr); out = []; s = None
    for i, b in enumerate(list(q) + [False]):
        if b and s is None: s = i
        if not b and s is not None:
            if out and (s - out[-1][1]) * h / SR < gap: out[-1][1] = i
            else: out.append([s, i])
            s = None
    return [(max(0, a * h / SR - pre), b * h / SR, 20 * np.log10(e[a:b].max() + 1e-9)) for a, b in out if (b - a) * h / SR >= least]


def wide(x, amount=.55, ms=28, seed=1):
    """A mono recording spread across two ears, without changing how it sounds in one."""
    r = np.random.default_rng(seed); n = int(ms / 1000 * SR); side = r.standard_normal(n) * np.exp(-np.arange(n) / (n / 4)); side[:SR // 700] = 0; side /= np.sqrt((side ** 2).sum())
    s = fftconvolve(x, side)[:len(x)] * amount
    return np.stack([x + s, x - s], 1) / np.sqrt(1 + amount ** 2)


def loop(x, secs, cross=2.):
    """Cut to a loop: the tail is blended under the start, so the end runs into the beginning."""
    n, c = int(secs * SR), int(cross * SR); y = x[:n].copy(); t = np.linspace(0, np.pi / 2, c); up, dn = np.sin(t), np.cos(t)
    if x.ndim == 2: up, dn = up[:, None], dn[:, None]
    y[:c] = y[:c] * up + x[n:n + c] * dn
    return y


def level(x, secs=1.5, depth=.6):
    """Even out slow swells, so a loop does not breathe."""
    m = x if x.ndim == 1 else x.mean(1); n = int(secs * SR); e = np.sqrt(uniform_filter1d(m ** 2, n) + 1e-12); g = (rms(m) / e) ** depth
    return x * (g if x.ndim == 1 else g[:, None])
