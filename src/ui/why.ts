// What the referee's calls and the words of each game mean, for somebody who has never seen it. A call is explained the first two times it comes up.
import type { Code } from '../data/teams';
type Table = Record<string, string>;
const GAELIC: Table = {
  'foul:steps': 'Four steps is the most, and then he has to play the ball', 'foul:pull': 'He held his man', 'foul:push': 'A push is a foul, but a shoulder to the side is not', 'foul:charge': 'Only a shoulder to the side is allowed',
  'foul:square': 'He was in the small rectangle in front of goal before the ball was', adv: 'A foul, but the game goes on while that helps them', advback: 'That came to nothing, so they get the free after all', 'card:yellow': 'A second yellow card puts him off', 'card:red': 'He is off, and nobody comes on for him',
  penalty: 'One kick, with only the goalkeeper to beat',
};
const WHY: Record<Code, Table> = {
  football: { ...GAELIC, 'foul:tackle': 'Only the ball may be played, with an open hand', '45': 'A defender put it over the end line. Free kick from 45 metres out', two: 'Kicked from outside the big arc', mark: 'He caught a long kick cleanly, so he may take a free kick', go: 'He was fouled, and ran on without waiting to kick it', advance: 'Somebody got in the way of a quick free, so it moves forward',
    'foul:three up': 'Each team must keep three men in the other half', 'foul:four back': 'Each team must keep four men in its own half', back: 'He may only take it back inside the large rectangle, or past halfway', hooter: '' },
  hurling: { ...GAELIC, 'foul:tackle': 'He hit the man and not the ball', 'foul:steps': 'Four steps with the ball in the hand is the most', penalty: 'One strike, with only the goalkeeper to beat', '45': 'A defender put it over the end line. Free from 65 metres out' },
  rules: { mark: 'He caught a long kick cleanly, so nobody may tackle him', behind: 'Between a tall post and a short one', 'foul:hands': 'After six hand passes, somebody has to kick it', 'foul:short': 'A kick-out has to pass the 45 metre line', 'foul:holding': 'He was tackled, and did not get rid of it', 'foul:high': 'Tackle between the shoulders and the thighs', penalty: 'One kick, with only the goalkeeper to beat' },
  afl: { mark: 'He caught a long kick cleanly, so nobody may tackle him', behind: 'Beside the tall posts, or touched on the way', ballup: 'Nobody could get it out, so the umpire starts again', boundary: 'It went out, and the umpire throws it back in', fifty: 'They held up the kick, so it moves 50 metres forward', 'foul:holding': 'He was tackled, and did not get rid of it', 'foul:steps': 'Bounce it, or touch it on the ground, every 15 metres', 'foul:high': 'Tackle below the shoulders', 'foul:push': 'He was pushed from behind', wide: 'A kick has to bounce before it goes out' },
};
/** What a call means, or nothing if it speaks for itself. */
export const why = (code: Code, type: string, how = '') => WHY[code][type === 'foul' || type === 'card' ? `${type}:${how}` : type] ?? '';

/** Why your own shot missed, and what to do about it: a man on him, too far out, too tight an angle, or no reason at all. */
export const MISSED = ['', 'He had a man on top of him. Pass to a free man first, and let him shoot', 'That was a long way out. Get closer before you shoot', 'That was a very tight angle. Get in front of the posts before you shoot', 'Only unlucky. That was a good time to shoot'];
/** Words worth knowing, for the page about how to play. */
export const words = (code: Code): [string, string][] => {
  const score: [string, string] = ['1-09', 'One goal and nine points, which is 12 in all. It beats 0-11. On the screen, the 12 is in brackets.'], solo = (t: string): [string, string] => ['Solo', t];
  return code === 'football' ? [score, solo('Drop the ball on your foot and kick it back up to yourself. Your man does this by himself as he runs.'), ['Kick-out', 'After a score or a wide, the goalkeeper kicks the ball back into play.'], ['Free', 'A free kick, for a foul. The solo and go is a quick one: run on with the ball.'], ['45', 'A free kick from 45 metres, when a defender puts the ball over the end line.'], ['Black card', 'Ten minutes off, for pulling a man down on purpose.']]
    : code === 'hurling' ? [score, solo('Run with the ball balanced on the stick, which is called a hurley.'), ['Puck-out', 'After a score or a wide, the goalkeeper strikes the ball back into play.'], ['Free', 'A free strike, for a foul.'], ['Ruck', 'Men from both sides over a ball on the ground. Keep tapping to win it.'], ['65', 'A free from 65 metres, when a defender puts the ball over the end line.'], ['Sideline cut', 'The ball is struck off the ground from where it went out.']]
    : code === 'rules' ? [['1.2.3', 'One goal, two overs and three behinds, which is 15 in all.'], ['Mark', 'A clean catch from a long kick. Nobody may tackle you, and you get a free kick.'], ['Behind', 'Between a tall post and a short one, for one point.'], ['Yellow card', 'Ten minutes off.']]
    : [['2.5', 'Two goals and five behinds, which is 17 in all.'], ['Mark', 'A clean catch from a long kick. Nobody may tackle you, and you get a free kick.'], ['Behind', 'Beside the tall posts, for one point.'], ['Ball-up', 'Nobody can get the ball out, so the umpire bounces or throws it up.'], ['Holding the ball', 'You were tackled and did not get rid of it. Free kick to the other side.']];
};
