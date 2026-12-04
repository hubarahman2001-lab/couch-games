/* © 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell. */
// ================= CORE: screen, players, sound, helpers =================
// Two players share one screen, split down the middle: Player 1 on the left, Player 2 on the right.
// Each player is { has, x, y (palm), tx, ty (fingertip), fist, shape, vx, vy }, whatever controls them
// (camera hands, touch/mouse, keyboard, or the test hook CG.sim).
'use strict';

const CG = {
  games: [], game: null, mode: null, names: ['Player 1', 'Player 2'], cols: ['#2fb4ff', '#ff8a2b'],
  W: 0, H: 0, t: 0, sound: true, party: null, sims: [null, null]
};
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const rand = (a, b) => a + Math.random() * (b - a);
const now = () => performance.now() / 1000;

const cv = $('game'), ctx = cv.getContext('2d');
const cur = $('cursor'), cctx = cur.getContext('2d');
function resize() {
  const d = Math.min(2, window.devicePixelRatio || 1);
  CG.W = innerWidth; CG.H = innerHeight;
  [cv, cur].forEach(c => { c.width = CG.W * d; c.height = CG.H * d; c.getContext('2d').setTransform(d, 0, 0, d, 0, 0); });
  if (CG.game && CG.game.resize) CG.game.resize();
}
addEventListener('resize', resize);
resize();

// ---------- the two players ----------
const mkPlayer = i => ({ i: i, has: false, x: CG.W * (i ? .75 : .25), y: CG.H / 2, tx: 0, ty: 0, fist: false, shape: null, vx: 0, vy: 0, px: null, py: null, pumps: 0, lastFist: false });
CG.P = [mkPlayer(0), mkPlayer(1)];

// touch / mouse: a finger on your side of the screen is your hand; pressing down is a fist
const ptrs = new Map();
cv.addEventListener('pointerdown', e => { ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, down: true }); });
addEventListener('pointermove', e => { const p = ptrs.get(e.pointerId) || { down: false }; p.x = e.clientX; p.y = e.clientY; ptrs.set(e.pointerId, p); });
addEventListener('pointerup', e => { const p = ptrs.get(e.pointerId); if (p) p.down = false; if (e.pointerType !== 'mouse') ptrs.delete(e.pointerId); });
addEventListener('pointercancel', e => ptrs.delete(e.pointerId));

// keyboard: P1 = W A S D to move, F = fist, 1 2 3 = rock paper scissors. P2 = arrows, L = fist, 8 9 0
const keys = new Set();
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; keys.add(e.key.toLowerCase()); if (CG.game && CG.game.key) CG.game.key(e.key.toLowerCase()); });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
const KB = [
  { up: 'w', down: 's', left: 'a', right: 'd', fist: 'f', shapes: { 1: 'rock', 2: 'paper', 3: 'scissors' } },
  { up: 'arrowup', down: 'arrowdown', left: 'arrowleft', right: 'arrowright', fist: 'l', shapes: { 8: 'rock', 9: 'paper', 0: 'scissors' } }
];
const kbPos = [{ x: .25, y: .5, used: false }, { x: .75, y: .5, used: false }];

// Called every frame: works out where each player's hand is, from whichever input they're using
function readPlayers(dt) {
  const W = CG.W, H = CG.H;
  const src = [null, null];
  if (CG.mode === 'camera' && window.HANDS) {
    const hs = HANDS.list;
    [0, 1].forEach(i => {
      const mine = hs.filter(h => (i === 0 ? h.x < W / 2 : h.x >= W / 2));
      if (!mine.length) return;
      const p = CG.P[i];
      mine.sort((a, b) => p.has ? Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y) : b.size - a.size);
      src[i] = mine[0];
    });
  }
  // touch and mouse
  ptrs.forEach(pt => {
    const i = pt.x < W / 2 ? 0 : 1;
    if (!src[i] && pt.x != null && (pt.down || CG.mode !== 'camera')) src[i] = { x: pt.x, y: pt.y, tx: pt.x, ty: pt.y, fist: !!pt.down, shape: null, touch: true };
  });
  // keyboard
  [0, 1].forEach(i => {
    const k = KB[i], kp = kbPos[i], sp = 0.7 * dt;
    let moved = false;
    if (keys.has(k.up)) { kp.y -= sp; moved = true; } if (keys.has(k.down)) { kp.y += sp; moved = true; }
    if (keys.has(k.left)) { kp.x -= sp; moved = true; } if (keys.has(k.right)) { kp.x += sp; moved = true; }
    kp.x = clamp(kp.x, i ? .5 : 0, i ? 1 : .5); kp.y = clamp(kp.y, 0, 1);
    const shape = Object.keys(k.shapes).find(s => keys.has(s));
    if (moved || keys.has(k.fist) || shape) kp.used = true;
    if (!src[i] && kp.used && CG.mode !== 'camera') src[i] = { x: kp.x * W, y: kp.y * H, tx: kp.x * W, ty: kp.y * H, fist: keys.has(k.fist), shape: shape ? k.shapes[shape] : null, kb: true };
  });
  // test hook
  [0, 1].forEach(i => { if (CG.sims[i]) { const s = CG.sims[i]; src[i] = s.has === false ? null : { x: s.x * W, y: s.y * H, tx: (s.tx ?? s.x) * W, ty: (s.ty ?? s.y) * H, fist: !!s.fist, shape: s.shape || null }; } });

  [0, 1].forEach(i => {
    const p = CG.P[i], s = src[i];
    p.px = p.x; p.py = p.y;
    if (!s) { p.has = false; p.vx *= .8; p.vy *= .8; return; }
    const k = s.touch || s.kb ? 1 : 0.55;           // camera hands are smoothed a little; touch follows exactly
    const nx = p.has ? lerp(p.x, s.x, k) : s.x, ny = p.has ? lerp(p.y, s.y, k) : s.y;
    if (dt > 0) { p.vx = lerp(p.vx, (nx - p.x) / dt, .5); p.vy = lerp(p.vy, (ny - p.y) / dt, .5); }
    p.x = nx; p.y = ny;
    p.tx = p.has ? lerp(p.tx, s.tx, .7) : s.tx; p.ty = p.has ? lerp(p.ty, s.ty, .7) : s.ty;
    p.has = true; p.fist = s.fist; p.shape = s.shape;
    if (p.fist && !p.lastFist) p.pumps++;
    p.lastFist = p.fist;
  });
}

// ---------- sound (made in the browser) ----------
let actx = null;
function audio() { if (!actx) try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} if (actx && actx.state === 'suspended') actx.resume(); return actx; }
function beep(freq, dur, type, vol, slide) {
  if (!CG.sound) return;
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
  o.type = type || 'square'; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(vol || .08, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + .02);
}
const SFX = {
  tick: () => beep(660, .08, 'square', .05), go: () => beep(880, .25, 'square', .08, 1320),
  hit: () => beep(300, .07, 'triangle', .12, 180), wall: () => beep(200, .05, 'triangle', .06),
  goal: () => { beep(523, .12, 'square', .07); setTimeout(() => beep(784, .2, 'square', .07), 110); },
  slice: () => beep(1200, .06, 'sawtooth', .04, 400), boom: () => beep(120, .4, 'sawtooth', .12, 40),
  pump: () => beep(220 + Math.random() * 60, .06, 'triangle', .05, 330), pop: () => beep(900, .15, 'square', .1, 80),
  win: () => [523, 659, 784, 1046].forEach((f, k) => setTimeout(() => beep(f, .18, 'square', .07), k * 120)),
  foul: () => beep(160, .35, 'sawtooth', .08, 90)
};

// ---------- drawing helpers ----------
function txt(s, x, y, size, col, align, font) {
  ctx.font = `${size}px ${font || "'Lilita One', Nunito, sans-serif"}`;
  ctx.fillStyle = col || '#fff'; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  if (size >= 40) { ctx.save(); ctx.shadowBlur = 0; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(4, size * .09); ctx.strokeStyle = 'rgba(8,6,24,.85)'; ctx.strokeText(s, x, y); ctx.restore(); }
  ctx.fillText(s, x, y);
}
function fitTxt(s, x, y, size, col, maxW, font) {
  ctx.font = `${size}px ${font || "'Lilita One', Nunito, sans-serif"}`;
  const w = ctx.measureText(s).width;
  txt(s, x, y, w > maxW ? size * maxW / w : size, col, 'center', font);
}
// where big messages go: under the names and scores
const msgY = () => Math.max(CG.H * .22, clamp(CG.W / 26, 20, 46) * 4);
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
// ---------- glow + colour helpers ----------
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = amt < 0 ? 0 : 255, k = Math.abs(amt);
  r = Math.round(r + (f - r) * k); g = Math.round(g + (f - g) * k); b = Math.round(b + (f - b) * k);
  return `rgb(${r},${g},${b})`;
}
function glow(col, blur) { ctx.shadowColor = col; ctx.shadowBlur = blur; }
function noGlow() { ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; }
// ---------- the living-room arcade backdrop: two-tone night, drifting light, a neon floor grid ----------
const STARS = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random() * .62, r: Math.random() * 1.6 + .4, p: Math.random() * 6 }));
const ORBS = Array.from({ length: 6 }, (_, k) => ({ side: k % 2, x: Math.random(), y: Math.random() * .7, r: .18 + Math.random() * .22, sp: .05 + Math.random() * .08, p: Math.random() * 6 }));
function drawBackdrop(t, dim) {
  const W = CG.W, H = CG.H;
  const bg = ctx.createLinearGradient(0, 0, W, 0);
  bg.addColorStop(0, '#0a1838'); bg.addColorStop(.5, '#0b0a1f'); bg.addColorStop(1, '#2b1209');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // drifting coloured light
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ORBS.forEach(o => {
    const x = (o.side ? .5 : 0) * W + (.12 + .76 * ((Math.sin(t * o.sp + o.p) + 1) / 2)) * W / 2;
    const y = (o.y + Math.cos(t * o.sp * 1.3 + o.p) * .06) * H, r = o.r * Math.max(W, H) * .5;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const c = o.side ? '255,138,43' : '47,180,255';
    g.addColorStop(0, `rgba(${c},${.16 * dim})`); g.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  });
  ctx.restore();
  // twinkling stars
  ctx.fillStyle = '#fff';
  STARS.forEach(s => { ctx.globalAlpha = (.25 + .45 * (Math.sin(t * 1.7 + s.p) + 1) / 2) * dim; ctx.beginPath(); ctx.arc(s.x * W, s.y * H, s.r, 0, 7); ctx.fill(); });
  ctx.globalAlpha = 1;
  // neon floor grid with perspective
  const hz = H * .66;
  const fl = ctx.createLinearGradient(0, hz, 0, H);
  fl.addColorStop(0, 'rgba(120,90,255,0)'); fl.addColorStop(1, `rgba(120,90,255,${.10 * dim})`);
  ctx.fillStyle = fl; ctx.fillRect(0, hz, W, H - hz);
  ctx.save(); ctx.lineWidth = 1.5;
  for (let k = 0; k < 9; k++) {
    const f = ((k + (t * .35) % 1) / 9), y = hz + (H - hz) * f * f;
    ctx.strokeStyle = `rgba(160,130,255,${(.05 + .22 * f) * dim})`;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  for (let k = -12; k <= 12; k++) {
    ctx.strokeStyle = `rgba(160,130,255,${.12 * dim})`;
    ctx.beginPath(); ctx.moveTo(W / 2 + k * W * .02, hz); ctx.lineTo(W / 2 + k * W * .16, H); ctx.stroke();
  }
  ctx.restore();
  // soft vignette
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
// the middle line and the two names along the top
function drawSplit(alpha) {
  const W = CG.W, H = CG.H;
  ctx.save(); ctx.globalAlpha = alpha == null ? 1 : alpha;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(255,210,63,.0)'); g.addColorStop(.25, 'rgba(255,210,63,.75)'); g.addColorStop(.75, 'rgba(255,210,63,.75)'); g.addColorStop(1, 'rgba(255,210,63,0)');
  ctx.strokeStyle = g; ctx.setLineDash([14, 12]); ctx.lineDashOffset = -CG.t * 30; ctx.lineWidth = 3;
  glow('rgba(255,210,63,.9)', 12);
  ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
}
function drawNames(scores, sub) {
  const W = CG.W, s = clamp(W / 26, 20, 46);
  [0, 1].forEach(i => {
    const x = i ? W * .75 : W * .25;
    ctx.save(); glow(CG.cols[i], 18);
    fitTxt(CG.names[i], x, s * .9, s * .62, CG.cols[i], W * .4);
    ctx.restore();
    if (scores) {
      ctx.save(); ctx.font = `${s * 1.5}px 'Lilita One', Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 6; ctx.strokeStyle = shade(CG.cols[i], -.55); ctx.lineJoin = 'round'; ctx.strokeText(String(scores[i]), x, s * 2.15);
      glow(CG.cols[i], 22); ctx.fillStyle = '#fff'; ctx.fillText(String(scores[i]), x, s * 2.15);
      ctx.restore();
    }
  });
  if (sub) {
    ctx.save(); ctx.font = `${s * .5}px 'Lilita One', Nunito, sans-serif`;
    const w = Math.min(W * .3, ctx.measureText(sub).width + s * 1.2), h = s * .95;
    rr(W / 2 - w / 2, s * .9 - h / 2, w, h, h / 2); ctx.fillStyle = 'rgba(13,11,31,.85)'; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,210,63,.8)'; ctx.stroke();
    ctx.restore();
    fitTxt(sub, W / 2, s * .92, s * .5, '#ffd23f', W * .28);
  }
}
// a player's hand marker: ring at the palm, dot at the fingertip, filled when it's a fist
function drawHand(p, opts) {
  if (!p.has) return;
  opts = opts || {};
  const c = CG.cols[p.i], r = opts.r || clamp(CG.W / 40, 18, 34);
  ctx.save();
  ctx.lineWidth = 5; ctx.strokeStyle = c; ctx.fillStyle = c;
  ctx.globalAlpha = .95; glow(c, 16);
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  if (p.fist) ctx.fill(); else ctx.stroke();
  if (opts.tip) { ctx.beginPath(); ctx.arc(p.tx, p.ty, 7, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); }
  ctx.restore();
}
// a cartoon hand: 'rock' (fist), 'paper' (open hand) or 'scissors' (two fingers)
function drawShape(shape, x, y, size, col, flip) {
  ctx.save(); ctx.translate(x, y); if (flip) ctx.scale(-1, 1);
  const s = size / 100;
  ctx.scale(s, s);
  const hex = col[0] === '#';
  if (hex) {
    const pd = ctx.createRadialGradient(0, 80, 0, 0, 80, 95);
    pd.addColorStop(0, col + '66'); pd.addColorStop(1, col + '00');
    ctx.fillStyle = pd; ctx.beginPath(); ctx.ellipse(0, 80, 95, 20, 0, 0, 7); ctx.fill();
    const gr = ctx.createLinearGradient(0, -110, 0, 60);
    gr.addColorStop(0, shade(col, .35)); gr.addColorStop(1, col);
    ctx.fillStyle = gr; ctx.strokeStyle = shade(col, -.5); ctx.shadowColor = col; ctx.shadowBlur = 28;
  } else { ctx.fillStyle = col; ctx.strokeStyle = 'rgba(0,0,0,.35)'; }
  ctx.lineWidth = 5; ctx.lineJoin = 'round';
  const finger = (fx, fy, w, h, ang) => { ctx.save(); ctx.translate(fx, fy); ctx.rotate(ang || 0); rr(-w / 2, -h, w, h, w / 2); ctx.fill(); ctx.stroke(); ctx.restore(); };
  if (shape === 'paper') { [-33, -12, 10, 31].forEach((fx, k) => finger(fx, -18, 19, [52, 62, 58, 46][k], [-.12, -.04, .04, .12][k])); finger(-46, 18, 20, 44, -.95); }
  else if (shape === 'scissors') { finger(-14, -18, 20, 64, -.22); finger(10, -18, 20, 64, .22); }
  else { [-30, -10, 10, 30].forEach(fx => { rr(fx - 10, -42, 20, 30, 10); ctx.fill(); ctx.stroke(); }); }
  rr(-46, -22, 92, 78, 30); ctx.fill(); ctx.stroke();
  if (shape !== 'paper') { rr(-50, -6, 34, 22, 11); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
// confetti (drawn on the top layer so it shows over the result card)
const confetti = [];
const CONF_COLS = ['#ffd23f', '#ffffff', '#ff5fa2', '#7dffb0'];
function burst(x, y, col, n) { for (let k = 0; k < (n || 40); k++) confetti.push({ x: x, y: y, vx: rand(-360, 360), vy: rand(-620, -140), r: rand(4, 10), c: Math.random() < .45 ? col : CONF_COLS[k % 4], life: rand(1.4, 2.4), a: rand(0, 6), spin: rand(4, 12), star: Math.random() < .18 }); }
function drawConfetti(dt) {
  const c2 = cctx;
  for (let k = confetti.length - 1; k >= 0; k--) {
    const c = confetti[k]; c.life -= dt; if (c.life <= 0) { confetti.splice(k, 1); continue; }
    c.vy += 820 * dt; c.vx *= Math.pow(.6, dt); c.x += c.vx * dt; c.y += c.vy * dt; c.a += dt * c.spin;
    c2.save(); c2.translate(c.x, c.y); c2.rotate(c.a); c2.globalAlpha = Math.min(1, c.life * 1.5); c2.fillStyle = c.c;
    if (c.star) { c2.shadowColor = c.c; c2.shadowBlur = 10; c2.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? c.r * .4 : c.r; c2.lineTo(Math.cos(i * .785) * r, Math.sin(i * .785) * r); } c2.fill(); }
    else { c2.scale(1, Math.abs(Math.cos(c.a * 1.3)) + .15); c2.fillRect(-c.r, -c.r / 2, c.r * 2, c.r); }
    c2.restore();
  }
}
// simple line icons for the game cards (no emoji)
const ICONS = {
  shadow: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="20" cy="14" r="6"/><path d="M8 44c0-10 5-17 12-17s12 7 12 17"/><circle cx="36" cy="20" r="4" fill="currentColor"/><path d="M33 15l-1-4M39 15l1-4"/></svg>',
  hockey: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><rect x="4" y="10" width="40" height="28" rx="6"/><path d="M24 10v28"/><circle cx="14" cy="24" r="5"/><circle cx="34" cy="24" r="5"/><circle cx="24" cy="24" r="2" fill="currentColor"/></svg>',
  draw: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="24" r="17"/><path d="M24 13v11l7 5"/><path d="M18 4h12"/></svg>',
  fruit: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><circle cx="22" cy="28" r="14"/><path d="M22 14c0-5 3-8 8-9"/><path d="M6 40L42 8"/></svg>',
  rps: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M14 22V10a3 3 0 0 1 6 0v10M20 20V7a3 3 0 0 1 6 0v13M26 20V10a3 3 0 0 1 6 0v12"/><path d="M32 22v-4a3 3 0 0 1 6 0v10c0 8-6 14-14 14s-12-5-14-10l-3-7a3 3 0 0 1 5-3l3 4"/></svg>',
  pump: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M24 34c-8 0-13-7-13-15S16 5 24 5s13 6 13 14-5 15-13 15z"/><path d="M24 34l-3 4h6l-3-4M24 38c0 4-3 5-3 7"/></svg>'
};
