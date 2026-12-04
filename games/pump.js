/* © 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell. */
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
      if (g.air[i] >= g.need && g.popped < 0) { g.popped = i; g.t = 0; SFX.pop(); burst(i ? CG.W * .75 : CG.W * .25, CG.H * .42, CG.cols[i], 90); g.shreds = Array.from({ length: 18 }, () => ({ x: i ? CG.W * .75 : CG.W * .25, y: CG.H * .42, vx: rand(-500, 500), vy: rand(-500, 100), a: rand(0, 6), va: rand(-10, 10), life: 1.4 })); }
    });
  },
  draw(dt) {
    const g = this, W = CG.W, H = CG.H; dt = dt || .016;
    drawSplit(); drawNames(null, 'First to pop');
    [0, 1].forEach(i => {
      const c = CG.cols[i], x = i ? W * .75 : W * .25, k = Math.min(1, g.air[i] / g.need), r = lerp(Math.min(W, H) * .06, Math.min(W * .19, H * .28), k);
      const baseY = H * .84, cy = H * .72 - r, sh = g.shake[i] ? rand(-4, 4) : 0;
      // spotlight on the floor
      const sp = ctx.createRadialGradient(x, baseY + 10, 0, x, baseY + 10, W * .2);
      sp.addColorStop(0, `rgba(255,255,255,${.12 + k * .1})`); sp.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sp; ctx.beginPath(); ctx.ellipse(x, baseY + 10, W * .2, 40, 0, 0, 7); ctx.fill();
      // hand pump: barrel + plunger that dips on each pump
      const px = x + Math.min(W * .11, 150), dip = g.shake[i] / .15;
      ctx.save();
      const bar = ctx.createLinearGradient(px - 16, 0, px + 16, 0); bar.addColorStop(0, '#6f68b8'); bar.addColorStop(.5, '#a59cf0'); bar.addColorStop(1, '#5a529e');
      ctx.fillStyle = bar; rr(px - 16, baseY - 90, 32, 90, 8); ctx.fill(); ctx.strokeStyle = '#2b2766'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#d0ccff'; ctx.fillRect(px - 4, baseY - 130 + dip * 30, 8, 40);
      ctx.fillStyle = c; rr(px - 34, baseY - 142 + dip * 30, 68, 16, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2b2766'; rr(px - 40, baseY - 6, 80, 12, 6); ctx.fill();
      // hose to the balloon
      ctx.strokeStyle = '#3a3577'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px - 14, baseY - 20); ctx.bezierCurveTo(px - 60, baseY + 10, x + 20, baseY + 6, x, cy + r * 1.08); ctx.stroke();
      ctx.restore();
      if (g.popped === i) {
        ctx.save(); glow(c, 40); fitTxt('POP!', x, H * .45, clamp(W / 8, 60, 160), '#fff', W * .4); ctx.restore();
        if (g.shreds) g.shreds.forEach(s2 => { s2.life -= dt / 2; s2.vy += 900 * dt / 2; s2.x += s2.vx * dt / 2; s2.y += s2.vy * dt / 2; s2.a += s2.va * dt / 2; ctx.save(); ctx.globalAlpha = Math.max(0, s2.life); ctx.translate(s2.x, s2.y); ctx.rotate(s2.a); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-14, -6); ctx.quadraticCurveTo(0, -14, 14, -4); ctx.lineTo(10, 6); ctx.quadraticCurveTo(0, 0, -12, 6); ctx.fill(); ctx.restore(); });
        return;
      }
      // balloon
      ctx.save(); ctx.translate(x + sh, cy);
      const wob = Math.sin(CG.t * 3 + i) * .04;
      ctx.rotate(wob);
      glow(c, 20 + k * 40);
      const bg = ctx.createRadialGradient(-r * .35, -r * .45, r * .05, 0, 0, r * 1.1);
      bg.addColorStop(0, shade(c, .6)); bg.addColorStop(.45, c); bg.addColorStop(1, shade(c, -.45));
      ctx.beginPath(); ctx.moveTo(0, r);
      ctx.bezierCurveTo(r * .95, r * .7, r * 1.02, -r * .6, 0, -r); ctx.bezierCurveTo(-r * 1.02, -r * .6, -r * .95, r * .7, 0, r);
      ctx.fillStyle = bg; ctx.fill(); noGlow();
      ctx.beginPath(); ctx.ellipse(-r * .34, -r * .42, r * .14, r * .26, -.5, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(-r * .18, -r * .1, r * .05, r * .08, -.5, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-9, r + 10); ctx.lineTo(9, r + 10); ctx.lineTo(0, r - 2); ctx.closePath(); ctx.fillStyle = shade(c, -.25); ctx.fill();
      // stretch lines when nearly full
      if (k > .75) { ctx.strokeStyle = `rgba(255,255,255,${(k - .75) * 2})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r * .75, -2.6, -1.9); ctx.stroke(); }
      ctx.restore();
      // air meter
      rr(x - W * .15, H * .93, W * .3, 16, 8); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill();
      ctx.save(); glow(c, 14); rr(x - W * .15, H * .93, Math.max(16, W * .3 * k), 16, 8);
      const mg = ctx.createLinearGradient(x - W * .15, 0, x + W * .15, 0); mg.addColorStop(0, shade(c, .3)); mg.addColorStop(1, c);
      ctx.fillStyle = mg; ctx.fill(); ctx.restore();
      if (k > .8) { ctx.save(); ctx.globalAlpha = .6 + Math.sin(CG.t * 14) * .4; fitTxt('Almost!', x, cy - r - 30, 30, '#ffd23f', W * .3); ctx.restore(); }
      if (!CG.P[i].has && g.go <= 0) fitTxt(CG.mode === 'camera' ? 'Show your hand' : 'Tap F / L', x, H * .2, 26, '#fff', W * .4, 'Nunito');
    });
    ctx.save(); glow('#ffd23f', 30);
    if (g.go > 0) fitTxt(String(Math.ceil(g.go)), W / 2, msgY(), clamp(W / 7, 60, 160), '#ffd23f', W * .3);
    else if (g.popped < 0) fitTxt('PUMP!', W / 2, msgY(), clamp(W / 14, 36, 90), '#ffd23f', W * .3);
    ctx.restore();
  }
});
