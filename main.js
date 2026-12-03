// ================= MENUS, PARTY MODE AND THE GAME LOOP =================
'use strict';
{
const SPEAKER = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg>';
const MUTED = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9 5 6M22 9l-5 6"/></svg>';
let screen = 'home', pending = null;
try { const n = JSON.parse(localStorage.getItem('cg-names') || 'null'); if (n) { $('n1').value = n[0]; $('n2').value = n[1]; } } catch (e) {}

function show(id) {
  screen = id;
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id));
  $('hud').classList.toggle('on', id === 'play');
}
function names() {
  CG.names = [$('n1').value.trim() || 'Player 1', $('n2').value.trim() || 'Player 2'];
  try { localStorage.setItem('cg-names', JSON.stringify(CG.names)); } catch (e) {}
}
function ready() { return !!CG.mode; }

// game cards
$('games').innerHTML = CG.games.map(g => `<button class="gBtn" data-dwell data-g="${g.id}">${ICONS[g.id]}<b>${g.name}</b><small>${g.blurb}</small></button>`).join('');
$('games').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) howto(b.dataset.g); });

function needMode() { $('status').textContent = 'First, start the camera (or choose keyboard & touch).'; $('camBtn').focus(); return false; }
function howto(id) {
  if (!ready()) return needMode();
  names(); audio();
  const g = CG.games.find(x => x.id === id);
  pending = g;
  $('hIcon').innerHTML = ICONS[g.id]; $('hTitle').textContent = (CG.party ? 'Game ' + (CG.party.i + 1) + ' of 5: ' : '') + g.name;
  $('hList').innerHTML = g.howto.map(x => `<li>${x}</li>`).join('');
  $('hKeys').textContent = CG.mode === 'camera' ? 'Stand far enough back that your hand stays on screen. Player 1 on the left, Player 2 on the right.' : g.keys;
  show('howto');
}
function play() {
  const g = pending; if (!g) return;
  CG.game = g; CG.over = null; confetti.length = 0;
  CG.P.forEach(p => { p.pumps = 0; p.lastFist = p.fist; });
  g.start(); show('play');
}
CG.end = (winner, score) => {
  if (screen !== 'play') return;
  const g = CG.game; CG.game = null; CG.over = g;
  if (winner >= 0) { SFX.win(); burst(winner ? CG.W * .75 : CG.W * .25, CG.H * .4, CG.cols[winner], 90); }
  const P = CG.party;
  if (P) { if (winner >= 0) P.wins[winner]++; P.done.push({ g: g.name, w: winner }); P.i++; }
  const last = P && P.i >= P.order.length;
  if (last) {
    const w = P.wins[0] === P.wins[1] ? -1 : P.wins[0] > P.wins[1] ? 0 : 1;
    $('rCrown').textContent = 'Party champion';
    $('rTitle').innerHTML = w < 0 ? 'It\'s a draw!' : `<span class="${w ? 'p2c' : 'p1c'}">${esc(CG.names[w])}</span> wins the party!`;
    $('rSub').textContent = P.done.map(d => d.g + ': ' + (d.w < 0 ? 'draw' : CG.names[d.w])).join(' · ');
    $('nextBtn').textContent = 'New party';
    CG.party = null; CG.lastParty = true;
  } else {
    $('rCrown').textContent = P ? 'Game ' + P.i + ' of 5' : g.name;
    $('rTitle').innerHTML = winner < 0 ? 'A draw!' : `<span class="${winner ? 'p2c' : 'p1c'}">${esc(CG.names[winner])}</span> wins!`;
    $('rSub').textContent = score || '';
    $('nextBtn').textContent = P ? 'Next game: ' + CG.games.find(x => x.id === P.order[P.i]).name : 'Play again';
    CG.lastParty = false; CG.lastGame = g.id;
  }
  const wins = P ? P.wins : null;
  $('rTally').innerHTML = wins ? `<span class="p1c">${wins[0]}<small>${esc(CG.names[0])}</small></span><span class="p2c">${wins[1]}<small>${esc(CG.names[1])}</small></span>` : '';
  setTimeout(() => show('result'), 900);
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function startParty() {
  if (!ready()) return needMode();
  CG.party = { order: CG.games.map(g => g.id), i: 0, wins: [0, 0], done: [] };
  howto(CG.party.order[0]);
}

$('camBtn').onclick = async () => {
  audio();
  $('camBtn').disabled = true;
  try {
    await startCamera(t => { $('status').textContent = t; });
    CG.mode = 'camera';
    $('status').textContent = 'Camera on! Pick a game, or hold your hand over a button for a second.';
    $('camBtn').textContent = 'Camera on'; $('kbBtn').style.display = 'none';
  } catch (e) {
    $('camBtn').disabled = false;
    $('status').textContent = (e && e.name === 'NotAllowedError') ? 'The camera was blocked. Allow it in the address bar, or use keyboard & touch.' : (e.message || 'The camera didn\'t start.') + ' You can still play with keyboard & touch.';
  }
};
$('kbBtn').onclick = () => { audio(); CG.mode = 'touch'; $('status').textContent = 'Keyboard & touch: Player 1 uses W A S D + F, Player 2 uses the arrows + L. Or each touch your half of the screen.'; };
$('partyBtn').onclick = startParty;
$('goBtn').onclick = play;
$('backBtn').onclick = () => { CG.party = null; show('home'); };
$('nextBtn').onclick = () => {
  if (CG.party) howto(CG.party.order[CG.party.i]);
  else if (CG.lastParty) startParty();
  else howto(CG.lastGame);
};
$('menuBtn').onclick = () => { CG.party = null; show('home'); };
$('quitBtn').onclick = () => { CG.game = null; CG.party = null; show('home'); };
$('soundBtn').innerHTML = SPEAKER;
$('soundBtn').onclick = () => { CG.sound = !CG.sound; $('soundBtn').innerHTML = CG.sound ? SPEAKER : MUTED; };

// hold a hand over a button for 1.2 seconds to press it (camera mode)
const dwell = [{ el: null, t: 0 }, { el: null, t: 0 }];
function dwellStep(dt) {
  cctx.clearRect(0, 0, CG.W, CG.H);
  if (CG.mode !== 'camera') return;
  CG.P.forEach((p, i) => {
    const d = dwell[i];
    if (!p.has) { if (d.el) d.el.querySelector('.dw')?.remove(); d.el = null; d.t = 0; return; }
    const playing = screen === 'play';
    if (!playing) {   // draw the hand cursor over the menus
      cctx.beginPath(); cctx.arc(p.x, p.y, 18, 0, Math.PI * 2); cctx.lineWidth = 5; cctx.strokeStyle = CG.cols[i]; cctx.stroke();
      cctx.beginPath(); cctx.arc(p.x, p.y, 5, 0, Math.PI * 2); cctx.fillStyle = CG.cols[i]; cctx.fill();
    }
    const el = document.elementFromPoint(p.x, p.y), btn = el && el.closest ? el.closest('[data-dwell]') : null;
    const ok = btn && !btn.disabled && (playing ? btn.closest('.hud') : !btn.closest('.hud'));
    if (!ok || btn !== d.el) { if (d.el) d.el.querySelector('.dw')?.remove(); d.el = ok ? btn : null; d.t = 0; }
    if (!d.el) return;
    d.t += dt;
    let bar = d.el.querySelector('.dw');
    if (!bar) { bar = document.createElement('i'); bar.className = 'dw'; d.el.appendChild(bar); }
    bar.style.width = Math.min(100, d.t / 1.2 * 100) + '%';
    if (d.t >= 1.2) { bar.remove(); const b = d.el; d.el = null; d.t = -1; SFX.tick(); b.click(); }
  });
}

// ---------- the loop ----------
let last = now();
function frame() {
  const t = now(), dt = Math.min(.05, t - last); last = t; CG.t = t;
  readPlayers(dt);
  ctx.clearRect(0, 0, CG.W, CG.H);
  const bg = ctx.createLinearGradient(0, 0, CG.W, 0);
  bg.addColorStop(0, '#0c1a33'); bg.addColorStop(.5, '#0d0b1f'); bg.addColorStop(1, '#2a140b');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, CG.W, CG.H);
  drawCamera(screen === 'play' ? .22 : .35);
  if (screen === 'play' && CG.game) { CG.game.update(dt); (CG.game || CG.over).draw(dt); }
  else if (screen === 'play' && CG.over) CG.over.draw(dt);
  else if (screen !== 'play') { drawSplit(.5); }
  drawConfetti(dt);
  dwellStep(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// for testing: CG.sim(0, {x:.2, y:.5, fist:true}) pretends to be Player 1's hand; CG.sim(0, null) stops
CG.sim = (i, s) => { CG.sims[i] = s; };
CG.ui = { howto: howto, play: play, show: show, screen: () => screen };
}
