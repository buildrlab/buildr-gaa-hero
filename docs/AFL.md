# Aussie rules: where it comes from

The game has the 18 men's clubs of the Australian Football League, about 790 named players and 15 real grounds. It is not made or endorsed by the AFL, its clubs or its players. There are no club crests and no sponsors, and the faces are invented.

## Players

- **Lists and numbers** come from Wikipedia, [List of current AFL team squads](https://en.wikipedia.org/wiki/List_of_current_AFL_team_squads) (CC BY-SA 4.0), checked against afl.com.au. They are the lists for the 2027 season, as they stood in December 2026.
- **The best 23** of each club follows afl.com.au's forecast of October 2026. Real sides change every week.
- **Ratings** are this game's own, judged from each player's 2026 figures.
- **Captains** of Collingwood, Hawthorn and West Coast are partly inferred, because their 2027 captains were not clearly confirmed.

## Guernseys

Home guernseys follow each club's real colours and pattern, without crests or sponsors. When two sides would be hard to tell apart from the stand, the visitors change into a second guernsey, which is this game's own and not always one the club has worn.

## Grounds

Playing sizes and capacities are published figures (SEN, Austadiums, Wikipedia). Which sides have stands follows each ground's known layout, but seat colours, roof shapes and the exact height of the stands are close, not surveyed. Grounds go by their own names, not their sponsors'.

| Ground | Place | Size | Holds | Home of |
|---|---|---|---|---|
| Melbourne Cricket Ground | Melbourne | 160 by 141 m | 100,024 | Collingwood, Hawthorn, Melbourne, Richmond |
| Docklands Stadium | Melbourne | 160 by 129 m | 53,000 | Carlton, Essendon, North Melbourne, St Kilda, Western Bulldogs |
| Adelaide Oval | Adelaide | 167 by 123 m | 53,500 | Adelaide, Port Adelaide |
| Perth Stadium | Perth | 165 by 130 m | 61,266 | Fremantle, West Coast |
| The Gabba | Brisbane | 156 by 138 m | 37,000 | Brisbane |
| Sydney Cricket Ground | Sydney | 155 by 136 m | 48,000 | Sydney |
| Kardinia Park | Geelong | 170 by 115 m | 40,000 | Geelong |
| Carrara Stadium | Gold Coast | 161 by 134 m | 25,000 | Gold Coast |
| Sydney Showground | Sydney | 164 by 128 m | 23,500 | GWS |
| Bellerive Oval | Hobart | 160 by 124 m | 19,500 |  |
| York Park | Launceston | 170 by 140 m | 15,615 |  |
| Manuka Oval | Canberra | 162 by 138 m | 15,000 |  |
| Eureka Stadium | Ballarat | 160 by 129 m | 11,000 |  |
| Marrara Oval | Darwin | 175 by 135 m | 12,215 |  |
| Traeger Park | Alice Springs | 168 by 132 m | 7,200 |  |

Hands Oval in Bunbury is left out, because no published size for it was found.

## Laws

The rules follow the 2026 Laws of Australian Football: six points for a goal and one for a behind, marks from kicks of 15 metres, a bounce or touch every 15 metres, holding the ball, 50-metre penalties, out on the full, and no more than six players from each side in each 50 at a centre ball-up. They live in `src/sim/laws.ts` and `src/afl/match.ts`.

## Balance

Matches are measured against the AFL's averages for each team in 2026 (from AFL Tables): 212.6 kicks, 154.9 handballs, 91.7 marks, 57.4 tackles, 35.8 hit-outs, 12.9 goals and 9.5 behinds. Ten-minute quarters give scores of about the real size. Free kicks come at about two thirds of the real rate, many of them in marking contests. `npx tsx tools/afl.ts` prints the figures, and `npx tsx tools/newcomer.ts afl easy` shows how a beginner gets on.

## The season

`src/afl/fixture.ts` holds the fixture, `src/afl/season.ts` the year (ladder, finals, the list of men), `src/ui/aflseason.ts` the screens. It is saved in the browser under its own key, so a Gaelic season and an Aussie rules season can both be on the go.

- **Fixture.** The AFL's own for 2027: 24 rounds, 207 matches, 23 for every club. It was typed in from [SEN's list](https://www.sen.com.au/news/2026/10/28/afl-releases-full-fixture-for-2027-season) and checked against a second published grid. They differ only on who is named first in Collingwood and Sydney's Round 4 match, where SEN's order is used.
- **Stand-in grounds.** The game has no drawing of Barossa Park, Norwood Oval or Hands Oval. Matches there are played at the Adelaide Oval (the first two) and Perth Stadium.
- **Later years are made up.** From 2028 the same matches are used with home and away turned around and the rounds in a new order.
- **Ladder.** Four points for a win, two for a draw, then percentage. Top ten make the finals.
- **Finals** ([format](https://www.afl.com.au/news/1409464)). Wildcard round: 7th v 10th and 8th v 9th. Week one: 1st v 4th, 2nd v 3rd, and 5th and 6th against the wildcard winners, 5th taking the lower. Then semi-finals, preliminary finals and the Grand Final at the Melbourne Cricket Ground. Finals hosted by a Victorian club are all at the Melbourne Cricket Ground, which is simpler than real life.
- **Extra time.** Finals only: two periods of three minutes with a change of ends, and another pair if it is still level. `law.extra` in `src/sim/laws.ts`; the quarter number runs on to 5, 6, 7.
- **Made up by the game.** Injuries, form, every result, the premiers and the team of the year. The first screen says so.
- **Marks out of ten** are against the rest of the side and the man's own job (`marksOf`), since a two-minute quarter has few kicks to go round. `USUAL` was measured over whole seasons played by the match engine.
- **The ruck.** Nobody but a ruckman is sent into the ruck while the club has a fit one (`outOfJob`).
- No trades, draft or contracts for a club in a season. In the player career there is a simple draft (the weakest club picks first), and other clubs make offers after two years.
