/* © 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell. */
// ================= QUICK DRAW =================
// Both players hold a fist. Wait for it… on "DRAW!", open your hand. Fastest wins the round.
// Open too early and you lose the round. First to 3.
'use strict';
CG.games.push({
  id: 'draw', name: 'Quick Draw', blurb: 'Fist… wait… DRAW! Fastest hand wins.',
  howto: ['Both players hold up a fist to start a round.', 'Keep your fist closed while it says "Wait…".', 'When it says DRAW!, open your hand as fast as you can.', 'Open too early and you lose the round. First to 3.'],
  keys: 'Keyboard: hold F (Player 1) or L (Player 2) as your fist, let go to draw. Touch: press and hold on your side, let go to draw.',
  start() { this.s = [0, 0]; this.round(); },
  round() { this.ph = 'ready'; this.hold = 0; this.t = 0; this.res = null; },
  update(dt) {
    const g = this, P = CG.P;
    g.t += dt;
    if (g.ph === 'ready') {
      if (P[0].has && P[0].fist && P[1].has && P[1].fist) g.hold += dt; else g.hold = 0;
      if (g.hold > .7) { g.ph = 'wait'; g.t = 0; g.delay = rand(1.6, 4.2); SFX.tick(); }
    } else if (g.ph === 'wait') {
      const early = [0, 1].filter(i => P[i].has && !P[i].fist);
      if (early.length) {
        const fouler = early[0], other = 1 - fouler;
        if (early.length === 2) { g.res = { win: -1, line: 'Both too early!' }; SFX.foul(); }
        else { g.s[other]++; g.res = { win: other, line: CG.names[fouler] + ' opened too early!' }; SFX.foul(); }
        g.ph = 'show'; g.t = 0; return;
      }
      if (g.t >= g.delay) { g.ph = 'draw'; g.t = 0; g.drawAt = now(); SFX.go(); }
    } else if (g.ph === 'draw') {
      const open = [0, 1].filter(i => P[i].has && !P[i].fist);
      if (open.length || g.t > 3) {
        const ms = Math.round(g.t * 1000);
        if (!open.length) g.res = { win: -1, line: 'Nobody drew!' };
        else if (open.length === 2) g.res = { win: -1, line: 'A tie! ' + ms + ' ms' };
        else { g.s[open[0]]++; g.res = { win: open[0], line: CG.names[open[0]] + ': ' + ms + ' ms' }; burst(open[0] ? CG.W * .75 : CG.W * .25, CG.H * .5, CG.cols[open[0]], 40); SFX.hit(); }
        g.ph = 'show'; g.t = 0;
      }
    } else if (g.ph === 'show' && g.t > 2.2) {
      const w = g.s[0] >= 3 ? 0 : g.s[1] >= 3 ? 1 : -1;
      if (w >= 0) { CG.end(w, g.s[0] + ' – ' + g.s[1]); return; }
      g.round();
    }
  },
  draw() {
    const g = this, W = CG.W, H = CG.H, P = CG.P;
    if (g.ph === 'draw') { ctx.fillStyle = 'rgba(255,210,63,' + Math.max(0, .45 - g.t) + ')'; ctx.fillRect(0, 0, W, H); }
    drawSplit();
    drawNames(g.s, 'First to 3');
    const big = clamp(W / 9, 48, 130);
    [0, 1].forEach(i => {
      const x = i ? W * .75 : W * .25, p = P[i];
      drawShape(p.has ? (p.fist ? 'rock' : 'paper') : 'rock', x, H * .55, clamp(W / 6, 110, 230), p.has ? CG.cols[i] : 'rgba(255,255,255,.18)', i === 1);
      let note = !p.has ? (CG.mode === 'camera' ? 'Show your hand' : 'Press F / L') : g.ph === 'ready' && !p.fist ? 'Make a fist' : g.ph === 'ready' ? 'Ready' : '';
      if (note) fitTxt(note, x, H * .82, 30, '#fff', W * .4, 'Nunito');
    });
    if (g.ph === 'ready') fitTxt('Both make a fist', W / 2, msgY(), big * .55, '#ffd23f', W * .8);
    else if (g.ph === 'wait') fitTxt('Wait…', W / 2, msgY(), big, '#fff', W * .8);
    else if (g.ph === 'draw') fitTxt('DRAW!', W / 2, msgY(), big * 1.3, '#ffd23f', W * .9);
    else if (g.res) fitTxt(g.res.line, W / 2, msgY(), big * .55, g.res.win >= 0 ? CG.cols[g.res.win] : '#fff', W * .9);
  }
});
