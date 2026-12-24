# The clubs

1,607 clubs in all 32 counties. The rows are in `src/data/clublist.ts`, the county players' clubs in `src/data/clubmen.ts`. Both are made by `tools/clubs`, so change the sources there and run it again.

## What is real and what is not

- **Clubs:** real, from the sources below. Wikipedia counted 1,609 clubs in Ireland in June 2025, so expect a few to be missing, merged or newly renamed.
- **Colours:** 1,218 clubs have colours from a source. The other 389 wear their county's colours, and the game should say those aren't confirmed.
- **Football or hurling:** confirmed for 1,325. The other 282 are assumed to play football (hurling in Kilkenny).
- **Grounds:** 1,300 clubs have a ground name. All of them play on the same invented club ground.
- **Ratings:** this game's own estimates, from the grade a club plays in and the titles it has won. 1,218 clubs have a known grade; the rest get a modest rating. They are not official figures.
- **Players:** county players appear at their real clubs under their real names, where a source names the club. Everyone else at a club is made up, and no made-up name matches a county player's.
- **Crests** are left out on purpose.

## County players still without a club

991 of the 1,236 county players in `panels.ts` are at their clubs. The other 245 are left out because no source we could read names their club. The London and New York players can't be placed at all, because their clubs are outside the 32 counties. Most Kerry and Derry hurlers are on our panels by initial only, which isn't enough to be sure who they are.

Some sources are a few years old, and players do move, so a newer team sheet wins where two disagree. Sources disagree on these: Cian McBride (Downings or St Ultan's), Cathal Hickey (Dunshaughlin or Seneschalstown), Emmet Moloney (Portlaoise or Drom-Inch) and B Hogan of Tipperary (Lorrha-Dorrha or Kiladangan).

## County by county

| County | Clubs | Colours known | Codes known | Grade known | Footballers placed | Hurlers placed |
|---|---|---|---|---|---|---|
| Antrim | 47 | 18 | 27 | 25 | 11 of 26 | 13 of 20 |
| Armagh | 50 | 36 | 35 | 29 | 24 of 26 | none |
| Carlow | 29 | 14 | 15 | 15 | 15 of 20 | 18 of 19 |
| Cavan | 43 | 27 | 28 | 27 | 23 of 26 | none |
| Clare | 52 | 39 | 46 | 37 | 14 of 19 | 26 of 26 |
| Cork | 159 | 156 | 156 | 151 | 25 of 26 | 25 of 26 |
| Derry | 40 | 35 | 36 | 24 | 21 of 26 | 0 of 18 |
| Donegal | 41 | 25 | 25 | 25 | 21 of 26 | none |
| Down | 49 | 24 | 28 | 25 | 23 of 26 | 5 of 20 |
| Dublin | 89 | 81 | 87 | 84 | 28 of 28 | 24 of 26 |
| Fermanagh | 22 | 15 | 15 | 13 | 18 of 26 | none |
| Galway | 81 | 60 | 76 | 68 | 25 of 26 | 26 of 26 |
| Kerry | 68 | 55 | 56 | 52 | 28 of 28 | 0 of 20 |
| Kildare | 48 | 47 | 47 | 47 | 23 of 26 | 24 of 26 |
| Kilkenny | 42 | 40 | 40 | 38 | none | 23 of 26 |
| Laois | 44 | 44 | 44 | 39 | 22 of 26 | 19 of 20 |
| Leitrim | 24 | 11 | 12 | 11 | 7 of 20 | none |
| Limerick | 65 | 49 | 49 | 46 | 24 of 27 | 20 of 20 |
| Longford | 24 | 7 | 24 | 22 | 7 of 19 | none |
| Louth | 40 | 39 | 39 | 38 | 22 of 26 | none |
| Mayo | 53 | 47 | 48 | 46 | 28 of 29 | none |
| Meath | 60 | 53 | 56 | 56 | 25 of 26 | none |
| Monaghan | 30 | 11 | 14 | 13 | 24 of 26 | none |
| Offaly | 44 | 27 | 27 | 21 | 22 of 26 | 25 of 26 |
| Roscommon | 31 | 14 | 31 | 31 | 25 of 26 | none |
| Sligo | 25 | 25 | 25 | 25 | 15 of 26 | none |
| Tipperary | 73 | 66 | 67 | 51 | 19 of 20 | 26 of 26 |
| Tyrone | 53 | 48 | 47 | 42 | 23 of 26 | none |
| Waterford | 48 | 38 | 38 | 36 | 15 of 20 | 24 of 26 |
| Westmeath | 45 | 23 | 23 | 19 | 26 of 27 | 22 of 22 |
| Wexford | 49 | 27 | 47 | 47 | 21 of 26 | 25 of 26 |
| Wicklow | 39 | 17 | 17 | 15 | 22 of 26 | none |

## Sources and credits

- Clubs and grounds: Club and pitch location data from GAA Pitch Finder by Ryan McGuinness, https://gaapitchfinder.com, used under CC BY 4.0. Names were tidied and duplicates joined.
- Colours, jerseys, titles, Irish names and some players' clubs: Wikipedia's club, county and championship articles as they stood in August 2025, by their contributors, CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/ . `clublist.ts` is adapted from them and is shared under the same licence.
- Grades and champions:
  - https://en.wikipedia.org/wiki/2026%E2%80%9327_All-Ireland_Senior_Club_Hurling_Championship
  - https://hoganstand.com/Article/Index/339357
  - https://hoganstand.com/Article/Index/340347
  - https://hoganstand.com/Meath/Article/Index/339066
  - https://wexfordgaa.ie/club-championship-draws-2025/
  - https://www.dublingaa.ie/news/2026-ptsb-dublin-gaa-championship-draws
  - https://www.galwaygaa.ie/senior-intermediate-and-primary-junior-club-football-championship-draws/
  - https://www.irishexaminer.com/sport/gaa/arid-41731749.html
  - https://www.irishnews.com/gaa/gaelic-football/antrim-sfc-when-does-it-start-what-is-the-format-and-who-are-the-teams-and-players-to-watch-E6RKMJR3YFFO3HBMK2GD3PNSO4/
  - https://www.irishnews.com/gaa/gaelic-football/cavan-senior-football-championship-when-does-it-start-what-is-the-format-and-who-are-the-teams-and-players-to-watch-7EO5G3NY2FFHBGKOJ2LGZOK4H4/
  - https://www.irishnews.com/gaa/gaelic-football/derry-senior-football-championship-when-does-it-start-what-is-the-format-and-who-are-the-teams-and-players-to-watch-LQF7O75JKBAPVOTLRADW6XUR2A/
  - https://www.irishnews.com/gaa/gaelic-football/down-senior-football-championship-when-does-it-start-what-is-the-format-and-who-are-the-teams-and-players-to-watch-AGRND5IVJJHQ3PDRXOSQU5BH5E/
  - https://www.irishnews.com/gaa/gaelic-football/monaghan-senior-football-championship-when-does-it-start-what-is-the-format-and-who-are-the-teams-and-players-to-watch-RB4V2KH3GZHLJN3GNMNJMUJ7BY/
  - https://www.irishnews.com/gaa/gaelic-football/tyrone-sfc-when-does-it-start-how-does-it-work-which-teams-are-playing-and-what-players-should-you-watch-FYEEO32YONDHNM7C7OUAFCJPHI/
  - https://www.irishnews.com/gaa/hurling-camogie/antrim-shc-when-does-it-start-what-is-the-format-and-who-are-the-teams-and-players-to-watch-Q5PSYGGXFNFPBN3Z4OOM2UQD2U/
  - https://www.irishnews.com/gaa/hurling-camogie/down-shc-when-does-it-start-what-is-the-format-and-who-are-the-teams-and-players-to-watch-7PULLTNYC5GWLGYC3KA75GCYFE/
  - https://www.irishtimes.com/sport/gaelic-games/2026/10/14/club-football-championships-who-are-county-champions-and-what-is-the-state-of-play-around-ireland/
  - https://www.irishtimes.com/sport/gaelic-games/2026/10/15/club-hurling-championships-who-are-county-champions-and-what-is-the-state-of-play-around-ireland/
  - https://www.kildare-nationalist.ie/2026-kildare-football-championship-draws-made_arid-98265.html
  - https://www.roscommonherald.ie/sport/gaa/draw-for-2026-roscommon-senior-football-championship-throws-up-group-of-death-to-beat-them-all_arid-93353.html
- Team sheets and other pages naming players' clubs:
  - football https://en.wikipedia.org/wiki/2026_Donegal_county_football_team_season 2026-11
  - football https://fermanagh.gaa.ie/about-us/senior-football-team 2024
  - football https://hoganstand.com/Article/Index/340362 2026-05
  - football https://kclr96fm.com/shane-curran-names-carlow-squad-for-2025-allianz-league-campaign/ 2025-01-14
  - football https://oceanfm.ie/2023/01/18/a-look-at-sligos-national-football-league-squad-2023 2023-01-18
  - football https://oceanfm.ie/sport/leitrim-reveal-mens-national-league-panel-408828 2025-01-19
  - football https://oceanfm.ie/sport/sligo-team-named-for-mayo-game-320445 2021-06-24
  - football https://the42.ie/derry-all-ireland-minor-football-6144129-Aug2023 2023-08-16
  - football https://tipperary.gaa.ie/tipperary-senior-football-league-panel-announcement/ 2026-01-22
  - football https://ulster.gaa.ie/2024/05/ulster-sfc-final-armagh-v-donegal-match-preview-team-lineouts-pivotal-players-key-match-ups-previous-meetings/ 2024-05
  - football https://wearetyrone.com/?p=299930 2025-02-13
  - football https://westmeathgaa.ie/2026/01/westmeath-football-panel-2026/ 2026-01
  - football https://wexfordgaa.ie/senior-football-training-panel/ 2023-01-03
  - football https://wlrfm.com/sport/waterford-team-named-ahead-of-last-league-game-2787001/ 2026-03-13
  - football https://www.anglocelt.ie/2026/01/23/cavan-team-named-for-trip-to-cork/ 2026-01-23
  - football https://www.anglocelt.ie/2026/06/19/monaghan-and-westmeath-name-teams-for-all-ireland-clash/ 2026-06-19
  - football https://www.anglocelt.ie/?p=133906 2026-05-29
  - football https://www.carlow-nationalist.ie/sport/gaa/carlow-team-named-for-obyrne-shield-final_arid-84161.html 2026-01-16
  - football https://www.gaeliclife.com/news/antrim-unchanged-ahead-of-carlow-trip/ 2026-05-08
  - football https://www.ilovelimerick.ie/2026-limerick-senior-football-league-panel/ 2026-01
  - football https://www.irishexaminer.com/sport/gaa/arid-41885527.html 2026-07
  - football https://www.irishnews.com/gaa/gaelic-football/antrim-sfc-when-does-it-start-what-is-the-format-and-who-are-the-teams-and-players-to-watch-E6RKMJR3YFFO3HBMK2GD3PNSO4/ 2026-08
  - football https://www.irishnews.com/gaa/gaelic-football/monaghan-senior-football-championship-when-does-it-start-what-is-the-format-and-who-are-the-teams-and-players-to-watch-RB4V2KH3GZHLJN3GNMNJMUJ7BY/ 2026-08
  - football https://www.kildare-nationalist.ie/2026-kildare-football-squad-named_arid-86848.html 2026-02
  - football https://www.laois-nationalist.ie/laois-name-much-changed-team-for-league-opener-against-leitrim_arid-45458.html 2025-01-24
  - football https://www.midlands103.com/news/sports/19-clubs-represented-on-offaly-senior-football-panel 2021-05-04
  - football https://www.midwestradio.ie/sports/sligo-team-named-to-face-mayo/ 2025-04-04
  - football https://www.offalyindependent.ie/?p=105759 2026-05-08
  - football https://www.offalyindependent.ie/?p=96075 2025-07
  - football https://www.roscommonherald.ie/sport/gaa/st-brigids-brilliance-rewarded-in-roscommon-herald-club-football-championship-team-of-the-year_arid-76419.html 2025-11-03
  - football https://www.the42.ie/antrim-armagh-ulster-championship-6676258-Apr2025/ 2025-04
  - football https://www.the42.ie/armagh-monaghan-ulster-final-7042734-May2026/ 2026-05
  - football https://www.the42.ie/armagh-tyrone-ulster-championship-7010643-Apr2026/ 2026-04
  - football https://www.the42.ie/article.php?id=6997090 2026-03-27
  - football https://www.the42.ie/article.php?id=7055602 2026-05
  - football https://www.the42.ie/article.php?id=7068465 2026-06-11
  - football https://www.the42.ie/derry-monaghan-match-report-7029813-May2026/ 2026-05
  - football https://www.the42.ie/donegal-donegal-ulster-championship-7024361-Apr2026/ 2026-04
  - football https://www.the42.ie/down-wexford-report-6997631-Mar2026/ 2026-03
  - football https://www.the42.ie/down-wicklow-tailteann-cup-final-7098694-Jul2026/ 2026-07
  - football https://www.the42.ie/dublin-donegal-football-league-teams-6611299-Jan2025/ 2025-01
  - football https://www.the42.ie/dublin-louth-all-ireland-sfc-7057390-May2026/ 2026-05
  - football https://www.the42.ie/gaa-team-news-10-7022071-Apr2026/ 2026-04
  - football https://www.the42.ie/kerry-galway-all-ireland-senior-football-7047563-May2026/ 2026-05
  - football https://www.the42.ie/laois-offaly-gaa-7010311-Apr2026/ 2026-04
  - football https://www.the42.ie/mayo-sligo-connacht-football-2-6670359-Apr2025/ 2025-04
  - football https://www.the42.ie/meath-offaly-league-6991770-Mar2026/ 2026-03
  - football https://www.the42.ie/roscommon-galway-connacht-sfc-7036060-May2026/ 2026-05
  - football https://www.the42.ie/roscommon-galway-division-1-football-league-match-report-6964231-Feb2026/ 2026-02
  - football https://www.the42.ie/team-news-football-quarter-finals-6421385-Jun2024/ 2024-06
  - football https://www.the42.ie/westmeath-kildare-leinster-sfc-7030432-May2026/ 2026-05
  - football https://www.the42.ie/wicklow-dublin-match-report-7017378-Apr2026/ 2026-04
  - hurling https://en.wikipedia.org/wiki/Joe_Maskey 2026-11
  - hurling https://en.wikipedia.org/wiki/Simon_Roche 2026-11
  - hurling https://hoganstand.com/Article/Index/318253 2021-07-06
  - hurling https://kclr96fm.com/pat-bennett-names-carlow-senior-hurling-panel-for-2026-allianz-league/ 2026-01-22
  - hurling https://westmeathgaa.ie/2026/01/westmeath-senior-hurling-panel-2026/ 2026-01
  - hurling https://www.dublingaa.ie/news/team-news-two-changes-on-dublin-senior-hurling-panel-for-wexford-leinster-championship-tie 2025
  - hurling https://www.irishexaminer.com/sport/gaa/arid-40190838.html 2020-12-14
  - hurling https://www.irishexaminer.com/sport/gaa/arid-41881801.html 2026-07
  - hurling https://www.irishnews.com/gaa/hurling-camogie/antrim-shc-when-does-it-start-what-is-the-format-and-who-are-the-teams-and-players-to-watch-Q5PSYGGXFNFPBN3Z4OOM2UQD2U/ 2026-08
  - hurling https://www.irishnews.com/gaa/hurling-camogie/down-duo-and-antrim-man-on-joe-mcdonagh-cup-team-of-2026-2MQHFUXHDFAE7E4JLQDAFOPAFM/ 2026-09
  - hurling https://www.irishnews.com/gaa/hurling-camogie/down-shc-when-does-it-start-what-is-the-format-and-who-are-the-teams-and-players-to-watch-7PULLTNYC5GWLGYC3KA75GCYFE/ 2026-08
  - hurling https://www.laoistoday.ie/?p=237719 2024-06-07
  - hurling https://www.the42.ie/article.php?id=6030959 2023-03-28
  - hurling https://www.the42.ie/article.php?id=6920858 2026-01
  - hurling https://www.the42.ie/article.php?id=6973248 2026-03-03
  - hurling https://www.the42.ie/article.php?id=6973734 2026-03
  - hurling https://www.the42.ie/article.php?id=7028638 2026-05-01
  - hurling https://www.the42.ie/article.php?id=7047642 2026-05-22
  - hurling https://www.the42.ie/carlow-laois-joe-mcdonagh-cup-final-7062565-Jun2026/ 2026-06
  - hurling https://www.the42.ie/cork-dublin-gaa-hurling-team-news-7047377-May2026/ 2026-05
  - hurling https://www.the42.ie/cork-hurling-team-named-7075473-Jun2026/ 2026-06
  - hurling https://www.the42.ie/dublin-beat-antrim-hurling-league-result-report-6604985-Jan2025/ 2025-01
  - hurling https://www.the42.ie/dublin-wexford-hurling-match-report-6964044-Feb2026/ 2026-02
  - hurling https://www.the42.ie/galway-offaly-leinster-shc-7024593-Apr2026/ 2026-04
  - hurling https://www.the42.ie/kilkenny-waterford-7-6964554-Feb2026/ 2026-02
  - hurling https://www.the42.ie/kilkenny-wexford-leinster-hurling-2-7023431-Apr2026/ 2026-04
  - hurling https://www.the42.ie/waterford-relegated-lose-to-tipperary-hurling-league-6985962-Mar2026/ 2026-03
