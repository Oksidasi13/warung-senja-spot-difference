// Warung Senja — 7 Differences. A spot-the-difference game in one canvas:
// two hand-drawn pictures side by side, seven changes hiding in each level.
// Click a difference in either picture (or steer the ring with arrow keys and
// press Enter). Wrong guesses cost 3 seconds. One hint per level.

import { LEVELS, PANEL_W, PANEL_H, drawScene } from './scenes.js';
import { popFound, thudWrong, chimeHint, clickUi, fanfare, setMuted, isMuted } from './audio.js';

const W = 1280;
const H = 800;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

// Panel placement on the 1280x800 stage.
const PANELS = [
  { x: 28, y: 140, w: 600, h: 450 },
  { x: 652, y: 140, w: 600, h: 450 },
];
const SCALE = PANELS[0].w / PANEL_W;

const params = new URLSearchParams(location.search);
const shot = params.get('shot'); // menu | play1 | play2 | win — frozen poses for screenshots

const game = {
  screen: 'menu', // menu | playing | complete
  level: 0,
  found: new Set(),
  wrong: 0,
  elapsed: 0,
  hintsLeft: 1,
  hintId: null,
  hintUntil: 0,
  totalScore: 0,
  levelScore: 0,
  finished: [false, false],
  best: [0, 0],
  shake: [0, 0],
  marks: [], // fading red X marks {panel, x, y, at}
  floaters: [], // rising texts {x, y, text, col, at}
  sparks: [], // gold sparkles {x, y, vx, vy, at}
  leaves: [], // confetti leaves for the win screen
  winAt: 0,
  mouse: { x: -99, y: -99 },
  reticle: { x: PANELS[0].x + 300, y: PANELS[0].y + 225, shown: false },
  buttons: [],
  now: 0,
};

try {
  const saved = JSON.parse(localStorage.getItem('warung-senja-best') || '[]');
  if (Array.isArray(saved)) game.best = [saved[0] | 0, saved[1] | 0];
} catch { /* private mode: best scores simply do not persist */ }

function saveBest() {
  try { localStorage.setItem('warung-senja-best', JSON.stringify(game.best)); } catch { /* ignore */ }
}

function announce(msg) {
  statusEl.textContent = msg;
}

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function levelDef() {
  return LEVELS[game.level];
}

function remaining() {
  return levelDef().diffs.length - game.found.size;
}

function liveScore() {
  return Math.max(150, 1000 - Math.floor(game.elapsed) * 2 - game.wrong * 30 + (game.hintsLeft > 0 ? 100 : 0));
}

function startLevel(index) {
  game.level = index;
  game.screen = 'playing';
  game.found = new Set();
  game.wrong = 0;
  game.elapsed = 0;
  game.hintsLeft = 1;
  game.hintId = null;
  game.marks = [];
  game.floaters = [];
  game.sparks = [];
  game.leaves = [];
  game.reticle.shown = false;
  announce(`${levelDef().name}. Find ${levelDef().diffs.length} differences.`);
}

function completeLevel() {
  game.screen = 'complete';
  game.winAt = game.now;
  game.levelScore = liveScore();
  if (!game.finished[game.level]) game.totalScore += game.levelScore;
  game.finished[game.level] = true;
  if (game.levelScore > game.best[game.level]) {
    game.best[game.level] = game.levelScore;
    saveBest();
  }
  game.leaves = Array.from({ length: 90 }, (_, i) => ({
    x: (i * 173) % W,
    y: -30 - ((i * 97) % 420),
    vy: 55 + ((i * 37) % 70),
    sway: (i * 53) % 628 / 100,
    rot: (i * 71) % 628 / 100,
    col: ['#f6c453', '#e8873a', '#3fa287', '#ff9e6d', '#7bc47f'][i % 5],
    size: 7 + (i % 4) * 2.4,
  }));
  fanfare();
  announce(`Level complete in ${fmtTime(game.elapsed)}. Score ${game.levelScore}.`);
}

// Panel-local point -> stage point.
function toStage(panel, lx, ly) {
  const p = PANELS[panel];
  return { x: p.x + lx * SCALE, y: p.y + ly * SCALE };
}

function burst(panel, lx, ly) {
  const s = toStage(panel, lx, ly);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    game.sparks.push({
      x: s.x, y: s.y,
      vx: Math.cos(a) * (46 + (i % 3) * 26),
      vy: Math.sin(a) * (46 + (i % 3) * 26) - 24,
      at: game.now,
    });
  }
}

// A guess in panel-local coordinates on one of the two pictures.
function guess(panel, lx, ly) {
  if (game.screen !== 'playing') return;
  const diffs = levelDef().diffs;
  let best = null;
  let bestDist = Infinity;
  for (const d of diffs) {
    for (const spot of d.spots) {
      const dist = Math.hypot(lx - spot.x, ly - spot.y);
      if (dist <= spot.r + 8 && dist < bestDist) {
        best = d;
        bestDist = dist;
      }
    }
  }
  const at = toStage(panel, lx, ly);
  if (best && !game.found.has(best.id)) {
    game.found.add(best.id);
    popFound(game.found.size);
    for (const spot of best.spots) {
      burst(0, spot.x, spot.y);
      burst(1, spot.x, spot.y);
    }
    game.floaters.push({ x: at.x, y: at.y - 34, text: best.label, col: '#ffe3a3', at: game.now });
    announce(`Found: ${best.label}. ${remaining()} remaining.`);
    if (remaining() === 0) completeLevel();
    return;
  }
  if (best) {
    game.floaters.push({ x: at.x, y: at.y - 30, text: 'Already found', col: '#cfe3d2', at: game.now });
    return;
  }
  game.wrong += 1;
  game.elapsed += 3;
  game.shake[panel] = game.now;
  game.marks.push({ panel, x: lx, y: ly, at: game.now });
  game.floaters.push({ x: at.x, y: at.y - 30, text: '+3s', col: '#ff9e8a', at: game.now });
  thudWrong();
  announce(`Not a difference. Plus 3 seconds. ${remaining()} remaining.`);
}

function useHint() {
  if (game.screen !== 'playing' || game.hintsLeft <= 0) return;
  const left = levelDef().diffs.filter((d) => !game.found.has(d.id));
  if (left.length === 0) return;
  game.hintsLeft -= 1;
  game.hintId = left[Math.floor(Math.random() * left.length)].id;
  game.hintUntil = game.now + 2.8;
  chimeHint();
  announce('Hint: watch the pulsing ring.');
}

// ---------- drawing helpers ----------

function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(str, x, y, size, fill, align = 'center', weight = 800) {
  ctx.fillStyle = fill;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function pill(x, y, w, h, fill, stroke) {
  rr(x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function button(x, y, w, h, label, action, opts = {}) {
  const hover = game.mouse.x >= x && game.mouse.x <= x + w && game.mouse.y >= y && game.mouse.y <= y + h;
  const disabled = Boolean(opts.disabled);
  rr(x, y, w, h, 14);
  ctx.fillStyle = disabled ? 'rgba(90,90,96,0.55)' : hover ? (opts.hot ? '#f2a65a' : '#2a6b66') : (opts.hot ? '#e8873a' : '#1d4e4a');
  ctx.fill();
  ctx.strokeStyle = disabled ? 'rgba(200,200,200,0.35)' : '#f6c453';
  ctx.lineWidth = hover && !disabled ? 3 : 2;
  ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 19, disabled ? '#b9b9b9' : '#fff6e0');
  if (!disabled) game.buttons.push({ x, y, w, h, action });
  return hover && !disabled;
}

function drawBackdrop(t) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#10262e');
  bg.addColorStop(0.55, '#17333b');
  bg.addColorStop(1, '#33262b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // faint drifting motes, like dust in lamplight
  for (let i = 0; i < 46; i++) {
    const mx = (i * 211 + Math.sin(t * 0.24 + i) * 14) % W;
    const my = (i * 149) % H;
    ctx.beginPath();
    ctx.arc(mx, my, 1.7, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,214,150,${0.1 + 0.08 * Math.sin(t + i * 2.1)})`;
    ctx.fill();
  }
}

function drawPanel(panel, t) {
  const p = PANELS[panel];
  const shakeAge = game.now - game.shake[panel];
  const shakeX = shakeAge < 0.42 ? Math.sin(shakeAge * 46) * 7 * (1 - shakeAge / 0.42) : 0;

  ctx.save();
  ctx.translate(shakeX, 0);
  // frame + soft shadow
  rr(p.x - 5, p.y - 5, p.w + 10, p.h + 10, 20);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.fill();
  rr(p.x, p.y, p.w, p.h, 16);
  ctx.save();
  ctx.clip();
  ctx.translate(p.x, p.y);
  ctx.scale(SCALE, SCALE);
  drawScene(ctx, game.level, panel, t);
  ctx.restore();
  rr(p.x, p.y, p.w, p.h, 16);
  ctx.strokeStyle = '#f0b35e';
  ctx.lineWidth = 3.4;
  ctx.stroke();

  // picture label tab
  pill(p.x + 14, p.y + 12, 128, 32, 'rgba(16,38,46,0.82)', 'rgba(246,196,83,0.8)');
  text(panel === 0 ? 'PICTURE A' : 'PICTURE B', p.x + 78, p.y + 29, 16, '#ffe3a3');

  // gold rings on everything found so far
  for (const d of levelDef().diffs) {
    if (!game.found.has(d.id)) continue;
    for (const spot of d.spots) {
      const s = toStage(panel, spot.x, spot.y);
      const r = Math.min(spot.r, 44) * SCALE;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(90,50,10,0.85)';
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 4.4;
      ctx.stroke();
      // check badge
      const bx = s.x + r * 0.72;
      const by = s.y - r * 0.72;
      ctx.beginPath();
      ctx.arc(bx, by, 13, 0, Math.PI * 2);
      ctx.fillStyle = '#2e9e6b';
      ctx.fill();
      ctx.strokeStyle = '#fff6e0';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(bx - 5.5, by + 0.5);
      ctx.lineTo(bx - 1.5, by + 5);
      ctx.lineTo(bx + 6, by - 5);
      ctx.strokeStyle = '#fff6e0';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }

  // hint pulse
  if (game.hintId && game.now < game.hintUntil && !game.found.has(game.hintId)) {
    const d = levelDef().diffs.find((x) => x.id === game.hintId);
    const pulse = 1 + 0.16 * Math.sin(game.now * 9);
    for (const spot of d.spots) {
      const s = toStage(panel, spot.x, spot.y);
      ctx.beginPath();
      ctx.arc(s.x, s.y, Math.min(spot.r + 12, 58) * SCALE * pulse, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(126,231,255,0.95)';
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // fading red X marks where a wrong guess landed
  for (const m of game.marks) {
    if (m.panel !== panel) continue;
    const age = game.now - m.at;
    if (age > 0.9) continue;
    const s = toStage(panel, m.x, m.y);
    ctx.globalAlpha = 1 - age / 0.9;
    ctx.strokeStyle = '#ff6b57';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.x - 13, s.y - 13);
    ctx.lineTo(s.x + 13, s.y + 13);
    ctx.moveTo(s.x + 13, s.y - 13);
    ctx.lineTo(s.x - 13, s.y + 13);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawHeader() {
  text('WARUNG SENJA', 36, 44, 37, '#ffe3a3', 'left');
  text(levelDef().name, 38, 80, 20, '#bfe0da', 'left', 700);

  // the counter the whole game hangs on
  pill(424, 22, 432, 62, 'rgba(16,38,46,0.88)', '#f6c453');
  text(`Found ${game.found.size} / 7`, 548, 54, 31, '#fff6e0');
  text(`·  ${remaining()} remaining`, 724, 54, 24, remaining() === 0 ? '#7bc47f' : '#ffd166');
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.arc(580 + i * 34, 106, 9, 0, Math.PI * 2);
    ctx.fillStyle = i < game.found.size ? '#ffd166' : 'rgba(255,246,224,0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(246,196,83,0.85)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  pill(892, 22, 158, 62, 'rgba(16,38,46,0.88)', 'rgba(246,196,83,0.65)');
  text('TIME', 971, 40, 14, '#bfe0da');
  text(fmtTime(game.elapsed), 971, 66, 27, '#fff6e0');
  pill(1064, 22, 180, 62, 'rgba(16,38,46,0.88)', 'rgba(246,196,83,0.65)');
  text('SCORE', 1154, 40, 14, '#bfe0da');
  text(String(game.screen === 'complete' ? game.totalScore : game.totalScore + (game.finished[game.level] ? 0 : liveScore())), 1154, 66, 27, '#ffd166');
}

function drawFooter() {
  // checklist chips: names appear as each difference is found
  const diffs = levelDef().diffs;
  diffs.forEach((d, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 28 + col * 216;
    const y = 612 + row * 52;
    const got = game.found.has(d.id);
    rr(x, y, 204, 42, 12);
    ctx.fillStyle = got ? 'rgba(46,158,107,0.30)' : 'rgba(16,38,46,0.72)';
    ctx.fill();
    ctx.strokeStyle = got ? '#7bc47f' : 'rgba(246,196,83,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(got ? '✓' : `${i + 1}`, x + 22, y + 22, 18, got ? '#a7e8bd' : '#ffd166');
    text(got ? d.label : '· · · ? · · ·', x + 40, y + 22, 13.5, got ? '#eaffef' : '#9fc4bd', 'left', 700);
  });
  text('Click either picture · arrows + Enter also work · wrong guess +3s', 28, 740, 17, '#9fc4bd', 'left', 600);
  text('H hint · R restart · M sound · Esc menu', 28, 766, 17, '#7fa8a1', 'left', 600);

  button(916, 612, 156, 52, game.hintsLeft > 0 ? 'Hint (1 left)' : 'Hint used', useHint, { disabled: game.hintsLeft <= 0 || game.screen !== 'playing', size: 18 });
  button(1088, 612, 156, 52, 'Restart', () => { clickUi(); startLevel(game.level); }, { size: 18 });
  button(916, 678, 156, 52, 'Menu', () => { clickUi(); game.screen = 'menu'; }, { size: 18 });
  button(1088, 678, 156, 52, isMuted() ? 'Sound: off' : 'Sound: on', () => { setMuted(!isMuted()); clickUi(); }, { size: 18 });
}

function drawEffects() {
  for (const s of game.sparks) {
    const age = game.now - s.at;
    if (age > 0.75) continue;
    const x = s.x + s.vx * age;
    const y = s.y + s.vy * age + 130 * age * age;
    ctx.globalAlpha = 1 - age / 0.75;
    ctx.beginPath();
    ctx.arc(x, y, 4.2 - age * 3, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd166';
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  game.sparks = game.sparks.filter((s) => game.now - s.at <= 0.75);

  for (const f of game.floaters) {
    const age = game.now - f.at;
    if (age > 1.7) continue;
    ctx.globalAlpha = age < 1.25 ? 1 : 1 - (age - 1.25) / 0.45;
    text(f.text, f.x, f.y - age * 30, 20, f.col);
  }
  ctx.globalAlpha = 1;
  game.floaters = game.floaters.filter((f) => game.now - f.at <= 1.7);

  if (game.reticle.shown && game.screen === 'playing') {
    const { x, y } = game.reticle;
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.strokeStyle = '#7ee7ff';
    ctx.lineWidth = 3.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = '#7ee7ff';
    ctx.fill();
    for (const [dx, dy] of [[0, -34], [0, 34], [-34, 0], [34, 0]]) {
      ctx.beginPath();
      ctx.moveTo(x + dx * 0.72, y + dy * 0.72);
      ctx.lineTo(x + dx, y + dy);
      ctx.stroke();
    }
  }
}

function drawMenu(t) {
  text('WARUNG SENJA', W / 2, 76, 64, '#ffe3a3');
  text('7 D I F F E R E N C E S', W / 2, 124, 25, '#ffd166');
  text('Two pictures, nearly twins. Seven small changes hide in each level — click what changed, in either picture.', W / 2, 162, 20, '#bfe0da', 'center', 600);

  LEVELS.forEach((lv, i) => {
    const x = 56 + i * 608;
    const y = 196;
    const w = 560;
    const h = 470;
    rr(x, y, w, h, 22);
    ctx.fillStyle = 'rgba(16,38,46,0.88)';
    ctx.fill();
    ctx.strokeStyle = '#f0b35e';
    ctx.lineWidth = 3;
    ctx.stroke();
    // twin previews of the level's two pictures
    for (let v = 0; v < 2; v++) {
      const px = x + 22 + v * 264;
      const py = y + 22;
      ctx.save();
      rr(px, py, 252, 189, 12);
      ctx.clip();
      ctx.translate(px, py);
      ctx.scale(252 / PANEL_W, 189 / PANEL_H);
      drawScene(ctx, i, v, t);
      ctx.restore();
      rr(px, py, 252, 189, 12);
      ctx.strokeStyle = 'rgba(246,196,83,0.8)';
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    text(lv.name, x + w / 2, y + 248, 30, '#fff6e0');
    text(lv.sub, x + w / 2, y + 286, 17.5, '#bfe0da', 'center', 600);
    const meta = game.finished[i]
      ? `Completed · best score ${game.best[i]}`
      : game.best[i] > 0 ? `Best score ${game.best[i]}` : '7 differences · 1 hint · wrong guess +3s';
    text(meta, x + w / 2, y + 320, 17, '#ffd166', 'center', 700);
    button(x + 150, y + 352, 260, 62, game.finished[i] ? 'Play again' : 'Play', () => { clickUi(); startLevel(i); }, { hot: true, size: 24 });
  });

  text('Mouse or keyboard: arrows move the ring, Enter guesses · H hint · R restart · M sound', W / 2, 716, 19, '#9fc4bd', 'center', 600);
  text('An original hand-drawn game — every pixel painted in code, no images, no network.', W / 2, 748, 17, '#7fa8a1', 'center', 600);
}

function drawComplete(t) {
  // falling leaves over the finished pictures
  for (const leaf of game.leaves) {
    const age = game.now - game.winAt;
    const y = leaf.y + leaf.vy * age;
    if (y > H + 40) continue;
    const x = leaf.x + Math.sin(age * 1.7 + leaf.sway) * 26;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(leaf.rot + age * 1.4);
    ctx.beginPath();
    ctx.ellipse(0, 0, leaf.size, leaf.size * 0.48, 0, 0, Math.PI * 2);
    ctx.fillStyle = leaf.col;
    ctx.fill();
    ctx.restore();
  }

  const allDone = game.finished.every(Boolean);
  const cw = 540;
  const ch = 356;
  const cx = (W - cw) / 2;
  const cy = 218;
  rr(cx - 6, cy - 6, cw + 12, ch + 12, 28);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fill();
  rr(cx, cy, cw, ch, 24);
  ctx.fillStyle = 'rgba(18,44,52,0.96)';
  ctx.fill();
  ctx.strokeStyle = '#f6c453';
  ctx.lineWidth = 3.4;
  ctx.stroke();

  text(allDone ? 'EVERY DIFFERENCE FOUND!' : 'LEVEL COMPLETE!', W / 2, cy + 56, 37, '#ffe3a3');
  text(`${levelDef().name} · all 7 differences circled in gold`, W / 2, cy + 96, 18, '#bfe0da', 'center', 600);
  const stats = [
    ['Time', fmtTime(game.elapsed)],
    ['Wrong guesses', String(game.wrong)],
    ['Hint', game.hintsLeft > 0 ? 'unused (+100)' : 'used'],
    ['Level score', String(game.levelScore)],
    ['Total score', String(game.totalScore)],
  ];
  stats.forEach(([k, val], i) => {
    const y = cy + 132 + i * 30;
    text(k, cx + 120, y, 19, '#9fc4bd', 'left', 600);
    text(val, cx + cw - 120, y, 21, i >= 3 ? '#ffd166' : '#fff6e0', 'right');
  });

  const other = 1 - game.level;
  if (!allDone) {
    button(cx + 42, cy + ch - 76, 216, 54, `Play level ${other + 1}`, () => { clickUi(); startLevel(other); }, { hot: true, size: 20 });
    button(cx + 282, cy + ch - 76, 216, 54, 'Replay', () => { clickUi(); startLevel(game.level); }, { size: 20 });
  } else {
    button(cx + 42, cy + ch - 76, 216, 54, 'Play again', () => { clickUi(); game.finished = [false, false]; game.totalScore = 0; startLevel(0); }, { hot: true, size: 20 });
    button(cx + 282, cy + ch - 76, 216, 54, 'Menu', () => { clickUi(); game.screen = 'menu'; }, { size: 20 });
  }
  void t;
}

// ---------- input ----------

function stagePoint(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - rect.left) * (W / rect.width),
    y: (evt.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('pointermove', (evt) => {
  game.mouse = stagePoint(evt);
  const overButton = game.buttons.some((b) => game.mouse.x >= b.x && game.mouse.x <= b.x + b.w && game.mouse.y >= b.y && game.mouse.y <= b.y + b.h);
  canvas.style.cursor = overButton ? 'pointer' : 'crosshair';
});

canvas.addEventListener('pointerdown', (evt) => {
  canvas.focus();
  const p = stagePoint(evt);
  game.mouse = p;
  for (const b of game.buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      b.action();
      return;
    }
  }
  if (game.screen !== 'playing') return;
  for (let panel = 0; panel < 2; panel++) {
    const r = PANELS[panel];
    if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
      guess(panel, (p.x - r.x) / SCALE, (p.y - r.y) / SCALE);
      return;
    }
  }
});

window.addEventListener('keydown', (evt) => {
  const key = evt.key.toLowerCase();
  if (key.startsWith('arrow')) {
    evt.preventDefault();
    game.reticle.shown = true;
    const step = evt.shiftKey ? 52 : 19;
    if (key === 'arrowleft') game.reticle.x -= step;
    if (key === 'arrowright') game.reticle.x += step;
    if (key === 'arrowup') game.reticle.y -= step;
    if (key === 'arrowdown') game.reticle.y += step;
    game.reticle.x = Math.min(W - 16, Math.max(16, game.reticle.x));
    game.reticle.y = Math.min(H - 16, Math.max(16, game.reticle.y));
    return;
  }
  if ((key === 'enter' || key === ' ') && game.screen === 'playing') {
    evt.preventDefault();
    game.reticle.shown = true;
    for (let panel = 0; panel < 2; panel++) {
      const r = PANELS[panel];
      const { x, y } = game.reticle;
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        guess(panel, (x - r.x) / SCALE, (y - r.y) / SCALE);
        return;
      }
    }
    return;
  }
  if (key === 'h') useHint();
  else if (key === 'r' && game.screen !== 'menu') startLevel(game.level);
  else if (key === 'm') setMuted(!isMuted());
  else if (key === 'escape') game.screen = 'menu';
  else if (key === '1') startLevel(0);
  else if (key === '2') startLevel(1);
});

// ---------- screenshot poses & test hook ----------

function applyShotPose() {
  if (!shot) return;
  if (shot === 'menu') {
    game.screen = 'menu';
  } else if (shot === 'play1') {
    startLevel(0);
    game.elapsed = 47;
    game.found = new Set(['lamp', 'cat', 'clock']);
  } else if (shot === 'play2') {
    startLevel(1);
    game.elapsed = 63;
    game.wrong = 1;
    game.found = new Set(['moon', 'balloons']);
    game.hintsLeft = 0;
    game.hintId = 'lantern';
    game.hintUntil = Infinity;
  } else if (shot === 'win') {
    startLevel(0);
    game.elapsed = 96;
    game.wrong = 2;
    game.found = new Set(LEVELS[0].diffs.map((d) => d.id));
    game.screen = 'complete';
    game.levelScore = liveScore();
    game.totalScore = game.levelScore;
    game.finished = [true, false];
    game.winAt = -1.15; // leaves already mid-fall in the still
    game.leaves = Array.from({ length: 90 }, (_, i) => ({
      x: (i * 173) % W,
      y: -30 - ((i * 97) % 420),
      vy: 55 + ((i * 37) % 70),
      sway: (i * 53) % 628 / 100,
      rot: (i * 71) % 628 / 100,
      col: ['#f6c453', '#e8873a', '#3fa287', '#ff9e6d', '#7bc47f'][i % 5],
      size: 7 + (i % 4) * 2.4,
    }));
  }
  announce('Warung Senja screenshot pose: ' + shot);
}

window.__warung = {
  state: () => ({
    screen: game.screen,
    level: game.level,
    found: [...game.found],
    remaining: remaining(),
    wrong: game.wrong,
    elapsed: Math.round(game.elapsed),
    hintsLeft: game.hintsLeft,
    totalScore: game.totalScore,
  }),
  startLevel,
  guess,
  useHint,
  diffs: () => levelDef().diffs.map((d) => ({ id: d.id, spots: d.spots })),
};

// ---------- main loop ----------

let lastMs = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - lastMs) / 1000);
  lastMs = nowMs;
  game.now = shot ? 2.4 : nowMs / 1000;
  if (game.screen === 'playing' && !shot) game.elapsed += dt;

  game.buttons = [];
  drawBackdrop(game.now);
  if (game.screen === 'menu') {
    drawMenu(game.now);
  } else {
    drawHeader();
    drawPanel(0, game.now);
    drawPanel(1, game.now);
    drawFooter();
    if (game.screen === 'complete') drawComplete(game.now);
  }
  drawEffects();
  requestAnimationFrame(frame);
}

applyShotPose();
canvas.focus();
requestAnimationFrame(frame);
