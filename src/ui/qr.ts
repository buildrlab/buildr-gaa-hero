// The link to an online match as a square code, for a friend in the same room to scan.
import qrcode from 'qrcode-generator';
/** Black on white with a quiet border, which is what a phone's camera looks for. */
export function squareCode(text: string): string {
  const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(), edge = 4; let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + edge} ${y + edge}h1v1h-1z`;
  return `<svg class="qr" viewBox="0 0 ${n + edge * 2} ${n + edge * 2}" role="img" aria-label="A square code with the link to this match" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + edge * 2}v${n + edge * 2}H0z"/><path fill="#000" d="${d}"/></svg>`;
}
