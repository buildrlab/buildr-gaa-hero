"""Shared helpers for reading the MakeHuman base mesh (CC0 core assets)."""
import json, os
import numpy as np

SRC = os.environ.get('MH_DATA', '/tmp/a/mh/package')


def load_faces(d):
    """three.js JSON 3.1 faces -> quads/tris with uv ids and material ids."""
    f = d['faces']; out = []; i = 0
    while i < len(f):
        t = f[i]; i += 1
        n = 4 if t & 1 else 3
        vs = f[i:i + n]; i += n
        m = -1
        if t & 2: m = f[i]; i += 1
        if t & 4: i += 1
        uv = None
        if t & 8: uv = f[i:i + n]; i += n
        if t & 16: i += 1
        if t & 32: i += n
        if t & 64: i += 1
        if t & 128: i += n
        out.append((tuple(vs), m, tuple(uv) if uv else (0,) * n))
    return out


class Human:
    def __init__(self):
        d = json.load(open(f'{SRC}/public/data/models/human_full_size.json'))
        self.V = np.array(d['vertices'], np.float32).reshape(-1, 3)
        self.uv = np.array(d['uvs'][0], np.float32).reshape(-1, 2)
        self.faces = load_faces(d)
        self.groups = [m['DbgName'] for m in d['materials']]
        self.bones = [b['name'] for b in d['bones']]
        self.si = np.array(d['skinIndices']).reshape(-1, 4)
        self.sw = np.array(d['skinWeights'], np.float32).reshape(-1, 4)
        self.joints = d['metadata']['joint_pos_idxs']
        t = json.load(open(f'{SRC}/src/json/targets/target-list.json'))['targets']
        self.tnames = sorted(t.keys())
        self.T = np.memmap(f'{SRC}/public/data/targets/targets.bin', np.int16, 'r').reshape(len(self.tnames), -1, 3)
        self.tidx = {n.replace('data/targets/', '').replace('.target', ''): i for i, n in enumerate(self.tnames)}

    def morph(self, w):
        v = self.V.copy()
        for k, x in w.items():
            v += self.T[self.tidx[k]].astype(np.float32) * 1e-3 * x
        return v

    def joint(self, v, name):
        return v[self.joints[name]].mean(0)
