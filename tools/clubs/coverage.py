# writes docs/CLUBS.md
import json,re,collections as C
import players,emit
from gen import OUT
from emit import CR
men=emit.men;pan=C.Counter();got=C.Counter()
import subprocess,sys
for l in subprocess.run([sys.executable,'players.py'],capture_output=True,text=True).stdout.split('\n'):
  m=re.match(r'(football|hurling) (\w+) (\d+) (\d+) \|',l)
  if m:pan[m[1],m[2]]=int(m[4]);got[m[1],m[2]]=len(men.get((m[1],m[2]),{}))
n=len(OUT);tot=sum(pan.values());pl=sum(got.values());col=sum(o['col'] for o in OUT);kc=sum(o['kc'] for o in OUT);g=sum(bool(o['g']) for o in OUT);t=sum(any(o['tier'].values()) for o in OUT)
rows=''
for c in sorted({o['c'] for o in OUT}):
  L=[o for o in OUT if o['c']==c];i=CR[c][0];f=lambda k:f"{got[k,i]} of {pan[k,i]}" if pan[k,i] else 'none'
  rows+=f"| {c} | {len(L)} | {sum(o['col'] for o in L)} | {sum(o['kc'] for o in L)} | {sum(any(o['tier'].values()) for o in L)} | {f('football')} | {f('hurling')} |\n"
srcs=[];
import glob
for p in sorted(glob.glob('players/*.txt')):
  for l in open(p):
    if l[0]=='@':srcs.append(l[1:].strip())
gs=sorted({l.split()[3] for l in open('grades.txt') if l[0]=='@'}|{l.split()[2] for l in open('wins.txt')})
ex=[(p[0],p[1]) for p in []]
d=f"""# The clubs

{n:,} clubs in all 32 counties. The rows are in `src/data/clublist.ts`, the county players' clubs in `src/data/clubmen.ts`. Both are made by `tools/clubs`, so change the sources there and run it again.

## What is real and what is not

- **Clubs:** real, from the sources below. Wikipedia counted 1,609 clubs in Ireland in June 2025, so expect a few to be missing, merged or newly renamed.
- **Colours:** {col:,} clubs have colours from a source. The other {n-col} wear their county's colours, and the game should say those aren't confirmed.
- **Football or hurling:** confirmed for {kc:,}. The other {n-kc} are assumed to play football (hurling in Kilkenny).
- **Grounds:** {g:,} clubs have a ground name. All of them play on the same invented club ground.
- **Ratings:** this game's own estimates, from the grade a club plays in and the titles it has won. {t:,} clubs have a known grade; the rest get a modest rating. They are not official figures.
- **Players:** county players appear at their real clubs under their real names, where a source names the club. Everyone else at a club is made up, and no made-up name matches a county player's.
- **Crests** are left out on purpose.

## County players still without a club

{pl} of the {tot:,} county players in `panels.ts` are at their clubs. The other {tot-pl} are left out because no source we could read names their club. The London and New York players can't be placed at all, because their clubs are outside the 32 counties. Most Kerry and Derry hurlers are on our panels by initial only, which isn't enough to be sure who they are.

Some sources are a few years old, and players do move, so a newer team sheet wins where two disagree. Sources disagree on these: Cian McBride (Downings or St Ultan's), Cathal Hickey (Dunshaughlin or Seneschalstown), Emmet Moloney (Portlaoise or Drom-Inch) and B Hogan of Tipperary (Lorrha-Dorrha or Kiladangan).

## County by county

| County | Clubs | Colours known | Codes known | Grade known | Footballers placed | Hurlers placed |
|---|---|---|---|---|---|---|
{rows}
## Sources and credits

- Clubs and grounds: Club and pitch location data from GAA Pitch Finder by Ryan McGuinness, https://gaapitchfinder.com, used under CC BY 4.0. Names were tidied and duplicates joined.
- Colours, jerseys, titles, Irish names and some players' clubs: Wikipedia's club, county and championship articles as they stood in August 2025, by their contributors, CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/ . `clublist.ts` is adapted from them and is shared under the same licence.
- Grades and champions:
"""+''.join(f'  - {x}\n' for x in gs)+"- Team sheets and other pages naming players' clubs:\n"+''.join(f'  - {x}\n' for x in sorted(set(srcs)))
open('out/docs/CLUBS.md','w').write(d);print(d[:5200])
