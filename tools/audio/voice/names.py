"""How each surname and county is said, and the groups they are recorded in. Run in the folder the voices are made in, after jobs.json."""
import json,re,unicodedata
R=dict(l.split('=') for l in """Ó Baoill=O Bweel
Ó Beaglaoich=O Beglee
Ó Cathasaigh=O Kahsee
Ó Cofaigh Byrne=O Cuffy Byrne
Ó Conghaile=O Cuneela
Ó Cuirrín=O Curreen
Ó Dúlaing=O Dooling
Ó Flaherty=O'Flaherty
Ó Gallchobhair=O Gallahoor
Ó Laoi=O Lee
Ó Mianáin=O Meenawn
Ó Riain=O Reen
Ó Siochrú=O Shuckroo
O'Briain=O'Breen
de Búrca=de Boorka
Mac Criosta=Mac Kreesta
Breathnach=Brahnock
Keogh=Keeyo
Keoghan=Keogan
Cahalane=Cahalan
Coughlan=Cocklan
Maher=Mahher
Kehoe=Keeyo
Hehir=Hare
Kearney=Carney
Taaffe=Taff
Twomey=Toomey
Tuohy=Too-ee
Woulfe=Wolf
Bolger=Boljer
Behan=Bee-han
O'Mahony=O'Mahhany
Mahony=Mahhany
Vaughan=Vawn
Donaghy=Donnahee
Callaghan=Callahan
O'Callaghan=O'Callahan
McCullagh=McCulla
Murtagh=Murta
Mimnagh=Mimna
Moran=More-an
Clark=Clarke
Daicos=Day-koss
Bontempelli=Bontem-pelly
Milera=Milleera
Wanganeen-Milera=Wonganeen Milleera
Curnow=Kur-now
Pearce=Pierce
Impey=Impy
McGrath=McGrah
McGeough=McGoe
Ruane=Roo-ann
Rouine=Roo-een
Gallagher=Gallaher
Haughey=Hawhee
Aughey=Aw-hee
O'Donoghue=O'Dunnahoo
O'Donohue=O'Dunnahoo
Donohoe=Dunnahoo
Donohue=Dunnahoo
O'Meara=O'Mara
Heneghan=Hennigan
Monaghan=Monahan
Geraghty=Gerrity
Geaney=Gainey
Fahy=Fah-hee
O'Dea=O'Day
Deane=Dean
Groarke=Grork
Cleere=Clear
Reidy=Reedy
Reade=Reed
Reid=Reed
Treacy=Tracey
Niland=Nyland
Scahill=Skahill
McAnespie=McAnespy
McElearney=McElarney
McEneaney=McEneeny
McVeigh=McVay
McLaughlin=McLocklin
McLoughlin=McLocklin
O'Loughlin=O'Locklin
Loughlin=Locklin
Loughran=Lockran
Devereux=Deverex
Gaughan=Gawhan
Ahern=A-hern
Naughton=Nawton
McNaughton=McNawton
Ugwueru=Oog-weh-roo
Shehu=Shay-hoo
Phiri=Peery
Sayeh=Sah-yay
Pucci=Poochy
Segal=Seegal
Heinrich=Hine-rick
Mulchrone=Mulcrone
Wrynn=Rinn
Beirne=Burn
Guiden=Guyden
Guinan=Guynan
Rushe=Rush
Leacy=Lacey
Leavey=Leevy
Leavy=Leevy
Tynan=Tie-nan
Tyrrell=Tirrell
Hourihane=Hoorihan
Keyes=Kize
Kiely=Kylie
Hynds=Hinds
Hynes=Hines
Bermingham=Birmingham
Smyth=Smith
Kealy=Keely
Rea=Ray
Boylan=Boylan
Bohane=Bohan
Neary=Neery
Roarty=Rorty
Mossey=Mossy
Quaid=Quade
Lahiff=Lahiff
Conaty=Connatty
Durcan=Durkan
Durkin=Durkan
Hession=Hesh-in
McDonagh=McDunna
Cunniffe=Cunniff
Swayne=Swain
Lawlor=Lawler
Lalor=Lawler
Mulreany=Mulraney
Kilcoyne=Kilcoin
Coyne=Coin
Largo Elis=Largo Ellis""".splitlines())
def key(l):
    l=re.sub(r'^(Óg|Bán|Aodh|Michael|C) ','',l)
    return l
def slug(l):
    s=unicodedata.normalize('NFD',key(l));s=''.join(c for c in s if not unicodedata.combining(c)).lower();return re.sub(r'[^a-z]+','-',s.replace("'",'')).strip('-')
def spoken(l):return R.get(key(l),key(l))
N=[(n,1) for n in json.load(open('jobs.json'))['names']];L=[]
seen={}
for l,c in N:
    s=slug(l)
    if s not in seen:seen[s]=spoken(l);L.append((s,seen[s]))
# names that sound the same share one recording
snd={};alias={}
for s,t in L:
    if t.lower() in snd:alias[s]=snd[t.lower()]
    else:snd[t.lower()]=s
U=[(s,t) for s,t in L if s not in alias]
if __name__=='__main__':
    import random
    print(len(L),len(U),len(alias));json.dump(dict(U),open('say.json','w'));json.dump(alias,open('alias.json','w'))
    cs="Antrim,Armagh,Carlow,Cavan,Clare,Cork,Derry,Donegal,Down,Dublin,Fermanagh,Galway,Kerry,Kildare,Kilkenny,Laois=Leesh,Leitrim,Limerick,London,Longford,Louth=Lowth,Mayo,Meath=Meeth,Monaghan=Monahan,New York,Offaly,Roscommon,Sligo,Tipperary,Tyrone,Waterford,Westmeath,Wexford,Wicklow,Ireland,Australia".split(',')
    CO=[('c-'+slug(c.split('=')[0]),c.split('=')[-1]) for c in cs];A=CO+U;json.dump(dict(A),open('say.json','w'))
    G=[A[i:i+8] for i in range(0,len(A),8)];json.dump([[s for s,_ in g] for g in G],open('groups.json','w'))
    for f,end,x,c in (('kc.json','.',.45,.5),('kx.json','!',.9,.3)):json.dump([[f'g{i:03d}',' ... '.join(t+end for _,t in g),x,c,2] for i,g in enumerate(G)],open(f,'w'),ensure_ascii=False)
