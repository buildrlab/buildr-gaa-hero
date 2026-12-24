// Test bench: plays computer v computer to a chosen moment and renders it. window.go(seconds, opts) steps on.
import * as THREE from 'three';
import { Match } from '../src/sim/match';
import { capture, newFrame } from '../src/game/frame';
import { World, loadAssets, type CamMode } from '../src/render/world';
const q = new URLSearchParams(location.search), g = (k: string, d: string) => q.get(k) ?? d;
const R = new THREE.WebGLRenderer({ antialias: g('aa', '1') === '1', preserveDrawingBuffer: true }); R.setSize(innerWidth, innerHeight); R.setPixelRatio(+g('dpr', '1')); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; document.body.append(R.domElement);
const t0 = performance.now(), A = await loadAssets(), code = g('code', 'football') as 'football';
const m = new Match({ code, home: g('home', 'kerry'), away: g('away', 'mayo'), seed: +g('seed', '5'), halfSecs: 300, level: 'hard', human: [false, false], wind: { x: 1, z: 1 }, wet: g('w', 'sunny') === 'rain' ? 1 : 0, extraTime: false, hawkeye: true });
const names = [0, 1].map(s => m.line[s].map(i => m.panels[s][i].name)) as [string[], string[]];
const W = new World(A, { home: m.o.home, away: m.o.away, ground: g('ground', 'croke'), weather: g('w', 'sunny') as 'sunny', code, quality: +g('q', '1') as 1, names, seed: 3, wind: m.o.wind }); W.mode = g('cam', 'broadcast') as CamMode; W.resize(innerWidth, innerHeight);
const f = newFrame(); const w = window as any; Object.assign(w, { m, W, f, R, THREE, setup: performance.now() - t0 });
w.run = (s: number, until?: (m: Match) => boolean) => { const n = Math.round(s * 60); for (let i = 0; i < n; i++) { m.step(); if (m.phase === 'break') m.resume(); if (until && until(m)) break; } };
w.draw = (dt = 1 / 60, warm = 0) => { for (let i = 0; i < warm; i++) { m.step(); capture(m, f); (W as any).poseAll(f, 1 / 60); } capture(m, f); if (warm) W.snap(f, 0); W.render(R, f, dt, 0); };
w.shot = (dt?: number, warm?: number) => { w.draw(dt, warm); return R.domElement.toDataURL('image/jpeg', .9); };
w.near = (i: number, d: number, yaw = .6, h = 1.3, fov = 30, warm = 0) => { W.lod = () => { for (const b of W.bodies) b.mesh.geometry = b.lods[0]; }; W.override = () => { const p = W.bodies[i].an.p, a = f.p[i * 15 + 5] + yaw; W.cam.position.set(p[0] + Math.cos(a) * d, h, p[2] + Math.sin(a) * d); W.look.set(p[0], 1, p[2]); W.cam.fov = fov; W.cam.updateProjectionMatrix(); W.cam.lookAt(W.look); }; return w.shot(1 / 60, warm); };
w.view = (x: number, y: number, z: number, tx: number, ty: number, tz: number, fov = 50) => { W.override = () => { W.cam.position.set(x, y, z); W.look.set(tx, ty, tz); W.cam.fov = fov; W.cam.updateProjectionMatrix(); W.cam.lookAt(W.look); }; return w.shot(1 / 60, 0); };
w.run(+g('t', '20')); w.draw(1 / 60, 30); W.stadium.drawBoard('CIARRAÍ', 'MAIGH EO', '1-08', '0-11', '24:10'); w.draw(1 / 60, 0); w.__ready = true;
