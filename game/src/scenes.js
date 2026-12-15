// The two hand-drawn scenes of Warung Senja, painted with canvas paths only —
// no image files, no fonts, nothing fetched. Each scene is drawn in a 560x420
// panel space; the caller translates and scales. `variant` 0 is the original
// picture, variant 1 carries the seven changes listed in LEVELS[level].diffs.
// `t` is seconds, used for steam, twinkles and one cat's tail.

export const PANEL_W = 560;
export const PANEL_H = 420;

export const LEVELS = [
  {
    id: 'warung',
    name: 'Level 1 · Warung Senja',
    sub: 'A coffee stall at dusk, kettle on.',
    diffs: [
      { id: 'lamp', label: 'Lamp changed colour', spots: [{ x: 168, y: 186, r: 34 }] },
      { id: 'menu', label: 'Coffee price rose', spots: [{ x: 404, y: 202, r: 50 }] },
      { id: 'cat', label: 'Cat moved house', spots: [{ x: 116, y: 348, r: 42 }, { x: 448, y: 258, r: 42 }] },
      { id: 'bell', label: 'Bicycle bell gone', spots: [{ x: 512, y: 314, r: 30 }] },
      { id: 'steam', label: 'Teapot steam stopped', spots: [{ x: 340, y: 246, r: 38 }] },
      { id: 'clock', label: 'Clock tells new time', spots: [{ x: 252, y: 200, r: 36 }] },
      { id: 'poster', label: 'Poster: sun to moon', spots: [{ x: 118, y: 222, r: 40 }] },
    ],
  },
  {
    id: 'pasar',
    name: 'Level 2 · Pasar Malam',
    sub: 'The night market, ferris wheel turning.',
    diffs: [
      { id: 'moon', label: 'Moon filled itself in', spots: [{ x: 78, y: 70, r: 36 }] },
      { id: 'banner', label: 'Banner says morning', spots: [{ x: 240, y: 73, r: 54 }] },
      { id: 'flag', label: 'Tent flag vanished', spots: [{ x: 212, y: 124, r: 28 }] },
      { id: 'lantern', label: 'Lantern turned violet', spots: [{ x: 200, y: 174, r: 28 }] },
      { id: 'balloons', label: 'Balloon slipped away', spots: [{ x: 76, y: 232, r: 42 }] },
      { id: 'cabin', label: 'Top cabin recoloured', spots: [{ x: 438, y: 64, r: 34 }] },
      { id: 'cart', label: 'Cart sells tea now', spots: [{ x: 456, y: 312, r: 40 }] },
    ],
  },
];

const INK = '#38261f';

// ---------- small painting helpers ----------

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function circ(c, x, y, r, fill, stroke, lw = 3) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}

function ell(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}

function poly(c, pts, fill, stroke, lw = 3) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
}

function line(c, x1, y1, x2, y2, stroke, lw = 3) {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.strokeStyle = stroke;
  c.lineWidth = lw;
  c.lineCap = 'round';
  c.stroke();
}

function text(c, str, x, y, size, fill, align = 'center', weight = 800) {
  c.fillStyle = fill;
  c.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(str, x, y);
}

function shadow(c, x, y, rx, ry) {
  ell(c, x, y, rx, ry, 'rgba(46,26,20,0.28)');
}

// ---------- shared critters & props ----------

// A sitting cat, drawn around (x, y) where y is the seat line. `wag` swings the tail.
function drawCat(c, x, y, wag) {
  const fur = '#e8873a';
  const dark = '#b95f22';
  // tail curling around the side
  c.beginPath();
  c.moveTo(x + 16, y - 6);
  c.quadraticCurveTo(x + 40, y - 2 + wag * 6, x + 34, y - 26 + wag * 10);
  c.strokeStyle = dark;
  c.lineWidth = 8;
  c.lineCap = 'round';
  c.stroke();
  // body and chest
  ell(c, x, y - 24, 21, 26, fur);
  ell(c, x, y - 16, 12, 17, '#f7c489');
  // stripes on the back
  for (let i = 0; i < 3; i++) line(c, x - 15, y - 38 + i * 9, x - 6, y - 35 + i * 9, dark, 3.4);
  // front legs and paws
  line(c, x - 8, y - 18, x - 8, y - 2, fur, 8);
  line(c, x + 8, y - 18, x + 8, y - 2, fur, 8);
  ell(c, x - 8, y - 1, 7, 4, '#f7c489');
  ell(c, x + 8, y - 1, 7, 4, '#f7c489');
  // head, ears, face
  poly(c, [[x - 15, y - 66], [x - 17, y - 84], [x - 3, y - 74]], fur, INK, 2.6);
  poly(c, [[x + 15, y - 66], [x + 17, y - 84], [x + 3, y - 74]], fur, INK, 2.6);
  poly(c, [[x - 12, y - 70], [x - 13, y - 79], [x - 6, y - 72]], '#f2a0a0');
  poly(c, [[x + 12, y - 70], [x + 13, y - 79], [x + 6, y - 72]], '#f2a0a0');
  circ(c, x, y - 60, 17, fur, INK, 2.8);
  circ(c, x - 6.5, y - 62, 2.4, INK);
  circ(c, x + 6.5, y - 62, 2.4, INK);
  poly(c, [[x - 3, y - 55], [x + 3, y - 55], [x, y - 51]], '#c44b4b');
  c.beginPath();
  c.arc(x, y - 52, 5, 0.25, Math.PI - 0.25);
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.stroke();
  line(c, x - 16, y - 54, x - 26, y - 56, 'rgba(56,38,31,0.65)', 1.8);
  line(c, x + 16, y - 54, x + 26, y - 56, 'rgba(56,38,31,0.65)', 1.8);
}

function drawPlant(c, x, y, s = 1) {
  poly(c, [[x - 15 * s, y], [x + 15 * s, y], [x + 11 * s, y + 24 * s], [x - 11 * s, y + 24 * s]], '#b5542f', INK, 2.6);
  rr(c, x - 17 * s, y - 6 * s, 34 * s, 9 * s, 3 * s);
  c.fillStyle = '#cd6a3e';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2.4;
  c.stroke();
  const leaves = [[-16, -26, -0.7], [-6, -36, -0.25], [5, -38, 0.2], [15, -27, 0.65], [0, -28, 0]];
  for (const [dx, dy, rot] of leaves) {
    ell(c, x + dx * s, y + dy * s, 7 * s, 16 * s, '#2e7d6b', rot);
    ell(c, x + dx * s, y + dy * s, 3.4 * s, 11 * s, '#3fa287', rot);
  }
}

// String of glowing bulbs along a sagging wire.
function drawStringLights(c, x1, y1, x2, y2, sag, n, t, palette) {
  const midX = (x1 + x2) / 2;
  const midY = Math.max(y1, y2) + sag;
  c.beginPath();
  c.moveTo(x1, y1);
  c.quadraticCurveTo(midX, midY + sag * 0.7, x2, y2);
  c.strokeStyle = 'rgba(40,28,24,0.8)';
  c.lineWidth = 2.2;
  c.stroke();
  for (let i = 1; i < n; i++) {
    const u = i / n;
    const bx = (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * midX + u * u * x2;
    const by = (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * (midY + sag * 0.7) + u * u * y2;
    const col = palette[i % palette.length];
    const glow = 0.16 + 0.07 * Math.sin(t * 2.2 + i * 1.7);
    circ(c, bx, by + 9, 13, `rgba(255,205,110,${glow.toFixed(3)})`);
    line(c, bx, by, bx, by + 5, INK, 2.4);
    circ(c, bx, by + 10, 5.2, col, INK, 2);
    circ(c, bx - 1.6, by + 8.2, 1.6, 'rgba(255,255,255,0.85)');
  }
}

// ---------- level 1: the coffee stall ----------

function drawWarung(c, v, t) {
  // dusk sky
  const sky = c.createLinearGradient(0, 0, 0, 330);
  sky.addColorStop(0, '#175263');
  sky.addColorStop(0.45, '#3d7f86');
  sky.addColorStop(0.78, '#e8955a');
  sky.addColorStop(1, '#f6bd7a');
  c.fillStyle = sky;
  c.fillRect(0, 0, PANEL_W, PANEL_H);

  // low sun with a halo, birds heading home
  circ(c, 472, 92, 52, 'rgba(255,190,105,0.30)');
  circ(c, 472, 92, 34, '#ffd98a');
  circ(c, 472, 92, 34, null, 'rgba(146,84,40,0.55)', 3);
  for (const [bx, by, s] of [[66, 52, 1], [104, 38, 0.75], [140, 60, 0.6]]) {
    c.beginPath();
    c.arc(bx - 7 * s, by, 7 * s, Math.PI * 1.15, Math.PI * 1.85);
    c.arc(bx + 7 * s, by, 7 * s, Math.PI * 1.15, Math.PI * 1.85);
    c.strokeStyle = 'rgba(24,44,52,0.85)';
    c.lineWidth = 2.4;
    c.stroke();
  }

  // far hills and rooftops
  poly(c, [[0, 238], [90, 196], [190, 228], [300, 192], [420, 226], [560, 198], [560, 340], [0, 340]], '#2c5f63');
  poly(c, [[0, 262], [120, 232], [260, 258], [400, 234], [560, 260], [560, 340], [0, 340]], '#234e52');

  // ground: warm packed earth with paving stones
  const gnd = c.createLinearGradient(0, 336, 0, 420);
  gnd.addColorStop(0, '#8a5a3c');
  gnd.addColorStop(1, '#6b4230');
  c.fillStyle = gnd;
  c.fillRect(0, 336, PANEL_W, 84);
  for (let i = 0; i < 9; i++) {
    ell(c, 36 + i * 62, 372 + (i % 2) * 26, 24, 7, 'rgba(246,205,155,0.20)');
  }

  // stall back wall and side shade
  rr(c, 84, 150, 392, 186, 6);
  c.fillStyle = '#f2dcb4';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 3.4;
  c.stroke();
  c.fillStyle = 'rgba(190,120,64,0.20)';
  c.fillRect(84, 292, 392, 44);
  for (let i = 0; i < 7; i++) line(c, 84, 176 + i * 24, 476, 176 + i * 24, 'rgba(160,105,60,0.16)', 2);

  // striped awning with a scalloped hem
  const awn = [[56, 152], [504, 152], [472, 104], [88, 104]];
  c.save();
  poly(c, awn, '#f4e3c2');
  c.clip();
  for (let i = 0; i < 12; i++) {
    if (i % 2 === 0) continue;
    c.fillStyle = '#1f7a72';
    c.fillRect(56 + i * 38, 96, 38, 62);
  }
  c.fillStyle = 'rgba(255,170,90,0.20)';
  c.fillRect(56, 104, 448, 20);
  c.restore();
  poly(c, awn, null, INK, 3.6);
  for (let i = 0; i < 12; i++) {
    const sx = 75 + i * 37.3;
    c.beginPath();
    c.arc(sx, 152, 18.6, 0, Math.PI);
    c.fillStyle = i % 2 ? '#f4e3c2' : '#1f7a72';
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2.8;
    c.stroke();
  }

  // fascia sign
  rr(c, 192, 112, 176, 34, 8);
  c.fillStyle = '#14424c';
  c.fill();
  c.strokeStyle = '#f6c453';
  c.lineWidth = 2.6;
  c.stroke();
  text(c, 'WARUNG SENJA', 280, 130, 21, '#ffe3a3');
  circ(c, 206, 129, 3, '#f6c453');
  circ(c, 354, 129, 3, '#f6c453');

  // posts
  for (const px of [92, 460]) {
    rr(c, px, 150, 13, 206, 4);
    c.fillStyle = '#7c4b2a';
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2.8;
    c.stroke();
  }

  drawStringLights(c, 8, 26, 300, 14, 30, 9, t, ['#ffd166', '#ff9e6d', '#ffe8b0']);
  drawStringLights(c, 300, 14, 552, 34, 26, 8, t + 1.3, ['#ffe8b0', '#ffd166', '#ff9e6d']);

  // --- poster with a child's doodle (difference: sun -> moon) ---
  rr(c, 94, 190, 48, 64, 3);
  c.fillStyle = '#fdf6e3';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2.8;
  c.stroke();
  circ(c, 118, 196, 3.4, '#c44b4b', INK, 1.8);
  if (v === 0) {
    circ(c, 118, 218, 11, '#f6c453', '#d98a2b', 2.6);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      line(c, 118 + Math.cos(a) * 14, 218 + Math.sin(a) * 14, 118 + Math.cos(a) * 19, 218 + Math.sin(a) * 19, '#d98a2b', 2.6);
    }
  } else {
    circ(c, 118, 218, 12, '#33526e');
    circ(c, 125, 213, 10, '#fdf6e3');
    for (const [sx, sy] of [[104, 206], [132, 230], [106, 232]]) {
      poly(c, [[sx, sy - 4], [sx + 1.6, sy - 1.2], [sx + 4.4, sy], [sx + 1.6, sy + 1.2], [sx, sy + 4], [sx - 1.6, sy + 1.2], [sx - 4.4, sy], [sx - 1.6, sy - 1.2]], '#d98a2b');
    }
  }
  line(c, 102, 242, 134, 242, '#8a9a8b', 3);
  line(c, 106, 248, 130, 248, '#b7c4b2', 3);

  // --- hanging lamp (difference: amber -> mint) ---
  const lampCol = v === 0 ? '#ffb84d' : '#5fd68f';
  line(c, 168, 156, 168, 172, INK, 3);
  circ(c, 168, 190, 34, v === 0 ? 'rgba(255,184,77,0.28)' : 'rgba(95,214,143,0.28)');
  poly(c, [[146, 196], [190, 196], [178, 170], [158, 170]], '#14424c', INK, 3);
  circ(c, 168, 200, 10, lampCol, INK, 2.6);
  circ(c, 164, 196, 3, 'rgba(255,255,255,0.9)');

  // --- wall clock (difference: 6:00 -> 7:35) ---
  circ(c, 252, 200, 29, '#fdf6e3', INK, 4);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r1 = i % 3 === 0 ? 20 : 23;
    line(c, 252 + Math.sin(a) * r1, 200 - Math.cos(a) * r1, 252 + Math.sin(a) * 25, 200 - Math.cos(a) * 25, INK, i % 3 === 0 ? 3.2 : 2);
  }
  const hourA = ((v === 0 ? 6 : 7.58) / 12) * Math.PI * 2;
  const minA = ((v === 0 ? 0 : 35) / 60) * Math.PI * 2;
  line(c, 252, 200, 252 + Math.sin(hourA) * 14, 200 - Math.cos(hourA) * 14, INK, 4.6);
  line(c, 252, 200, 252 + Math.sin(minA) * 21, 200 - Math.cos(minA) * 21, '#c44b4b', 3.4);
  circ(c, 252, 200, 3.6, INK);

  // --- menu board (difference: KOPI 5K -> 8K) ---
  rr(c, 350, 158, 108, 88, 6);
  c.fillStyle = '#274b43';
  c.fill();
  c.strokeStyle = '#7c4b2a';
  c.lineWidth = 5;
  c.stroke();
  text(c, 'MENU', 404, 174, 17, '#ffe3a3');
  line(c, 366, 186, 442, 186, 'rgba(255,227,163,0.6)', 2);
  text(c, v === 0 ? 'KOPI   5K' : 'KOPI   8K', 404, 202, 19, '#fdf6e3');
  text(c, 'TEH     3K', 404, 224, 16, '#cfe3d2');
  text(c, 'PISANG 4K', 404, 240, 13, '#cfe3d2');

  // shelf of jars and glasses
  rr(c, 192, 250, 116, 8, 3);
  c.fillStyle = '#7c4b2a';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2.4;
  c.stroke();
  const jars = [[206, '#d96f4e'], [228, '#f6c453'], [250, '#3fa287'], [272, '#c44b4b'], [294, '#e8a13c']];
  for (const [jx, col] of jars) {
    rr(c, jx - 8, 226, 16, 24, 4);
    c.fillStyle = col;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.stroke();
    rr(c, jx - 6, 221, 12, 6, 2);
    c.fillStyle = '#5d3a22';
    c.fill();
  }

  // counter with plank front
  shadow(c, 280, 352, 212, 13);
  rr(c, 84, 292, 392, 50, 5);
  c.fillStyle = '#96603a';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 3.2;
  c.stroke();
  for (let i = 0; i < 10; i++) line(c, 122 + i * 39, 296, 122 + i * 39, 338, 'rgba(70,40,22,0.4)', 2.4);
  rr(c, 76, 282, 408, 14, 5);
  c.fillStyle = '#b57a48';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.stroke();

  // cups, a plate of fritters, a small vase
  for (const cx of [150, 196]) {
    poly(c, [[cx - 11, 264], [cx + 11, 264], [cx + 8, 282], [cx - 8, 282]], '#fdf6e3', INK, 2.6);
    ell(c, cx, 264, 11, 3.4, '#5d3a22');
    c.beginPath();
    c.arc(cx + 13, 272, 5.5, -1.2, 1.2);
    c.strokeStyle = INK;
    c.lineWidth = 2.6;
    c.stroke();
  }
  ell(c, 250, 282, 26, 6, '#fdf6e3');
  for (const [fx, fy] of [[238, 274], [252, 270], [264, 275]]) {
    ell(c, fx, fy, 10, 7, '#e0a24a', 0.4);
    ell(c, fx - 2, fy - 2, 5, 3.4, '#f2c078', 0.4);
  }

  // --- teapot (difference: steam curls vanish) ---
  if (v === 0) {
    for (let i = 0; i < 3; i++) {
      const sx = 328 + i * 13;
      const sway = Math.sin(t * 2.4 + i * 1.9) * 4;
      c.beginPath();
      c.moveTo(sx, 246);
      c.bezierCurveTo(sx - 7 + sway, 234, sx + 7 + sway, 226, sx + sway, 212);
      c.strokeStyle = 'rgba(255,250,238,0.85)';
      c.lineWidth = 4.4;
      c.lineCap = 'round';
      c.stroke();
    }
  }
  ell(c, 340, 270, 24, 17, '#1f7a72');
  c.beginPath();
  c.ellipse(340, 270, 24, 17, 0, 0, Math.PI * 2);
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.stroke();
  poly(c, [[362, 262], [382, 252], [380, 264], [363, 272]], '#1f7a72', INK, 2.8);
  c.beginPath();
  c.arc(314, 268, 11, Math.PI * 0.55, Math.PI * 1.5);
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.stroke();
  ell(c, 340, 254, 11, 4.6, '#175e57');
  circ(c, 340, 250, 4.4, '#f6c453', INK, 2.2);
  ell(c, 332, 264, 7, 10, 'rgba(255,255,255,0.28)', -0.4);

  // --- the cat (difference: stool -> counter) ---
  if (v === 1) drawCat(c, 448, 284, Math.sin(t * 2.1));

  // stools in front of the counter
  for (const sx of [116, 216]) {
    shadow(c, sx, 398, 34, 7);
    line(c, sx - 16, 366, sx - 20, 396, '#5d3a22', 6);
    line(c, sx + 16, 366, sx + 20, 396, '#5d3a22', 6);
    line(c, sx - 18, 384, sx + 18, 384, '#5d3a22', 4);
    ell(c, sx, 362, 30, 10, '#c44b4b');
    c.beginPath();
    c.ellipse(sx, 362, 30, 10, 0, 0, Math.PI * 2);
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.stroke();
    ell(c, sx, 359, 22, 6.6, '#d96a5e');
  }
  if (v === 0) drawCat(c, 116, 360, Math.sin(t * 2.1));

  // little round table with a second cup
  shadow(c, 316, 402, 42, 7);
  line(c, 316, 366, 316, 400, '#5d3a22', 7);
  ell(c, 316, 362, 44, 12, '#7c4b2a');
  c.beginPath();
  c.ellipse(316, 362, 44, 12, 0, 0, Math.PI * 2);
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.stroke();
  poly(c, [[300, 342], [320, 342], [317, 358], [303, 358]], '#fdf6e3', INK, 2.4);
  ell(c, 310, 342, 10, 3.2, '#5d3a22');

  // --- bicycle leaning at the right post (difference: the bell) ---
  shadow(c, 472, 404, 74, 8);
  const wheel = (wx) => {
    circ(c, wx, 376, 27, null, INK, 4);
    circ(c, wx, 376, 4, '#8a8f96', INK, 2);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      line(c, wx, 376, wx + Math.cos(a) * 25, 376 + Math.sin(a) * 25, 'rgba(56,38,31,0.55)', 1.8);
    }
  };
  wheel(424);
  wheel(520);
  line(c, 424, 376, 468, 338, '#c44b4b', 5.4);
  line(c, 468, 338, 512, 330, '#c44b4b', 5.4);
  line(c, 512, 330, 520, 376, '#c44b4b', 5);
  line(c, 468, 338, 474, 374, '#c44b4b', 5);
  line(c, 474, 374, 424, 376, '#c44b4b', 4.4);
  line(c, 474, 374, 512, 330, '#a83a3a', 4.4);
  circ(c, 474, 374, 6, '#5d3a22', INK, 2.2);
  // saddle and handlebar
  line(c, 468, 338, 464, 326, INK, 4);
  ell(c, 462, 324, 14, 5, '#5d3a22');
  line(c, 512, 330, 508, 316, INK, 4.4);
  c.beginPath();
  c.arc(502, 314, 10, Math.PI * 0.9, Math.PI * 2.05);
  c.strokeStyle = INK;
  c.lineWidth = 4.4;
  c.stroke();
  if (v === 0) {
    ell(c, 512, 306, 8.4, 6, '#f6c453');
    c.beginPath();
    c.ellipse(512, 306, 8.4, 6, 0, 0, Math.PI * 2);
    c.strokeStyle = INK;
    c.lineWidth = 2.4;
    c.stroke();
    circ(c, 512, 299, 2.8, '#d98a2b', INK, 1.6);
    circ(c, 509, 303, 2, 'rgba(255,255,255,0.9)');
  }
  // basket with baguettes on the front
  poly(c, [[524, 336], [552, 336], [546, 362], [530, 362]], '#b57a48', INK, 2.8);
  line(c, 527, 346, 550, 346, 'rgba(70,40,22,0.5)', 2.2);
  ell(c, 534, 330, 5, 13, '#e8b96a', -0.35);
  ell(c, 544, 331, 5, 12, '#e0a24a', 0.3);

  drawPlant(c, 40, 386, 1.05);
  drawPlant(c, 540, 396, 0.8);

  // warm vignette so the panel feels like a photograph of dusk
  const vig = c.createRadialGradient(280, 200, 190, 280, 210, 400);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(43,20,16,0.26)');
  c.fillStyle = vig;
  c.fillRect(0, 0, PANEL_W, PANEL_H);
}

// ---------- level 2: the night market ----------

function drawPasar(c, v, t) {
  const sky = c.createLinearGradient(0, 0, 0, 360);
  sky.addColorStop(0, '#141c3d');
  sky.addColorStop(0.55, '#27355f');
  sky.addColorStop(1, '#4a3a63');
  c.fillStyle = sky;
  c.fillRect(0, 0, PANEL_W, PANEL_H);

  // stars, placed by a fixed scatter so both panels agree
  for (let i = 0; i < 70; i++) {
    const sx = (i * 137 + 41) % 556 + 2;
    const sy = (i * 89 + 17) % 240 + 4;
    const tw = 0.45 + 0.4 * Math.sin(t * 2.6 + i * 2.3);
    circ(c, sx, sy, i % 5 === 0 ? 2.1 : 1.3, `rgba(255,244,214,${tw.toFixed(3)})`);
  }

  // --- moon (difference: crescent -> full) ---
  circ(c, 78, 70, 44, 'rgba(255,238,190,0.16)');
  circ(c, 78, 70, 26, '#ffeec2', 'rgba(160,130,80,0.6)', 2.6);
  if (v === 0) {
    circ(c, 93, 61, 22, '#1a2447');
  } else {
    circ(c, 68, 62, 5, 'rgba(214,182,120,0.55)');
    circ(c, 86, 80, 4, 'rgba(214,182,120,0.5)');
    circ(c, 76, 74, 3, 'rgba(214,182,120,0.45)');
  }

  // distant rooftops and a water tower
  poly(c, [[0, 300], [0, 252], [70, 252], [70, 272], [150, 272], [150, 300]], '#1d2748');
  poly(c, [[470, 300], [470, 262], [560, 262], [560, 300]], '#1d2748');
  for (let i = 0; i < 6; i++) {
    c.fillStyle = i % 2 ? '#ffd166' : '#ffb84d';
    c.fillRect(14 + i * 22, 264 + (i % 2) * 12, 8, 10);
  }

  // --- ferris wheel (difference: top cabin colour) ---
  const fx = 438;
  const fy = 170;
  const fr = 104;
  circ(c, fx, fy, fr + 14, 'rgba(255,209,102,0.07)');
  line(c, fx, fy, fx - 52, 344, '#39466e', 9);
  line(c, fx, fy, fx + 52, 344, '#39466e', 9);
  circ(c, fx, fy, fr, null, '#8fa3cc', 4.4);
  circ(c, fx, fy, fr - 26, null, 'rgba(143,163,204,0.55)', 2.6);
  const cabinCols = ['#e4572e', '#f6c453', '#3fa287', '#5b8dd9', '#e8873a', '#c44b8a', '#7bc47f', '#e4572e'];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const gx = fx + Math.cos(a) * fr;
    const gy = fy + Math.sin(a) * fr;
    line(c, fx, fy, gx, gy, 'rgba(143,163,204,0.8)', 2.6);
    // rim bulbs between cabins
    const ba = a + Math.PI / 8;
    circ(c, fx + Math.cos(ba) * fr, fy + Math.sin(ba) * fr, 3.4, '#ffd166');
    const col = i === 0 && v === 1 ? '#2ec4b6' : cabinCols[i];
    line(c, gx, gy, gx, gy + 9, INK, 3);
    rr(c, gx - 15, gy + 9, 30, 24, 7);
    c.fillStyle = col;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2.8;
    c.stroke();
    rr(c, gx - 9, gy + 14, 18, 10, 3);
    c.fillStyle = '#ffeec2';
    c.fill();
  }
  circ(c, fx, fy, 13, '#f6c453', INK, 3.4);
  circ(c, fx, fy, 5, '#e4572e');

  // ground
  const gnd = c.createLinearGradient(0, 336, 0, 420);
  gnd.addColorStop(0, '#3d3054');
  gnd.addColorStop(1, '#2a2140');
  c.fillStyle = gnd;
  c.fillRect(0, 336, PANEL_W, 84);
  for (let i = 0; i < 8; i++) ell(c, 44 + i * 68, 368 + (i % 2) * 24, 26, 6.4, 'rgba(255,209,102,0.10)');

  // --- banner (difference: MALAM -> PAGI) ---
  line(c, 128, 44, 128, 150, '#5d3a22', 6);
  line(c, 352, 44, 352, 150, '#5d3a22', 6);
  circ(c, 128, 42, 5, '#f6c453', INK, 2.2);
  circ(c, 352, 42, 5, '#f6c453', INK, 2.2);
  c.beginPath();
  c.moveTo(128, 52);
  c.quadraticCurveTo(240, 68, 352, 52);
  c.lineTo(352, 92);
  c.quadraticCurveTo(240, 108, 128, 92);
  c.closePath();
  c.fillStyle = '#c44b4b';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 3.2;
  c.stroke();
  c.save();
  c.clip();
  for (let i = 0; i < 9; i++) {
    c.fillStyle = i % 2 ? 'rgba(255,238,194,0.20)' : 'rgba(90,20,30,0.16)';
    c.fillRect(128 + i * 26, 46, 13, 68);
  }
  c.restore();
  text(c, v === 0 ? 'PASAR MALAM' : 'PASAR PAGI', 240, 79, 27, '#ffeec2');
  for (let i = 0; i < 7; i++) circ(c, 152 + i * 30, 96 + Math.sin(i * 1.1) * 2.4, 3, '#ffd166');

  // --- big tent (difference: the apex flag) ---
  shadow(c, 212, 348, 132, 11);
  // walls with vertical stripes
  c.save();
  rr(c, 104, 232, 216, 110, 5);
  c.clip();
  for (let i = 0; i < 12; i++) {
    c.fillStyle = i % 2 ? '#e4572e' : '#f7ead2';
    c.fillRect(104 + i * 18, 232, 18, 110);
  }
  c.fillStyle = 'rgba(30,20,50,0.18)';
  c.fillRect(104, 312, 216, 30);
  c.restore();
  rr(c, 104, 232, 216, 110, 5);
  c.strokeStyle = INK;
  c.lineWidth = 3.2;
  c.stroke();
  // dark doorway with warm light spilling out
  c.beginPath();
  c.moveTo(178, 342);
  c.lineTo(178, 288);
  c.quadraticCurveTo(212, 262, 246, 288);
  c.lineTo(246, 342);
  c.closePath();
  c.fillStyle = '#2a1c33';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.stroke();
  ell(c, 212, 316, 22, 26, 'rgba(255,184,77,0.35)');
  circ(c, 212, 292, 6, '#ffd166');
  // striped cone roof
  c.save();
  poly(c, [[88, 238], [336, 238], [212, 146]], '#f7ead2');
  c.clip();
  for (let i = -5; i < 6; i++) {
    if (i % 2 === 0) continue;
    poly(c, [[212, 146], [212 + i * 26 - 13, 242], [212 + i * 26 + 13, 242]], '#e4572e');
  }
  c.restore();
  poly(c, [[88, 238], [336, 238], [212, 146]], null, INK, 3.4);
  for (let i = 0; i < 9; i++) {
    const sx = 104 + i * 27;
    c.beginPath();
    c.arc(sx, 238, 13.5, 0, Math.PI);
    c.fillStyle = i % 2 ? '#f7ead2' : '#e4572e';
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 2.6;
    c.stroke();
  }
  line(c, 212, 146, 212, 112, '#5d3a22', 4.4);
  if (v === 0) {
    const wave = Math.sin(t * 3.2) * 3;
    poly(c, [[212, 112], [244, 120 + wave], [212, 132]], '#f6c453', INK, 2.8);
  }
  circ(c, 212, 110, 4.6, '#f6c453', INK, 2.2);

  // --- lantern string in front of the tent (difference: middle lantern) ---
  const lanterns = [
    [36, 158, '#ff9e6d'], [92, 172, '#ffd166'], [146, 180, '#ff7b7b'],
    [200, 174, v === 0 ? '#ffd166' : '#b388ff'],
    [254, 180, '#7bc47f'], [308, 172, '#ffd166'], [362, 158, '#ff9e6d'],
  ];
  c.beginPath();
  c.moveTo(8, 146);
  c.quadraticCurveTo(200, 196, 392, 146);
  c.strokeStyle = 'rgba(20,16,36,0.9)';
  c.lineWidth = 2.4;
  c.stroke();
  for (const [lx, ly, col] of lanterns) {
    circ(c, lx, ly + 12, 21, 'rgba(255,205,110,0.15)');
    line(c, lx, ly - 6, lx, ly, INK, 2.6);
    ell(c, lx, ly + 12, 13, 15, col);
    c.beginPath();
    c.ellipse(lx, ly + 12, 13, 15, 0, 0, Math.PI * 2);
    c.strokeStyle = INK;
    c.lineWidth = 2.6;
    c.stroke();
    ell(c, lx, ly + 12, 6, 14, 'rgba(255,255,255,0.28)');
    line(c, lx - 12, ly + 12, lx + 12, ly + 12, 'rgba(56,38,31,0.4)', 2);
    rr(c, lx - 6, ly - 4, 12, 5, 2);
    c.fillStyle = '#5d3a22';
    c.fill();
    line(c, lx, ly + 27, lx, ly + 36, '#c44b4b', 3);
  }

  // --- balloon bunch (difference: five -> four) ---
  const balloons = [
    [58, 212, '#e4572e'], [86, 202, '#f6c453'], [104, 226, '#5b8dd9'],
    [66, 244, '#c44b8a'], [94, 250, '#3fa287'],
  ];
  const shown = v === 0 ? balloons : balloons.filter((_, i) => i !== 4);
  for (const [bx, by] of shown) {
    c.beginPath();
    c.moveTo(bx, by + 24);
    c.quadraticCurveTo(bx + (84 - bx) * 0.4, by + 52, 84, 306);
    c.strokeStyle = 'rgba(240,230,210,0.75)';
    c.lineWidth = 1.8;
    c.stroke();
  }
  for (const [bx, by, col] of shown) {
    ell(c, bx, by, 19, 23, col);
    c.beginPath();
    c.ellipse(bx, by, 19, 23, 0, 0, Math.PI * 2);
    c.strokeStyle = INK;
    c.lineWidth = 2.8;
    c.stroke();
    ell(c, bx - 6, by - 8, 5.4, 9, 'rgba(255,255,255,0.45)', -0.35);
    poly(c, [[bx - 4, by + 23], [bx + 4, by + 23], [bx, by + 29]], col, INK, 2);
  }
  circ(c, 84, 308, 5, '#5d3a22', INK, 2.2);

  // --- popcorn cart (difference: POP -> TEH) ---
  shadow(c, 456, 394, 72, 8);
  rr(c, 396, 296, 120, 66, 7);
  c.fillStyle = '#f7ead2';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 3.2;
  c.stroke();
  c.save();
  rr(c, 396, 296, 120, 66, 7);
  c.clip();
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) continue;
    c.fillStyle = 'rgba(228,87,46,0.85)';
    c.fillRect(396 + i * 16, 296, 16, 66);
  }
  c.restore();
  // glass case of popcorn
  rr(c, 408, 252, 96, 46, 6);
  c.fillStyle = 'rgba(200,230,240,0.5)';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.stroke();
  for (let i = 0; i < 16; i++) {
    const px = 420 + (i * 29) % 76;
    const py = 282 - ((i * 17) % 22);
    circ(c, px, py, 7.4, '#fff3d6', 'rgba(190,140,70,0.7)', 1.8);
  }
  poly(c, [[402, 252], [510, 252], [496, 232], [416, 232]], '#c44b4b', INK, 3);
  circ(c, 456, 228, 5, '#ffd166', INK, 2.2);
  // sign
  rr(c, 420, 306, 72, 30, 6);
  c.fillStyle = '#14424c';
  c.fill();
  c.strokeStyle = '#f6c453';
  c.lineWidth = 2.6;
  c.stroke();
  text(c, v === 0 ? 'POP!' : 'TEH', 456, 322, 21, '#ffe3a3');
  // wheels and handle
  circ(c, 424, 374, 15, '#5d3a22', INK, 3);
  circ(c, 424, 374, 5, '#f6c453');
  circ(c, 492, 374, 15, '#5d3a22', INK, 3);
  circ(c, 492, 374, 5, '#f6c453');
  line(c, 396, 330, 376, 344, INK, 4.4);

  // small side stall, left edge
  rr(c, 8, 300, 74, 44, 5);
  c.fillStyle = '#7c4b2a';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 3;
  c.stroke();
  poly(c, [[2, 302], [88, 302], [74, 282], [16, 282]], '#2ec4b6', INK, 3);
  for (let i = 0; i < 4; i++) circ(c, 22 + i * 16, 292, 5.4, ['#ffd166', '#ff7b7b', '#7bc47f', '#f6c453'][i], INK, 2);

  // crowd silhouettes along the bottom
  const heads = [30, 86, 140, 196, 252, 308, 364, 420, 476, 532];
  heads.forEach((hx, i) => {
    const bob = Math.sin(t * 1.8 + i * 1.3) * 1.6;
    circ(c, hx, 404 + bob, 17, '#191227');
    ell(c, hx, 428 + bob, 24, 14, '#191227');
  });

  const vig = c.createRadialGradient(280, 200, 190, 280, 210, 400);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(10,8,28,0.34)');
  c.fillStyle = vig;
  c.fillRect(0, 0, PANEL_W, PANEL_H);
}

export function drawScene(c, levelIndex, variant, t) {
  if (levelIndex === 0) drawWarung(c, variant, t);
  else drawPasar(c, variant, t);
}
