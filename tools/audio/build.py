"""Cuts the free recordings into the two packs the game loads: public/audio/fx.bin (the ball, the bodies, the whistle, horns and drums)
and public/audio/crowd.bin (the supporters). What each one is, who made it and its licence: docs/SOUND.md.
  RAW=<folder of downloads> python3 tools/audio/build.py     (fetch.py fills the folder)"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
import kit as K
from kit import SR, load, fade, filt, shelf, loud, peak, soft, wide, loop, level

OUT = os.path.join(os.path.dirname(__file__), '../../public/audio')


def cut(i, a, b, lo=None, hi=None, o=.05, to=-3, i_=.002, low=0):
    x = filt(load(i, a, b), lo, hi)
    if low: x = shelf(x, 220, low)
    return peak(fade(x, i_, min(o, len(x) / SR * .7)), to)


def mix(*parts):
    """Layers: (sound, gain in dB, seconds in)."""
    n = max(len(x) + int(at * SR) for x, _, at in parts); y = np.zeros(n)
    for x, g, at in parts: s = int(at * SR); y[s:s + len(x)] += x * K.db(g)
    return y


def rate(x, r):
    """Played faster or slower, as a tape is."""
    n = int(len(x) / r); return np.interp(np.arange(n) * r, np.arange(len(x)), x)


def fx():
    B = {}; n = lambda k, L: B.update({f'{k}{j}': x for j, x in enumerate(L)})
    thump = [cut(37156, .12, .42, 45, 7000, .15), cut(37157, .34, .62, 45, 7000, .15), cut(433722, .37, .62, 45, 7000, .12), cut(166110, 2.23, 2.45, 60, 7000, .12), cut(190793, 2.44, 2.8, 50, 7000, .2), cut(37154, .13, .4, 45, 6000, .16)]
    slap = cut(420171, 9.43, 9.6, 180, 9000, .08)
    n('kick', [peak(mix((x, 0, 0), (rate(slap, r), -11, .001)), -2) for x, r in zip(thump, (1.2, 1.1, 1.3, 1.15, 1.25, 1.2))])
    n('tap', [cut(428260, 11.84, 12.0, 70, 5000, .08, -8), cut(418552, .83, 1.0, 90, 5000, .1, -8), cut(261267, .0, .3, 80, 5000, .12, -8)])
    n('bounce', [cut(37154, .13, .36, 50, 2600, .14, -5), peak(rate(cut(37154, .13, .36, 50, 2200, .14), .88), -5), cut(521825, 3.65, 3.85, 60, 1500, .12, -5)])
    n('slap', [cut(420171, 9.43, 9.62, 90, 9000, .1, -5), cut(420171, 12.82, 13.0, 90, 9000, .1, -5), cut(420171, 11.39, 11.56, 90, 9000, .1, -5), cut(420171, 6.23, 6.4, 90, 9000, .1, -5)])
    n('catch', [cut(420165, 2.55, 2.75, 90, 8000, .1, -4), cut(420165, 7.9, 8.1, 90, 8000, .1, -4), cut(420165, 13.59, 13.8, 90, 8000, .1, -4), cut(266594, .16, .36, 110, 8000, .1, -4)])
    bat = [(162883, 0, .5), (162867, 0, .5), (162886, 0, .5), (162871, 0, .6), (162868, .05, .6), (162884, 0, .5), (162885, 0, .5)]
    n('hurl', [cut(i, a, b, 150, 12000, .2, -2) for i, a, b in bat])
    n('clash', [cut(547414, .13, .4, 200, 11000, .15, -4), peak(mix((cut(547414, .13, .4, 200, 11000, .15), 0, 0), (rate(cut(328323, 5.21, 5.35, 250, 11000, .08), 1.1), -5, .03)), -4), peak(mix((rate(cut(547414, .13, .4, 200, 11000, .15), .86), 0, 0), (cut(328323, 11.33, 11.46, 250, 11000, .08), -4, .02)), -4)])
    n('ash', [cut(628352, 1.47, 1.62, 250, 11000, .1, -8), cut(154778, 2.07, 2.2, 250, 11000, .08, -8), cut(154778, 7.06, 7.2, 250, 11000, .08, -8)])
    n('body', [cut(346692, .47, .85, 50, 3500, .2, -3), cut(266346, .37, .7, 60, 3500, .2, -3), cut(266346, 27.74, 28.05, 60, 3500, .2, -3), cut(187136, .36, .62, 60, 4500, .15, -3)])
    n('fall', [peak(mix((cut(529551, a, b, 90, 9000, .15), -5, .02), (cut(346692, .47, .8, 45, 2500, .2), 0, 0)), -4) for a, b in ((.0, .4), (2.08, 2.5), (4.01, 4.4))])
    n('grunt', [cut(442716, .1, .72, 100, 7000, .1, -5), cut(442716, 1.25, 1.86, 100, 7000, .1, -5), cut(442716, 4.21, 4.88, 100, 7000, .1, -5), cut(442716, 5.02, 5.36, 100, 7000, .1, -5), cut(218894, 2.34, 2.56, 100, 7000, .05, -5), cut(218894, 4.06, 4.45, 100, 7000, .06, -5), cut(397276, 0, .3, 100, 7000, .06, -5)])
    n('net', [cut(518048, 5.03, 5.6, 250, 10000, .3, -5), peak(mix((cut(518048, 3.56, 4.0, 250, 10000, .2), 0, 0), (cut(386794, .9, 1.8, 300, 9000, .4), -9, .08)), -5)])
    pole = cut(57918, 0, 1.1, 120, 9000, .6)
    n('post', [peak(mix((rate(pole, .7), 0, 0), (cut(369110, 0, .7, 60, 2500, .4), -9, 0)), -3), peak(mix((rate(pole, .82), 0, 0), (rate(cut(25739, .16, 1.2, 200, 7000, .8), .6), -16, 0)), -3)])
    w = cut(90743, .06, 2.04, 900, None, .04)
    n('whistle', [cut(538422, .02, .36, 900, None, .03, -4), cut(78508, .01, .95, 900, None, .04, -4), peak(fade(w[:int(.5 * SR)], .004, .03), -4), peak(w, -4)])
    n('horn', [cut(67202, .62, 1.5, 200, 9000, .06, -4), peak(rate(cut(67202, 2, 3.1, 200, 9000, .05, i_=.01), .84), -4), cut(414208, 0, 1.5, 200, 9000, .06, -4), cut(121896, 3.5, 4.05, 300, 10000, .05, -4), peak(rate(cut(121896, 5.77, 6.3, 300, 10000, .05), .8), -4), cut(385921, .2, 3.4, 200, 9000, .5, -4)])
    h = filt(load(67202, 1.0, 3.4), 90, 6000); B['hooter0'] = peak(fade(mix((rate(h, .5), 0, 0), (rate(h, .63), -4, 0))[:int(2.6 * SR)], .02, .12), -3)
    q = cut(385921, .9, 2.7, 90, 8000, .02); B['siren0'] = peak(fade(mix((rate(h, .72)[:int(3.1 * SR)], 0, 0), (rate(h, .9)[:int(2.6 * SR)], -5, .01), (rate(q, .58)[:int(3.1 * SR)], -4, 0)), .03, .35), -3)  # an oval's siren: one long blast on several notes
    n('drum', [cut(349016, .03, .7, 40, 4000, .4, -2), cut(349023, 0, .45, 40, 4000, .2, -2), cut(364685, 2.67, 3.3, 45, 4500, .3, -2)])
    n('bodhran', [cut(521586, 14.31, 14.7, 60, 7000, .2, -4), cut(521586, 11.74, 12.1, 60, 7000, .2, -4)])
    n('swing', [cut(422509, 0, .4, 80, 9000, .1, -6), cut(422504, 0, .3, 80, 9000, .1, -6)])
    return B


def crowd():
    B = {}; W = lambda x, s=1, a=.55: wide(x, a, seed=s); n = lambda k, L: B.update({f'{k}{j}': x for j, x in enumerate(L)})
    ev = lambda i, a, b, to=-16, o=1.5, i_=.05, s=1, lo=110, hi=9000: soft(loud(fade(W(filt(load(i, a, b), lo, hi), s), i_, o), to))
    two = lambda i, a, b, c, d: np.stack([load(i, a, b), load(i, c, d)], 1)  # each ear hears its own stretch of the same day
    q = level(filt(two(316718, 34, 60.5, 62, 88.5), 90, 9000), 2, .5); town = np.stack([level(load(340930, 0, 21), 1.2, .7), level(np.roll(load(340930, 0, 21), 9 * SR), 1.2, .7)], 1); m = min(len(q), 24 * SR + 2 * SR)
    chat = np.concatenate([town, town])[:m]; B['bed0'] = loud(loop(loud(q[:m], -20) + loud(filt(chat, 160, 7000), -29), 24), -21)
    big = level(filt(two(316717, 24, 60, 62, 98), 110, 9000), 1.2, .8); sea = level(filt(two(612076, 17, 53, 20, 56), 110, 9000), 1.2, .7); m = min(len(big), len(sea)); B['bed1'] = loud(loop(loud(big[:m], -20) + loud(sea[:m], -24), 32), -18)
    n('goal', [ev(196461, 4.0, 17, -13, 4, .03), ev(237678, 2.6, 16, -13, 4, .05, 2), ev(494352, 5.35, 12.2, -13, 2.5, .03, 3)])
    n('cheer', [ev(237679, .75, 8, -15, 3, .03, 4), ev(196463, 1.6, 7.6, -15, 2.5, .15, 5), ev(494356, .2, 5.0, -15, 2, .1, 6), ev(494355, 31.6, 37, -15, 2.4, .1, 7)])
    n('ooh', [ev(237682, 5.2, 9.2, -15, 1.8, .4, 8), ev(196464, 4.8, 8.6, -15, 1.6, .4, 9), ev(237683, 3.7, 7.6, -15, 1.7, .3, 10), ev(494361, .3, 2.7, -15, .9, .15, 11), ev(577098, 11.1, 14.6, -15, 1.6, .05, 12)])
    n('boo', [ev(577098, 17.4, 23.2, -16, 1.8, .6, 13), ev(494359, 5, 11, -16, 1.8, .2, 14)])
    n('whistles', [ev(316716, 1, 9.5, -17, 2, .7, 15, 250)])
    n('clap', [ev(463915, 4.4, 12.8, -17, 3, .5, 16), ev(612131, 46.0, 49.6, -17, 1.4, .1, 17), ev(263678, 5, 11.4, -17, 2, .5, 18)])
    a = filt(load(415523, 60.5, 84.0), 90, 9000); B['anthem0'] = soft(loud(fade(W(a, 19, .7), 1.6, 3), -17))
    B['horns0'] = ev(200809, 9.0, 13.2, -18, .8, .1, 20, 200)
    return B


PAD = .25
def pack(name, B, kbps):
    """One file with every sound encoded by itself, one after another, and a list of where each starts, its size in bytes and its length in seconds.
    So the game fetches one file, but decodes only what it needs. A bed that loops has its own end before it and its own start after it."""
    idx = {}; blob = b''; top = 0; secs = 0
    for k, x in B.items():
        if k.startswith('bed'): n = int(PAD * SR); x = np.concatenate([x[-n:], x, x[:n]])
        w = f'/tmp/{name}.wav'; sf.write(w, x, SR); top = max(top, float(np.abs(x).max())); secs += len(x) / SR
        d = subprocess.run(['ffmpeg', '-v', 'error', '-i', w, '-b:a', f'{kbps}k', '-codec:a', 'libmp3lame', '-map_metadata', '-1', '-id3v2_version', '0', '-f', 'mp3', '-'], check=True, stdout=subprocess.PIPE).stdout
        idx[k] = [len(blob), len(d), round(len(x) / SR, 3)]; blob += d
    os.makedirs(OUT, exist_ok=True); open(f'{OUT}/{name}.bin', 'wb').write(blob); print(name, f'{secs:.0f}s', 'peak', round(top, 2), len(blob) // 1000, 'kB'); return idx


if __name__ == '__main__':
    idx = {'fx': pack('fx', fx(), 80), 'crowd': pack('crowd', crowd(), 96)}
    p = f'{OUT}/index.json'; old = json.load(open(p)) if os.path.exists(p) else {}
    json.dump({**old, **idx}, open(p, 'w'), separators=(',', ':'))
