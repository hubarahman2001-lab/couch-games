/* © 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell. */
// ================= SHADOW PLAY =================
// Your body becomes a shadow on a lamp-lit wall. Little glowing critters drop from the ceiling,
// land on your shadow and walk along it. Keep them on your shadow to score; tip them off and they fall.
// Camera: MediaPipe Selfie Segmentation (free, runs in the browser) cuts your outline out of the picture.
// Keyboard / touch: your hand makes a round shadow puppet instead.
'use strict';
const SEG = { ready: false, loading: false, mask: null, last: 0, model: null };
const SEG_VER = '0.1.1675465747';
async function loadSeg() {
  if (SEG.loading || SEG.ready) return;
  SEG.loading = true;
  for (const base of ['https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation@' + SEG_VER + '/', 'https://unpkg.com/@mediapipe/selfie_segmentation@' + SEG_VER + '/']) {
    try {
      await loadScript(base + 'selfie_segmentation.js');
      const m = new window.SelfieSegmentation({ locateFile: f => base + f });
      m.setOptions({ modelSelection: 1 });
      m.onResults(r => { SEG.mask = r.segmentationMask; SEG.t = now(); });
      await m.initialize();
      SEG.model = m; SEG.ready = true; break;
    } catch (e) {}
  }
  SEG.loading = false;
}
async function segPump() {
  if (!SEG.ready || SEG.busy || !CG.game || CG.game.id !== 'shadow' || video.readyState < 2) return;
  if (now() - SEG.last < 1 / 20) return;
  SEG.busy = true; SEG.last = now();
  try { await SEG.model.send({ image: video }); } catch (e) {}
  SEG.busy = false;
}

const CRIT_COLS = ['#ffd23f', '#7dffb0', '#ff9ad5', '#9fd4ff', '#ffb36b', '#c7a8ff'];
CG.games.push({
  id: 'shadow', name: 'Shadow Play', blurb: 'Critters walk on your shadow. Keep them on it!',
  howto: ['Your body casts a shadow on the wall behind you.', 'Little critters drop from the ceiling and walk along whatever shadow they land on.', 'Every second a critter rides on your half of the screen scores you a point. Golden ones score triple.', 'Lift them, carry them, catch them. Tip them off and they fall.', '60 seconds. Most points wins.'],
  keys: 'Keyboard: W A S D and the arrows move a round shadow puppet. Touch: drag on your half.',
  start() {
    const g = this;
    g.s = [0, 0]; g.acc = [0, 0]; g.time = 60; g.crit = []; g.spawn = 0; g.fx = [];
    g.GW = 160; g.GH = Math.max(60, Math.round(160 * CG.H / CG.W));
    g.M = document.createElement('canvas'); g.M.width = g.GW; g.M.height = g.GH;
    g.mx = g.M.getContext('2d', { willReadFrequently: true });
    g.occ = new Uint8Array(g.GW * g.GH);
    if (CG.mode === 'camera') loadSeg();
  },
  resize() { this.GH = Math.max(60, Math.round(160 * CG.H / CG.W)); this.M.height = this.GH; this.occ = new Uint8Array(this.GW * this.GH); },
  // Build the low-res shadow map for this frame
  buildMask() {
    const g = this, m = g.mx, GW = g.GW, GH = g.GH;
    m.clearRect(0, 0, GW, GH);
    if (CG.mode === 'camera' && SEG.mask && now() - SEG.t < 1) {
      const vw = video.videoWidth || 1280, vh = video.videoHeight || 720, k = Math.max(GW / vw, GH / vh);
      m.save(); m.translate(GW, 0); m.scale(-1, 1);
      m.drawImage(SEG.mask, (GW - vw * k) / 2, (GH - vh * k) / 2, vw * k, vh * k);
      m.restore();
    } else {
      // shadow puppets: a head-and-shoulders shape under each hand
      m.fillStyle = '#000';
      CG.P.forEach(p => {
        if (!p.has) return;
        const x = p.x / CG.W * GW, y = p.y / CG.H * GH, r = GW * .055;
        m.beginPath(); m.arc(x, y, r, 0, 7); m.fill();
        m.beginPath(); m.ellipse(x, y + r * 2.4, r * 1.9, r * 1.3, 0, Math.PI, 0); m.lineTo(x + r * 1.9, GH); m.lineTo(x - r * 1.9, GH); m.closePath(); m.fill();
        m.fillRect(x - r * .45, y, r * .9, r * 1.4);
      });
    }
    const d = m.getImageData(0, 0, GW, GH).data, o = g.occ;
    for (let i = 0, j = 0; i < o.length; i++, j += 4) o[i] = (d[j + 3] > 110 && (d[j] > 90 || d[j + 1] > 90 || d[j + 2] > 90 || CG.mode !== 'camera')) ? 1 : 0;
  },
  solid(x, y) {
    const g = this, c = Math.floor(x / CG.W * g.GW), r = Math.floor(y / CG.H * g.GH);
    if (c < 0 || c >= g.GW || r < 0) return false;
    if (r >= g.GH) return false;
    return g.occ[r * g.GW + c] === 1;
  },
  update(dt) {
    const g = this, W = CG.W, H = CG.H, cellH = H / g.GH;
    segPump();
    g.buildMask();
    g.time -= dt;
    if (g.time <= 0) { const w = g.s[0] === g.s[1] ? -1 : g.s[0] > g.s[1] ? 0 : 1; CG.end(w, g.s[0] + ' – ' + g.s[1]); return; }
    // spawn
    g.spawn -= dt;
    if (g.spawn <= 0 && g.crit.length < 12) {
      g.spawn = rand(.5, 1.1);
      const gold = Math.random() < .14;
      g.crit.push({ x: rand(W * .06, W * .94), y: -30, vx: 0, vy: rand(40, 120), r: clamp(W / 52, 14, 26) * (gold ? 1.2 : 1), dir: Math.random() < .5 ? -1 : 1, on: false, c: gold ? '#ffd23f' : CRIT_COLS[1 + Math.floor(Math.random() * 5)], gold, t: rand(0, 6), blink: rand(2, 5), air: 0, happy: 0 });
    }
    for (let k = g.crit.length - 1; k >= 0; k--) {
      const c = g.crit[k];
      c.t += dt; c.blink -= dt; if (c.blink < -.12) c.blink = rand(2, 5);
      const foot = () => c.y + c.r;
      if (g.solid(c.x, foot() + 1)) {
        // standing (or buried): climb to the surface; a shadow rising fast flings them up
        let lift = 0;
        while (g.solid(c.x, foot()) && lift < 40) { c.y -= cellH * .5; lift++; }
        if (lift > 6) c.vy = -Math.min(700, lift * 45); else c.vy = Math.max(0, c.vy * 0);
        if (!c.on && lift <= 6) { c.on = true; c.happy = .6; SFX.wall(); g.fx.push({ x: c.x, y: foot(), t: 0, c: c.c }); }
        if (c.vy >= 0) {
          // walk along the shadow, stepping up small bumps and turning at walls
          const step = c.dir * clamp(W / 18, 40, 80) * dt, nx = c.x + step;
          let up = 0;
          while (g.solid(nx, foot() - up * cellH * .5) && up < 8) up++;
          if (up >= 8 || nx < c.r || nx > W - c.r) c.dir *= -1;
          else { c.x = nx; c.y -= up * cellH * .5; }
          // score for whoever's half it is on
          const side = c.x < W / 2 ? 0 : 1;
          g.acc[side] += dt * (c.gold ? 3 : 1);
          if (g.acc[side] >= 1) { const n = Math.floor(g.acc[side]); g.s[side] += n; g.acc[side] -= n; }
          if (Math.random() < dt * .25) c.dir *= -1;
        }
      } else {
        c.on = false;
      }
      if (!c.on || c.vy < 0) { c.vy = Math.min(c.vy + 520 * dt, 240); c.y += c.vy * dt; c.x += c.vx * dt + Math.sin(c.t * 2.2) * 18 * dt; c.vx *= .98; }
      c.happy = Math.max(0, c.happy - dt);
      if (c.y - c.r > H + 10) { g.crit.splice(k, 1); }
    }
    g.fx = g.fx.filter(f => (f.t += dt) < .5);
  },
  draw() {
    const g = this, W = CG.W, H = CG.H;
    // lamp-lit plaster wall
    const wall = ctx.createRadialGradient(W / 2, -H * .15, H * .1, W / 2, H * .3, Math.max(W, H) * .95);
    wall.addColorStop(0, '#fff1c9'); wall.addColorStop(.45, '#f3c98e'); wall.addColorStop(1, '#6d3f2a');
    ctx.fillStyle = wall; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(120,70,40,.06)';
    for (let y = 0; y < H; y += 46) for (let x = (y / 46) % 2 ? 0 : 60; x < W; x += 120) { rr(x + 4, y + 4, 112, 38, 6); ctx.fill(); }
    // half tints so each player knows their side
    ctx.fillStyle = 'rgba(47,180,255,.07)'; ctx.fillRect(0, 0, W / 2, H);
    ctx.fillStyle = 'rgba(255,138,43,.07)'; ctx.fillRect(W / 2, 0, W / 2, H);
    // the shadow: soft and slightly blue, scaled up from the mask
    ctx.save();
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    const sh = document.createElement('canvas'); sh.width = g.GW; sh.height = g.GH;
    const sx = sh.getContext('2d'); sx.drawImage(g.M, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = 'rgba(28,24,46,.86)'; sx.fillRect(0, 0, g.GW, g.GH);
    ctx.drawImage(sh, 0, 0, W, H);
    ctx.restore();
    drawSplit(.6);
    drawNames(g.s, Math.ceil(g.time) + ' s');
    if (CG.mode === 'camera' && !SEG.ready) fitTxt(SEG.loading ? 'Loading the shadow maker…' : 'Shadow maker unavailable: using hand puppets', W / 2, msgY() + 40, 26, '#5a2a12', W * .8, 'Nunito');
    // landing rings
    g.fx.forEach(f => { ctx.save(); ctx.globalAlpha = 1 - f.t / .5; ctx.strokeStyle = f.c; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(f.x, f.y, 10 + f.t * 60, 4 + f.t * 16, 0, 0, 7); ctx.stroke(); ctx.restore(); });
    // critters
    g.crit.forEach(c => {
      ctx.save(); ctx.translate(c.x, c.y);
      const bob = c.on ? Math.abs(Math.sin(c.t * 10)) * c.r * .12 : 0, squash = c.happy > .4 ? 1 + (c.happy - .4) * 1.2 : 1;
      ctx.translate(0, -bob); ctx.scale(squash, 1 / squash);
      glow(c.c, c.gold ? 30 : 18);
      const bg = ctx.createRadialGradient(-c.r * .35, -c.r * .4, c.r * .1, 0, 0, c.r);
      bg.addColorStop(0, '#ffffff'); bg.addColorStop(.35, c.c); bg.addColorStop(1, shade(c.c, -.35));
      ctx.beginPath(); ctx.ellipse(0, 0, c.r, c.r * .92, 0, 0, 7); ctx.fillStyle = bg; ctx.fill(); noGlow();
      // legs
      if (c.on) { ctx.strokeStyle = shade(c.c, -.5); ctx.lineWidth = 3; ctx.lineCap = 'round'; const s = Math.sin(c.t * 12) * c.r * .25; ctx.beginPath(); ctx.moveTo(-c.r * .4, c.r * .8); ctx.lineTo(-c.r * .4 + s, c.r * 1.05); ctx.moveTo(c.r * .4, c.r * .8); ctx.lineTo(c.r * .4 - s, c.r * 1.05); ctx.stroke(); }
      // antenna
      ctx.strokeStyle = shade(c.c, -.4); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -c.r * .85); ctx.quadraticCurveTo(c.r * .3 * c.dir, -c.r * 1.4, c.r * .45 * c.dir, -c.r * 1.45); ctx.stroke();
      ctx.fillStyle = c.gold ? '#fff' : shade(c.c, .3); ctx.beginPath(); ctx.arc(c.r * .45 * c.dir, -c.r * 1.45, c.r * .14, 0, 7); ctx.fill();
      // face
      const ex = c.r * .32, ey = -c.r * .1, look = c.dir * c.r * .08;
      if (c.blink < 0) { ctx.strokeStyle = '#2a1d2e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-ex - 3 + look, ey); ctx.lineTo(-ex + 3 + look, ey); ctx.moveTo(ex - 3 + look, ey); ctx.lineTo(ex + 3 + look, ey); ctx.stroke(); }
      else { ctx.fillStyle = '#2a1d2e'; [-ex, ex].forEach(x => { ctx.beginPath(); ctx.arc(x + look, ey, c.r * .14, 0, 7); ctx.fill(); }); ctx.fillStyle = '#fff'; [-ex, ex].forEach(x => { ctx.beginPath(); ctx.arc(x + look + 1.5, ey - 1.5, c.r * .05, 0, 7); ctx.fill(); }); }
      ctx.strokeStyle = '#2a1d2e'; ctx.lineWidth = 2;
      if (c.on) { ctx.beginPath(); ctx.arc(look, c.r * .2, c.r * .22, .2, Math.PI - .2); ctx.stroke(); }
      else { ctx.beginPath(); ctx.ellipse(look, c.r * .32, c.r * .1, c.r * .14, 0, 0, 7); ctx.fillStyle = '#2a1d2e'; ctx.fill(); }
      ctx.restore();
    });
    [0, 1].forEach(i => { if (!CG.P[i].has) fitTxt(CG.mode === 'camera' ? 'Step into the light' : 'Move your puppet', i ? W * .75 : W * .25, H - 40, 24, '#5a2a12', W * .42, 'Nunito'); });
  }
});
