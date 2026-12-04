/* © 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell. */
// ================= ROCK PAPER SCISSORS SHOWDOWN =================
// Both make a fist to start. Rock… Paper… Scissors… SHOOT! Both throw at once. First to 3.
'use strict';
const BEATS = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
CG.games.push({
  id: 'rps', name: 'Rock Paper Scissors', blurb: 'Both throw at once. First to 3.',
  howto: ['Both players make a fist to start a round.', 'Shake your fist with the count: Rock… Paper… Scissors…', 'On SHOOT!, show rock, paper or scissors with your palm towards the camera.', 'First to 3 wins.'],
  keys: 'Keyboard: Player 1 presses 1 2 3, Player 2 presses 8 9 0 (rock, paper, scissors) on SHOOT!. F / L to start.',
  start() { this.s = [0, 0]; this.round(); },
  round() { this.ph = 'ready'; this.hold = 0; this.t = 0; this.pick = [null, null]; this.samples = [[], []]; this.res = null; this.beat = -1; },
  key(k) { if (this.ph === 'count') { const m = { 1: [0, 'rock'], 2: [0, 'paper'], 3: [0, 'scissors'], 8: [1, 'rock'], 9: [1, 'paper'], 0: [1, 'scissors'] }[k]; if (m) this.kpick = this.kpick || [null, null], this.kpick[m[0]] = m[1]; } if (this.ph === 'ready' && (k === 'f' || k === 'l')) this.kready = this.kready || [false, false], this.kready[k === 'f' ? 0 : 1] = true; },
  update(dt) {
    const g = this, P = CG.P, beat = .65;
    g.t += dt;
    if (g.ph === 'ready') {
      const ok = [0, 1].map(i => (P[i].has && (P[i].fist || P[i].shape === 'rock')) || (g.kready && g.kready[i]));
      if (ok[0] && ok[1]) g.hold += dt; else g.hold = 0;
      if (g.hold > .6) { g.ph = 'count'; g.t = 0; g.kpick = [null, null]; g.kready = null; }
    } else if (g.ph === 'count') {
      const n = Math.min(3, Math.floor(g.t / beat));
      if (n > g.beat) { g.beat = n; n === 3 ? SFX.go() : SFX.tick(); }
      const ts = g.t - 3 * beat;
      if (ts > 0.05) [0, 1].forEach(i => { if (P[i].shape) g.samples[i].push(P[i].shape); });
      if (ts > .55) {
        g.pick = [0, 1].map(i => (g.kpick && g.kpick[i]) || mostCommon(g.samples[i]));
        const miss = [0, 1].filter(i => !g.pick[i]);
        if (miss.length) { g.res = { win: -2, line: miss.length === 2 ? "Didn't catch either throw" : "Didn't catch " + CG.names[miss[0]] + "'s throw" }; }
        else if (g.pick[0] === g.pick[1]) g.res = { win: -1, line: 'Tie!' };
        else { const w = BEATS[g.pick[0]] === g.pick[1] ? 0 : 1; g.s[w]++; g.res = { win: w, line: CG.names[w] + ' wins the round' }; burst(w ? CG.W * .75 : CG.W * .25, CG.H * .5, CG.cols[w], 40); SFX.hit(); }
        g.ph = 'show'; g.t = 0;
      }
    } else if (g.ph === 'show' && g.t > 2.3) {
      const w = g.s[0] >= 3 ? 0 : g.s[1] >= 3 ? 1 : -1;
      if (w >= 0) { CG.end(w, g.s[0] + ' – ' + g.s[1]); return; }
      g.round();
    }
  },
  draw() {
    const g = this, W = CG.W, H = CG.H, P = CG.P, big = clamp(W / 10, 44, 120), size = clamp(W / 5.5, 120, 260);
    drawSplit(); drawNames(g.s, 'First to 3');
    const words = ['Rock…', 'Paper…', 'Scissors…', 'SHOOT!'];
    [0, 1].forEach(i => {
      const x = i ? W * .75 : W * .25;
      let shape = 'rock', wob = 0;
      if (g.ph === 'count' && g.beat < 3) wob = Math.sin(g.t / .65 * Math.PI * 2) * size * .12;
      if (g.ph === 'show' && g.pick[i]) shape = g.pick[i];
      if (g.ph === 'ready' && P[i].has && P[i].shape) shape = P[i].shape;
      const dim = g.ph === 'show' && g.res && g.res.win >= 0 && g.res.win !== i;
      drawShape(shape, x, H * .55 + wob, size, dim ? 'rgba(255,255,255,.25)' : CG.cols[i], i === 1);
      if (g.ph === 'ready') fitTxt(!P[i].has && !(g.kready && g.kready[i]) ? (CG.mode === 'camera' ? 'Show your hand' : 'Press F / L') : 'Make a fist to start', x, H * .85, 26, '#fff', W * .42, 'Nunito');
      if (g.ph === 'show' && g.pick[i]) fitTxt(g.pick[i][0].toUpperCase() + g.pick[i].slice(1), x, H * .85, 34, '#fff', W * .4);
    });
    if (g.ph === 'count') fitTxt(words[Math.max(0, g.beat)], W / 2, msgY(), big, g.beat === 3 ? '#ffd23f' : '#fff', W * .8);
    if (g.ph === 'show' && g.res) fitTxt(g.res.line, W / 2, msgY(), big * .5, g.res.win >= 0 ? CG.cols[g.res.win] : '#fff', W * .9);
    if (g.ph === 'ready') fitTxt('Both make a fist', W / 2, msgY(), big * .5, '#ffd23f', W * .8);
  }
});
function mostCommon(a) { if (!a.length) return null; const c = {}; a.forEach(x => c[x] = (c[x] || 0) + 1); return Object.keys(c).sort((x, y) => c[y] - c[x])[0]; }
