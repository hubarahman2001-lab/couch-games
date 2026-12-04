/* © 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell. */
// ================= FRUIT FRENZY =================
// Fruit flies up on both halves. Slice yours with a fast swipe of your fingertip. Bombs cost 3 points. 40 seconds.
'use strict';
const FRUITS = [['#ff4d4d', '#fff1d6', 'apple', '#ffe9b0'], ['#ffa21f', '#ffc04d', 'orange', '#ffb12e'], ['#79d14a', '#d9ff9e', 'lime', '#b6f06a'], ['#9b5cff', '#ffd36b', 'plum', '#ffcc4d'], ['#2f9e44', '#ff5a6b', 'melon', '#ff4d6b']];
CG.games.push({
  id: 'fruit', name: 'Fruit Frenzy', blurb: 'Slice the most fruit on your side in 40 seconds.',
  howto: ['Fruit flies up on your half of the screen.', 'Swipe your pointing finger fast through it to slice it.', 'Combos for slicing several in one swipe.', "Don't touch the bombs: they cost 3 points.", '40 seconds. Most points wins.'],
  keys: 'Touch: swipe on your half. Keyboard players move with W A S D / arrows.',
  start() { this.s = [0, 0]; this.items = []; this.bits = []; this.drops = []; this.splats = []; this.pops = []; this.time = 40; this.spawn = [0, 0]; this.trails = [[], []]; this.combo = [0, 0]; this.comboT = [0, 0]; this.r = clamp(Math.min(CG.W, CG.H) * .045, 22, 48); },
  resize() { this.r = clamp(Math.min(CG.W, CG.H) * .045, 22, 48); },
  toss(i) {
    const W = CG.W, H = CG.H, x0 = i ? W * .55 : W * .05, x1 = i ? W * .95 : W * .45;
    const bomb = Math.random() < .14 && this.time < 36;
    const x = rand(x0, x1), toward = (i ? W * .75 : W * .25) - x;
    this.items.push({ side: i, x: x, y: H + this.r, vx: toward * rand(.2, .6), vy: -Math.sqrt(2 * 900 * H * rand(.55, .8)), bomb: bomb, f: FRUITS[Math.floor(Math.random() * FRUITS.length)], a: 0, va: rand(-3, 3) });
  },
  update(dt) {
    const g = this, W = CG.W, H = CG.H;
    g.time -= dt;
    if (g.time <= 0) { const w = g.s[0] === g.s[1] ? -1 : g.s[0] > g.s[1] ? 0 : 1; CG.end(w, g.s[0] + ' – ' + g.s[1]); return; }
    [0, 1].forEach(i => {
      g.spawn[i] -= dt;
      if (g.spawn[i] <= 0) { const n = g.time < 15 ? 2 : 1; for (let k = 0; k < n; k++) g.toss(i); g.spawn[i] = rand(.6, 1.1) * (g.time < 15 ? .8 : 1); }
      const p = CG.P[i], tr = g.trails[i];
      if (p.has) tr.push({ x: p.tx, y: p.ty, t: now() }); while (tr.length && now() - tr[0].t > .15) tr.shift();
      g.comboT[i] -= dt; if (g.comboT[i] <= 0 && g.combo[i] > 1) { const bonus = g.combo[i]; g.s[i] += bonus; g.pops.push({ x: p.tx, y: p.ty - 40, s: 'Combo +' + bonus, c: CG.cols[i], life: 1 }); g.combo[i] = 0; }
      if (g.comboT[i] <= 0) g.combo[i] = 0;
    });
    for (let k = g.items.length - 1; k >= 0; k--) {
      const it = g.items[k];
      it.vy += 900 * dt; it.x += it.vx * dt; it.y += it.vy * dt; it.a += it.va * dt;
      // keep it on its own side
      if (it.side === 0 && it.x > W / 2 - g.r) { it.x = W / 2 - g.r; it.vx = -Math.abs(it.vx); }
      if (it.side === 1 && it.x < W / 2 + g.r) { it.x = W / 2 + g.r; it.vx = Math.abs(it.vx); }
      if (it.y > H + g.r * 2 && it.vy > 0) { g.items.splice(k, 1); continue; }
      const p = CG.P[it.side], tr = g.trails[it.side];
      if (!p.has || tr.length < 2) continue;
      const a = tr[0], b = tr[tr.length - 1], sp = Math.hypot(b.x - a.x, b.y - a.y) / Math.max(.02, b.t - a.t);
      if (sp < 500) continue;
      if (segDist(it.x, it.y, a.x, a.y, b.x, b.y) < g.r * 1.1) {
        g.items.splice(k, 1);
        if (it.bomb) { g.s[it.side] = Math.max(0, g.s[it.side] - 3); SFX.boom(); g.pops.push({ x: it.x, y: it.y, s: '−3', c: '#ff4d4d', life: 1 }); g.flash = { side: it.side, t: .4 }; }
        else {
          g.s[it.side]++; g.combo[it.side]++; g.comboT[it.side] = .35; SFX.slice();
          const ang = Math.atan2(b.y - a.y, b.x - a.x);
          [-1, 1].forEach(sd => g.bits.push({ x: it.x, y: it.y, vx: it.vx + Math.cos(ang + sd * 1.57) * 160, vy: it.vy * .3 - 100, a: ang, va: sd * 4, f: it.f, half: sd, life: 1.2 }));
          for (let q = 0; q < 14; q++) { const a2 = ang + rand(-1.2, 1.2) + (q % 2 ? Math.PI : 0), v = rand(120, 460); g.drops.push({ x: it.x, y: it.y, vx: Math.cos(a2) * v, vy: Math.sin(a2) * v - 120, r: rand(3, 8), c: it.f[3], life: rand(.4, .8) }); }
          g.splats.push({ x: it.x, y: it.y, r: g.r * rand(1, 1.5), c: it.f[3], life: 2.5, seed: Math.random() * 6 });
          if (g.splats.length > 14) g.splats.shift();
        }
      }
    }
    g.bits.forEach(b => { b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; b.life -= dt; });
    g.bits = g.bits.filter(b => b.life > 0);
    g.drops.forEach(d => { d.vy += 900 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt; }); g.drops = g.drops.filter(d => d.life > 0);
    g.splats.forEach(sp => { sp.life -= dt; }); g.splats = g.splats.filter(sp => sp.life > 0);
    g.pops.forEach(p => { p.life -= dt; p.y -= 40 * dt; }); g.pops = g.pops.filter(p => p.life > 0);
    if (g.flash) { g.flash.t -= dt; if (g.flash.t <= 0) g.flash = null; }
  },
  draw() {
    const g = this, W = CG.W, H = CG.H, R = g.r;
    if (g.flash) { ctx.fillStyle = 'rgba(255,60,60,' + g.flash.t + ')'; ctx.fillRect(g.flash.side ? W / 2 : 0, 0, W / 2, H); }
    // juice splats on the "wall" behind
    g.splats.forEach(sp => {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(.28, sp.life * .15); ctx.fillStyle = sp.c; ctx.translate(sp.x, sp.y);
      for (let k = 0; k < 7; k++) { const a = sp.seed + k * .9, d = sp.r * (.2 + (k % 3) * .3); ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, sp.r * (.55 - (k % 3) * .12), 0, 7); ctx.fill(); }
      for (let k = 0; k < 6; k++) { const a = sp.seed * 2 + k * 1.1; ctx.beginPath(); ctx.arc(Math.cos(a) * sp.r * 1.3, Math.sin(a) * sp.r * 1.3, sp.r * .1, 0, 7); ctx.fill(); }
      ctx.restore();
    });
    drawSplit(); drawNames(g.s, Math.ceil(g.time) + ' s');
    g.items.forEach(it => {
      ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.a);
      if (it.bomb) drawBomb(R); else drawFruit(it.f, R);
      ctx.restore();
    });
    g.bits.forEach(b => {
      ctx.save(); ctx.globalAlpha = Math.min(1, b.life * 2); ctx.translate(b.x, b.y); ctx.rotate(b.a);
      drawHalf(b.f, R, b.half);
      ctx.restore();
    });
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    g.drops.forEach(d => { ctx.globalAlpha = Math.min(1, d.life * 2); ctx.fillStyle = d.c; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7); ctx.fill(); });
    ctx.restore();
    [0, 1].forEach(i => {
      const tr = g.trails[i];
      if (tr.length > 1) {
        // tapered glowing blade
        ctx.save(); ctx.lineCap = 'round'; glow(CG.cols[i], 24);
        for (let k = 1; k < tr.length; k++) {
          const f = k / tr.length;
          ctx.strokeStyle = CG.cols[i]; ctx.lineWidth = 2 + f * 14; ctx.globalAlpha = .35 + f * .6;
          ctx.beginPath(); ctx.moveTo(tr[k - 1].x, tr[k - 1].y); ctx.lineTo(tr[k].x, tr[k].y); ctx.stroke();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1 + f * 5; ctx.stroke();
        }
        ctx.restore();
      }
      const p = CG.P[i];
      if (p.has) { ctx.save(); glow(CG.cols[i], 18); ctx.beginPath(); ctx.arc(p.tx, p.ty, 9, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore(); }
      else fitTxt(CG.mode === 'camera' ? 'Point your finger at the screen' : 'Swipe on your side', i ? W * .75 : W * .25, H - 40, 22, '#fff', W * .42, 'Nunito');
    });
    g.pops.forEach(p => { ctx.save(); ctx.globalAlpha = Math.min(1, p.life * 2); glow(p.c, 18); txt(p.s, p.x, p.y, 38, p.c); ctx.restore(); });
  }
});
// ----- fruit art -----
function drawFruit(f, R) {
  const [skin, , kind] = f;
  ctx.save();
  ctx.beginPath(); ctx.ellipse(R * .12, R * .2, R * .95, R * .9, 0, 0, 7); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fill();
  const r = kind === 'melon' ? R * 1.15 : R;
  const gr = ctx.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r * 1.05);
  gr.addColorStop(0, shade(skin, .45)); gr.addColorStop(.6, skin); gr.addColorStop(1, shade(skin, -.4));
  ctx.fillStyle = gr;
  const body = new Path2D();
  if (kind === 'lime') body.ellipse(0, 0, r * 1.12, r * .86, 0, 0, 7);
  else if (kind === 'apple') { body.moveTo(0, -r * .72); body.bezierCurveTo(r * .55, -r * 1.12, r * 1.15, -r * .5, r * .98, r * .25); body.bezierCurveTo(r * .85, r * .92, r * .3, r * 1.02, 0, r * .9); body.bezierCurveTo(-r * .3, r * 1.02, -r * .85, r * .92, -r * .98, r * .25); body.bezierCurveTo(-r * 1.15, -r * .5, -r * .55, -r * 1.12, 0, -r * .72); }
  else body.arc(0, 0, r, 0, 7);
  ctx.fill(body);
  ctx.save(); ctx.clip(body);
  if (kind === 'melon') { ctx.strokeStyle = 'rgba(20,80,30,.7)'; ctx.lineWidth = r * .14; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.ellipse(k * r * .42, 0, r * .16, r * 1.1, 0, 0, 7); ctx.stroke(); } }
  if (kind === 'orange') { ctx.fillStyle = 'rgba(160,80,0,.25)'; for (let k = 0; k < 26; k++) { const a = k * 2.4, d = (k % 7) / 7 * r * .9; ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r * .04, 0, 7); ctx.fill(); } }
  if (kind === 'plum') { const b = ctx.createLinearGradient(-r, -r, r, r); b.addColorStop(0, 'rgba(255,255,255,.25)'); b.addColorStop(.5, 'rgba(255,255,255,0)'); ctx.fillStyle = b; ctx.fillRect(-r, -r, r * 2, r * 2); }
  ctx.restore();
  ctx.lineWidth = 2.5; ctx.strokeStyle = shade(skin, -.55); ctx.stroke(body);
  // highlight
  ctx.beginPath(); ctx.ellipse(-r * .38, -r * .38, r * .22, r * .13, -.7, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fill();
  // stem + leaf
  if (kind !== 'melon') {
    ctx.strokeStyle = '#6b3e1f'; ctx.lineWidth = r * .1; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -r * .7); ctx.quadraticCurveTo(r * .05, -r * 1.0, r * .15, -r * 1.12); ctx.stroke();
    const lf = ctx.createLinearGradient(r * .1, -r * 1.1, r * .7, -r * .9); lf.addColorStop(0, '#6fd34a'); lf.addColorStop(1, '#2f8a2f');
    ctx.fillStyle = lf; ctx.beginPath(); ctx.ellipse(r * .42, -r * 1.0, r * .32, r * .13, -.35, 0, 7); ctx.fill();
  }
  ctx.restore();
}
function drawHalf(f, R, half) {
  const [skin, flesh, kind] = f;
  const r = kind === 'melon' ? R * 1.15 : R;
  const a0 = half > 0 ? 0 : Math.PI, a1 = half > 0 ? Math.PI : Math.PI * 2;
  ctx.beginPath(); ctx.arc(0, 0, r, a0, a1); ctx.closePath(); ctx.fillStyle = shade(skin, -.15); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, r * .9, a0, a1); ctx.closePath(); ctx.fillStyle = kind === 'melon' ? '#e8ffd8' : shade(flesh, .4); ctx.fill();
  const fg = ctx.createRadialGradient(0, 0, 0, 0, 0, r * .85);
  fg.addColorStop(0, shade(flesh, .5)); fg.addColorStop(1, flesh);
  ctx.beginPath(); ctx.arc(0, 0, r * (kind === 'melon' ? .8 : .84), a0, a1); ctx.closePath(); ctx.fillStyle = fg; ctx.fill();
  const sgn = half > 0 ? 1 : -1;
  if (kind === 'orange' || kind === 'lime') { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; for (let k = 1; k < 5; k++) { const a = a0 + (a1 - a0) * k / 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * .8, Math.sin(a) * r * .8); ctx.stroke(); } }
  else if (kind === 'melon') { ctx.fillStyle = '#2b2233'; for (let k = 0; k < 7; k++) { const a = a0 + (a1 - a0) * (k + .5) / 7; ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * .5, Math.sin(a) * r * .5, r * .05, r * .09, a, 0, 7); ctx.fill(); } }
  else { ctx.fillStyle = '#5a3418'; [-.25, .25].forEach(x => { ctx.beginPath(); ctx.ellipse(x * r, sgn * r * .3, r * .06, r * .1, 0, 0, 7); ctx.fill(); }); }
  ctx.lineWidth = 2; ctx.strokeStyle = shade(skin, -.55); ctx.beginPath(); ctx.arc(0, 0, r, a0, a1); ctx.closePath(); ctx.stroke();
}
function drawBomb(R) {
  const t = CG.t;
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, R * 1.25 + Math.sin(t * 10) * 3, 0, 7); ctx.strokeStyle = 'rgba(255,77,77,.55)'; ctx.lineWidth = 3; glow('#ff4d4d', 18); ctx.stroke(); noGlow();
  const gr = ctx.createRadialGradient(-R * .35, -R * .4, R * .1, 0, 0, R);
  gr.addColorStop(0, '#6b6f86'); gr.addColorStop(.5, '#2a2c3c'); gr.addColorStop(1, '#0e0f17');
  ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fillStyle = gr; ctx.fill();
  ctx.fillStyle = '#3a3d52'; rr(-R * .28, -R * 1.12, R * .56, R * .3, 4); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-R * .35, -R * .35, R * .2, R * .12, -.7, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fill();
  ctx.strokeStyle = '#c9a36b'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -R * 1.1); ctx.quadraticCurveTo(R * .4, -R * 1.6, R * .7, -R * 1.35); ctx.stroke();
  // fizzing spark
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 6; k++) { const a = t * 20 + k, d = R * (.1 + (k % 3) * .08); ctx.fillStyle = k % 2 ? '#ffd23f' : '#ff8a2b'; ctx.beginPath(); ctx.arc(R * .7 + Math.cos(a) * d, -R * 1.35 + Math.sin(a) * d, 2.5, 0, 7); ctx.fill(); }
  glow('#ffd23f', 20); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(R * .7, -R * 1.35, 4, 0, 7); ctx.fill();
  ctx.restore();
}
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  const t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
