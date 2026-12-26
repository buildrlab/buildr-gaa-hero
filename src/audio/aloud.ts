// Reads the advice on the pitch out loud with the browser's own voice, for children and for anybody who can't read and play at the same time.
import type { Commentary } from './commentary';

const SIGNS: [RegExp, string][] = [[/←/g, ' left '], [/→/g, ' right '], [/↑/g, ' up '], [/↓/g, ' down '], [/◄ ►/g, 'left or right'], [/\bW A S D\b/g, 'the W, A, S and D keys'], [/A \/ D/g, 'A or D'], [/km\/h/g, 'kilometres an hour']];
/** What is on the screen, as it should be said: no tags, and signs as words. */
export function spoken(html: string): string {
  let t = html.replace(/<\/(h2|h3|p|div|small|b)>/g, '. ').replace(/<[^>]*>/g, '').replace(/&amp;/g, 'and').replace(/&[a-z#0-9]+;/g, ' '); for (const [a, b] of SIGNS) t = t.replace(a, b);
  return t.replace(/\s+/g, ' ').replace(/^[ .]+/, '').replace(/ ([.,!?])/g, '$1').replace(/([.!?,:])\.+/g, '$1').trim();
}

export class Aloud {
  on = false; vol = 1; private last = ''; private lastAt = -99; private want = ''; private wantT = 0; private t = 0; private spoke = false;
  constructor(private com: Commentary) {}
  static get can() { return typeof globalThis.speechSynthesis === 'object' && typeof globalThis.SpeechSynthesisUtterance === 'function'; }
  /** Says it now, over anything that is still being said. */
  say(text: string, done?: () => void) {
    if (!Aloud.can || !text) return; this.spoke = true; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); if (this.com.voice) { u.voice = this.com.voice; u.lang = this.com.voice.lang; } else u.lang = 'en-IE'; u.rate = 1.05; u.volume = this.vol; if (done) u.onend = done; speechSynthesis.speak(u); } catch { /* no speech here */ }
  }
  /** Leaves the browser's voice alone if it is the commentator's. */
  stop() { this.want = ''; if (!this.spoke) return; this.spoke = false; try { speechSynthesis.cancel(); } catch { /* fine */ } }
  /** Called with whatever advice is up. It is read once it has stood still for a moment, and the same words are not said twice in a row. */
  follow(html: string, dt: number) {
    this.t += dt; if (!this.on) return; const text = html ? spoken(html) : ''; if (text !== this.want) { this.want = text; this.wantT = 0; return; } this.wantT += dt;
    if (!text || this.wantT < .3) return; if (text === this.last && this.t - this.lastAt < 15) { this.lastAt = this.t; return; } this.last = text; this.lastAt = this.t; this.say(text);
  }
}
