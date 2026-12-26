import { describe, expect, it } from 'vitest';
import { Aloud, spoken } from '../src/audio/aloud';
import { Commentary } from '../src/audio/commentary';

describe('advice read out loud', () => {
  it('says what is on the screen, without tags or signs', () => {
    expect(spoken('Your free. Press <kbd>L</kbd> to go for a point, or <kbd>Space</kbd> to pass')).toBe('Your free. Press L to go for a point, or Space to pass');
    expect(spoken('<h2>Wide</h2><p>James O’Connor</p><small></small>')).toBe('Wide. James O’Connor.');
    expect(spoken('Hold <kbd>←</kbd> &amp; press')).toBe('Hold left and press');
  });
  it('waits until the words stand still, and does not repeat them', () => {
    const said: string[] = [], A = new Aloud(new Commentary()); A.on = true; A.say = t => { said.push(t); };
    const run = (t: string, s: number) => { for (let i = 0; i < s * 60; i++) A.follow(t, 1 / 60); };
    run('Pass now', .1); run('Shoot', 1); run('', 1); run('Shoot', 2); run('Tackle him', 1); expect(said).toEqual(['Shoot', 'Tackle him']); run('', 16); run('Tackle him', 1); expect(said.length).toBe(3);
    A.on = false; run('Jump', 1); expect(said.length).toBe(3);
  });
  it('takes over what the commentators would have said in a drill', () => { const C = new Commentary(), said: string[] = []; C.aloud = { on: true, say: s => { said.push(s); } }; C.say('Kick it over the bar'); expect(said).toEqual(['Kick it over the bar']); });
});
