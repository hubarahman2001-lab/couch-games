/* © 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell. */
// ================= CAMERA HANDS =================
// MediaPipe Hands (free, runs in the browser) finds up to 4 hands in the webcam picture.
// The picture is mirrored, so moving your hand right moves it right on screen.
// For each hand: palm position, index fingertip, how big it is (closer = bigger), fist or open, and rock/paper/scissors shape.
'use strict';

const HANDS = { list: [], ready: false, fps: 0 };
const MP_VER = '0.4.1675469240';
const MP_CDNS = ['https://cdn.jsdelivr.net/npm/@mediapipe/hands@' + MP_VER + '/', 'https://unpkg.com/@mediapipe/hands@' + MP_VER + '/'];
const video = $('cam');

function loadScript(src) {
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
}

// camera picture → screen: the picture fills the screen (cropped to fit) and is mirrored
function toScreen(l) {
  const vw = video.videoWidth || 1280, vh = video.videoHeight || 720;
  const k = Math.max(CG.W / vw, CG.H / vh), ox = (CG.W - vw * k) / 2, oy = (CG.H - vh * k) / 2;
  return { x: CG.W - (l.x * vw * k + ox), y: l.y * vh * k + oy };
}
const d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0));
// how bent the four fingers are: open hand about 1.8–2.2, fist about 1 or less
function curlOf(q) {
  let s = 0;
  [[8, 5], [12, 9], [16, 13], [20, 17]].forEach(f => { s += d3(q[f[0]], q[0]) / Math.max(1e-6, d3(q[f[1]], q[0])); });
  return s / 4;
}
// rock / paper / scissors from how straight each finger is (the same method as Hand Games)
const SF = [[8, 7, 6, 5], [12, 11, 10, 9], [16, 15, 14, 13], [20, 19, 18, 17]], REACH = [1.16, 1.05, 1.05, 1.14], BEND = [79.5, 130.4, 138.2, 139.5];
function bendAt(a, b, c) {
  const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = c.x - b.x, vy = c.y - b.y, vz = c.z - b.z;
  const d = Math.hypot(ux, uy, uz) * Math.hypot(vx, vy, vz);
  return d ? Math.acos(clamp((ux * vx + uy * vy + uz * vz) / d, -1, 1)) * 180 / Math.PI : 0;
}
function shapeOf(q) {
  const s = SF.map((f, k) => {
    const t = q[f[0]], dj = q[f[1]], p = q[f[2]], m = q[f[3]], w = q[0];
    const reach = d3(t, w) / Math.max(1e-6, d3(p, w)), bend = bendAt(w, m, p) + bendAt(m, p, dj) + bendAt(p, dj, t);
    return ((reach - REACH[k]) / .25 + (BEND[k] - bend) / 60) / 2;
  }), m = .1;
  if (s[0] > m && s[1] > m) { if (s[2] > m && s[3] > -.5) return 'paper'; if (s[2] < -m && s[3] < m) return 'scissors'; return null; }
  if (s[0] < -m && s[1] < -m && s[2] < -m) return 'rock';
  return null;
}

// fist with two thresholds so it doesn't flicker; remembered per screen side
const gripMem = [{ fist: false, n: 0 }, { fist: false, n: 0 }];
function onResults(res) {
  const t = now();
  HANDS.frames = (HANDS.frames || 0) + 1;
  if (!HANDS.fpsT) HANDS.fpsT = t;
  if (t - HANDS.fpsT >= 1) { HANDS.fps = HANDS.frames; HANDS.frames = 0; HANDS.fpsT = t; }
  HANDS.list = (res.multiHandLandmarks || []).map(lms => {
    const vw = video.videoWidth || 1280, vh = video.videoHeight || 720;
    const q = lms.map(l => ({ x: l.x * vw, y: l.y * vh, z: (l.z || 0) * vw }));
    const pts = lms.map(toScreen);
    const palm = [0, 5, 9, 13, 17].reduce((a, k) => ({ x: a.x + pts[k].x / 5, y: a.y + pts[k].y / 5 }), { x: 0, y: 0 });
    const curl = curlOf(q), side = palm.x < CG.W / 2 ? 0 : 1, g = gripMem[side];
    const flip = g.fist ? curl > 1.55 : curl < 1.3;
    g.n = flip ? g.n + 1 : 0;
    if (g.n >= 2) { g.fist = !g.fist; g.n = 0; }
    return { x: palm.x, y: palm.y, tx: pts[8].x, ty: pts[8].y, size: Math.hypot(pts[0].x - pts[9].x, pts[0].y - pts[9].y), fist: g.fist, shape: shapeOf(q), pts: pts };
  });
}

async function startCamera(say) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('This browser has no camera access. Try Chrome or Edge.');
  say('Asking for the camera…');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } });
  video.srcObject = stream;
  await video.play();
  say('Loading hand tracking (about 10 MB, only the first time)…');
  let base = null;
  for (const c of MP_CDNS) { try { await loadScript(c + 'hands.js'); base = c; break; } catch (e) {} }
  if (!base || !window.Hands) throw new Error("Couldn't load hand tracking. Check your internet connection.");
  const hands = new window.Hands({ locateFile: f => base + f });
  hands.setOptions({ maxNumHands: 4, modelComplexity: 0, minDetectionConfidence: .5, minTrackingConfidence: .5 });
  hands.onResults(onResults);
  await hands.initialize();
  HANDS.ready = true;
  let busy = false;
  const pump = async () => {
    if (!busy && video.readyState >= 2) { busy = true; try { await hands.send({ image: video }); } catch (e) {} busy = false; }
    requestAnimationFrame(pump);
  };
  pump();
}
// the camera picture, dimmed, behind the game so players can see where they are
function drawCamera(alpha) {
  if (CG.mode !== 'camera' || video.readyState < 2) return;
  const vw = video.videoWidth, vh = video.videoHeight, k = Math.max(CG.W / vw, CG.H / vh);
  ctx.save(); ctx.globalAlpha = alpha == null ? .28 : alpha;
  ctx.translate(CG.W, 0); ctx.scale(-1, 1);
  ctx.drawImage(video, (CG.W - vw * k) / 2, (CG.H - vh * k) / 2, vw * k, vh * k);
  ctx.restore();
}
