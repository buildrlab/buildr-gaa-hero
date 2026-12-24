# How the club list is made

Python 3. Run order: `scan.py`, `titles.py`, `wt.py`, `wt2.py` and `wt3.py` download the Wikipedia articles (about 25 MB, not kept here) into `T.json`, `S.json`, `cl.json` and `pl.json`. Clone https://github.com/RyanMcG2203/gaapitchfinder and set its path at the top of `build.py`. Then `emit.py` writes `clublist.ts` and `clubmen.ts`, and `coverage.py` writes `docs/CLUBS.md`.

To correct a club, edit `manual.json`. To add a county player's club, add a line under its source in `players/`. For this year's grades and winners, edit `grades.txt` and `wins.txt`.

The small fixes can also be made straight in `clublist.ts` and `clubmen.ts`, but the next run would undo them.
