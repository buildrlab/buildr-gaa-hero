// Films the highlights as they play, with the scores written on, into a video to keep or to send.
const KINDS = ['video/mp4;codecs=avc1.4d0028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
const kind = () => (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream ? '' : KINDS.find(k => MediaRecorder.isTypeSupported(k)) ?? '');
export const canFilm = () => !!kind();
/** The size of the picture: lying down or standing up like the screen it was seen on. */
export const filmSize = (w: number, h: number): [number, number] => (w >= h ? [1280, 720] : [720, 1280]);
/** Which part of the view fills the film without stretching it. */
export function cover(vw: number, vh: number, w: number, h: number): [number, number, number, number] { const k = Math.min(vw / w, vh / h), sw = w * k, sh = h * k; return [(vw - sw) / 2, (vh - sh) / 2, sw, sh]; }

export class Film {
  private c = document.createElement('canvas'); private x: CanvasRenderingContext2D; private rec: MediaRecorder; private bits: Blob[] = []; private done: Promise<Blob>;
  title = ''; line = '';
  constructor(private view: HTMLCanvasElement, sound: MediaStream | null) {
    [this.c.width, this.c.height] = filmSize(view.width, view.height); this.x = this.c.getContext('2d', { alpha: false })!; const s = this.c.captureStream(30); for (const t of sound?.getAudioTracks() ?? []) s.addTrack(t);
    this.rec = new MediaRecorder(s, { mimeType: kind(), videoBitsPerSecond: 7e6 }); this.rec.ondataavailable = e => { if (e.data.size) this.bits.push(e.data); }; this.done = new Promise(ok => { this.rec.onstop = () => ok(new Blob(this.bits, { type: kind().split(';')[0] })); }); this.rec.start(1000);
  }
  /** Straight after the game has drawn a picture, or there would be nothing left on the canvas to copy. */
  shot() {
    const { c, x, view } = this, w = c.width, h = c.height, u = Math.min(w, h) / 720; x.drawImage(view, ...cover(view.width, view.height, w, h), 0, 0, w, h);
    const g = x.createLinearGradient(0, h - 170 * u, 0, h); g.addColorStop(0, 'rgba(4, 14, 9, 0)'); g.addColorStop(1, 'rgba(4, 14, 9, .85)'); x.fillStyle = g; x.fillRect(0, h - 170 * u, w, 170 * u); x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    x.fillStyle = '#ffc93c'; x.font = `700 ${44 * u}px "Barlow Condensed", sans-serif`; x.fillText(this.title, 32 * u, h - 62 * u, w - 64 * u); x.fillStyle = '#f3f6f2'; x.font = `400 ${24 * u}px Barlow, sans-serif`; x.fillText(this.line, 32 * u, h - 28 * u, w - 64 * u);
    x.textAlign = 'right'; x.font = `800 ${32 * u}px "Barlow Condensed", sans-serif`; x.shadowColor = 'rgba(0, 0, 0, .6)'; x.shadowBlur = 8 * u; x.fillText('GAA Hero', w - 30 * u, 48 * u); x.shadowBlur = 0;
  }
  /** One picture, with the same words on it. */
  static picture(view: HTMLCanvasElement, title: string, line: string): Promise<Blob | null> { const p = Object.create(Film.prototype) as Film, c = document.createElement('canvas'), [w, h] = filmSize(view.width, view.height); c.width = w * 1.5; c.height = h * 1.5; Object.assign(p, { view, title, line, c, x: c.getContext('2d', { alpha: false }) }); p.shot(); return new Promise(ok => c.toBlob(ok, 'image/jpeg', .92)); }
  async stop(): Promise<Blob> { if (this.rec.state !== 'inactive') this.rec.stop(); const b = await this.done; for (const t of this.rec.stream.getVideoTracks()) t.stop(); return b; }
}
export const fileFor = (b: Blob, name: string) => new File([b], `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.${b.type.includes('jpeg') ? 'jpg' : b.type.includes('mp4') ? 'mp4' : 'webm'}`, { type: b.type });
