"""Builds the player body: MakeHuman's CC0 base mesh -> athletic male in a GAA kit, on a 24 bone rig.

Everything that dresses the body (jersey, shorts, socks, boots) is cut from MakeHuman's clothes helper,
so it bends with the same weights as the skin. Output is one packed binary plus a small JSON header.
usage: python3 build_people.py <out dir>
"""
import json, sys, os
import numpy as np
from collections import defaultdict
from mh import Human, SRC, load_faces

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)
BONES = ['pelvis', 'spine1', 'spine2', 'spine3', 'neck', 'head',
         'clavL', 'uarmL', 'larmL', 'handL', 'fingL', 'clavR', 'uarmR', 'larmR', 'handR', 'fingR',
         'thighL', 'calfL', 'footL', 'toeL', 'thighR', 'calfR', 'footR', 'toeR']
PARENT = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 9, 3, 11, 12, 13, 14, 0, 16, 17, 18, 0, 20, 21, 22]
B = {n: i for i, n in enumerate(BONES)}
REGION = dict(skin=0, jersey=1, shorts=2, socks=3, boots=4, eyes=5, hair=6)


def mapbone(n):
    n = n.replace('____head', '')
    side = 'L' if n.endswith('.L') else 'R' if n.endswith('.R') else ''
    b = n.split('.')[0]
    if b in ('root', 'pelvis', 'spine05'): return B['pelvis']
    if b == 'spine04': return B['spine1']
    if b == 'spine03': return B['spine2']
    if b in ('spine02', 'spine01', 'breast'): return B['spine3']
    if b.startswith('neck'): return B['neck']
    if b in ('clavicle', 'shoulder01'): return B['clav' + side]
    if b.startswith('upperarm'): return B['uarm' + side]
    if b.startswith('lowerarm'): return B['larm' + side]
    if b == 'wrist' or b.startswith('metacarpal') or b.startswith('finger1'): return B['hand' + side]
    if b.startswith('finger'): return B['fing' + side]
    if b.startswith('upperleg'): return B['thigh' + side]
    if b.startswith('lowerleg'): return B['calf' + side]
    if b == 'foot': return B['foot' + side]
    if b.startswith('toe'): return B['toe' + side]
    return B['head']


h = Human()
bm = np.array([mapbone(n) for n in h.bones])
NV = len(h.V)
W = np.zeros((NV, 24), np.float32)
for k in range(4): np.add.at(W, (np.arange(NV), bm[h.si[:, k]]), h.sw[:, k])
W /= np.maximum(W.sum(1, keepdims=True), 1e-6)

M = 'macrodetails/'
ATH = {M + 'caucasian-male-young': 1, M + 'universal-male-young-averagemuscle-averageweight': .35, M + 'universal-male-young-maxmuscle-averageweight': .5,
       M + 'universal-male-young-averagemuscle-minweight': .15, M + 'proportions/male-young-averagemuscle-averageweight-idealproportions': .55}
BULK = {M + 'caucasian-male-young': 1, M + 'universal-male-young-maxmuscle-averageweight': .72, M + 'universal-male-young-maxmuscle-maxweight': .28,
        M + 'proportions/male-young-maxmuscle-averageweight-idealproportions': .5}


def sym(k, x):
    return {f'{k.split("/")[0]}/{s}-{k.split("/")[1]}': x for s in 'lr'}


FACES = [
    {},
    {'chin/chin-width-max': .5, 'chin/chin-prominent-more': .4, 'nose/nose-hump-morehump': .5, 'nose/nose-scale-vert-incr': .3, 'head/head-rectangular': .5},
    {'head/head-round': .5, 'nose/nose-point-up': .4, 'nose/nose-width3-max': .4, 'mouth/mouth-scale-horiz-incr': .3, **sym('cheek/cheek-volume-inflate', .5)},
    {'head/head-oval': .6, 'nose/nose-scale-depth-incr': .5, 'nose/nose-curve-convex': .4, 'chin/chin-height-max': .4, **sym('cheek/cheek-bones-out', .5)},
    {'head/head-square': .6, 'chin/chin-width-max': .3, 'chin/chin-cleft-in': .6, 'nose/nose-width1-max': .5, 'forehead/forehead-scale-vert-more': .4, 'head/head-age-more': .3},
    {'head/head-triangular': .4, 'chin/chin-prognathism-more': .4, 'nose/nose-volume-potato': .5, 'mouth/mouth-lowerlip-volume-inflate': .4},
    {'head/head-skinny': .5, 'head/head-invertedtriangular': .4, 'nose/nose-greek-moregreek': .5, 'chin/chin-height-min': .3, 'mouth/mouth-scale-horiz-decr': .2, 'head/head-age-more': .2},
    {'head/head-diamond': .5, 'nose/nose-point-down': .4, 'nose/nose-width2-min': .4, 'forehead/forehead-temple-out': .4, 'mouth/mouth-upperlip-volume-deflate': .4, **sym('cheek/cheek-inner-deflate', .6)},
]


def shape(w):
    v = h.morph(w) * .1
    body = np.unique([i for f in h.faces if f[1] == 0 for i in f[0]])
    v[:, 1] -= v[body, 1].min()
    return v


V0 = shape(ATH)
top = V0[np.unique([i for f in h.faces if f[1] == 0 for i in f[0]]), 1].max()
SC = 1.83 / top
V0 = V0 * SC
VB = shape(BULK) * SC
VF = [shape({**ATH, **f}) * SC for f in FACES]


def J(v):
    j = lambda n: h.joint(v, n)
    o = {'pelvis': (j('upperleg01.L____head') + j('upperleg01.R____head')) / 2 + [0, .03, 0],
         'spine1': j('spine04____head'), 'spine2': j('spine03____head'), 'spine3': j('spine02____head'),
         'neck': j('neck01____head'), 'head': j('head____head')}
    for s in 'LR':
        o.update({'clav' + s: j(f'clavicle.{s}____head'), 'uarm' + s: j(f'upperarm01.{s}____head'), 'larm' + s: j(f'lowerarm01.{s}____head'),
                  'hand' + s: j(f'wrist.{s}____head'), 'fing' + s: (j(f'finger2-1.{s}____head') + j(f'finger4-1.{s}____head')) / 2,
                  'thigh' + s: j(f'upperleg01.{s}____head'), 'calf' + s: j(f'lowerleg01.{s}____head'), 'foot' + s: j(f'foot.{s}____head'),
                  'toe' + s: (j(f'toe2-1.{s}____head') + j(f'toe3-1.{s}____head')) / 2})
    return np.array([o[n] for n in BONES])


J0 = J(V0)

# ---- parts: each part is (vertex source ids, positions fn, faces, uv, region)
parts = []


def along(v, a, b):
    d = J0[B[b]] - J0[B[a]]
    return ((v - J0[B[a]]) @ d) / (d @ d)


def tri(q): return [(q[0], q[1], q[2])] if len(q) == 3 else [(q[0], q[1], q[2]), (q[0], q[2], q[3])]


dom = W.argmax(1)
cl = lambda f: V0[list(f)].mean(0)
armT = np.zeros(NV); legT = np.zeros(NV); shinT = np.zeros(NV)
for s in 'LR':
    m = (V0[:, 0] > 0) == (s == 'L')
    armT[m] = along(V0[m], 'uarm' + s, 'larm' + s)
    legT[m] = along(V0[m], 'thigh' + s, 'calf' + s)
    shinT[m] = along(V0[m], 'calf' + s, 'foot' + s)
isarm = np.isin(dom, [B[x + s] for x in ('uarm', 'larm', 'hand', 'fing') for s in 'LR'])
isleg = np.isin(dom, [B[x + s] for x in ('thigh', 'calf', 'foot', 'toe') for s in 'LR'])
istoe = np.isin(dom, [B[x + s] for x in ('foot', 'toe') for s in 'LR'])

SLEEVE = .78; HEM = J0[B['thighL']][1] - .015; SHORT = .47; SOCK = .17; ANK = .93
NECKY = J0[B['neck']][1]


def neckcut(p):  # height of the collar line at a point
    return NECKY + .022 - np.clip(p[..., 2] - J0[B['neck']][2] + .02, -.03, .12) * .95


body = [f for f in h.faces if f[1] == 0]
keep = []
for f in body:
    ids = list(f[0]); c = V0[ids].mean(0); arm = isarm[ids].mean() > .5; leg = isleg[ids].mean() > .5
    if arm: ok = armT[ids].mean() > SLEEVE - .22
    elif leg: ok = legT[ids].mean() > SHORT - .22 and shinT[ids].mean() < SOCK + .12
    else: ok = c[1] > neckcut(c) - .075 and dom[ids[0]] not in (0, 1, 2)
    if ok: keep.append(f)
parts.append(('skin', keep, None))
eyes = [f for f in h.faces if h.groups[f[1]] in ('helper-l-eye', 'helper-r-eye')]
parts.append(('eyes', eyes, None))
tights = [f for f in h.faces if h.groups[f[1]] == 'helper-tights']


def sel(fn): return [f for f in tights if fn(list(f[0]), V0[list(f[0])].mean(0))]


jersey = sel(lambda i, c: (armT[i].mean() < SLEEVE if isarm[i].mean() > .5 else (c[1] > HEM and c[1] < neckcut(c)) and not (isleg[i].mean() > .5 and c[1] < HEM)))
shorts = sel(lambda i, c: not isarm[i].mean() > .5 and c[1] < J0[0][1] + .10 and (c[1] > J0[0][1] - .08 or legT[i].mean() < SHORT))
socks = sel(lambda i, c: isleg[i].mean() > .5 and shinT[i].mean() > SOCK and shinT[i].mean() < .99 and not istoe[i].mean() > .5)
boots = sel(lambda i, c: isleg[i].mean() > .5 and shinT[i].mean() > ANK - .02)


def snap(P, ids, kind, border):
    """Pull the cut edges of a garment onto clean lines."""
    P = P.copy()
    for a, i in enumerate(ids):
        if not border[a]: continue
        p = P[a]; s = 'L' if p[0] > 0 else 'R'
        def to(a0, b0, t):
            d = J0[B[b0 + s]] - J0[B[a0 + s]]; cur = ((p - J0[B[a0 + s]]) @ d) / (d @ d); return p + d * (t - cur)
        if kind == 'jersey':
            if isarm[i] and armT[i] > .4: p = to('uarm', 'larm', SLEEVE)
            elif p[1] < J0[0][1] + .15: p = np.array([p[0], HEM, p[2]])
            else: p = np.array([p[0], neckcut(p), p[2]])
        elif kind == 'shorts':
            if p[1] > J0[0][1]: p = np.array([p[0], J0[0][1] + .10, p[2]])
            else: p = to('thigh', 'calf', SHORT)
        elif kind == 'socks':
            if shinT[i] < .5: p = to('calf', 'foot', SOCK)
        elif kind == 'boots': p = to('calf', 'foot', ANK)
        P[a] = p
    return P


def normals(P, T):
    N = np.zeros_like(P); a, b, c = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    fn = np.cross(b - a, c - a)
    for k in range(3): np.add.at(N, T[:, k], fn)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)


def garment(kind, faces, off, smooth):
    ids = sorted({i for f in faces for i in f[0]}); m = {i: a for a, i in enumerate(ids)}
    Q = [[m[i] for i in f[0]] for f in faces]
    ec = defaultdict(int)
    for q in Q:
        for a in range(len(q)): ec[tuple(sorted((q[a], q[(a + 1) % len(q)])))] += 1
    border = np.zeros(len(ids), bool); nb = defaultdict(set)
    for (a, b), n in ec.items():
        nb[a].add(b); nb[b].add(a)
        if n == 1: border[a] = border[b] = True
    T = np.array([t for q in Q for t in tri(q)])

    def build(V):
        P = V[ids].copy()
        for _ in range(smooth):
            L = np.array([P[list(nb[a])].mean(0) for a in range(len(ids))])
            P[~border] = P[~border] * .5 + L[~border] * .5
        N = normals(P, T)
        P = P + N * off(P, np.array(ids), N)[:, None]
        P = snap(P, ids, kind, border)
        return P
    # hem: fold the border loop inwards so that the cloth has an edge
    P0 = build(V0); N0 = normals(P0, T)
    hem = []; hm = {}
    for q in Q:
        for a in range(len(q)):
            e = (q[a], q[(a + 1) % len(q)])
            if ec[tuple(sorted(e))] == 1: hem.append(e)
    for e in hem:
        for x in e:
            if x not in hm: hm[x] = len(ids) + len(hm)
    ids2 = ids + [ids[x] for x in hm]
    T2 = np.vstack([T] + [np.array([(b, a, hm[a]), (b, hm[a], hm[b])]) for a, b in hem])

    def build2(V):
        P = build(V); N = normals(P, T); x = np.array(list(hm))
        inner = P[x] - N[x] * .012
        c = {'jersey': [0, .012, 0], 'shorts': [0, .015, 0], 'socks': [0, -.012, 0], 'boots': [0, -.01, 0]}[kind]
        return np.vstack([P, inner + np.array(c)])
    return ids2, build2, T2


def off_jersey(P, ids, N):
    o = np.full(len(P), .010)
    t = np.clip((J0[B['spine3']][1] - P[:, 1]) / .32, 0, 1); o += t * .021      # hangs loose at the waist
    a = isarm[ids]; o[a] = .011 + np.clip(armT[ids][a], 0, 1) * .010
    return o


def off_shorts(P, ids, N):
    t = np.clip(legT[ids], 0, .6) / .5; side = np.where(P[:, 0] > 0, 1, -1); inner = np.clip(-N[:, 0] * side, 0, 1)
    top = np.clip((P[:, 1] - J0[0][1]) / .10, 0, 1); return (.011 + t * .026) * (1 - inner * .75) * (1 - top * .8)


def off_socks(P, ids, N): return np.where(shinT[ids] < SOCK + .10, .0085, .005)
def off_boots(P, ids, N): return np.full(len(P), .0095)


G = {'jersey': garment('jersey', jersey, off_jersey, 3), 'shorts': garment('shorts', shorts, off_shorts, 3),
     'socks': garment('socks', socks, off_socks, 1), 'boots': garment('boots', boots, off_boots, 2)}

# ---- assemble
posA, posB, posF, uvs, reg, tris, wts = [], [], [[] for _ in FACES], [], [], [], []
n = 0


def add(P0, PB, PF, uv, region, T, w):
    global n
    posA.append(P0); posB.append(PB); uvs.append(uv); reg.append(np.full(len(P0), region)); tris.append(np.array(T) + n); wts.append(w)
    for k, p in enumerate(PF): posF[k].append(p)
    n += len(P0)


for name, faces, _ in parts:
    key = {}; ids = []; uvi = []; T = []
    for f in faces:
        q = []
        for i, u in zip(f[0], f[2]):
            if (i, u) not in key: key[(i, u)] = len(ids); ids.append(i); uvi.append(u)
            q.append(key[(i, u)])
        T += tri(q)
    ids = np.array(ids)
    uv = h.uv[uvi].copy()
    if name == 'eyes':
        for s in (1, -1):
            m = V0[ids][:, 0] * s > 0; P = V0[ids][m]; c = (P.min(0) + P.max(0)) / 2; r = (P.max(0) - P.min(0))[0] / 2
            uv[m] = np.stack([(P[:, 0] - c[0]) / r * .5 + .5, (P[:, 1] - c[1]) / r * .5 + .5], 1)
            uv[m] = np.where((P[:, 2] < c[2])[:, None], np.array([0., 0.]), uv[m])
    add(V0[ids], VB[ids], [v[ids] for v in VF], uv, REGION[name], T, W[ids])

LEV = {}
for name, (ids, build, T) in G.items():
    P0 = build(V0); PB_ = build(VB); PF_ = [P0 for _ in VF]
    w = W[ids].copy()
    if name == 'jersey':  # cloth follows the trunk more than the arm or leg it covers
        for s in 'LR':
            mv = w[:, B['thigh' + s]] * .75; w[:, B['thigh' + s]] -= mv; w[:, 0] += mv
    if name == 'boots':
        fl = P0[:, 1].min(); P0[:, 1] = np.where(P0[:, 1] < fl + .012, fl, P0[:, 1])
    if name == 'jersey':
        xw = .30; yb, yt = HEM - .01, NECKY + .10
        u = (P0[:, 0] / (2 * xw) + .5); v = (P0[:, 1] - yb) / (yt - yb)
        N = normals(P0, T); back = N[:, 2] < 0
        ar = np.array([isarm[i] and armT[i] > -.05 for i in ids])
        # front, back and sleeves are separate islands: 0..1 front, 2..3 back, 4..5 along the arm
        ia = np.array(ids); at = np.clip(armT[ia], 0, 1)
        cat = np.array([2 if ar[t].sum() >= 2 and at[t].mean() > .06 else 1 if N[t, 2].mean() < 0 else 0 for t in T])
        key = {}; src = []; uv = []; T2 = []
        for t, c in zip(T, cat):
            q = []
            for i in t:
                if (i, c) not in key:
                    key[(i, c)] = len(src); src.append(i)
                    uv.append([[u[i], v[i]], [2 + u[i], v[i]], [4 + at[i], .5 + N[i, 1] * .5]][c])
                q.append(key[(i, c)])
            T2.append(q)
        T = np.array(T2); src = np.array(src); P0 = P0[src]; PB_ = PB_[src]; PF_ = [p[src] for p in PF_]; w = w[src]; uv = np.array(uv)
    elif name == 'shorts':
        uv = np.stack([np.arctan2(P0[:, 0] - np.sign(P0[:, 0]) * .1, P0[:, 2]), legT[ids]], 1)
        uv = np.stack([np.abs(P0[:, 0]) / .25, (P0[:, 1] - (HEM - .22)) / .35], 1)
    elif name == 'socks': uv = np.stack([P0[:, 0], shinT[ids]], 1)
    else: uv = np.stack([P0[:, 2], P0[:, 1]], 1)
    if name == 'shorts':
        for s in 'LR':
            pass
    add(P0, PB_, PF_, uv.astype(np.float32), REGION[name], T, w)

# hair: MakeHuman's CC0 styles, bound to the head mesh so they follow each face shape
HAIR = ['short01', 'short02', 'short04']
hair = []
for hn in HAIR:
    d = json.load(open(f'{SRC}/public/data/proxies/hair/{hn}/{hn}.json'))
    fs = load_faces(d); uv = np.array(d['uvs'][0], np.float32).reshape(-1, 2)
    ref = np.array(d['metadata']['ref_vIdxs']); wt = np.array(d['metadata']['weights'], np.float32); of = np.array(d['metadata']['offsets'], np.float32)

    def fit(V): return (V[ref] * wt[:, :, None]).sum(1) + of * .1 * SC
    key = {}; ids = []; uvi = []; T = []
    for f in fs:
        q = []
        for i, u in zip(f[0], f[2]):
            if (i, u) not in key: key[(i, u)] = len(ids); ids.append(i); uvi.append(u)
            q.append(key[(i, u)])
        T += tri(q)
    hair.append(dict(name=hn, P=[fit(v)[ids] for v in VF], PB=fit(VB)[ids], uv=uv[uvi], T=np.array(T)))
    print(hn, len(ids), len(T))

def smooth_normals(P, T):
    k, inv = np.unique(np.round(P * 20000).astype(np.int64), axis=0, return_inverse=True); inv = inv.reshape(-1)
    N = np.zeros((len(k), 3)); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for j in range(3): np.add.at(N, inv[T[:, j]], fn)
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
    return np.round(N[inv] * 127).astype(np.int8)


P0 = np.vstack(posA); PB = np.vstack(posB); PF = [np.vstack(p) for p in posF]; UV = np.vstack(uvs).astype(np.float32); R = np.concatenate(reg); T = np.vstack(tris); WW = np.vstack(wts)
o = np.argsort(-WW, 1)[:, :4]; w4 = np.take_along_axis(WW, o, 1); w4 /= w4.sum(1, keepdims=True)
print('verts', len(P0), 'tris', len(T), {k: int((R == v).sum()) for k, v in REGION.items()})

blob = bytearray(); head = dict(bones=BONES, parent=PARENT, joints=np.round(J0, 5).tolist(), jointsBulk=np.round(J(VB), 5).tolist(), nv=len(P0), nt=len(T), arrays={}, hair=[])


def put(name, a, where=head['arrays']):
    while len(blob) % 4: blob.append(0)
    where[name] = [len(blob), int(a.size), a.dtype.name]; blob.extend(a.tobytes())


q16 = lambda x, s: np.clip(np.round(x * s), -32768, 32767).astype(np.int16)
put('pos', q16(P0, 16000)); put('bulk', q16(PB - P0, 60000))
fm = np.flatnonzero(np.any([np.abs(p - P0).max(1) > 2e-5 for p in PF], 0)); put('faceIdx', fm.astype(np.uint16))
for k in range(1, len(FACES)): put(f'face{k}', q16((PF[k] - P0)[fm], 200000))
put('nor', smooth_normals(P0, T)); put('uv', UV); put('region', R.astype(np.uint8)); put('tri', T.astype(np.uint16)); put('si', o.astype(np.uint8)); put('sw', np.round(w4 * 255).astype(np.uint8))
for x in hair:
    e = dict(name=x['name'], nv=len(x['uv']), nt=len(x['T']), a={}); put('pos', q16(x['P'][0], 16000), e['a']); put('bulk', q16(x['PB'] - x['P'][0], 60000), e['a'])
    for k in range(1, len(FACES)): put(f'face{k}', q16(x['P'][k] - x['P'][0], 200000), e['a'])
    put('nor', smooth_normals(x['P'][0], x['T']), e['a']); put('uv', x['uv'], e['a']); put('tri', x['T'].astype(np.uint16), e['a']); head['hair'].append(e)
open(f'{OUT}/people.bin', 'wb').write(blob); json.dump(head, open(f'{OUT}/people.json', 'w'))
print('bytes', len(blob))
