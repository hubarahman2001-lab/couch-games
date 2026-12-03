// ================= BALLOON PUMP =================
// Open and close your fist as fast as you can to pump up your balloon. It slowly leaks.
// First balloon to pop wins.
'use strict';
CG.games.push({
  id: 'pump', name: 'Balloon Pump', blurb: 'Pump your fist fast. First balloon to pop wins.',
  howto: ['Open and close your fist as fast as you can: every squeeze pumps air in.', 'Your balloon slowly leaks, so keep pumping!', 'First balloon to pop wins.'],
  keys: 'Keyboard: tap F (Player 1) or L (Player 2). Touch: tap fast on your side.',
  start() { this.air = [0, 0]; this.base = [CG.P[0].pumps, CG.P[1].pumps]; this.go = 3.2; this.popped = -1; this.t = 0; this.shake = [0, 0]; this.need = 30; this.last = [0, 0]; },
  update(dt) {
    const g = this;
    if (g.go > 0) { const was = Math.ceil(g.go); g.go -= dt; if (Math.ceil(g.go) !== was && g.go > 0) SFX.tick(); if (g.go <= 0) { SFX.go(); g.base = [CG.P[0].pumps, CG.P[1].pumps]; } return; }
    if (g.popped >= 0) { g.t += dt; if (g.t > 1.6) CG.end(g.popped, 'Popped first!'); return; }
    [0, 1].forEach(i => {
      const n = CG.P[i].pumps - g.base[i];
      if (n > g.last[i]) { g.air[i] += n - g.last[i]; g.shake[i] = .15; SFX.pump(); }
      g.last[i] = n;
      g.air[i] = Math.max(0, g.air[i] - dt * 1.2);
      g.shake[i] = Math.max(0, g.shake[i] - dt);
      if (g.air[i] >= g.need && g.popped < 0) { g.popped = i; g.t = 0; SFX.pop(); burst(i ? CG.W * .75 : CG.W * .25, CG.H * .42, CG.cols[i], 80); }
    });
  },
  draw() {
    const g = this, W = CG.W, H = CG.H;
    drawSplit(); drawNames(null, 'First to pop');
    [0, 1].forEach(i => {
      const x = i ? W * .75 : W * .25, k = Math.min(1, g.air[i] / g.need), r = lerp(Math.min(W, H) * .06, Math.min(W * .2, H * .3), k);
      const cy = H * .74 - r, sh = g.shake[i] ? rand(-4, 4) : 0;
      // string and pump
      ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, cy + r * 1.05); ctx.quadraticCurveTo(x + 18, H * .8, x, H * .86); ctx.stroke();
      rr(x - 30, H * .86, 60, 26, 8); ctx.fillStyle = '#4a4580'; ctx.fill();
      if (g.popped === i) { fitTxt('POP!', x, H * .45, clamp(W / 9, 50, 140), CG.cols[i], W * .4); return; }
      ctx.save(); ctx.translate(x + sh, cy);
      ctx.beginPath(); ctx.ellipse(0, 0, r * .86, r, 0, 0, Math.PI * 2); ctx.fillStyle = CG.cols[i]; ctx.fill();
      ctx.beginPath(); ctx.ellipse(-r * .32, -r * .4, r * .16, r * .26, -.5, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-8, r - 2); ctx.lineTo(8, r - 2); ctx.lineTo(0, r + 10); ctx.closePath(); ctx.fillStyle = CG.cols[i]; ctx.fill();
      ctx.restore();
      // air meter
      rr(x - W * .15, H * .93, W * .3, 14, 7); ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fill();
      rr(x - W * .15, H * .93, W * .3 * k, 14, 7); ctx.fillStyle = CG.cols[i]; ctx.fill();
      if (!CG.P[i].has && g.go <= 0) fitTxt(CG.mode === 'camera' ? 'Show your hand' : 'Tap F / L', x, H * .2, 26, '#fff', W * .4, 'Nunito');
    });
    if (g.go > 0) fitTxt(String(Math.ceil(g.go)), W / 2, msgY(), clamp(W / 7, 60, 160), '#ffd23f', W * .3);
    else if (g.popped < 0) fitTxt('PUMP!', W / 2, msgY(), clamp(W / 14, 36, 90), '#ffd23f', W * .3);
  }
});
