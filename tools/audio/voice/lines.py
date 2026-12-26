"""Turns jobs.json into the lists make.py reads: lv0.json and lv1.json for the two voices, and sh_<voice>.json for the shouts from the
stand and the field. The odd word is spelt the way it sounds. Run in the folder the voices are made in."""
import hashlib, json, re
key = lambda k: hashlib.md5(k.encode()).hexdigest()[:10]
SAY = {"Páirc Uí Chaoimh": "Pawrk Ee Keeve", "St Tiernach's": "Saint Teernock's", "MacCumhaill": "MacCool", "Páirc Esler": "Pawrk Esler", "St Conleth's": "Saint Conlith's", "Páirc Seán Mac Diarmada": "Pawrk Shawn Mac Dermada", "Páirc Tailteann": "Pawrk Talchin", "Dr Hyde": "Doctor Hyde", "Markievicz": "Marka-vitch", "Aughrim": "Awk-rim", "Parnell": "Par-nell", "sliotar": "slitter", "sideline": "side line", "Laois": "Leesh", "Offaly": "Offally", "Louth": "Lowth", "Meath": "Meeth", "Monaghan": "Monahan", "Tá!": "Taw!", "Níl!": "Neel!", "’": "'", "Kardinia": "Kar-dinnia", "Carrara": "Ka-rara", "Bellerive": "Bell-reev", "Manuka": "Mannicka", "Marrara": "Ma-rara", "Traeger": "Trayger"}


def spoken(s):
    for a, b in SAY.items(): s = s.replace(a, b)
    return s


FAN = ["Ah, ref! Come on!", "Go on! Go on!", "Take your point!", "Shoot!", "Ah, for God's sake, ref!", "Put it over the bar!", "Get into them!", "That's it! Keep going!", "Yes! Good man!", "Watch your man!", "Ah, no! No!", "Are you blind, ref?", "Hon the lads!", "That's a free, ref!"]
CALL = ["Man on!", "Here! Here!", "Yes! Yes!", "Inside!", "Time! You've time!", "Step up!", "Mark up!", "Mine!", "Hold him! Hold him!", "Go again!", "To me! Off the shoulder!", "Lay it off!"]
KEEP = ["Push out! Push out!", "Drop back!", "My ball!", "Pick up your man!"]
UP = ["Come on {}!", "Up {}! Come on!", "Come on {}! Drive it on!", "Go on {}!"]
if __name__ == '__main__':
    J = json.load(open('jobs.json')); out = {0: [], 1: []}
    for k, p in J['pieces'].items():
        if 'cut' not in p: out[p['v']].append([key(k), spoken(p['say']), round(.4 + .8 * p['x'], 2), round(.5 - .2 * p['x'], 2), 3])
    for v, L in out.items(): json.dump(L, open(f'lv{v}.json', 'w'), ensure_ascii=False)
    json.dump({key(k): dict(p, id=k) for k, p in J['pieces'].items()}, open('piece.json', 'w'), ensure_ascii=False)
    V = ['p245', 'p364', 'p340', 'p283']; S = {v: [] for v in V}  # Dublin, Donegal, Dublin, Cork
    for i, c in enumerate(J['teams'][:35]):
        for k in range(2): S[V[(i + k * 2 + (k and i // 2)) % 4]].append([f"up-{re.sub('[^a-z]+', '-', c.lower())}-{k}", UP[(i + k * 2 + 1) % 4 if k else 0].format(spoken(c)), 1.1, .3, 5 + k])
    for g, L in (('fan', FAN), ('call', CALL), ('keep', KEEP)):
        for i, t in enumerate(L): W = V if g == 'fan' else V[:2]; S[W[i % len(W)]].append([f'{g}{i}', t, 1.1, .3, 5])
    for i, v in enumerate(V):
        for k, t in enumerate(('Ball!', 'Baaall!')): S[v].append([f'one-ball-{i}{k}', t, 1.2, .3, 5])  # pack.py makes a crowd of these
    json.dump({j[0]: {'v': 0, 'x': 1, 'say': j[1], 'id': j[0]} for v in V for j in S[v]}, open('shp.json', 'w'))
    for v in V: json.dump(S[v], open(f'sh_{v}.json', 'w'))
