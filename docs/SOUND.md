# The sound

The game's sounds are real recordings, cut and layered by `tools/audio/build.py`, and played by `src/audio/deck.ts`.
They load after the game has opened, from `audio/` beside the page. Until they arrive, or if they never do, the game uses sounds made in code.

- `fx.bin`: the ball, hands, hurleys, bodies, net, post, whistle, horns, drums. About 0.4 MB.
- `crowd.bin`: two beds of crowd noise that run all match, and the cheers, groans, boos, whistles and clapping laid over them. About 2.4 MB.
- `say.bin`, `who/` and `voice.json`: the commentary. Every line once, and every surname and county twice, calm and excited.
- `shout.bin`: single voices from the stand ("Take your point!") and from the players ("Man on!").
- `index.json`: where each sound sits in its file.

A computer fetches all but the names at once, after the game has opened, and then the names of the thirty players in the match.
A phone fetches each spoken line only when it is first said. With data saving on, nobody speaks but the phone's own voice.

## How it follows the match

- The calm bed is always there. The lively one rises as the ball nears either goal, while a shot is in the air, and in a close finish. It rises fast and falls slowly, as a crowd does.
- Every reaction belongs to one side. How loud it is depends on that side's share of the ground, so an away goal is a smaller, further cheer and a groan from the home end.
- What happens on the grass is heard from where the ball is on the screen, with the echo of an open ground.

## The two people in the gantry

Nobody real is imitated and nothing said is a quotation. The words are ours (`src/audio/lines.ts`). The voices are synthetic: made with
[Chatterbox](https://github.com/resemble-ai/chatterbox) by Resemble AI (MIT licence), which leaves an inaudible mark in the sound that says so.
How they sound comes from volunteers who recorded sentences so that voices like these could be made: the
[VCTK Corpus](https://doi.org/10.7488/ds/2645) by Junichi Yamagishi, Christophe Veaux and Kirsten MacDonald, University of Edinburgh
([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). The commentator is speaker p298, the analyst p283, and the shouts are p245, p283, p340 and p364. All are Irish.

- `src/audio/commentary.ts` decides what to say. A goal cuts across anything; naming the man on the ball waits its turn. After a big score the gantry goes quiet for a moment, so the crowd can be heard.
- A surname is only said if it was recorded. For anybody else the line is one that names nobody. If a line is changed it has to be recorded again, and `tests/commentary.test.ts` fails until it is.
- Names were spelt for the computer the way we believe they are said (`tools/audio/voice/names.py`). Eighteen of the hardest follow published guides: the [Irish Post](https://www.irishpost.com) for O'Dea, Keogh, Moran and O'Mahony, [Meanwhile in Ireland](https://meanwhileinireland.com) for Bolger, Behan, Breathnach, Callaghan and McDonagh, and [Sloinnte Gaelacha in Ultaibh](https://www.teanga.info/oduibhin/sloinnte_ultacha.htm) for Ó Cathasaigh and Ó Beaglaoich. No native speaker has checked them, and corrections are welcome.
- `node tools/audio/follow.mjs` plays four whole matches and measures, in decibels, whether the crowd rises and falls with the play and whether the commentator can be heard over it.
- `npx tsx tools/audio/repeats.ts` plays ten matches and counts how often a line comes round again. That is where more lines are worth writing.
- Lines that only one game needs are kept in a file of their own (`packOf` in `src/audio/lines.ts`): `say-rules.bin` for compromise rules and `say-totals.bin` for scores past 35. They are fetched when such a match starts. The Australian surnames are said the way we believe they are; Bontempelli, Daicos, Milera, Wanganeen and Curnow are guesses.
- Aussie rules has `say-afl.bin` for its own calls, and `say-sixes.bin` for the numbers of "ten goals eight, sixty-eight" and a welcome to each oval. A general line is only used there if it doesn't match `GAELIC` in `src/audio/lines.ts`, so nobody mentions a net, a bar or a county. The best twenty-three players of each club are recorded; for anybody else a line without a name is used. No pronunciation guide was found, so the harder names (Xerri, Grlj, Rachele, Blicavs, Vlastuin, Rozee, Quaynor and others listed in `names.py`) are our best guesses.
- `say-school.bin` tells the player what to do in the drills of the two newer games. This file, the numbers and the totals are only fetched a piece at a time (`PIECES` in `gantry.ts`).
- An Australian quarter starts and ends with a siren, made from two of the air horns below. There are no horns, drums or county shouts in the stands, and "Ball!" is four people's shout made into a stand full of them (`roar` in `pack.py`).
- On the training ground the analyst is the coach: she says what a drill is for, has a word after some of the good tries, and gives a verdict at the end.

## Making it again

    pip install numpy scipy soundfile pyarrow requests      (and ffmpeg)
    RAW=raw python3 tools/audio/fetch.py                    fetch the recordings
    RAW=raw python3 tools/audio/build.py                    cut and pack them
    node tools/audio/listen.mjs match.wav football 3 60 60  record a minute of a computer match, to measure or to hear

For the voices, in an empty folder (LAB) with one clean sentence or two from each speaker as ref_p298.wav and so on:

    pip install chatterbox-tts faster-whisper "setuptools<81"
    npx tsx tools/audio/jobs.ts > LAB/jobs.json             every line, surname and county the game needs
    python names.py; python lines.py                        what to record, spelt the way it sounds
    BF=q8 python make.py mix p298 lv0.json l0               lines; then lv1.json with p283 into l1, kc.json into mc, kx.json into mx, sh_*.json into sh
    python cut.py mc kc.json ac; python cut.py mx kx.json ax   one file for each name
    python heard.py; python halves.py; python best.py       hear each name back, cut out the ones said twice, list the weak ones
    python check.py l0 l1; python check.py sh               score how clearly each line is said
    python retake.py l0 r0.json .7 11 12                    list the unclear ones, to be made again into l0r with other seeds
    LAB=LAB python tools/audio/voice/pack.py

The packer keeps the clearest take of each line and name, and leaves out a name that never came out clearly.

## Credits

The voices: see above. Everything else is from [Freesound](https://freesound.org), each under the licence its maker chose. Every one has been cut, filtered, levelled or layered.
Licences: [CC0](https://creativecommons.org/publicdomain/zero/1.0/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).

<!-- table -->
| Recording | By | Licence |
|---|---|---|
| [Close Combat Whip Stick Switch Hit Hitting Carpet](https://freesound.org/people/cjfilmmaker/sounds/328323/) | cjfilmmaker | CC BY 3.0 |
| [Bass Drum Hit 1](https://freesound.org/people/CouleurCasquette/sounds/349016/) | CouleurCasquette | CC BY 3.0 |
| [Bass Drum Hits](https://freesound.org/people/CouleurCasquette/sounds/349023/) | CouleurCasquette | CC BY 3.0 |
| [Soccer Kicking a football](https://freesound.org/people/dersuperanton/sounds/433722/) | dersuperanton | CC BY 3.0 |
| [Falling Grass TwoStep](https://freesound.org/people/DrMrSir/sounds/529551/) | DrMrSir | CC BY 3.0 |
| [45-Kicking Soccer Ball Shoe](https://freesound.org/people/Leoctiurs/sounds/428260/) | Leoctiurs | CC BY 3.0 |
| [referee-whistle](https://freesound.org/people/Pablo-F/sounds/90743/) | Pablo-F | CC BY 3.0 |
| [Football Crowd - Goal- Cheer -  Southampton Vs Hull at Saint Mary's Stadium](https://freesound.org/people/Quistard/sounds/237678/) | Quistard | CC BY 3.0 |
| [Football Crowd - Goal Cheer - Southampton Vs Hull at Saint Mary's Stadium](https://freesound.org/people/Quistard/sounds/237679/) | Quistard | CC BY 3.0 |
| [Football Crowd - Near miss Ooh 3 - Southampton Vs Hull at Saint Mary's Stadium](https://freesound.org/people/Quistard/sounds/237682/) | Quistard | CC BY 3.0 |
| [Football Crowd - Near Miss ooh - Southampton Vs Hull at Saint Mary's Stadium](https://freesound.org/people/Quistard/sounds/237683/) | Quistard | CC BY 3.0 |
| [Baseball Hitting Glove](https://freesound.org/people/SocializedArtist45/sounds/266594/) | SocializedArtist45 | CC BY 3.0 |
| [06 Football - Goalie Catch](https://freesound.org/people/14GPanskaValaChristoffer/sounds/420165/) | 14GPanskaValaChristoffer | CC BY 4.0 |
| [17 Volleyball - Bump](https://freesound.org/people/14GPanskaValaChristoffer/sounds/420171/) | 14GPanskaValaChristoffer | CC BY 4.0 |
| [Football stadium fans clap after a near miss](https://freesound.org/people/avakas/sounds/263678/) | avakas | CC BY 4.0 |
| [Air Horn](https://freesound.org/people/Benboncan/sounds/67202/) | Benboncan | CC BY 4.0 |
| [Air horn](https://freesound.org/people/CGEffex/sounds/121896/) | CGEffex | CC BY 4.0 |
| [metal pipe 3](https://freesound.org/people/FreqMan/sounds/25739/) | FreqMan | CC BY 4.0 |
| [xut2](https://freesound.org/people/jiserte/sounds/190793/) | jiserte | CC BY 4.0 |
| [referee whistle 01](https://freesound.org/people/joedeshon/sounds/78508/) | joedeshon | CC BY 4.0 |
| [Football-crowd-GOAL](https://freesound.org/people/paulw2k/sounds/196461/) | paulw2k | CC BY 4.0 |
| [Football-crowd-Cheer+Jeers](https://freesound.org/people/paulw2k/sounds/196463/) | paulw2k | CC BY 4.0 |
| [Football-crowd-near-miss-from-freekick](https://freesound.org/people/paulw2k/sounds/196464/) | paulw2k | CC BY 4.0 |
| [soccer ball hit ground 01](https://freesound.org/people/volivieri/sounds/37154/) | volivieri | CC BY 4.0 |
| [soccer kick 01](https://freesound.org/people/volivieri/sounds/37156/) | volivieri | CC BY 4.0 |
| [soccer kick 02](https://freesound.org/people/volivieri/sounds/37157/) | volivieri | CC BY 4.0 |
| [F1 Crowd Air Horns](https://freesound.org/people/WebbFilmsUK/sounds/200809/) | WebbFilmsUK | CC BY 4.0 |
| [Urheilukilpailut, yleisurheilu, yleisö viheltää / Large crowd whistling, sports competition, athletics, audience, whistle, disappointed shouting](https://freesound.org/people/YleArkisto/sounds/316716/) | YleArkisto | CC BY 4.0 |
| [Urheilukilpailut, yleisurheilu, yleisö huutaa / Large, supportive, cheering crowd, sports competition, athletics, women's javelin, winning performance, audience, enormous shouting in the stadium, some horns](https://freesound.org/people/YleArkisto/sounds/316717/) | YleArkisto | CC BY 4.0 |
| [Urheilukilpailut, yleisurheilu, yleisö / Large crowd, sports competition, athletics, audience buzzing before the events, expectant ambience in the stadium](https://freesound.org/people/YleArkisto/sounds/316718/) | YleArkisto | CC BY 4.0 |
| [soccer.shot and goal](https://freesound.org/people/Zabuhailo/sounds/166110/) | Zabuhailo | CC BY 4.0 |
| [BodyFall](https://freesound.org/people/000600/sounds/187136/) | 000600 | CC0 |
| [Kicking the ball](https://freesound.org/people/14FPanskaBubik_Lukas/sounds/418552/) | 14FPanskaBubik_Lukas | CC0 |
| [Bass Drum Hit](https://freesound.org/people/alegemaate/sounds/364685/) | alegemaate | CC0 |
| [Body fall 04](https://freesound.org/people/deleted_user_2104797/sounds/346692/) | deleted_user_2104797 | CC0 |
| [metal pole](https://freesound.org/people/denalwa/sounds/57918/) | denalwa | CC0 |
| [body falls](https://freesound.org/people/Ephisus/sounds/266346/) | Ephisus | CC0 |
| [Crowd yelling (60k persons) during a soccer game in Brazil](https://freesound.org/people/felix.blume/sounds/612076/) | felix.blume | CC0 |
| [Crowd yelling huuuuu (60k persons) during a soccer game in Brazil](https://freesound.org/people/felix.blume/sounds/612131/) | felix.blume | CC0 |
| [human grunts 2](https://freesound.org/people/Halgrimm/sounds/218894/) | Halgrimm | CC0 |
| [Basketball Net Swish Sound](https://freesound.org/people/Hann90/sounds/518048/) | Hann90 | CC0 |
| [wood hit](https://freesound.org/people/Ian_G/sounds/547414/) | Ian_G | CC0 |
| [Airhorn](https://freesound.org/people/jacksonacademyashmore/sounds/414208/) | jacksonacademyashmore | CC0 |
| [Hockey Stick On Ground](https://freesound.org/people/jpkweli/sounds/154778/) | jpkweli | CC0 |
| [Ireland  gaelic football match anthem](https://freesound.org/people/Martin.Sadoux/sounds/415523/) | Martin.Sadoux | CC0 |
| [Bat Hit 4 FF100](https://freesound.org/people/martinimeniscus/sounds/162867/) | martinimeniscus | CC0 |
| [Bat Hit 3 FF101](https://freesound.org/people/martinimeniscus/sounds/162868/) | martinimeniscus | CC0 |
| [Bat Hit 13 FF091](https://freesound.org/people/martinimeniscus/sounds/162871/) | martinimeniscus | CC0 |
| [Bat Hit 7 FF097](https://freesound.org/people/martinimeniscus/sounds/162883/) | martinimeniscus | CC0 |
| [Bat Hit 6 FF098](https://freesound.org/people/martinimeniscus/sounds/162884/) | martinimeniscus | CC0 |
| [Bat Hit 18 FF086](https://freesound.org/people/martinimeniscus/sounds/162885/) | martinimeniscus | CC0 |
| [Bat Hit 9 FF095](https://freesound.org/people/martinimeniscus/sounds/162886/) | martinimeniscus | CC0 |
| [Soccer Kick](https://freesound.org/people/musita182/sounds/261267/) | musita182 | CC0 |
| [VSH-13-fist-thump-metal pipe-short](https://freesound.org/people/newagesoup/sounds/369110/) | newagesoup | CC0 |
| [Swinging staff whoosh (strong) 02](https://freesound.org/people/Nightflame/sounds/422504/) | Nightflame | CC0 |
| [Swinging staff whoosh (strong) 08](https://freesound.org/people/Nightflame/sounds/422509/) | Nightflame | CC0 |
| [SoccerBallKick](https://freesound.org/people/purchasing102/sounds/521825/) | purchasing102 | CC0 |
| [S027 Airhorn Low Deep Sound Mono](https://freesound.org/people/Pól/sounds/385921/) | Pól | CC0 |
| [flag flap 1](https://freesound.org/people/RichieMcMullen/sounds/386794/) | RichieMcMullen | CC0 |
| [Referee whistle sound](https://freesound.org/people/Rosa-Orenes256/sounds/538422/) | Rosa-Orenes256 | CC0 |
| [applause](https://freesound.org/people/Rosachoque/sounds/463915/) | Rosachoque | CC0 |
| [Goal](https://freesound.org/people/Sandermotions/sounds/494352/) | Sandermotions | CC0 |
| [Soccer Stadium 05](https://freesound.org/people/Sandermotions/sounds/494355/) | Sandermotions | CC0 |
| [Soccer Stadium 04](https://freesound.org/people/Sandermotions/sounds/494356/) | Sandermotions | CC0 |
| [Soccer stadium Booohh](https://freesound.org/people/Sandermotions/sounds/494359/) | Sandermotions | CC0 |
| [Soccer stadium Oehh 2](https://freesound.org/people/Sandermotions/sounds/494361/) | Sandermotions | CC0 |
| [Generic Crowd Noise](https://freesound.org/people/SoundsAreGr8/sounds/340930/) | SoundsAreGr8 | CC0 |
| [bodhran hits](https://freesound.org/people/Teh_Bucket/sounds/521586/) | Teh_Bucket | CC0 |
| [male grunts](https://freesound.org/people/that_sound_guy92/sounds/442716/) | that_sound_guy92 | CC0 |
| [Crowd, large outrage then booing reaction, hockey game, 2011](https://freesound.org/people/TRP/sounds/577098/) | TRP | CC0 |
| [Hitting a Finnish baseball](https://freesound.org/people/Urkki69/sounds/628352/) | Urkki69 | CC0 |
| [Grunt1](https://freesound.org/people/whisperbandnumber1/sounds/397276/) | whisperbandnumber1 | CC0 |
<!-- end -->
