// ================= FRUIT FRENZY =================
// Fruit flies up on both halves. Slice yours with a fast swipe of your fingertip. Bombs cost 3 points. 40 seconds.
'use strict';
const FRUITS = [['#ff4d4d', '#ffd0d0', 'apple'], ['#ffb020', '#fff1c2', 'orange'], ['#7bd64b', '#e1ffc9', 'lime'], ['#c86bff', '#f0d6ff', 'plum'], ['#ff7aa8', '#ffe0ec', 'peach']];
CG.games.push({
  id: 'fruit', name: 'Fruit Frenzy', blurb: 'Slice the most fruit on your side in 40 seconds.',
  howto: ['Fruit flies up on your half of the screen.', 'Swipe your pointing finger fast through it to slice it.', 'Combos for slicing several in one swipe.', "Don't touch the bombs: they cost 3 points.", '40 seconds. Most points wins.'],
  keys: 'Touch: swipe on your half. Keyboard players move with W A S D / arrows.',
  start() { this.s = [0, 0]; this.items = []; this.bits = []; this.pops = []; this.time = 40; this.spawn = [0, 0]; this.trails = [[], []]; this.combo = [0, 0]; this.comboT = [0, 0]; this.r = clamp(Math.min(CG.W, CG.H) * .045, 22, 48); },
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
          [-1, 1].forEach(sd => g.bits.push({ x: it.x, y: it.y, vx: it.vx + Math.cos(ang + sd * 1.57) * 160, vy: it.vy * .3 - 100, a: ang, va: sd * 4, f: it.f, half: sd, life: 1 }));
        }
      }
    }
    g.bits.forEach(b => { b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; b.life -= dt; });
    g.bits = g.bits.filter(b => b.life > 0);
    g.pops.forEach(p => { p.life -= dt; p.y -= 40 * dt; }); g.pops = g.pops.filter(p => p.life > 0);
    if (g.flash) { g.flash.t -= dt; if (g.flash.t <= 0) g.flash = null; }
  },
  draw() {
    const g = this, W = CG.W, H = CG.H;
    if (g.flash) { ctx.fillStyle = 'rgba(255,60,60,' + g.flash.t + ')'; ctx.fillRect(g.flash.side ? W / 2 : 0, 0, W / 2, H); }
    drawSplit(); drawNames(g.s, Math.ceil(g.time) + ' s');
    g.items.forEach(it => {
      ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(it.a);
      if (it.bomb) {
        ctx.beginPath(); ctx.arc(0, 0, g.r, 0, Math.PI * 2); ctx.fillStyle = '#1c1c28'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#ff4d4d'; ctx.stroke();
        ctx.strokeStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(0, -g.r); ctx.quadraticCurveTo(g.r * .4, -g.r * 1.5, g.r * .7, -g.r * 1.3); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = `${g.r * .9}px 'Lilita One'`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', 0, 2);
      } else {
        ctx.beginPath(); ctx.arc(0, 0, g.r, 0, Math.PI * 2); ctx.fillStyle = it.f[0]; ctx.fill();
        ctx.beginPath(); ctx.arc(-g.r * .35, -g.r * .35, g.r * .28, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fill();
        ctx.fillStyle = '#3d7a2a'; ctx.beginPath(); ctx.ellipse(g.r * .2, -g.r * 1.02, g.r * .32, g.r * .14, -.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    });
    g.bits.forEach(b => {
      ctx.save(); ctx.globalAlpha = Math.min(1, b.life * 2); ctx.translate(b.x, b.y); ctx.rotate(b.a);
      ctx.beginPath(); ctx.arc(0, 0, g.r, b.half > 0 ? 0 : Math.PI, b.half > 0 ? Math.PI : Math.PI * 2); ctx.closePath();
      ctx.fillStyle = b.f[0]; ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, g.r * .8, b.half > 0 ? 0 : Math.PI, b.half > 0 ? Math.PI : Math.PI * 2); ctx.closePath(); ctx.fillStyle = b.f[1]; ctx.fill();
      ctx.restore();
    });
    [0, 1].forEach(i => {
      const tr = g.trails[i];
      if (tr.length > 1) { ctx.strokeStyle = CG.cols[i]; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); tr.forEach((p, k) => k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); }
      const p = CG.P[i];
      if (p.has) { ctx.beginPath(); ctx.arc(p.tx, p.ty, 9, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); }
      else fitTxt(CG.mode === 'camera' ? 'Point your finger at the screen' : 'Swipe on your side', i ? W * .75 : W * .25, H - 40, 22, '#fff', W * .42, 'Nunito');
    });
    g.pops.forEach(p => { ctx.globalAlpha = Math.min(1, p.life * 2); txt(p.s, p.x, p.y, 34, p.c); ctx.globalAlpha = 1; });
  }
});
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  const t = l ? clamp(((px - ax) * dx + (py - ay) * dy) / l, 0, 1) : 0;
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
