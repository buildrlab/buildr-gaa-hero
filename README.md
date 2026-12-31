# GAA Hero

Gaelic football, hurling and compromise rules (Ireland against Australia) in your browser. Pick any county or any of about 1,600 clubs, play at any of 35 county grounds, and take on the computer or a friend. Free, with nothing to install, no account and nothing for sale.

![Play in Croke Park](docs/shots/play.jpg)

| | |
|---|---|
| ![A goal, seen from behind the net](docs/shots/goal.jpg) | ![Lining up a hurling free at night](docs/shots/free.jpg) |
| ![Hawk-Eye](docs/shots/hawk.jpg) | ![A season](docs/shots/champ.jpg) |

## What is in it

- **The rules as they are in 2026.** Two points from outside the 40 metre arc, solo and go, kick-outs past the arc, four back and three up, marks, the 50 metre advance, the hooter in football and the referee's added time in hurling, and black, yellow and red cards.
- **33 football and 18 hurling panels** of 26 or more players, from 2026 team sheets and match reports. [Where they come from](docs/PANELS.md).
- **Four levels:** easy, medium, hard and advanced.
- **Hawk-Eye** for shots that pass within 22 cm of a post. The umpires can be wrong. The flight of the ball is not.
- **A player career**: make a player, start at any club, work on nine skills, and try to make the county team. In matches you play as that one player. Aussie rules has its own: get drafted at 18, win a place in the side, and choose between the clubs that want you.
- **Aussie rules** with all 18 AFL clubs, their real players, 15 real ovals and its own training. [Where it comes from](docs/AFL.md).
- **Seasons** in the race for the Sam Maguire or the Liam MacCarthy, with the league, the provinces, injuries, suspensions and club players to call up. [How a season works](docs/SEASON.md).
- **An Aussie rules season** on the AFL's 2027 fixture: 23 matches, the ladder, the wildcard round and the finals to the Grand Final. [How it works](docs/AFL.md#the-season).
- **Every club in the 32 counties** as a team, against each other or against a county.
- **A dream team** picked from every county panel, in a jersey you design.
- **Analysis** at half-time and full time: possession, shot maps, scorers, cards and marks.
- **Compromise rules**: Ireland against Australia under the International Rules, with six points for a goal, three for an over and one for a behind, four quarters, the mark and the wrap-around tackle. The Australian side is picked from the 2026 All-Australian squad. Play one match, or two tests with the points added together.
- **Training**: 20 football, 20 hurling and 20 compromise rules drills, from running and hand passing to frees, penalties, tackling and kick-outs. Pass one to open the next. There is also a free-taking challenge that moves further out each time you score.
- **A friend** on the same keyboard, on gamepads, or online with a code.
- Movement from motion capture, weather, wind, replays, substitutions and spoken commentary.

## Controls

Simple controls use two buttons. **Space** or **J** passes, or switches player without the ball. **L** or **Enter** shoots, or tackles without the ball. The player sprints by himself. On a gamepad they are A and B, and on a phone two round buttons.

The full controls can be switched on in Settings or before a match:

| | Keyboard | Gamepad |
|---|---|---|
| Run | W A S D or arrows | Left stick |
| Sprint | Shift | Right trigger |
| Handpass, or switch player | J | A |
| Kick pass, or send a second man | K | X |
| Point, or tackle | L | B |
| Goal, or shoulder | I | Y |
| Solo or hop, or jump | Space | Left bumper |
| Change camera, pause | C, Escape | Start |

Hold the shot button and let go when the bar reaches the marked band. Phones and tablets get a stick and buttons on the screen.

## Playing online

One player presses **Get a code** and the other types it in. The two browsers look for each other on two roads at once: straight to each other (WebRTC, introduced by a free public PeerJS server), and through free public MQTT message servers, for the many mobile and home networks that allow no direct line. The match uses the best road there is and moves to another if one drops. What goes through a relay is the match itself, team names and quick messages; it isn't encrypted beyond the secure web connection, so whoever runs a relay could read it. Some work, school and mobile networks block direct connections, and there is no relay to get round that. If it fails, try another network.

### Somebody you don't know

"Play somebody online now" pairs you with whoever is looking at that moment. Nobody sees a name, and only ready-made lines can be sent. "Will it work here?" checks your connection first.

### Without being online together

After a match, "Dare a friend to beat it" makes a link with the same match and your result. The match of the day has a table for everybody.

### Online competitions

Six formats modelled on the real calendars (`src/game/comps.ts`): Sam Maguire, Liam MacCarthy, the football and hurling leagues, the International Rules series and an AFL season. There is no server of our own. Each entry, draw and result is signed by the device that made it (`src/net/store.ts`) and kept in several free public stores at once (Nostr relays). From those entries every device works out the same fixtures and tables. Everybody in a competition keeps a copy, and puts back whatever a store has lost. The home side's device runs the match, over the same connection as a friendly match.

There is also a competition of the week that anybody can join alone (`src/game/weekly.ts`, played through by `tools/weekly.mjs`). It is made from the date, so nobody has to start it.

These stores promise nothing, and names in them are public, so people are asked to use a nickname. `tools/comps.mjs` plays a whole competition with several people, `tools/compcases.mjs` the less usual turns, and `tools/webkitcomps.mjs` two people in WebKit. All three use stores on your own computer.

## Run it yourself

You need Node 22 or later.

```
npm install
npm run dev        # play it at the address it prints
npm test           # rules, matches, seasons, clubs and the online picture
npm run build      # one file, dist/index.html
npm run publish:pages   # puts it on the gh-pages branch for GitHub Pages
```

`npm run sim` plays computer matches and prints the numbers. `npm run balance` shows how a scripted player does at each level. [PASSES.md](PASSES.md) lists every improvement pass.

## Credits

- Club and pitch location data from [GAA Pitch Finder](https://gaapitchfinder.com) by Ryan McGuinness (CC BY 4.0). Club colours and history adapted from Wikipedia (CC BY-SA 4.0). [How the clubs were put together](docs/CLUBS.md).
- Body mesh from [MakeHuman](http://www.makehumancommunity.org/) (CC0).
- Movement from [100STYLE](https://www.ianxmason.com/100style/) by Ian Mason and others (CC BY 4.0), and from mocap.cs.cmu.edu. The CMU database was created with funding from NSF EIA-0196217.
- [three.js](https://threejs.org/) and [PeerJS](https://peerjs.com/) and [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT). Barlow typeface (SIL Open Font License).

An unofficial fan game. It is not connected to the GAA, the players, any county board or any sponsor. Hawk-Eye is a trade mark of its owner.
