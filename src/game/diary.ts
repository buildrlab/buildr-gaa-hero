// A reminder for the calendar that is already on the phone or computer. The game itself can't ring anybody.
export interface Entry { id: string; title: string; text: string; /** When it starts. */ at: Date; mins: number; /** By the clock wherever they are, every week. */ weekly?: boolean; url: string }
const two = (n: number) => String(n).padStart(2, '0'), utc = (d: Date) => `${d.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, local = (d: Date) => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`;
const say = (t: string) => t.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
/** No line may be longer than 75 bytes. The rest goes on the next one, after a space. */
const fold = (l: string) => { const out: string[] = []; let cur = '', n = 0; for (const c of l) { const b = new TextEncoder().encode(c).length; if (n + b > 73) { out.push(cur); cur = ' '; n = 1; } cur += c; n += b; } return [...out, cur].join('\r\n'); };
export function calendar(e: Entry, now = new Date()): string {
  const w = e.weekly ? local : utc, end = new Date(+e.at + e.mins * 60000);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//GAA Hero//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:${e.id}@gaa-hero`, `DTSTAMP:${utc(now)}`, `DTSTART:${w(e.at)}`, `DTEND:${w(end)}`, ...(e.weekly ? ['RRULE:FREQ=WEEKLY'] : []), `SUMMARY:${say(e.title)}`, `DESCRIPTION:${say(`${e.text}\n${e.url}`)}`, `URL:${e.url}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${say(e.title)}`, 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
/** The next Monday at six in the evening, by their own clock. */
export function nextMonday(now: Date): Date { const d = new Date(now); d.setHours(18, 0, 0, 0); while (d.getDay() !== 1 || +d <= +now) d.setDate(d.getDate() + 1); return d; }
/** The next eight o'clock in the evening in Ireland, wherever they are. */
export function eightInIreland(now: Date): Date { const hour = (d: Date) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Dublin', hour: '2-digit', hourCycle: 'h23' }).format(d)), d = new Date(now); d.setUTCMinutes(0, 0, 0); do d.setTime(+d + 3600e3); while (hour(d) !== 20); return d; }
