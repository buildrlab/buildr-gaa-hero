"""Which take of each name is best: how well the letters line up, whether it is too long or too short, and whether anything else is heard in
it. Run in the folder the voices are made in, after heard.py: it lists the names that need another take."""
import difflib, glob, json, os, re
L = lambda s: re.sub('[^a-z]', '', s.lower())


def best(lab='.'):
    """{(kind, name): (marks, file, what is heard)}, where kind is c for calm and x for excited."""
    J = lambda f: json.load(open(f'{lab}/{f}')); H = J('heard.json'); S = J('say.json'); B = {}
    for d in sorted(glob.glob(f'{lab}/a[cx]*/')):
        k = os.path.basename(d[:-1])
        for n, v in json.load(open(d + 'r.json')).items():
            if not isinstance(v, dict) or v['w'] != S.get(n) or not os.path.exists(f'{d}{n}.wav'): continue  # or a take from before its spelling was changed
            w = L(v['w']); q = v['score'] - 1.5 * max(0, v['secs'] - .3 - .08 * len(v['w'])) - (.5 if v['secs'] < .1 + .03 * len(v['w']) else 0)
            h = L(H.get(f'{k}/{n}.wav', ['', 0])[0]); q += .3 * (difflib.SequenceMatcher(None, h, w).ratio() - .6) - .1 * max(0, len(h) - len(w) - 2); B[k[1], n] = max(B.get((k[1], n), (-9, '', '')), (round(q, 2), f'{d}{n}.wav', h))
    return B


if __name__ == '__main__':
    B = best(); S = json.load(open('say.json'))
    for k in 'cx': print({'c': 'calm', 'x': 'excited'}[k], 'none:', [n for n in S if (k, n) not in B], 'weak:', sorted((B[k, n][0], S[n], B[k, n][2]) for n in S if (k, n) in B and B[k, n][0] < .25))
