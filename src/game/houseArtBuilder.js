import { HOUSE_H, HOUSE_W } from './constants';

export const HOUSE_WALLS = [
  { x: 0, y: 0, w: 800, h: 48 },
  { x: 0, y: 516, w: 800, h: 24 },
  { x: 0, y: 0, w: 24, h: 540 },
  { x: 776, y: 0, w: 24, h: 540 },
  { x: 392, y: 48, w: 16, h: 128 },
  { x: 392, y: 364, w: 16, h: 152 },
  { x: 24, y: 258, w: 214, h: 26 },
  { x: 562, y: 258, w: 214, h: 26 },
];

export const FURNITURE_COLLIDERS = [
  // Smart Kitchen
  { x: 32, y: 46, w: 56, h: 62 },
  { x: 96, y: 46, w: 224, h: 46 },
  { x: 334, y: 50, w: 40, h: 38 },
  { x: 52, y: 162, w: 86, h: 66 },
  // Health Corner
  { x: 422, y: 50, w: 40, h: 38 },
  { x: 488, y: 46, w: 196, h: 48 },
  { x: 704, y: 46, w: 58, h: 56 },
  // Hero Bedroom
  { x: 34, y: 290, w: 44, h: 42 },
  { x: 34, y: 346, w: 84, h: 124 },
  { x: 138, y: 284, w: 94, h: 46 },
  { x: 294, y: 466, w: 82, h: 40 },
  // AR Workout Arena
  { x: 580, y: 284, w: 146, h: 46 },
  { x: 734, y: 292, w: 34, h: 38 },
  { x: 424, y: 466, w: 88, h: 40 },
  { x: 684, y: 466, w: 78, h: 40 },
];

function roundBox(ctx, x, y, w, h, r, fill, stroke = null, lineWidth = 1.5) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function softShadow(ctx, x, y, w, h, r = 8, blur = 12, alpha = 0.24) {
  ctx.save();
  ctx.shadowColor = `rgba(15, 23, 42, ${alpha})`;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetY = 4;
  roundBox(ctx, x, y, w, h, r, 'rgba(15, 23, 42, 0.08)');
  ctx.restore();
}

function drawPottedPlant(ctx, cx, cy, potColor = '#d97706') {
  ctx.save();
  ctx.shadowColor = 'rgba(15,23,42,0.22)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.beginPath();
  ctx.arc(cx, cy + 4, 15, 0, Math.PI * 2);
  ctx.fillStyle = potColor;
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy + 3, 12, 0, Math.PI * 2);
  ctx.fillStyle = '#5c3a21';
  ctx.fill();

  const leaves = [
    { angle: -2.4, len: 15, color: '#15803d' },
    { angle: -1.3, len: 17, color: '#16a34a' },
    { angle: -0.2, len: 16, color: '#22c55e' },
    { angle: 0.9, len: 15, color: '#15803d' },
    { angle: 2.1, len: 16, color: '#22c55e' },
    { angle: 3.0, len: 14, color: '#4ade80' },
  ];

  leaves.forEach((leaf) => {
    ctx.save();
    ctx.translate(cx, cy + 1);
    ctx.rotate(leaf.angle);
    ctx.beginPath();
    ctx.ellipse(leaf.len * 0.55, 0, leaf.len * 0.58, 5.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = leaf.color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(leaf.len * 0.9, 0);
    ctx.stroke();
    ctx.restore();
  });

  ctx.beginPath();
  ctx.arc(cx, cy + 1, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = '#86efac';
  ctx.fill();
}

function drawSunWindow(ctx, x, w, beamDepth = 120) {
  roundBox(ctx, x, 10, w, 26, 4, '#38bdf8', '#fde68a', 2.5);
  const glass = ctx.createLinearGradient(x, 10, x, 36);
  glass.addColorStop(0, '#bae6fd');
  glass.addColorStop(1, '#38bdf8');
  roundBox(ctx, x + 2, 12, w - 4, 22, 3, glass);

  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, 12);
  ctx.lineTo(x + w / 2, 34);
  ctx.moveTo(x + 2, 23);
  ctx.lineTo(x + w - 2, 23);
  ctx.stroke();

  // Warm diagonal sunbeam on floor
  const beam = ctx.createLinearGradient(x, 48, x + 36, 48 + beamDepth);
  beam.addColorStop(0, 'rgba(254, 240, 138, 0.24)');
  beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(x + 4, 48);
  ctx.lineTo(x + w - 4, 48);
  ctx.lineTo(x + w + 28, 48 + beamDepth);
  ctx.lineTo(x - 16, 48 + beamDepth);
  ctx.closePath();
  ctx.fill();
}

function drawRoomSign(ctx, cx, cy, text, badgeColor) {
  ctx.save();
  ctx.font = '800 12px system-ui, -apple-system, sans-serif';
  const tw = ctx.measureText(text).width;
  const pw = tw + 26;
  const ph = 22;

  ctx.shadowColor = 'rgba(15,23,42,0.22)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  roundBox(ctx, cx - pw / 2, cy - ph / 2, pw, ph, 11, 'rgba(255,255,255,0.92)', badgeColor, 2);
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx - pw / 2 + 10, cy, 4, 0, Math.PI * 2);
  ctx.fillStyle = badgeColor;
  ctx.fill();

  ctx.font = '800 11.5px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx + 4, cy + 0.5);
}

export function buildHouseMapCanvas() {
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = HOUSE_W * scale;
  canvas.height = HOUSE_H * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  // ================= 1. ROOM FLOORS =================

  // A. Smart Kitchen (Top-Left): Warm cream & apricot ceramic tiles
  for (let y = 48; y < 262; y += 26) {
    for (let x = 24; x < 394; x += 26) {
      const even = (Math.floor(x / 26) + Math.floor(y / 26)) % 2 === 0;
      ctx.fillStyle = even ? '#fffbeb' : '#fde6c4';
      ctx.fillRect(x, y, 26, 26);
      ctx.strokeStyle = 'rgba(180, 83, 9, 0.08)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, 25, 25);
    }
  }

  // B. Health Corner (Top-Right): Clean modern mint-sky clinic tiles
  const clinicGrad = ctx.createLinearGradient(408, 48, 776, 262);
  clinicGrad.addColorStop(0, '#ecfeff');
  clinicGrad.addColorStop(1, '#dcfce7');
  ctx.fillStyle = clinicGrad;
  ctx.fillRect(408, 48, 368, 214);
  ctx.strokeStyle = 'rgba(14, 165, 233, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 408; x <= 776; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 48);
    ctx.lineTo(x, 262);
    ctx.stroke();
  }
  for (let y = 48; y <= 262; y += 32) {
    ctx.beginPath();
    ctx.moveTo(408, y);
    ctx.lineTo(776, y);
    ctx.stroke();
  }

  // C. Hero Bedroom (Bottom-Left): Cozy honey oak planks
  const bedGrad = ctx.createLinearGradient(24, 282, 24, 516);
  bedGrad.addColorStop(0, '#e6be8a');
  bedGrad.addColorStop(1, '#cfa06b');
  ctx.fillStyle = bedGrad;
  ctx.fillRect(24, 282, 370, 234);
  for (let y = 282; y < 516; y += 20) {
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(394, y);
    ctx.stroke();
    const seamOffset = (y / 20) % 2 === 0 ? 75 : 140;
    for (let x = 24 + seamOffset; x < 394; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 20);
      ctx.stroke();
    }
  }

  // Bedroom plush tasseled star rug
  softShadow(ctx, 148, 386, 156, 86, 18, 10, 0.16);
  const rugGrad = ctx.createLinearGradient(148, 386, 304, 472);
  rugGrad.addColorStop(0, '#f472b6');
  rugGrad.addColorStop(1, '#c026d3');
  roundBox(ctx, 148, 386, 156, 86, 18, rugGrad, '#fbcfe8', 3);
  roundBox(ctx, 156, 394, 140, 70, 12, null, 'rgba(255,255,255,0.45)', 1.5);

  // D. AR Workout Arena (Bottom-Right): Sleek futuristic sports studio floor
  const arFloor = ctx.createLinearGradient(408, 282, 776, 516);
  arFloor.addColorStop(0, '#1e1b4b');
  arFloor.addColorStop(0.55, '#172554');
  arFloor.addColorStop(1, '#0f172a');
  ctx.fillStyle = arFloor;
  ctx.fillRect(408, 282, 368, 234);

  // Futuristic cyan grid lines
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 408; x <= 776; x += 28) {
    ctx.beginPath();
    ctx.moveTo(x, 282);
    ctx.lineTo(x, 516);
    ctx.stroke();
  }
  for (let y = 282; y <= 516; y += 28) {
    ctx.beginPath();
    ctx.moveTo(408, y);
    ctx.lineTo(776, y);
    ctx.stroke();
  }

  // Glowing AR Motion Fitness Mat (walkable centerpiece)
  const matGlow = ctx.createRadialGradient(655, 378, 12, 655, 378, 86);
  matGlow.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
  matGlow.addColorStop(0.65, 'rgba(99, 102, 241, 0.16)');
  matGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = matGlow;
  ctx.beginPath();
  ctx.arc(655, 378, 86, 0, Math.PI * 2);
  ctx.fill();

  roundBox(ctx, 578, 336, 154, 96, 18, 'rgba(30, 41, 59, 0.72)', '#38bdf8', 2.5);
  roundBox(ctx, 588, 346, 134, 76, 12, null, 'rgba(129, 140, 248, 0.55)', 1.5);

  // E. Central Foyer Hub: Warm polished wood + circular welcome medallion rug
  const foyerGrad = ctx.createLinearGradient(244, 178, 556, 362);
  foyerGrad.addColorStop(0, '#c08552');
  foyerGrad.addColorStop(1, '#9c6644');
  roundBox(ctx, 246, 178, 308, 184, 16, foyerGrad, '#7f4f24', 2);

  for (let y = 194; y < 356; y += 18) {
    ctx.strokeStyle = 'rgba(92, 51, 23, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(250, y);
    ctx.lineTo(550, y);
    ctx.stroke();
  }

  // Braided circular center rug
  ctx.save();
  ctx.shadowColor = 'rgba(15,23,42,0.22)';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.ellipse(400, 286, 78, 50, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#4f46e5';
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.ellipse(400, 286, 72, 44, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#eef2ff';
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(400, 286, 58, 34, 0, 0, Math.PI * 2);
  ctx.strokeStyle = '#818cf8';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // ================= 2. 3D PERSPECTIVE WALLS & SHADOWS =================

  // Ambient occlusion floor shadow under walls
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.fillRect(24, 48, 752, 10);
  ctx.fillRect(24, 284, 214, 9);
  ctx.fillRect(562, 284, 214, 9);

  HOUSE_WALLS.forEach((w) => {
    const isTopWall = w.y === 0 && w.w === 800;
    const isHorizontalDivider = w.y === 258;

    if (isTopWall) {
      // Roof cap
      ctx.fillStyle = '#312e81';
      ctx.fillRect(0, 0, 800, 12);
      // Warm interior cream wall face
      const wallFace = ctx.createLinearGradient(0, 12, 0, 48);
      wallFace.addColorStop(0, '#f8fafc');
      wallFace.addColorStop(0.75, '#e2e8f0');
      wallFace.addColorStop(1, '#cbd5e1');
      ctx.fillStyle = wallFace;
      ctx.fillRect(24, 12, 752, 30);
      // Wood baseboard
      ctx.fillStyle = '#78350f';
      ctx.fillRect(24, 42, 752, 6);
    } else if (isHorizontalDivider) {
      ctx.fillStyle = '#4338ca';
      ctx.fillRect(w.x, w.y, w.w, 8);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(w.x, w.y + 8, w.w, 13);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(w.x, w.y + 21, w.w, 5);
    } else {
      ctx.fillStyle = '#312e81';
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = '#4f46e5';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w.x + 1, w.y + 1, w.w - 2, w.h - 2);
    }
  });

  // Sunlit Windows on top wall
  drawSunWindow(ctx, 148, 74, 118);
  drawSunWindow(ctx, 546, 74, 118);

  // ================= 3. DETAILED FURNITURE =================

  // --- SMART KITCHEN ---
  // Sky-blue Retro Smart Fridge
  softShadow(ctx, 32, 46, 56, 62, 10);
  const fridgeGrad = ctx.createLinearGradient(32, 46, 88, 108);
  fridgeGrad.addColorStop(0, '#38bdf8');
  fridgeGrad.addColorStop(1, '#0284c7');
  roundBox(ctx, 32, 46, 56, 62, 10, fridgeGrad, '#0369a1', 2);
  roundBox(ctx, 37, 51, 46, 22, 6, 'rgba(255,255,255,0.28)');
  roundBox(ctx, 79, 55, 4, 15, 2, '#f8fafc');
  roundBox(ctx, 79, 80, 4, 18, 2, '#f8fafc');
  // Cute colorful fridge magnets
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(46, 62, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f43f5e';
  ctx.beginPath();
  ctx.arc(56, 59, 3, 0, Math.PI * 2);
  ctx.fill();

  // Kitchen Countertop + Sink + Glowing Induction Stove
  softShadow(ctx, 96, 46, 224, 46, 8);
  roundBox(ctx, 96, 46, 224, 46, 8, '#78350f', '#451a03', 1.5);
  const counterTop = ctx.createLinearGradient(96, 46, 96, 76);
  counterTop.addColorStop(0, '#ffffff');
  counterTop.addColorStop(1, '#f1f5f9');
  roundBox(ctx, 98, 48, 220, 30, 6, counterTop, '#cbd5e1', 1);
  // Sink basin
  roundBox(ctx, 114, 53, 44, 20, 5, '#cbd5e1', '#94a3b8', 1.5);
  roundBox(ctx, 134, 49, 4, 9, 2, '#64748b');
  // Cutting board & fresh veggies
  roundBox(ctx, 174, 53, 38, 19, 4, '#d97706', '#92400e', 1);
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(185, 62, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(198, 62, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Induction stove plate
  roundBox(ctx, 232, 51, 74, 24, 5, '#1e293b', '#334155', 1.5);
  [252, 286].forEach((bx) => {
    ctx.beginPath();
    ctx.arc(bx, 63, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  });

  drawPottedPlant(ctx, 354, 68, '#ea580c');

  // Cozy Breakfast Table + Fruit Bowl + Stools
  [
    { cx: 48, cy: 194 },
    { cx: 142, cy: 194 },
  ].forEach((stool) => {
    ctx.beginPath();
    ctx.arc(stool.cx, stool.cy, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  softShadow(ctx, 56, 164, 78, 60, 14);
  const tableGrad = ctx.createLinearGradient(56, 164, 134, 224);
  tableGrad.addColorStop(0, '#d97706');
  tableGrad.addColorStop(1, '#92400e');
  roundBox(ctx, 56, 164, 78, 60, 14, tableGrad, '#78350f', 2);
  roundBox(ctx, 62, 170, 66, 48, 10, '#f59e0b');
  // Healthy bowl in center
  ctx.beginPath();
  ctx.arc(95, 194, 12, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(92, 192, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(99, 194, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(95, 198, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // --- HEALTH CORNER ---
  drawPottedPlant(ctx, 442, 68, '#0d9488');

  // Modern Clinic Desk + Telemetry Screen
  softShadow(ctx, 488, 46, 196, 48, 10);
  roundBox(ctx, 488, 46, 196, 48, 10, '#ffffff', '#99f6e4', 2);
  roundBox(ctx, 494, 52, 46, 26, 6, '#f0fdfa', '#5eead4', 1.2);
  // Dark telemetry monitor frame (live green ECG drawn in Phaser)
  roundBox(ctx, 554, 50, 74, 34, 7, '#0f172a', '#14b8a6', 2);
  // Clipboard on right side
  roundBox(ctx, 642, 54, 28, 24, 4, '#fef3c7', '#f59e0b', 1.2);

  // Insulin Mini-Cooler & First-Aid Cabinet
  softShadow(ctx, 704, 46, 58, 56, 10);
  roundBox(ctx, 704, 46, 58, 56, 10, '#f8fafc', '#cbd5e1', 2);
  roundBox(ctx, 712, 54, 42, 34, 7, '#fee2e2');
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(730, 60, 6, 22);
  ctx.fillRect(722, 68, 22, 6);

  // Walkable Smart Digital Weight Scale on floor
  softShadow(ctx, 710, 178, 42, 38, 8, 6, 0.16);
  roundBox(ctx, 710, 178, 42, 38, 8, '#ffffff', '#38bdf8', 2);
  roundBox(ctx, 718, 183, 26, 9, 3, '#0f172a');
  ctx.fillStyle = '#34d399';
  ctx.fillRect(722, 186, 14, 3);

  // --- HERO BEDROOM ---
  // Bedside Nightstand + Glowing Warm Lamp
  softShadow(ctx, 34, 290, 44, 42, 8);
  roundBox(ctx, 34, 290, 44, 42, 8, '#92400e', '#78350f', 1.5);
  const lampGlow = ctx.createRadialGradient(56, 310, 3, 56, 310, 26);
  lampGlow.addColorStop(0, 'rgba(253, 224, 71, 0.72)');
  lampGlow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath();
  ctx.arc(56, 310, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(56, 310, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#fef08a';
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Cozy Superhero Bed
  softShadow(ctx, 34, 346, 84, 124, 12);
  roundBox(ctx, 34, 346, 84, 124, 12, '#78350f', '#451a03', 2);
  // Mattress
  roundBox(ctx, 40, 354, 72, 108, 8, '#f8fafc');
  // Fluffy Pillow
  roundBox(ctx, 46, 360, 60, 24, 9, '#ffffff', '#cbd5e1', 1.5);
  // Hero Blue Duvet with folded sheet
  const duvetGrad = ctx.createLinearGradient(40, 388, 112, 462);
  duvetGrad.addColorStop(0, '#38bdf8');
  duvetGrad.addColorStop(1, '#2563eb');
  roundBox(ctx, 40, 392, 72, 70, 8, duvetGrad);
  roundBox(ctx, 40, 388, 72, 12, 4, '#e0f2fe');
  // Gold emblem on blanket
  ctx.beginPath();
  ctx.arc(76, 428, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#facc15';
  ctx.fill();

  // Ornate Magic AI Mirror & Vanity
  softShadow(ctx, 138, 284, 94, 46, 10);
  roundBox(ctx, 138, 284, 94, 46, 10, '#7c2d12', '#431407', 1.8);
  const mirrorGrad = ctx.createLinearGradient(152, 290, 218, 322);
  mirrorGrad.addColorStop(0, '#e0f2fe');
  mirrorGrad.addColorStop(0.5, '#c4b5fd');
  mirrorGrad.addColorStop(1, '#38bdf8');
  roundBox(ctx, 152, 289, 66, 32, 10, mirrorGrad, '#facc15', 3);
  // Diagonal glass shine
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(164, 316);
  ctx.lineTo(182, 294);
  ctx.stroke();

  // Bedroom Bookshelf / Toy Chest
  softShadow(ctx, 294, 466, 82, 40, 8);
  roundBox(ctx, 294, 466, 82, 40, 8, '#b45309', '#78350f', 1.8);
  ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7'].forEach((col, i) => {
    roundBox(ctx, 302 + i * 13, 474, 9, 24, 2, col);
  });

  // --- AR WORKOUT ARENA ---
  // Futuristic AR Wall Screen & Camera Tracking Bar
  softShadow(ctx, 580, 284, 146, 46, 10, 14, 0.45);
  roundBox(ctx, 580, 284, 146, 46, 10, '#0f172a', '#38bdf8', 2.2);
  const screenGrad = ctx.createLinearGradient(590, 290, 716, 320);
  screenGrad.addColorStop(0, '#312e81');
  screenGrad.addColorStop(0.5, '#4f46e5');
  screenGrad.addColorStop(1, '#0891b2');
  roundBox(ctx, 590, 290, 126, 26, 6, screenGrad);
  // Glowing camera lens center
  ctx.beginPath();
  ctx.arc(653, 303, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#020617';
  ctx.fill();
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(653, 303, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = '#38bdf8';
  ctx.fill();

  // Cozy Beanbag Chair
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(751, 311, 17, 0, Math.PI * 2);
  ctx.fillStyle = '#ec4899';
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(748, 308, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#f472b6';
  ctx.fill();

  // Trophy Shelf
  softShadow(ctx, 424, 466, 88, 40, 8, 10, 0.4);
  roundBox(ctx, 424, 466, 88, 40, 8, '#1e293b', '#6366f1', 2);
  [446, 468, 490].forEach((tx) => {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(tx, 483, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(tx - 3, 489, 6, 5);
  });

  // Fitness Dumbbell & Water Rack
  softShadow(ctx, 684, 466, 78, 40, 8, 10, 0.4);
  roundBox(ctx, 684, 466, 78, 40, 8, '#1e293b', '#06b6d4', 2);
  // Mini dumbbells
  [698, 722].forEach((dx) => {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(dx, 481, 14, 4);
    ctx.beginPath();
    ctx.arc(dx, 483, 4.5, 0, Math.PI * 2);
    ctx.arc(dx + 14, 483, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });
  // Water bottle
  roundBox(ctx, 745, 474, 10, 22, 4, '#22d3ee', '#e0f2fe', 1.2);

  // ================= 4. ROOM PLAQUES =================
  drawRoomSign(ctx, 212, 240, 'Smart Kitchen', '#f59e0b');
  drawRoomSign(ctx, 594, 240, 'Health Corner', '#10b981');
  drawRoomSign(ctx, 208, 498, 'Hero Bedroom', '#ec4899');
  drawRoomSign(ctx, 598, 498, 'AR Workout', '#38bdf8');

  return canvas;
}