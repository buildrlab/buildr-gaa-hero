"""Turns motion capture into the game's clips.

Input: JSON dumps of the 100STYLE (CC BY 4.0, Ian Mason) and CMU motion capture clips on a shared 24 joint rig.
Output: motion.bin/.json, local joint rotations for the game's rig at 30 fps, 16 bit.
usage: python3 build_motion.py <clips dir> <people.json> <out dir> [segments.json]
"""
import json, sys, os
import numpy as np
from scipy.spatial.transform import Rotation as Rot, Slerp

CL, PEOPLE, OUT = sys.argv[1:4]
seg = json.load(open(sys.argv[4])) if len(sys.argv) > 4 else None
pp = json.load(open(PEOPLE)); BONES = pp['bones']; PAR = pp['parent']; J0 = np.array(pp['joints'])
SRC = {'pelvis': 'pelvis', 'spine1': 'spine_01', 'spine2': 'spine_02', 'spine3': 'spine_03', 'neck': 'neck_01', 'head': 'Head'}
for s, t in (('L', 'l'), ('R', 'r')):
    SRC.update({'clav' + s: 'clavicle_' + t, 'uarm' + s: 'upperarm_' + t, 'larm' + s: 'lowerarm_' + t, 'hand' + s: 'hand_' + t,
                'thigh' + s: 'thigh_' + t, 'calf' + s: 'calf_' + t, 'foot' + s: 'foot_' + t, 'toe' + s: 'ball_' + t})
B = {n: i for i, n in enumerate(BONES)}


def arc(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); c = np.cross(a, b); d = a @ b
    n = np.linalg.norm(c)
    return Rot.identity() if n < 1e-8 else Rot.from_rotvec(c / n * np.arctan2(n, d))


def fk(rest, get, n):
    """world rotation and position of every source node for n frames"""
    R, P = {}, {}
    def go(k):
        if k in R: return
        e = rest[k]; p = e['p']
        q = get(k, 'rotation'); t = get(k, 'translation')
        if q is None: q = np.tile(e['r'], (n, 1))
        if t is None: t = np.tile(e['t'], (n, 1))
        if p is None: R[k] = Rot.from_quat(q); P[k] = np.array(t, float); return
        go(p); R[k] = R[p] * Rot.from_quat(q); P[k] = P[p] + R[p].apply(t)
    for k in rest: go(k)
    return R, P


_first = json.load(open(f'{CL}/10_01.json'))['rest']
Rr, Pr = fk(_first, lambda k, p: None, 1)
LEG_S = Pr['pelvis'][0][1]; LEG_T = J0[0][1]
ALIGN = {}
for n in BONES:
    if n not in SRC: continue
    child = {'uarm': 'larm', 'larm': 'hand', 'hand': None, 'thigh': 'calf', 'calf': 'foot'}.get(n[:-1])
    if child:
        c = child + n[-1]; ALIGN[n] = arc(J0[B[c]] - J0[B[n]], Pr[SRC[c]][0] - Pr[SRC[n]][0])
    elif n[:-1] == 'hand': ALIGN[n] = arc(J0[B['fing' + n[-1]]] - J0[B[n]], Pr[SRC[n]][0] - Pr[SRC['larm' + n[-1]]][0])
    elif n[:-1] == 'foot':
        a = J0[B['toe' + n[-1]]] - J0[B[n]]; b = Pr[SRC['toe' + n[-1]]][0] - Pr[SRC[n]][0]; a = a * [1, 0, 1]; b = b * [1, 0, 1]
        ALIGN[n] = arc(a, b)
    elif n[:-1] == 'toe': ALIGN[n] = ALIGN.get('foot' + n[-1], Rot.identity())
    else: ALIGN[n] = Rot.identity()


def load(name, t0=0, t1=None, fps=30):
    d = json.load(open(f'{CL}/{name}.json')); ch = d['ch']
    T = max(c['t'][-1] for c in ch.values()); t1 = T if t1 is None else min(t1, T)
    n = max(2, int(round((t1 - t0) * fps)) + 1); ts = np.linspace(t0, t1, n)

    def get(k, p):
        c = ch.get(f'{k}|{p}')
        if c is None: return None
        t = np.array(c['t']); v = np.array(c['v'])
        if p == 'rotation':
            t, u = np.unique(t, return_index=True); v = v[u]
            return Slerp(t, Rot.from_quat(v))(np.clip(ts, t[0], t[-1])).as_quat() if len(t) > 1 else np.tile(v[0], (n, 1))
        return np.stack([np.interp(ts, t, v[:, i]) for i in range(3)], 1)
    R, P = fk(d['rest'], get, n)
    G = {}
    for b in BONES:
        if b in SRC: G[b] = R[SRC[b]] * Rr[SRC[b]][0].inv() * ALIGN[b]
        else: G[b] = G[BONES[PAR[B[b]]]]
    pel = P['pelvis'] * (LEG_T / LEG_S)
    return ts, G, pel


def tolocal(G):
    n = len(G['pelvis']); out = np.zeros((n, len(BONES), 4))
    for i, b in enumerate(BONES):
        out[:, i] = (G[b] if PAR[i] < 0 else G[BONES[PAR[i]]].inv() * G[b]).as_quat()
    for i in range(1, n):  # keep neighbours in the same hemisphere
        f = (out[i] * out[i - 1]).sum(1) < 0; out[i][f] *= -1
    return out


def positions(G, pel):
    """joint positions of the game's rig"""
    P = {'pelvis': pel}
    for i, b in enumerate(BONES):
        if i: p = BONES[PAR[i]]; P[b] = P[p] + G[p].apply(J0[i] - J0[PAR[i]])
    return P


FPS = 30
NC = 32  # frames in a locomotion cycle


def yawof(G):
    f = G['pelvis'].apply([0, 0, 1.]); return np.unwrap(np.arctan2(f[:, 0], f[:, 2]))


def face(G, pel, yaw):
    """turn the whole clip so that yaw becomes zero"""
    q = Rot.from_rotvec(np.multiply.outer(-np.asarray(yaw), [0, 1., 0])); return {b: q * G[b] for b in G}, q.apply(pel)


def resample(G, pel, idx):
    n = len(pel); out = {}
    for b in G: out[b] = Slerp(np.arange(n), G[b])(idx)
    return out, np.stack([np.interp(idx, np.arange(n), pel[:, i]) for i in range(3)], 1)


def cycle(name, heading, t0=0, t1=None, mirror_ok=False):
    """Find the most repeatable stride in a take. heading: angle of travel relative to where the player faces."""
    ts, G, pel = load(name, t0, t1, 60)
    yaw = yawof(G); k = np.ones(31) / 31; ys = np.convolve(np.pad(yaw, 15, 'edge'), k, 'valid')
    P = positions(G, pel); best = None
    v = np.gradient(pel[:, [0, 2]], 1 / 60, axis=0); v = np.stack([np.convolve(np.pad(v[:, i], 15, 'edge'), k, 'valid') for i in (0, 1)], 1); sp = np.linalg.norm(v, axis=1)
    d = np.stack([np.sin(ys), np.cos(ys)], 1); trav = np.arctan2(v[:, 0], v[:, 1]) - ys; trav = (trav + np.pi) % (2 * np.pi) - np.pi
    tv = v / np.maximum(sp[:, None], .01)
    ext = ((P['footL'] - P['footR'])[:, [0, 2]] * tv).sum(1)
    pk = [i for i in range(3, len(ext) - 3) if ext[i] == ext[max(0, i - 9):i + 10].max() and ext[i] > .1]
    q = np.stack([G[b].as_quat() for b in BONES], 1)
    for a, b in zip(pk, pk[1:]):
        if not 20 <= b - a <= 90 : continue
        turn = abs(ys[b] - ys[a]) + np.ptp(ys[a:b]); dir_err = abs(np.angle(np.exp(1j * (trav[a:b] - heading)))).mean()
        dq = 1 - np.abs((q[a] * q[b]).sum(1)); cost = dq.mean() * 60 + turn * 2 + dir_err * 3 + sp[a:b].std()
        if best is None or cost < best[0]: best = (cost, a, b)
    if best is None: print(name, 'no cycle', pk, len(ext)); return None
    c, a, b = best; idx = np.linspace(a, b, NC + 1)
    g, p = resample(G, pel, idx); y0 = ys[a:b].mean(); g, p = face(g, p, y0)
    dist = np.linalg.norm((p[-1] - p[0])[[0, 2]]); T = (b - a) / 60; speed = dist / T
    lin = p[0] + (p[-1] - p[0]) * np.linspace(0, 1, NC + 1)[:, None]; p[:, 0] -= lin[:, 0]; p[:, 2] -= lin[:, 2]
    p[:, 0] -= p[:-1, 0].mean(); p[:, 2] -= p[:-1, 2].mean()
    # close the loop
    L = tolocal(g); w = np.linspace(0, 1, NC + 1)
    for j in range(len(BONES)):
        e = Rot.from_quat(L[0, j]) * Rot.from_quat(L[-1, j]).inv(); L[:, j] = (Rot.from_rotvec(e.as_rotvec()[None] * w[:, None]) * Rot.from_quat(L[:, j])).as_quat()
    for i in range(1, NC + 1):
        f = (L[i] * L[i - 1]).sum(1) < 0; L[i][f] *= -1
    p = p + (p[0] - p[-1]) * w[:, None]
    print(f'{name:14s} cost {c:.2f} t {a/60+t0:.2f}-{b/60+t0:.2f} speed {speed:.2f} stride {dist:.2f}')
    return dict(q=L[:NC], p=p[:NC], speed=speed, dur=T, loop=1)


def half(name, t0=0, t1=None):
    """A forward stride from left foot forward to right foot forward, completed by its own mirror image."""
    ts, G, pel = load(name, t0, t1, 60); P = positions(G, pel); yaw = yawof(G); best = None
    y = yaw.mean() if np.ptp(yaw) < .8 else yaw; e = (P['footL'] - P['footR']); hd = np.stack([np.sin(yaw), np.cos(yaw)], 1) if np.ndim(y) else np.array([[np.sin(y), np.cos(y)]])
    ext = (e[:, [0, 2]] * hd).sum(1); n = len(ext); L = tolocal(G)
    hi = [i for i in range(1, n - 1) if ext[i] == ext[max(0, i - 7):i + 8].max() and ext[i] > .1]; lo = [i for i in range(1, n - 1) if ext[i] == ext[max(0, i - 7):i + 8].min() and ext[i] < -.1]
    def mir(q):
        m = q.copy()
        for i, b in enumerate(BONES):
            o = b[:-1] + {'L': 'R', 'R': 'L'}[b[-1]] if b[-1] in 'LR' else b; m[B[o]] = q[i] * [1, -1, -1, 1]
        return m
    for a in hi + lo:
        for b in (lo if a in hi else hi):
            if not 12 <= b - a <= 45: continue
            qa = L[a].copy(); qb = mir(L[b]); qa[0] = (Rot.from_euler('y', -yaw[a]) * Rot.from_quat(qa[0])).as_quat(); qb[0] = (Rot.from_euler('y', yaw[b]) * Rot.from_quat(qb[0])).as_quat()
            c = (1 - np.abs((qa * qb).sum(1))).mean() * 100 + abs(yaw[a] - yaw[b])
            if best is None or c < best[0]: best = (c, a, b)
    if best is None: print(name, 'no half', hi, lo); return None
    c, a, b = best; h = NC // 2; idx = np.linspace(a, b, h + 1); g, p = resample(G, pel, idx); ym = np.interp(idx, np.arange(n), yaw); tr = np.linspace(ym[0], ym[-1], h + 1); g2 = {}; q = Rot.from_euler('y', -tr[:, None])
    g = {k: q * g[k] for k in g}; v = np.linalg.norm((p[-1] - p[0])[[0, 2]]); T = (b - a) / 60; L = tolocal(g); pp_ = np.zeros((h + 1, 3)); pp_[:, 1] = p[:, 1]
    d = p - (p[0] + (p[-1] - p[0]) * np.linspace(0, 1, h + 1)[:, None]); d = Rot.from_euler('y', -yaw[a:b + 1].mean()).apply(d); pp_[:, 0] = d[:, 0]; pp_[:, 2] = d[:, 2]
    one = dict(q=L, p=pp_, loop=0); two = mirror(one)
    if ext[a] < 0: one, two = two, one
    q = np.concatenate([one['q'][:h], two['q'][:h]]); p = np.concatenate([one['p'][:h], two['p'][:h]])
    # soften the two joins
    for j in (0, h):
        e = one['q'][0] if j == 0 else two['q'][0]; prev = two['q'][h] if j == 0 else one['q'][h]
        for k in range(1, 4):
            i = (j - k) % NC; w = (4 - k) / 8
            for bi in range(len(BONES)):
                dq = Rot.from_quat(e[bi]) * Rot.from_quat(prev[bi]).inv(); q[i, bi] = (Rot.from_rotvec(dq.as_rotvec() * w) * Rot.from_quat(q[i, bi])).as_quat()
    for i in range(1, NC):
        f = (q[i] * q[i - 1]).sum(1) < 0; q[i][f] *= -1
    print(f'{name:12s} half cost {c:.2f} t {a/60+t0:.2f}-{b/60+t0:.2f} speed {v/T:.2f} stride {2*v:.2f}')
    return dict(q=q, p=p, speed=v / T, dur=2 * T, loop=1)


def mirror(c):
    q = c['q'].copy(); m = q.copy()
    for i, n in enumerate(BONES):
        o = n[:-1] + {'L': 'R', 'R': 'L'}[n[-1]] if n[-1] in 'LR' else n
        m[:, B[o]] = q[:, i] * [1, -1, -1, 1]
    p = c['p'] * [-1, 1, 1]; r = {**c, 'q': m, 'p': p}
    if c['loop'] == 1: r['q'] = np.roll(m, NC // 2, 0); r['p'] = np.roll(p, NC // 2, 0)
    return r


def action(name, t0, t1, root='keep', yaw=None, mark=None, fps=FPS):
    """A one-off move. Its travel is kept as root motion in p; mark is the moment of contact."""
    ts, G, pel = load(name, t0, t1, fps); y = yawof(G); y0 = y[0] if yaw is None else np.interp(yaw - t0, ts - t0, y) if yaw >= 0 else 0
    if yaw == 'travel': pass
    G, pel = face(G, pel, y0); pel = pel - [pel[0, 0], 0, pel[0, 2]]
    return dict(q=tolocal(G), p=pel, dur=ts[-1] - ts[0], mark=None if mark is None else mark - t0, loop=0, speed=0)


def footpeak(name, foot, t0, t1):
    ts, G, pel = load(name, t0, t1, 60); P = positions(G, pel); s = np.linalg.norm(np.gradient(P[foot], 1 / 60, axis=0), axis=1); i = s.argmax(); return ts[i], s[i], P[foot][i] - P['pelvis'][i], np.degrees(yawof(G)[i]), (P[foot][min(i + 2, len(ts) - 1)] - P[foot][i - 2]) * 15


if __name__ == '__main__' and seg == 'probe':
    C = {}
    for n in ['09_10', '143_01', '141_01', '104_01', '139_10', '143_04', '78_12', '127_08', '16_55', '143_42', '111_23', '111_24', '104_04', 'Rushed_FR', 'Neutral_FR']: C[n] = half(n)
    for s in ('102_27', '102_28', '102_24', '102_25'):
        for hd in (np.pi / 2, -np.pi / 2): C[s + 'ab'[hd < 0]] = cycle(s, hd)
    C['102_22'] = cycle('102_22', np.pi)
    head = {}; blob = bytearray()
    for n, c in C.items():
        if c is None: continue
        k = len(c['q']); head[n] = dict(off=len(blob), n=k, fps=k / c['dur']); blob += np.concatenate([c['q'].reshape(k, -1), c['p'] + (0 if abs(c['p'][:, 1].mean()) > .3 else [0, .9, 0])], 1).astype(np.float32).tobytes()
    open(f'{OUT}/raw.bin', 'wb').write(blob); json.dump(head, open(f'{OUT}/raw.json', 'w'))

if __name__ == '__main__' and seg is None:
    def hold(name, t0, t1):  # a standing loop, played forwards then backwards so that it never jumps
        a = action(name, t0, t1, fps=10); q = a['q']; p = a['p'] - [a['p'][:, 0].mean(), 0, a['p'][:, 2].mean()]
        return dict(q=np.concatenate([q, q[-2:0:-1]]), p=np.concatenate([p, p[-2:0:-1]]), dur=2 * (len(q) - 1) / 10, loop=2, speed=0, mark=None)
    C = dict(
        walk=half('111_24'), jog=half('16_55'), run=half('09_10'), sprint=half('78_12'), back=cycle('Neutral_BR', np.pi), left=cycle('102_24', np.pi / 2), right=cycle('102_25', -np.pi / 2),
        idle=hold('Neutral_ID', 3, 7), ready=hold('BentKnees_ID', 3, 6), guard=hold('102_28', .1, .5), tired=hold('111_28', 11, 14),
        kick=action('10_02', 2.05, 4.0, yaw=-1, mark=2.92), kickB=action('11_01', 2.45, 4.4, yaw=-1, mark=3.35), kickC=action('10_06', 2.5, 4.4, yaw=-1, mark=3.40), place=action('10_01', 3.7, 6.2, yaw=-1, mark=4.95),
        leap=action('124_05', 2.75, 4.35, mark=3.42), runleap=action('124_06', 2.45, 4.1, mark=3.23), jump=action('16_03', 1.2, 2.6, mark=1.8),
        roll=action('127_24', .25, 2.5), getup=action('140_08', 1.6, 5.2), swing=action('124_07', 2.6, 4.6), sidehop=action('141_05', .5, 1.5), start=action('143_03', .3, 1.6), stop=action('104_56', .4, 2.0))
    C['swing']['mark'] = footpeak('124_07', 'handR', 2.6, 4.6)[0] - 2.6
    out = {}; blob = bytearray()
    for n, c in C.items():
        k = len(c['q']); q = np.round(c['q'] * 32767).astype(np.int16); p = np.round(c['p'] * 4000).clip(-32768, 32767).astype(np.int16)
        out[n] = dict(off=len(blob), n=k, dur=round(float(c['dur']), 4), loop=c['loop'], speed=round(float(c['speed']), 3), mark=None if c.get('mark') is None else round(float(c['mark']), 3))
        blob += q.tobytes() + p.tobytes()
    open(f'{OUT}/motion.bin', 'wb').write(blob); json.dump(out, open(f'{OUT}/motion.json', 'w')); print('motion bytes', len(blob)); print(out)
    # the same data as floats, for the contact sheet page
    head = {}; raw = bytearray()
    for n, c in C.items():
        k = len(c['q']); head[n] = dict(off=len(raw), n=k, fps=k / c['dur']); raw += np.concatenate([c['q'].reshape(k, -1), c['p']], 1).astype(np.float32).tobytes()
    open(f'{OUT}/raw.bin', 'wb').write(raw); json.dump(head, open(f'{OUT}/raw.json', 'w'))
