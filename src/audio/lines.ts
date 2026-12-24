// Everything the two people in the gantry can say. Each line is recorded once (tools/audio/voice.py) and shown as a caption.
// {P} is a player's surname, {C} his county and {O} the other one. They are recorded apart, so a line may only have one
// as a breath of its own, at the start or the end. Clubs and made-up players have no recording, so every list keeps
// some lines that name nobody. A line with {K} is recorded whole for every county, for where the name falls in the middle.
export type Say = { /** 0 the commentator, 1 the analyst beside him. */ v: 0 | 1; /** How worked up he is, 0 to 1. */ x: number; /** What it outranks. */ pri: number; t: string[] };
const a = (x: number, pri: number, ...t: string[]): Say => ({ v: 0, x, pri, t }), b = (pri: number, ...t: string[]): Say => ({ v: 1, x: .3, pri, t });

export const LINES = {
  welcome: a(.35, 3, `You're very welcome. The teams are out, the flags are up, and we're nearly ready to go.`, `The place is filling up, and you can feel it building.`, `You're all very welcome. The parade is over, and the talking is done.`),
  welcomeCup: a(.45, 3, `There's a cup on the line today, and you can hear what it means.`, `This is what they trained for all winter. Final day.`),
  welcomeRain: a(.3, 3, `You're very welcome. It's a wet one, and that ball will be like a bar of soap.`),
  throwin: a(.7, 3, `The ball is in, and we're away!`, `Up it goes, and it's game on!`, `The referee throws it in, and off we go!`),
  throwinHurl: a(.7, 3, `In it goes along the ground, and they pull!`, `The ball is in! Listen to that ash!`, `The sliotar is in, and we're away!`),
  second: a(.6, 3, `The second half is under way!`, `And we go again!`, `They're back at it. Thirty-five minutes to settle this.`, `Everybody back in their places, and the second half begins!`),
  extra: a(.6, 3, `Extra time is under way. Tired legs out there now.`, `Into extra time. Somebody has to find something.`),
  goal: a(1, 5, `{P}! Goal! He's buried it!`, `{P}! It's in the net! What a goal!`, `Goal! Goal! The net is dancing!`, `{P}! Oh, he's done it! He's rattled the net!`, `He goes for it! Goal! Oh, what a finish!`, `It's a goal! The green flag is up!`, `{P}! Low, hard, and into the corner! Goal!`, `It's a goal for {K}!`, `Would you believe it! He's put it in the net!`, `He's beaten the goalkeeper! It's in! It's a goal!`, `{P}! Take a bow! What a goal that is!`, `Oh, that's a rocket! Goal!`),
  goalLate: a(1, 6, `Goal! At the very death! Oh, listen to this place!`, `It's in the net! It's in the net! Can you believe what you are seeing!`, `{P}! With time nearly up! Goal!`),
  goalHurl: a(1, 5, `{P}! He's bulged the net! Goal!`, `He bats it! Goal! Oh, what a strike!`, `The sliotar is in the back of the net!`),
  two: a(.9, 4, `{P}! From outside the arc! It's a two-pointer!`, `Two points! What a kick!`, `It's got the legs! It's over! The orange flag goes up!`, `{P}! From way out! Two points!`, `That is a monster of a kick! Two!`, `Up goes the orange flag! That's worth two!`, `He looked at the posts, and that's all he needed. Two points!`),
  point: a(.5, 3, `{P}. Over the bar!`, `{P}. That's a lovely score.`, `Over the bar it goes!`, `{P}. He's curled it over!`, `And the white flag goes up.`, `He's split the posts!`, `{P}. He makes that look easy.`, `Up, and over!`, `{P}. On the run, and over the bar!`, `Another point for {K}.`, `{P}. He had the time, and he has the point.`, `That's a beauty.`, `Never in doubt, from the moment it left him.`, `He took his point, and he was right.`, `{P}. Straight between the posts.`, `Good score, that.`),
  far: a(.75, 3, `{P}! From way out the field! What a score!`, `Oh, that's a wonderful point, from way downtown!`, `He's no right to score from there! But he has!`, `{P}! From distance! And it's over!`, `It's drifting, drifting. It's over the bar!`, `That's a fair strike! Over the bar!`),
  free: a(.35, 3, `{P}. Over from the free.`, `He makes no mistake from the placed ball.`, `{P}. He won't miss many of those.`, `Straight over. Tidy free.`, `The free is good.`, `{P}. Cool as you like.`, `{P}. He strikes it well, and it's over.`, `That was never going anywhere else.`),
  fortyfive: a(.5, 3, `{P}. Over from the forty-five!`, `The forty-five is over the bar. Lovely technique.`),
  sixtyfive: a(.5, 3, `{P}. Over from the sixty-five!`, `The sixty-five is good. Clean as a whistle.`),
  level: a(.7, 3, `All square!`, `We're level!`, `There's nothing between them now!`, `And the sides are level again!`),
  front: a(.65, 3, `{K} are in front!`, `They're in front!`, `And they've taken the lead!`, `The lead has changed hands!`, `They have their noses in front!`),
  back: a(.65, 3, `They're right back in this now!`, `Now we have a match on our hands!`),
  leadBy: a(.35, 2, `{C}. In front by one.`, `{C}. In front by two.`, `{C}. In front by three.`, `{C}. Four points up.`, `{C}. Five points up.`, `{C}. Six points up.`, `{C}. Seven points up.`, `{C}. Eight points up.`, `{C}. Nine points up.`, `{C}. Ten points up.`),
  wide: a(.45, 3, `{P}. No, that's wide.`, `Wide! He won't be happy with that.`, `It's wide. That's a let-off.`, `{P}. He's dragged it wide.`, `The umpire waves it wide.`, `Off target. Bad miss.`, `He snatched at that one, and it's wide.`, `Ah, he should do better there.`, `{P}. He had it on, but it's wide.`, `It's drifting. It's drifting wide.`),
  wideLate: a(.75, 4, `Wide! Oh, how costly could that be!`, `He's put it wide! Heads in hands!`),
  short: a(.4, 2, `It's dropping short.`, `That hasn't the legs.`, `Short, and it's into the goalkeeper's hands.`, `He didn't get enough on it, and it drops short.`, `It's falling short of the posts.`),
  save: a(.9, 4, `What a save!`, `{P}! What a save that is!`, `Oh, he's kept it out! How did he do that?`, `Saved! Brilliant goalkeeping!`, `{P}! Down low, and he's got a hand to it!`, `That was a certain goal! But he's saved it!`, `Point blank, and he's stopped it!`),
  post: a(.8, 4, `Off the post!`, `It's come back off the upright!`, `It hits the woodwork! Still in play!`, `Off the post, and anything can happen now!`),
  block: a(.6, 3, `Blocked! Great block!`, `{P}. What a block!`, `Full stretch, and it's blocked down!`, `He threw himself at it. Super defending.`),
  hook: a(.65, 3, `He's been hooked! Brilliant hook!`, `{P}. What a hook!`, `Hooked, just as he pulled the trigger!`),
  steal: a(.5, 2, `{P}. He's turned him over!`, `Turned over! Great tackle.`, `He's been stripped of it!`, `{P}. Lovely clean hand in.`, `He's robbed him!`, `He held on too long, and he's lost it.`, `{P}. He's come out with it!`, `Swarmed, and turned over!`, `That's honest defending.`, `{P}. He timed that to perfection!`, `The tackle goes in, and the ball comes out!`),
  stealHurl: a(.5, 2, `{P}. He flicks it away!`, `Great flick! He's lost it!`, `He gets the hurley in, and the ball is loose!`, `{P}. He's come out with it!`, `He's robbed him!`, `Turned over!`, `{P}. He's hooked the ball away from him!`, `He got a touch on it, and that was enough!`, `The ball is knocked out of his hand!`),
  hit: a(.55, 2, `Oh, a fair shoulder!`, `You'd hear that one in the back of the stand!`, `Big hit! And the crowd like that.`, `Shoulder to shoulder, and neither wants to give.`, `{P}. He's as strong as an ox.`, `They both felt that one!`, `{P}. He put his whole body into that.`),
  catch: a(.65, 2, `{P}. What a catch!`, `Oh, what a catch!`, `Up he goes, and he's plucked it out of the sky!`, `{P}. He rises highest!`, `Great hands! He's taken it over the lot of them!`, `He had no right to win that, and he did.`, `{P}. He's the one who came down with it!`, `What a leap! He took it clean over his head!`),
  catchHurl: a(.65, 2, `{P}. What a catch! Up through the hurleys!`, `He's put up the hand, and it's stuck to it!`, `Brave as you like. He's caught it among the ash.`, `{P}. He rises highest!`, `{P}. He came down with it in his hand!`, `Hurleys flying, and he still caught it!`, `Straight up over his man, and he plucks it down!`),
  mark: a(.4, 2, `{P}. And he calls the mark.`, `Clean catch, and it's a mark.`, `He has the mark. He can take his time with this.`, `{P}. He's won the mark, and he'll have a kick.`),
  foul: a(.25, 1, `The referee has a look, and it's a free.`, `Free out. Hand on the jersey.`, `He's pulled him down, and it's a free.`, `That's a foul. No complaints.`, `The whistle goes. Free.`, `Mistimed, and up goes the referee's arm.`, `He'd nowhere to go, and he's won the free.`, `Soft enough, but it's given.`, `He was late there, and the referee saw it.`, `He's tugged back, and that's a free.`, `The referee was right beside it. Free.`),
  steps: a(.3, 2, `Too many steps! Free out.`, `He's overcarried it. Free the other way.`, `He forgot to play it. Too many steps.`),
  breach: a(.4, 3, `They've too many up the field. That's a costly free!`, `They forgot to hold their men back, and the referee caught them.`),
  yellow: a(.4, 4, `Out comes the yellow card.`, `{P}. He's in the book.`, `Yellow card. He'll have to mind himself now.`),
  black: a(.6, 4, `It's a black card! Ten minutes in the bin!`, `{P}. Black card! He'll be off for ten minutes.`),
  red: a(.85, 5, `It's a red card! He's off!`, `{P}! He's been sent off!`, `Straight red! They're down a man!`),
  red2: a(.85, 5, `That's his second! He has to go!`, `He was already booked! He's off!`),
  penalty: a(.9, 5, `Penalty! The referee has given a penalty!`, `He's pointed to the spot! Penalty!`, `The arms go out! It's a penalty!`),
  penStep: a(.45, 2, `Up he steps.`, `The long walk from the halfway line.`, `Nerves of steel needed here.`),
  penMiss: a(.85, 5, `He's missed it! Oh, the agony!`, `No goal! It stays out!`),
  pens: a(.6, 6, `Nothing could separate them. It's going to penalties!`),
  forty: a(.3, 2, `It's out for a forty-five.`, `Last touch off the defender. That's a forty-five.`, `It came off a defender on the way out. Forty-five.`),
  sixty: a(.3, 2, `It's out for a sixty-five.`, `Last touch off the defender. That's a sixty-five.`, `It came off a defender on the way out. Sixty-five.`),
  hawk: a(.5, 4, `Was that over? They're going to Hawk-Eye!`, `The umpires aren't sure. Let's see what Hawk-Eye says.`, `Half the ground says yes, and the other half says no.`),
  ta: a(.8, 5, `Tá! It's a point!`, `It's over! The score stands!`),
  nil: a(.8, 5, `Níl! It's wide!`, `No score! It's just outside the post!`),
  go: a(.45, 2, `Quick thinking! He's taken the solo and go!`, `He doesn't wait for anybody. He's gone!`),
  injury: a(.25, 3, `There's a man down. The physio is on the way in.`, `{P}. He's taken a knock there.`, `He's in some bother. We'll give him a minute.`),
  sub: a(.25, 1, `There's a change on the way.`, `Fresh legs coming in.`),
  advance: a(.45, 3, `And it's brought forward fifty metres! That's a killer.`),
  backpass: a(.45, 3, `Back to the goalkeeper, and you can't do that. Free in.`),
  adv: a(.4, 2, `The arm is out. Advantage.`, `Play on, says the referee.`),
  advback: a(.3, 2, `Nothing came of it, so back we go for the free.`, `No advantage, so it's a free.`),
  hooter: a(.6, 4, `There goes the hooter! Next time it goes dead, that's it!`, `That's the hooter!`, `The hooter sounds! They play on until the ball goes dead!`, `There's the hooter now! This could be the last play!`),
  half: a(.4, 5, `And that's half-time.`, `The whistle goes, and that's half-time.`, `The referee blows it up, and they'll head for the dressing rooms.`, `That's the end of the first half.`),
  halfBlank: a(.3, 5, `Half-time, and we're still waiting for a score, would you believe.`),
  fullWin: a(.9, 6, `It's all over! {K} have won it!`, `There's the whistle! It's all over!`, `That's it! It's finished!`),
  fullCup: a(1, 7, `It's all over! They've done it! The cup is theirs!`, `There's the whistle! Champions! Listen to that!`),
  fullDraw: a(.7, 6, `It's all over, and there's nothing between them!`, `They finish level! We'll have to do it all again!`),
  fullPens: a(1, 6, `They've won it on penalties! Scenes here!`),
  shot: a(.6, 2, `{P}! He's going for goal!`, `He's going for it!`, `He has a go!`, `{P}! He's having a crack at it!`, `He pulls the trigger!`),
  shotTwo: a(.45, 1, `He's thinking about two here.`, `Outside the arc. He has a look.`, `He's lining one up from distance.`),
  kickout: a(.25, 0, `The kick-out is a long one.`, `Kick-out to come. Watch the movement.`, `They'll want to win this kick-out.`, `The goalkeeper takes a look at his options.`, `Everybody is pushing up on this kick-out.`),
  puckout: a(.25, 0, `The puck-out is a long one.`, `Puck-out to come. They're bunching under it.`, `They'll want to win this puck-out.`, `The goalkeeper takes a look at who's free.`, `Everybody is pushing up on this puck-out.`),
  step: a(.55, 2, `{P}. Oh, he's sold him the dummy!`, `Lovely sidestep, and he's away!`, `{P}. He's left him for dead!`, `He sent him the wrong way entirely!`, `{P}. A little shimmy, and he's gone!`, `Oh, he's left him standing!`, `{P}. That's lovely footwork!`, `He went one way, and the defender went the other!`),
  first: a(.4, 2, `And that's the first score of the day.`, `They're off the mark.`, `That settles the nerves. The first score is on the board.`),
  press: a(.4, 4, `{C}. They've changed things. They're pressing high, and going forward early.`, `They've changed things. They're pressing high, and going forward early.`),
  drop: a(.35, 4, `{C}. They've a lead to mind now, and they're dropping back.`, `They've a lead to mind now, and they're dropping back.`),
  oneTwo: a(.4, 1, `Lovely give and go.`, `One-two, and he's away.`, `Give it, and go again. That's how you do it.`, `He gets it straight back. Lovely stuff.`, `They're playing it around in triangles here.`, `In and out of the tackle, and he has it back.`),
  ground: a(.5, 1, `He pulls on it first time!`, `Ground hurling! You don't see enough of that.`, `He lets fly on the ground!`, `No time to lift it, so he pulls!`),
  has: a(.2, 0, `{P}.`, `{P}. Looks up.`, `{P}. He has a bit of time here.`, `{P}. He carries it forward.`, `{P}. He's looking around him.`, `{P}. Good hands.`, `{P}. He's plenty of time on it.`, `{P}. He wants somebody to run off him.`, `{P}. He turns, and he goes again.`, `{P}. He keeps his head up.`, `{P}. Calling for a man to show.`, `{P}. He's always available for the ball.`, `{P}. He slows it down a little.`, `{P}. He's covered some ground today.`),
  hasNobody: a(.2, 0, `He looks up, and moves it on.`, `Patient stuff.`, `They're keeping it well.`, `Nice and tidy.`, `They're happy to hold on to it for now.`, `He gives it, and he goes for the return.`, `Good movement off the ball there.`, `They work it from side to side.`, `Nobody is forcing it. They'll wait for the opening.`, `He has support on either side of him.`),
  hasBack: a(.2, 0, `{P}. Out from the back.`, `They build from the back.`, `{P}. In no hurry.`, `He'll bring it out himself.`, `They'll start again from deep.`, `{P}. He's looking for an outlet.`, `They're under no pressure back here.`, `{P}. He brings it out of defence.`, `Plenty of bodies back, and they work it clear.`, `{P}. He wants to get it moving.`),
  hasMid: a(.25, 0, `{P}. Through the middle.`, `He drives into the space.`, `{P}. Looking for options.`, `They're through the middle third.`, `{P}. Up around the middle of the field.`, `They're crossing the halfway line now.`, `{P}. He's running at them.`, `There's grass in front of him here.`, `{P}. Picking his pass.`, `The two half-back lines are pushing up.`),
  hasNear: a(.4, 0, `{P}. Inside the forty-five now.`, `They're probing for a way in.`, `{P}. He takes his man on.`, `Working it across the arc, looking for the gap.`, `There's a chance here.`, `{P}. He's thinking about a shot.`, `The defence is getting back in numbers.`, `{P}. He's within range from here.`, `They're one pass away from an opening.`),
  hasClose: a(.65, 1, `{P}! Close to goal!`, `This is dangerous!`, `{P}! He has a sight of it!`, `He's in! He's in here!`, `They're in trouble at the back!`, `{P}! He's in behind the cover!`, `They have to get a tackle in here!`),
  hasSide: a(.25, 0, `{P}. Out by the sideline.`, `He's hemmed in on the wing.`, `{P}. Hugging the line.`, `He keeps it in play, just about.`, `{P}. He's running out of room out there.`, `They're working it up the wing.`),
  wins: a(.3, 0, `{P}. He wins the break.`, `He gathers the breaking ball.`, `First to it.`, `{P}. He's first to the loose ball.`, `{P}. He gets down on it, and he has it.`, `{P}. He mops that one up.`, `He reads it well, and he picks it up.`),
  scramble: a(.6, 1, `It's loose! It's anybody's ball!`, `Bodies everywhere!`, `It won't break for anyone!`, `Now, who wants it? It's there to be won!`, `It's bobbling around in there!`, `There's three or four of them after it!`),
  tight: a(.6, 1, `There's only a kick of the ball in it, and time is nearly up.`, `You couldn't leave your seat now.`, `The next score could win it.`, `Level, with the clock running down. This is what it's all about.`),
  done: a(.35, 1, `They can see the finish line from here.`, `It'd take a miracle now.`),
  // ---- compromise rules, Ireland against Australia. Kept in a file of its own (packOf), so that nobody else has to fetch it
  irGoal: a(1, 5, `{P}! Goal! That's worth six!`, `It's in the back of the net, and that's six points!`, `{P}! He goes for the big one, and he gets it! Six points!`, `It's a goal! A six-pointer! Listen to the noise!`, `Six points in one go! What a finish!`, `A goal for {K}, and it's worth six!`),
  irOver: a(.55, 3, `{P}. That's an over. Three points!`, `Over the bar, and that's worth three!`, `{P}. He'll take the three points.`, `Three more for {K}!`, `{P}. A fine strike, and it's an over!`, `The red flag goes up. Three points.`, `It's an over! Three go on the board.`, `He's kicked it over, and that's three.`),
  irFar: a(.75, 3, `{P}! From a long way out! Three points!`, `What a kick! It carries over the bar for three!`),
  irFree: a(.35, 3, `{P}. The free is good, and it's three points.`, `Straight over from the free, and that's three more.`),
  irBehind: a(.35, 2, `{P}. It's only a behind. One point.`, `It's gone the wrong side of the big post. Just a behind.`, `That's a behind. He wanted more than one from that.`, `{P}. He's pulled it a little, but it's worth one.`, `The white flag goes up, and it's a behind.`, `Not quite straight enough. They'll have to settle for one.`),
  irRushed: a(.35, 2, `It's rushed over the line for a behind.`, `They've put it through themselves. One point is better than six.`),
  irHeld: a(.6, 2, `{P}. He's wrapped him up!`, `He's caught him with the ball! He has to get rid of it!`, `{P}. Both arms around him, and he's going nowhere!`, `What a tackle! He has him held!`, `He's grabbed, and he has to let it go!`, `{P}. He's got a good hold of him!`),
  irHolding: a(.45, 2, `Holding the ball! Free the other way!`, `He had his chance to get rid of it. That's holding the ball.`, `He held on to it, and the referee gives the free.`),
  irHands: a(.35, 2, `That's the seventh hand pass, and you're only allowed six. Free out.`, `Too many hand passes in a row. Somebody had to kick it.`),
  irShort: a(.35, 2, `The kick-out hasn't made the forty-five. That's a free in.`, `It has to travel past the forty-five, and it didn't.`),
  irUp: a(.45, 2, `Back to the middle we go, and up goes the ball.`, `Up it goes again in the middle of the field.`, `They throw it up again, and everybody wants it.`),
  irQ1: a(.4, 5, `There's the whistle, and that's the end of the first quarter.`, `That's quarter-time.`), irQ3: a(.4, 5, `And that's three-quarter time. One quarter left to play.`, `The third quarter is over.`),
  irS2: a(.6, 3, `And we're off again in the second quarter!`, `The second quarter is under way!`), irS3: a(.6, 3, `The third quarter is under way!`, `The rest is over. Here we go for the third quarter!`), irS4: a(.7, 3, `Into the last quarter now, and away we go!`, `The last quarter! Eighteen minutes left to play!`),
  irMTackle: b(1, `You have to move the ball before he gets his arms around you. That tackle is new to the Irish lads.`, `Look at the tackling. You'd never get away with that in a Gaelic match.`),
  irMBall: b(1, `The round ball suits the Irish, and the tackling suits the Australians. That's what makes it a contest.`),
  irMBehind: b(1, `They're kicking too many behinds. That's one point when it could have been three.`, `All those behinds are no good to you. They need to straighten up.`),
  // ---- the analyst, who names nobody
  mWon: b(3, `That all came from the turnover. Somebody worked awful hard to win that ball back.`, `Look at who won the ball back. He'll get no credit, but he should.`, `He won that ball himself, and he finished it himself.`),
  mPass: b(3, `The pass made it. He put it on a plate for him.`, `Watch the delivery in. That's what did the damage.`, `Lovely hands. He drew his man, and gave it at the right time.`, `That's good, patient play. They waited for the gap.`, `Two men went to him, and he found the one who was free.`),
  mGoal: b(3, `The goalkeeper had no chance with that.`, `You give a man that much room, and he'll punish you.`, `That's a finish you'd be proud of.`, `The full back will have nightmares about that one.`, `They were asleep at the back, and they paid for it.`, `That could be the score that wins the match.`),
  mRun3: b(3, `That's three in a row. The other crowd badly need a score.`, `Three without reply. Somebody has to stop the bleeding.`),
  mRun5: b(3, `That's five on the trot. They're running away with it.`, `They can't lay a hand on them at the minute.`),
  mHot: b(3, `He's having some day for himself.`, `They cannot get near him. I'd be putting a different man on him.`, `He's on fire. Just give him the ball.`),
  mClear: b(3, `They're pulling well clear now.`, `It's hard to see a way back from here.`),
  mClose: b(3, `Now it's a match.`, `They've got their tails up. You can hear the crowd getting behind them.`),
  mMiss2: b(3, `That's the second one he's missed. He'll be annoyed with himself.`, `He's snatching at them. He needs to settle.`),
  mMiss3: b(3, `Somebody else should take the next one.`, `He needs to look for the pass. It's not his day.`),
  mWide: b(2, `That was the wrong option. There was a man free inside.`, `Good chance, that. You have to take those.`, `He was off balance. He rushed it.`, `He had more time than he thought. He could have settled himself.`, `Right idea, but the strike let him down.`),
  mSave: b(3, `That's as good as a goal for them.`, `He stood up tall, and he made himself big. Super keeping.`, `You could see him reading that one from the second it left him.`),
  mPoss: b(1, `One side has had most of the ball here. The other crowd are chasing shadows.`, `They're keeping the ball very well. It's tiring to play against that.`, `You can't score if you haven't got the ball. They need to get on it.`),
  mWides: b(1, `There's an awful lot of wides. You don't win matches like that.`, `They've had enough of the ball to be further ahead. It's the wides.`),
  mKick: b(1, `They're in big trouble on their own kick-outs. They'll have to go short.`, `The kick-outs are where this match is being won.`),
  mPuck: b(1, `They're in big trouble on their own puck-outs. They have to find another way.`, `The puck-outs are where this match is being won.`),
  mSharp: b(1, `They've hardly missed. That's very sharp shooting.`, `They're making every chance count.`),
  mTurn: b(1, `Too many turnovers. They're giving away cheap ball.`, `Mind the ball. It's that simple. They keep coughing it up.`, `They're running into tackles, and losing it every time.`),
  mFrees: b(1, `The free count is climbing. The manager won't like that.`, `They have to tackle with their feet, and stop reaching in.`, `Too many cheap frees. You can't be handing out scores.`),
  mKeeper: b(1, `Only for the goalkeeper, this would be over.`, `That goalkeeper is keeping them in the match.`, `He's having a great day between the posts. They'll have to go around him.`),
  mTwos: b(1, `They have to push out to the arc. You can't keep giving up two-pointers.`, `Somebody has to get out and close down that shooter. Those twos are killing them.`),
  mRain: b(1, `It's fierce greasy out there. Get your body behind the ball.`, `On a day like this, you kick the ball in low and let it skid.`),
  mCup: b(1, `Nobody remembers who lost a final. You can see it in their faces.`, `The occasion gets to some players. It lifts others.`),
  mTight: b(1, `This is where the fitness work shows.`, `Cool heads now. No silly frees.`, `I can hardly watch.`, `The next mistake could decide it.`),
  mHalfTight: b(3, `There's nothing in it. It's all to play for in the second half.`, `It'll come down to who wants the dirty ball.`),
  mHalfBig: b(3, `They need something big from that dressing room.`, `If they don't get the first score after the break, it's over.`),
  mFullTight: b(3, `You couldn't take your eyes off that. What a match.`, `There was only a kick of the ball in it. Hard luck on the losers.`),
  mFullBig: b(3, `They were well worth it in the end.`, `They were better all over the field. No complaints.`),
  mCupWon: b(4, `The cup is going home with them, and there won't be a cow milked for a week.`),
  // ---- the coach on the training ground, who is the analyst again
  cPass: b(3, `That's a pass. Well done.`, `Good work. You've got the hang of that one.`, `That's the standard. On to the next one.`),
  cPerfect: b(3, `Not one miss. You couldn't do it any better.`, `Perfect. Every single one of them.`),
  cAll: b(4, `That's every drill passed. You're ready for a match now.`),
  cNot: b(3, `Not this time. Have another go, and take your time.`, `You're not far off it. Go again.`),
  cOne: b(2, `Yes, that's the way to do it.`, `Good. Do exactly the same again.`, `Lovely. That's just what we want.`, `That's much better.`, `Well done. Keep that going.`),
  cLast: b(2, `This is the last one. You need it.`),
} satisfies Record<string, Say>;
export type Key = keyof typeof LINES;
/** Which extra file a kind of line is kept in: say-rules.bin for compromise rules, and nothing for the lines every match needs. */
export const packOf = (key: string): 'rules' | '' => (/^ir[A-Z]/.test(key) ? 'rules' : '');
/** The two sides in compromise rules. Every {K} line is recorded for them as well, in the same file. */
export const NATIONS = ['Ireland', 'Australia'];
/** The words of the score: "Kerry", "one goal and", "twelve points". */
export const GOALS = ['', 'One goal and', 'Two goals and', 'Three goals and', 'Four goals and', 'Five goals and', 'Six goals and'];
const N = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four', 'twenty-five', 'twenty-six', 'twenty-seven', 'twenty-eight', 'twenty-nine', 'thirty', 'thirty-one', 'thirty-two', 'thirty-three', 'thirty-four', 'thirty-five'];
const TENS = ['', '', '', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
for (let n = N.length; n < 100; n++) N.push(TENS[Math.floor(n / 10)] + (n % 10 ? '-' + N[n % 10] : '')); N.push('a hundred');
/** No county gets past this, so the rest are in a file of their own, say-totals.bin. */
export const COMMON = 35;
export const POINTS = N.map((w, i) => `${w[0].toUpperCase() + w.slice(1)} point${i === 1 ? '' : 's'}`);

/** How the broadcast opens, for a ground we have been to. */
export const welcomeTo = (ground: string) => `You're very welcome to ${/Grounds$/.test(ground) ? 'the ' : ''}${ground}.`;

/** A line in the order it is spoken: words, and the names that go between them. */
export type Bit = { who: 'P' | 'C' | 'O' } | { say: string };
export const bits = (line: string): Bit[] => line.split(/(\{[PCO]\}[.!,]?)/).map(s => s.trim()).filter(s => s && !/^[.!,]$/.test(s)).map(s => (/^\{/.test(s) ? { who: s[1] as 'P' } : { say: s }));
/** How a recorded piece is found: who says it, and the words. */
export const idOf = (v: 0 | 1, words: string) => `${v}|${words}`;
