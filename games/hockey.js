/* © 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell. */
// ================= AIR HOCKEY =================
// Your hand is your paddle, on your half of the table. Score in the other player's goal. First to 7.
'use strict';
CG.games.push({
  id: 'hockey', name: 'Air Hockey', blurb: 'Your hand is the paddle. First to 7.',
  howto: ['Move your hand to move your paddle. You can only use your half of the table.', 'Hit the puck into the goal on the other side.', 'Fast hand = fast shot.', 'First to 7 goals wins.'],
  keys: 'Keyboard: Player 1 W A S D, Player 2 arrow keys. Touch: drag on your half.',
  start() { this.s = [0, 0]; this.mal = [{ x: 0, y: 0 }, { x: 0, y: 0 }]; this.trail = []; this.sparks = []; this.shock = []; this.resize(); this.serve(Math.random() < .5 ? 0 : 1); this.msg = 3; },
  resize() {
    const W = CG.W, H = CG.H;
    this.m = Math.max(16, Math.min(W, H) * .04);
    this.top = clamp(W / 26, 20, 46) * 2.9; this.bot = H - this.m;
    this.L = this.m; this.R = W - this.m;
    this.pr = clamp(Math.min(W, H) * .028, 12, 26);   // puck
    this.mr = this.pr * 1.9;                           // paddle
    this.gh = (this.bot - this.top) * .36;             // goal height
  },
  serve(toward) {
    this.p = { x: CG.W / 2, y: (this.top + this.bot) / 2, vx: (toward ? 1 : -1) * 160, vy: rand(-80, 80) };
    this.wait = 1.0;
  },
  update(dt) {
    const g = this, cy = (g.top + g.bot) / 2;
    if (g.msg > 0) g.msg -= dt;
    // paddles follow the hands, kept on their own side
    [0, 1].forEach(i => {
      const P = CG.P[i], m = g.mal[i];
      const tx = P.has ? P.x : (i ? CG.W * .82 : CG.W * .18), ty = P.has ? P.y : cy;
      const minX = i ? CG.W / 2 + g.mr : g.L + g.mr, maxX = i ? g.R - g.mr : CG.W / 2 - g.mr;
      const nx = clamp(tx, minX, maxX), ny = clamp(ty, g.top + g.mr, g.bot - g.mr);
      m.vx = dt ? (nx - m.x) / dt : 0; m.vy = dt ? (ny - m.y) / dt : 0;
      if (!m.init) { m.vx = m.vy = 0; m.init = 1; }
      m.x = nx; m.y = ny;
    });
    if (g.wait > 0) { g.wait -= dt; return; }
    const p = g.p, steps = 4;
    for (let s = 0; s < steps; s++) {
      const h = dt / steps;
      p.x += p.vx * h; p.y += p.vy * h;
      p.vx *= Math.pow(.62, h); p.vy *= Math.pow(.62, h);
      if (p.y < g.top + g.pr) { p.y = g.top + g.pr; p.vy = Math.abs(p.vy); SFX.wall(); g.spark(p.x, g.top, '#ffffff', 4); }
      if (p.y > g.bot - g.pr) { p.y = g.bot - g.pr; p.vy = -Math.abs(p.vy); SFX.wall(); g.spark(p.x, g.bot, '#ffffff', 4); }
      const inGoal = Math.abs(p.y - cy) < g.gh / 2;
      if (p.x < g.L + g.pr && !inGoal) { p.x = g.L + g.pr; p.vx = Math.abs(p.vx); SFX.wall(); }
      if (p.x > g.R - g.pr && !inGoal) { p.x = g.R - g.pr; p.vx = -Math.abs(p.vx); SFX.wall(); }
      if (p.x < g.L - g.pr || p.x > g.R + g.pr) {
        const scorer = p.x < g.L ? 1 : 0;
        g.s[scorer]++; SFX.goal(); burst(scorer ? g.L : g.R, cy, CG.cols[scorer], 70); g.shock.push({ x: scorer ? g.L : g.R, y: cy, t: 0, c: CG.cols[scorer] });
        if (g.s[scorer] >= 7) { CG.end(scorer, g.s[0] + ' – ' + g.s[1]); return; }
        g.serve(scorer ? 0 : 1); return;
      }
      // paddle hits
      g.mal.forEach(m => {
        const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy), min = g.pr + g.mr;
        if (d < min && d > 0) {
          const nx = dx / d, ny = dy / d;
          p.x = m.x + nx * min; p.y = m.y + ny * min;
          const rv = (p.vx - m.vx) * nx + (p.vy - m.vy) * ny;
          if (rv < 0) { p.vx -= 1.9 * rv * nx; p.vy -= 1.9 * rv * ny; SFX.hit(); g.spark(p.x - nx * g.pr, p.y - ny * g.pr, CG.cols[g.mal.indexOf(m)], Math.min(14, 4 + Math.abs(rv) / 120)); }
          const sp = Math.hypot(p.vx, p.vy), max = Math.max(CG.W, CG.H) * 1.6;
          if (sp > max) { p.vx *= max / sp; p.vy *= max / sp; }
        }
      });
    }
    g.trail.push({ x: p.x, y: p.y }); if (g.trail.length > 14) g.trail.shift();
  },
  spark(x, y, c, n) { for (let k = 0; k < n; k++) { const a = rand(0, 6.28), v = rand(120, 420); this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c, life: rand(.25, .5) }); } },
  draw(dt) {
    const g = this, W = CG.W, cy = (g.top + g.bot) / 2, h = g.bot - g.top;
    dt = dt || 0.016;
    // table: glossy ice with a neon rim that fades blue to orange
    ctx.save();
    rr(g.L, g.top, g.R - g.L, h, 28);
    const ice = ctx.createLinearGradient(0, g.top, 0, g.bot);
    ice.addColorStop(0, 'rgba(26,52,104,.92)'); ice.addColorStop(1, 'rgba(14,26,60,.92)');
    ctx.fillStyle = ice; ctx.fill();
    ctx.save(); ctx.clip();
    // faint ice scratches and the air-hole grid
    ctx.fillStyle = 'rgba(255,255,255,.07)';
    const step = Math.max(22, h / 16);
    for (let x = g.L + step / 2; x < g.R; x += step) for (let y = g.top + step / 2; y < g.bot; y += step) { ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 7); ctx.fill(); }
    const sheen = ctx.createLinearGradient(g.L, g.top, g.R, g.bot);
    sheen.addColorStop(0, 'rgba(255,255,255,.08)'); sheen.addColorStop(.45, 'rgba(255,255,255,0)'); sheen.addColorStop(.55, 'rgba(255,255,255,.05)'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen; ctx.fillRect(g.L, g.top, g.R - g.L, h);
    // tinted halves
    ctx.fillStyle = 'rgba(47,180,255,.05)'; ctx.fillRect(g.L, g.top, W / 2 - g.L, h);
    ctx.fillStyle = 'rgba(255,138,43,.05)'; ctx.fillRect(W / 2, g.top, g.R - W / 2, h);
    ctx.restore();
    const rim = ctx.createLinearGradient(g.L, 0, g.R, 0);
    rim.addColorStop(0, CG.cols[0]); rim.addColorStop(.5, '#b9a8ff'); rim.addColorStop(1, CG.cols[1]);
    ctx.lineWidth = 6; ctx.strokeStyle = rim; glow('#8f7dff', 20); ctx.stroke();
    // centre line, circle, face-off dots, goal creases
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,210,63,.55)'; glow('rgba(255,210,63,.8)', 10);
    ctx.beginPath(); ctx.moveTo(W / 2, g.top); ctx.lineTo(W / 2, g.bot); ctx.stroke();
    ctx.beginPath(); ctx.arc(W / 2, cy, h * .15, 0, Math.PI * 2); ctx.stroke();
    [0, 1].forEach(i => {
      const gx = i ? g.R : g.L, c = CG.cols[i];
      ctx.strokeStyle = c; glow(c, 16); ctx.lineWidth = 3; ctx.globalAlpha = .7;
      ctx.beginPath(); ctx.arc(gx, cy, g.gh * .62, i ? Math.PI / 2 : -Math.PI / 2, i ? Math.PI * 1.5 : Math.PI / 2); ctx.stroke();
      ctx.globalAlpha = 1;
      // goal mouth glow
      const mg = ctx.createLinearGradient(gx, 0, gx + (i ? -40 : 40), 0);
      mg.addColorStop(0, c); mg.addColorStop(1, 'rgba(0,0,0,0)');
      noGlow(); ctx.fillStyle = mg; ctx.globalAlpha = .55 + Math.sin(CG.t * 4) * .15;
      ctx.fillRect(i ? gx - 40 : gx, cy - g.gh / 2, 40, g.gh); ctx.globalAlpha = 1;
      glow(c, 24); ctx.fillStyle = c; rr(i ? gx - 3 : gx - 7, cy - g.gh / 2, 10, g.gh, 5); ctx.fill();
    });
    ctx.restore();
    // goal shockwaves
    g.shock = g.shock.filter(s => (s.t += dt) < .7);
    g.shock.forEach(s => { ctx.save(); ctx.globalAlpha = 1 - s.t / .7; ctx.lineWidth = 8 * (1 - s.t / .7) + 1; ctx.strokeStyle = s.c; glow(s.c, 30); ctx.beginPath(); ctx.arc(s.x, s.y, 30 + s.t * 500, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); });
    drawNames(g.s, 'First to 7');
    // puck trail: a tapered comet
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    g.trail.forEach((t, k) => { const f = k / g.trail.length; ctx.globalAlpha = f * .3; ctx.beginPath(); ctx.arc(t.x, t.y, g.pr * (.4 + f * .6), 0, Math.PI * 2); ctx.fillStyle = '#ffcf40'; ctx.fill(); });
    ctx.restore();
    // puck: glowing gold disc with a rim
    ctx.save();
    glow('#ffd23f', 26);
    const pg = ctx.createRadialGradient(g.p.x - g.pr * .35, g.p.y - g.pr * .35, g.pr * .1, g.p.x, g.p.y, g.pr);
    pg.addColorStop(0, '#fff6c8'); pg.addColorStop(.5, '#ffd23f'); pg.addColorStop(1, '#d99a00');
    ctx.beginPath(); ctx.arc(g.p.x, g.p.y, g.pr, 0, Math.PI * 2); ctx.fillStyle = pg; ctx.fill();
    noGlow(); ctx.lineWidth = 3; ctx.strokeStyle = '#8a6200'; ctx.stroke();
    ctx.beginPath(); ctx.arc(g.p.x, g.p.y, g.pr * .55, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(138,98,0,.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    // sparks
    g.sparks = g.sparks.filter(sp => (sp.life -= dt) > 0);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    g.sparks.forEach(sp => { sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vx *= .9; sp.vy *= .9; ctx.strokeStyle = sp.c; ctx.globalAlpha = Math.min(1, sp.life * 3); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sp.x, sp.y); ctx.lineTo(sp.x - sp.vx * .04, sp.y - sp.vy * .04); ctx.stroke(); });
    ctx.restore();
    // paddles: shadow, glossy dome, handle knob
    g.mal.forEach((m, i) => {
      const c = CG.cols[i];
      ctx.save();
      ctx.beginPath(); ctx.ellipse(m.x + 6, m.y + 10, g.mr, g.mr * .9, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
      glow(c, 30);
      const mg = ctx.createRadialGradient(m.x - g.mr * .3, m.y - g.mr * .35, g.mr * .1, m.x, m.y, g.mr);
      mg.addColorStop(0, shade(c, .45)); mg.addColorStop(.7, c); mg.addColorStop(1, shade(c, -.35));
      ctx.beginPath(); ctx.arc(m.x, m.y, g.mr, 0, Math.PI * 2); ctx.fillStyle = mg; ctx.fill();
      noGlow(); ctx.lineWidth = 3; ctx.strokeStyle = shade(c, -.5); ctx.stroke();
      const kg = ctx.createRadialGradient(m.x - g.mr * .15, m.y - g.mr * .2, 1, m.x, m.y, g.mr * .48);
      kg.addColorStop(0, '#ffffff'); kg.addColorStop(1, shade(c, .25));
      ctx.beginPath(); ctx.arc(m.x, m.y, g.mr * .45, 0, Math.PI * 2); ctx.fillStyle = kg; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = shade(c, -.4); ctx.stroke();
      ctx.restore();
      if (!CG.P[i].has) fitTxt(CG.mode === 'camera' ? 'Show your hand' : 'Move to play', i ? W * .75 : W * .25, g.bot - 40, 22, '#fff', W * .4, 'Nunito');
    });
    if (g.wait > 0 && g.msg > 0) { ctx.save(); glow('#ffd23f', 24); fitTxt('Get ready!', W / 2, cy - h * .3, 48, '#fff', W * .5); ctx.restore(); }
  }
});
