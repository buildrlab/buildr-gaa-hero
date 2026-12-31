// The big words on the match screen in Irish, for whoever chooses it. Only words that are certain: the rest stays in English, and so do the buttons, so that nobody is lost.
import type { Code } from '../data/teams';
/** Set from the settings. */
export const gaeilge = { on: false };
const WORDS: Record<string, string> = { 'Goal!': 'Cúl!', Point: 'Cúilín', 'Two points': 'Dhá phointe', Wide: 'Ar seachrán', Advantage: 'Buntáiste', 'Yellow card': 'Cárta buí', 'Red card': 'Cárta dearg', 'Black card': 'Cárta dubh', 'Full time': 'Deireadh an chluiche', Mark: 'Marc', Substitution: 'Ionadaí', Substitutions: 'Ionadaithe' }, FOOT: Record<string, string> = { Free: 'Cic saor', Penalty: 'Cic éirice' }, HURL: Record<string, string> = { Free: 'Poc saor', Penalty: 'Poc pionóis' };
/** The Irish for a heading, or nothing if it stays as it is. Aussie rules has no words of its own in Irish. */
export const inIrish = (t: string, code: Code): string => (!gaeilge.on || code === 'afl' ? '' : (code === 'hurling' ? HURL : FOOT)[t] ?? WORDS[t] ?? '');
