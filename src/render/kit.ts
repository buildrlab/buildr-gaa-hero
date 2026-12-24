// Draws jerseys, shorts and socks. The county badge is an invented shield and there are no sponsors, so nothing here copies a real crest.
import * as THREE from 'three';
import type { Kit } from '../data/teams';
const S = 512, H = S / 2;

function pattern(x: CanvasRenderingContext2D, k: Kit, ox: number, oy: number, w: number, h: number, sleeve = false) {
  x.save(); x.beginPath(); x.rect(ox, oy, w, h); x.clip(); x.fillStyle = sleeve && k.sleeve ? k.sleeve : k.a; x.fillRect(ox, oy, w, h); x.fillStyle = k.b;
  const bar = (y: number, t: number, c = k.b) => { x.fillStyle = c; x.fillRect(ox, oy + h * y, w, h * t); };
  if (sleeve) { if (k.pattern === 'sleeves' && !k.sleeve) { x.fillRect(ox, oy, w, h); } if (k.pattern === 'hoops') { bar(.1, .28); bar(.6, .26, k.c); } if (k.pattern === 'shoulders' || k.pattern === 'plain') { bar(0, .07); bar(.12, .035); } if (k.pattern === 'stripes') for (let i = 0; i < 4; i++) x.fillRect(ox + w * (i * .25 + .06), oy, w * .12, h); if (k.pattern === 'halves') bar(0, .35); bar(0, k.pattern === 'shoulders' || k.pattern === 'plain' ? .045 : .15, k.collar); bar(k.pattern === 'hoop' ? .28 : -1, .22); x.restore(); return; }
  switch (k.pattern) {
    case 'hoop': bar(.36, .15); break;
    case 'chest': bar(.27, .2); break;
    case 'hoops': bar(.05, .15); bar(.34, .15, k.c ?? k.b); bar(.64, .15); break;
    case 'stripes': for (let i = 0; i < 6; i++) x.fillRect(ox + w * (i / 6 + .045), oy, w * .08, h); break;
    case 'thirds': bar(0, .3); if (k.c && k.c !== k.a) bar(.62, .38, k.c); break;
    case 'halves': { x.fillStyle = k.b; x.beginPath(); x.moveTo(ox, oy + h * .62); x.lineTo(ox + w, oy + h * .5); x.lineTo(ox + w, oy + h); x.lineTo(ox, oy + h); x.fill(); break; }
    case 'shoulders': { x.beginPath(); x.moveTo(ox, oy); x.lineTo(ox + w, oy); x.lineTo(ox + w, oy + h * .2); x.quadraticCurveTo(ox + w * .72, oy + h * .11, ox + w * .62, oy); x.lineTo(ox + w * .38, oy); x.quadraticCurveTo(ox + w * .28, oy + h * .11, ox, oy + h * .2); x.fill(); break; }
    case 'vee': { const V = (y: number, t: number, c: string) => { x.fillStyle = c; x.beginPath(); x.moveTo(ox, oy + h * y); x.lineTo(ox + w * .5, oy + h * (y + .42)); x.lineTo(ox + w, oy + h * y); x.lineTo(ox + w, oy + h * (y + t)); x.lineTo(ox + w * .5, oy + h * (y + t + .42)); x.lineTo(ox, oy + h * (y + t)); x.fill(); }; if (k.c) V(-.02, .21, k.c); V(k.c ? .02 : 0, k.c ? .13 : .2, k.b); break; }
    case 'chevrons': for (let i = 0; i < 3; i++) { const y = .1 + i * .19; x.beginPath(); x.moveTo(ox, oy + h * y); x.lineTo(ox + w * .5, oy + h * (y + .2)); x.lineTo(ox + w, oy + h * y); x.lineTo(ox + w, oy + h * (y + .09)); x.lineTo(ox + w * .5, oy + h * (y + .29)); x.lineTo(ox, oy + h * (y + .09)); x.fill(); } break;
    case 'sash': x.beginPath(); x.moveTo(ox, oy + h * .15); x.lineTo(ox + w * .2, oy); x.lineTo(ox + w, oy + h * .7); x.lineTo(ox + w * .8, oy + h * .85); x.fill(); break;
    default: x.globalAlpha = .16; for (let i = 0; i < 9; i++) x.fillRect(ox + w * i / 9, oy, w / 40, h); x.globalAlpha = 1;
  }
  // side panels and a faint woven sheen
  x.globalAlpha = .13; x.fillStyle = '#000'; x.fillRect(ox, oy + h * .5, w * .06, h * .5); x.fillRect(ox + w * .94, oy + h * .5, w * .06, h * .5); x.globalAlpha = 1; x.restore();
}
const outline = (x: CanvasRenderingContext2D, s: string, px: number, py: number, fill: string, edge: string, lw: number, max = 999) => { x.lineJoin = 'round'; x.lineWidth = lw; x.strokeStyle = edge; x.strokeText(s, px, py, max); x.fillStyle = fill; x.fillText(s, px, py, max); };
const lum = (c: string) => { const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return v[0] * .3 + v[1] * .59 + v[2] * .11; };

export function kitTexture(k: Kit, num: number, word: string, plain = false, bare = false): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d')!; x.textAlign = 'center'; x.textBaseline = 'middle';
  pattern(x, k, 0, 0, H, H); pattern(x, k, H, 0, H, H); pattern(x, k, 0, S * .52, H, S * .22, true);
  const dark = lum(k.num) < 120, edge = k.pattern === 'plain' || k.pattern === 'shoulders' || k.pattern === 'sleeves' ? k.a : dark ? '#ffffff' : '#101318';
  x.fillStyle = k.collar; x.fillRect(S * .84, S * .84, S * .16, S * .16); // a plain patch, for the band round the neck
  if (bare) { x.font = `900 ${num > 9 ? 132 : 146}px "Arial Narrow", Arial, sans-serif`; outline(x, String(num), H * 1.5, H * .5, k.num, edge, 10, H * .5); } // Aussie rules: a big number on the back and nothing else
  else if (!plain) {
    // front: invented shield, county name in Irish, small number
    const bx = H * .7, by = H * .235; x.fillStyle = k.b === k.a ? '#ddd' : k.b; x.beginPath(); x.moveTo(bx - 9, by - 11); x.lineTo(bx + 9, by - 11); x.lineTo(bx + 9, by + 3); x.quadraticCurveTo(bx + 8, by + 10, bx, by + 14); x.quadraticCurveTo(bx - 8, by + 10, bx - 9, by + 3); x.fill(); x.strokeStyle = k.num; x.lineWidth = 1.6; x.stroke(); x.fillStyle = k.a; x.fillRect(bx - 1.5, by - 8, 3, 18); x.fillRect(bx - 7, by - 2, 14, 3);
    x.font = `800 ${word.length > 10 ? 19 : word.length > 7 ? 23 : 28}px "Arial Narrow", Arial, sans-serif`; outline(x, word.toUpperCase(), H * .5, H * .43, k.num, edge, 5, H * .4); x.font = '800 24px Arial, sans-serif'; outline(x, String(num), H * .31, H * .25, k.num, edge, 4);
    x.font = '900 118px "Arial Narrow", Arial, sans-serif'; outline(x, String(num), H * 1.5, H * .49, k.num, edge, 9); x.font = '700 15px Arial, sans-serif'; outline(x, word.toUpperCase(), H * 1.5, H * .205, k.num, edge, 3, H * .34);
  }
  // shorts: body colour, side stripe, hem, number
  const sx = S * .51, sy = S * .52, sw = S * .48, sh = S * .22; x.fillStyle = k.shorts; x.fillRect(sx - 4, sy - 4, sw + 8, sh + 8); x.fillStyle = k.shortsTrim; for (const u of [0, .47, .94]) x.fillRect(sx + sw * u, sy, sw * .06, sh); x.fillRect(sx, sy + sh * .92, sw, sh * .08);
  // socks: three hoops at the top
  x.fillStyle = k.socks; x.fillRect(0, S * .755, H, S * .245); x.fillStyle = k.hoop; x.fillRect(0, S * .765, H, S * .022); x.fillRect(0, S * .8, H, S * .016); x.fillRect(0, S * .828, H, S * .01);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
/** A flat picture of the jersey and shorts for the menus. */
export function kitPicture(k: Kit, word: string, w = 220, bare = false): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 220; c.height = 250; c.style.width = w + 'px'; const x = c.getContext('2d')!; const body = () => { x.beginPath(); x.moveTo(62, 22); x.quadraticCurveTo(110, 44, 158, 22); x.lineTo(172, 30); x.lineTo(168, 176); x.quadraticCurveTo(110, 186, 52, 176); x.lineTo(48, 30); x.closePath(); }; const sl = (s: number) => { x.beginPath(); x.moveTo(110 + s * 50, 23); x.quadraticCurveTo(110 + s * 80, 32, 110 + s * 90, 50); x.lineTo(110 + s * 104, 104); x.lineTo(110 + s * 72, 113); x.lineTo(110 + s * 59, 70); x.closePath(); };
  if (!bare) for (const s of [-1, 1]) { x.save(); sl(s); x.clip(); pattern(x, k, s < 0 ? 4 : 158, 22, 58, 92, true); x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, 0, 220, 250); x.restore(); }
  x.save(); body(); x.clip(); pattern(x, k, 46, 20, 128, 164); const g = x.createLinearGradient(46, 0, 174, 0); g.addColorStop(0, 'rgba(0,0,0,.28)'); g.addColorStop(.3, 'rgba(255,255,255,.1)'); g.addColorStop(.7, 'rgba(255,255,255,.02)'); g.addColorStop(1, 'rgba(0,0,0,.3)'); x.fillStyle = g; x.fillRect(40, 10, 140, 190); x.restore(); x.lineWidth = 7; x.strokeStyle = k.collar; x.beginPath(); x.moveTo(64, 24); x.quadraticCurveTo(110, 48, 156, 24); x.stroke();
  x.textAlign = 'center'; x.font = `800 ${word.length > 10 ? 13 : 17}px "Barlow Condensed", Arial`; if (!bare) outline(x, word.toUpperCase(), 110, 104, k.num, k.pattern === 'plain' || k.pattern === 'shoulders' ? k.a : lum(k.num) < 120 ? '#fff' : '#101318', 4); x.fillStyle = k.shorts; x.beginPath(); x.moveTo(58, 188); x.lineTo(162, 188); x.lineTo(172, 244); x.lineTo(116, 246); x.lineTo(110, 214); x.lineTo(104, 246); x.lineTo(48, 244); x.closePath(); x.fill(); x.strokeStyle = k.shortsTrim; x.lineWidth = 4; x.beginPath(); x.moveTo(60, 190); x.lineTo(51, 243); x.moveTo(160, 190); x.lineTo(169, 243); x.stroke(); return c;
}
