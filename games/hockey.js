// ================= AIR HOCKEY =================
// Your hand is your paddle, on your half of the table. Score in the other player's goal. First to 7.
'use strict';
CG.games.push({
  id: 'hockey', name: 'Air Hockey', blurb: 'Your hand is the paddle. First to 7.',
  howto: ['Move your hand to move your paddle. You can only use your half of the table.', 'Hit the puck into the goal on the other side.', 'Fast hand = fast shot.', 'First to 7 goals wins.'],
  keys: 'Keyboard: Player 1 W A S D, Player 2 arrow keys. Touch: drag on your half.',
  start() { this.s = [0, 0]; this.mal = [{ x: 0, y: 0 }, { x: 0, y: 0 }]; this.trail = []; this.resize(); this.serve(Math.random() < .5 ? 0 : 1); this.msg = 3; },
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
      if (p.y < g.top + g.pr) { p.y = g.top + g.pr; p.vy = Math.abs(p.vy); SFX.wall(); }
      if (p.y > g.bot - g.pr) { p.y = g.bot - g.pr; p.vy = -Math.abs(p.vy); SFX.wall(); }
      const inGoal = Math.abs(p.y - cy) < g.gh / 2;
      if (p.x < g.L + g.pr && !inGoal) { p.x = g.L + g.pr; p.vx = Math.abs(p.vx); SFX.wall(); }
      if (p.x > g.R - g.pr && !inGoal) { p.x = g.R - g.pr; p.vx = -Math.abs(p.vx); SFX.wall(); }
      if (p.x < g.L - g.pr || p.x > g.R + g.pr) {
        const scorer = p.x < g.L ? 1 : 0;
        g.s[scorer]++; SFX.goal(); burst(scorer ? g.L : g.R, cy, CG.cols[scorer], 50);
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
          if (rv < 0) { p.vx -= 1.9 * rv * nx; p.vy -= 1.9 * rv * ny; SFX.hit(); }
          const sp = Math.hypot(p.vx, p.vy), max = Math.max(CG.W, CG.H) * 1.6;
          if (sp > max) { p.vx *= max / sp; p.vy *= max / sp; }
        }
      });
    }
    g.trail.push({ x: p.x, y: p.y }); if (g.trail.length > 10) g.trail.shift();
  },
  draw() {
    const g = this, W = CG.W, cy = (g.top + g.bot) / 2;
    // table
    ctx.save();
    rr(g.L, g.top, g.R - g.L, g.bot - g.top, 26); ctx.fillStyle = 'rgba(20,40,80,.55)'; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(W / 2, g.top); ctx.lineTo(W / 2, g.bot); ctx.stroke();
    ctx.beginPath(); ctx.arc(W / 2, cy, (g.bot - g.top) * .15, 0, Math.PI * 2); ctx.stroke();
    [0, 1].forEach(i => { ctx.fillStyle = CG.cols[i]; const x = i ? g.R - 4 : g.L - 6; ctx.fillRect(x, cy - g.gh / 2, 10, g.gh); });
    ctx.restore();
    drawNames(g.s, 'First to 7');
    // puck and trail
    g.trail.forEach((t, k) => { ctx.globalAlpha = k / g.trail.length * .35; ctx.beginPath(); ctx.arc(t.x, t.y, g.pr, 0, Math.PI * 2); ctx.fillStyle = '#ffd23f'; ctx.fill(); });
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(g.p.x, g.p.y, g.pr, 0, Math.PI * 2); ctx.fillStyle = '#ffd23f'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#7a5a00'; ctx.stroke();
    // paddles
    g.mal.forEach((m, i) => {
      ctx.beginPath(); ctx.arc(m.x, m.y, g.mr, 0, Math.PI * 2); ctx.fillStyle = CG.cols[i]; ctx.fill();
      ctx.beginPath(); ctx.arc(m.x, m.y, g.mr * .45, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill();
      if (!CG.P[i].has) fitTxt(CG.mode === 'camera' ? 'Show your hand' : 'Move to play', i ? W * .75 : W * .25, g.bot - 40, 22, '#fff', W * .4, 'Nunito');
    });
    if (g.wait > 0 && g.msg > 0) fitTxt('Get ready!', W / 2, cy - (g.bot - g.top) * .3, 44, '#fff', W * .5);
  }
});
