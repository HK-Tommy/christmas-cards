import * as THREE from 'three';
import type { CardTheme, DecryptedCardPayload } from '../types/card';

function addPaperGrain(ctx: CanvasRenderingContext2D, w: number, h: number, intensity = 10): void {
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  let seed = 1337;
  for (let i = 0; i < data.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) | 0;
    const n = ((seed >>> 24) / 255 - 0.5) * intensity;
    data[i] = Math.min(255, Math.max(0, data[i] + n));
    data[i + 1] = Math.min(255, Math.max(0, data[i + 1] + n));
    data[i + 2] = Math.min(255, Math.max(0, data[i + 2] + n));
  }
  ctx.putImageData(imgData, 0, 0);
}

function drawGoldFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color: string,
  inset = 44,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6;
  ctx.globalAlpha = 0.88;
  ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);

  ctx.lineWidth = 1.1;
  ctx.globalAlpha = 0.45;
  ctx.strokeRect(inset + 14, inset + 14, w - (inset + 14) * 2, h - (inset + 14) * 2);

  // Subtle corner diamond ornaments
  const corners = [
    [inset, inset, 1, 1],
    [w - inset, inset, -1, 1],
    [inset, h - inset, 1, -1],
    [w - inset, h - inset, -1, -1],
  ];
  ctx.globalAlpha = 0.92;
  ctx.lineWidth = 2;
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * 38);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * 38, cy);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + dx * 14, cy + dy * 14 - 6);
    ctx.lineTo(cx + dx * 14 + 6, cy + dy * 14);
    ctx.lineTo(cx + dx * 14, cy + dy * 14 + 6);
    ctx.lineTo(cx + dx * 14 - 6, cy + dy * 14);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points: number,
  color: string,
  alpha = 1,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSnowflakeSmall(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  alpha = 0.55,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = Math.max(1, radius * 0.08);
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    ctx.moveTo(0, -radius * 0.55);
    ctx.lineTo(-radius * 0.25, -radius * 0.78);
    ctx.moveTo(0, -radius * 0.55);
    ctx.lineTo(radius * 0.25, -radius * 0.78);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawHollyCorner(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  rotation: number,
  leafColor: string,
  berryColor: string,
  alpha = 0.85,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  // Two delicate holly leaves
  const leafAngles = [-0.45, 0.55];
  for (const ang of leafAngles) {
    ctx.save();
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(22, -16, 48, -6);
    ctx.quadraticCurveTo(36, 4, 52, 12);
    ctx.quadraticCurveTo(26, 20, 0, 0);
    ctx.closePath();
    ctx.fillStyle = leafColor;
    ctx.fill();
    ctx.strokeStyle = berryColor;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Leaf vein
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(38, 2);
    ctx.strokeStyle = berryColor;
    ctx.globalAlpha = alpha * 0.5;
    ctx.stroke();
    ctx.restore();
  }

  // Three festive berries
  const berries = [
    [0, -4],
    [7, 4],
    [-6, 6],
  ];
  for (const [bx, by] of berries) {
    ctx.beginPath();
    ctx.arc(bx, by, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = berryColor;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx - 1.6, by - 1.6, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fill();
  }
  ctx.restore();
}

function drawPineBough(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  angle: number,
  color: string,
  tipColor: string,
  alpha = 0.65,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(length, 0);
  ctx.stroke();

  const needles = Math.floor(length / 10);
  for (let i = 1; i <= needles; i++) {
    const nx = i * 10;
    const nLen = Math.max(10, 26 - (i / needles) * 14);
    ctx.strokeStyle = i % 3 === 0 ? tipColor : color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(nx, 0);
    ctx.lineTo(nx - nLen * 0.55, -nLen);
    ctx.moveTo(nx, 0);
    ctx.lineTo(nx - nLen * 0.55, nLen);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHangingBauble(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  hangLen: number,
  radius: number,
  foilColor: string,
  accentColor: string,
): void {
  ctx.save();
  ctx.strokeStyle = foilColor;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx, topY);
  ctx.lineTo(cx, topY + hangLen);
  ctx.stroke();

  const by = topY + hangLen + radius;
  ctx.fillStyle = foilColor;
  ctx.fillRect(cx - radius * 0.25, topY + hangLen - 4, radius * 0.5, 9);

  const grad = ctx.createRadialGradient(
    cx - radius * 0.3,
    by - radius * 0.3,
    radius * 0.1,
    cx,
    by,
    radius,
  );
  grad.addColorStop(0, '#fff7e0');
  grad.addColorStop(0.45, foilColor);
  grad.addColorStop(1, accentColor);

  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.arc(cx, by, radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, by, radius * 0.65, -0.5, 0.8);
  ctx.stroke();
  ctx.restore();
}

function drawMotif(
  ctx: CanvasRenderingContext2D,
  motif: CardTheme['motif'],
  cx: number,
  cy: number,
  color: string,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;

  // Soft radiant glow halo behind central motif
  const halo = ctx.createRadialGradient(cx, cy, 12, cx, cy, 240);
  halo.addColorStop(0, color);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 240, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (motif === 'tree') {
    drawStar(ctx, cx, cy - 190, 26, 8, 8, color, 0.98);
    const tiers = [
      { y: cy - 152, w: 112, h: 98 },
      { y: cy - 82, w: 170, h: 118 },
      { y: cy + 2, w: 230, h: 132 },
    ];
    for (const t of tiers) {
      ctx.beginPath();
      ctx.moveTo(cx, t.y);
      ctx.lineTo(cx + t.w / 2, t.y + t.h);
      ctx.quadraticCurveTo(cx, t.y + t.h - 20, cx - t.w / 2, t.y + t.h);
      ctx.closePath();
      ctx.lineWidth = 2.8;
      ctx.globalAlpha = 0.92;
      ctx.stroke();
      ctx.globalAlpha = 0.18;
      ctx.fill();
    }
    // Garland curves
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - 42, cy - 75);
    ctx.quadraticCurveTo(cx, cy - 48, cx + 44, cy - 82);
    ctx.moveTo(cx - 68, cy + 12);
    ctx.quadraticCurveTo(cx, cy + 44, cx + 70, cy + 5);
    ctx.moveTo(cx - 92, cy + 98);
    ctx.quadraticCurveTo(cx, cy + 132, cx + 94, cy + 92);
    ctx.stroke();

    ctx.globalAlpha = 0.85;
    ctx.fillRect(cx - 14, cy + 134, 28, 42);
    const dots = [
      [cx - 20, cy - 95],
      [cx + 28, cy - 52],
      [cx - 42, cy + 18],
      [cx + 12, cy + 48],
      [cx + 58, cy + 88],
      [cx - 58, cy + 94],
      [cx - 8, cy - 10],
    ];
    for (const [dx, dy] of dots) {
      ctx.beginPath();
      ctx.arc(dx, dy, 5.5, 0, Math.PI * 2);
      ctx.globalAlpha = 0.95;
      ctx.fill();
    }
  } else if (motif === 'wreath') {
    ctx.lineWidth = 2.4;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(cx, cy, 128, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 28; i++) {
      const a = (i * Math.PI * 2) / 28;
      const lx = cx + Math.cos(a) * 118;
      const ly = cy + Math.sin(a) * 118;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(a + Math.PI / 3);
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 7, 0, 0, Math.PI * 2);
      ctx.globalAlpha = i % 2 === 0 ? 0.88 : 0.48;
      ctx.stroke();
      ctx.restore();
    }
    drawStar(ctx, cx, cy - 128, 19, 6, 4, color, 0.98);
    // Decorative berries around wreath
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8 + 0.3;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 118, cy + Math.sin(a) * 118, 5, 0, Math.PI * 2);
      ctx.globalAlpha = 0.9;
      ctx.fill();
    }
  } else if (motif === 'stars') {
    drawStar(ctx, cx, cy - 20, 58, 14, 8, color, 0.98);
    drawStar(ctx, cx - 108, cy - 95, 25, 7, 4, color, 0.84);
    drawStar(ctx, cx + 112, cy - 68, 29, 8, 4, color, 0.88);
    drawStar(ctx, cx - 78, cy + 92, 20, 6, 4, color, 0.78);
    drawStar(ctx, cx + 84, cy + 102, 22, 6, 4, color, 0.84);
    ctx.globalAlpha = 0.38;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy - 20, 140, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(cx, cy - 20, 158, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (motif === 'ornament') {
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 210);
    ctx.lineTo(cx, cy - 118);
    ctx.stroke();
    ctx.fillRect(cx - 16, cy - 124, 32, 16);
    ctx.globalAlpha = 0.92;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(cx, cy - 10, 102, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.16;
    ctx.fill();
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - 98, cy - 10);
    ctx.quadraticCurveTo(cx, cy + 32, cx + 98, cy - 10);
    ctx.moveTo(cx - 88, cy - 46);
    ctx.quadraticCurveTo(cx, cy - 12, cx + 88, cy - 46);
    ctx.stroke();
    drawStar(ctx, cx, cy - 10, 30, 9, 8, color, 0.94);
  } else if (motif === 'holly') {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(52, -32, 108, 0);
      ctx.quadraticCurveTo(52, 32, 0, 0);
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = 0.88;
      ctx.stroke();
      ctx.globalAlpha = 0.18;
      ctx.fill();
      ctx.restore();
    }
    const berries = [
      [cx - 9, cy - 7],
      [cx + 11, cy - 5],
      [cx + 1, cy + 11],
    ];
    for (const [bx, by] of berries) {
      ctx.beginPath();
      ctx.arc(bx, by, 8.5, 0, Math.PI * 2);
      ctx.globalAlpha = 0.96;
      ctx.fill();
    }
  } else if (motif === 'ribbon') {
    ctx.globalAlpha = 0.24;
    ctx.fillRect(cx - 20, cy - 195, 40, 390);
    ctx.fillRect(cx - 195, cy - 20, 390, 40);
    ctx.globalAlpha = 0.92;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(cx, cy, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 74, 0, Math.PI * 2);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    drawStar(ctx, cx, cy, 28, 9, 8, color, 0.98);
  } else {
    drawSnowflakeSmall(ctx, cx, cy, 132, color, 0.94);
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, 152, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.globalAlpha = 0.95;
    ctx.fill();
  }

  ctx.restore();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function makeCanvasTexture(canvas: HTMLCanvasElement, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface CardTextureSet {
  envelopeFront: THREE.CanvasTexture;
  envelopeBack: THREE.CanvasTexture;
  envelopeLiner: THREE.CanvasTexture;
  cardCover: THREE.CanvasTexture;
  cardInsideLeft: THREE.CanvasTexture;
  cardInsideRight: THREE.CanvasTexture;
  cardBack: THREE.CanvasTexture;
  dispose: () => void;
}

export async function createCardTextureSet(
  payload: DecryptedCardPayload,
  theme: CardTheme,
): Promise<CardTextureSet> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts
    }
  }

  // 1. Envelope Front (1024 x 680) — Bespoke luxury stationery with postal stamp & foil trim
  const envFrontCanvas = document.createElement('canvas');
  envFrontCanvas.width = 1024;
  envFrontCanvas.height = 680;
  const efCtx = envFrontCanvas.getContext('2d')!;
  const efGrad = efCtx.createRadialGradient(512, 340, 60, 512, 340, 640);
  efGrad.addColorStop(0, theme.coverBgSecondary);
  efGrad.addColorStop(0.7, theme.envelopeColor);
  efGrad.addColorStop(1, '#0b1016');
  efCtx.fillStyle = efGrad;
  efCtx.fillRect(0, 0, 1024, 680);
  addPaperGrain(efCtx, 1024, 680, 14);
  drawGoldFrame(efCtx, 1024, 680, theme.foilColor, 32);

  // Subtle ambient snowflake watermark pattern
  const wmCoords = [
    [160, 190, 32],
    [860, 490, 36],
    [180, 520, 26],
    [760, 250, 20],
    [310, 480, 16],
    [710, 540, 18],
  ];
  for (const [wx, wy, wr] of wmCoords) {
    drawSnowflakeSmall(efCtx, wx, wy, wr, theme.foilColor, 0.16);
  }

  // Subtle corner holly sprigs & pine needles
  drawPineBough(efCtx, 42, 64, 155, 0.4, '#2d5c45', theme.foilColor, 0.42);
  drawPineBough(efCtx, 982, 616, 155, Math.PI + 0.4, '#2d5c45', theme.foilColor, 0.42);
  drawHollyCorner(efCtx, 88, 592, 1.05, -0.7, '#2d5c45', theme.foilColor, 0.65);

  // Vintage North Pole Foil Postage Stamp (top right)
  efCtx.save();
  efCtx.translate(875, 118);
  efCtx.fillStyle = theme.foilColor;
  efCtx.globalAlpha = 0.22;
  efCtx.fillRect(-48, -56, 96, 112);
  efCtx.globalAlpha = 0.85;
  efCtx.strokeStyle = theme.foilColor;
  efCtx.lineWidth = 1.6;
  efCtx.setLineDash([5, 4]);
  efCtx.strokeRect(-52, -60, 104, 120);
  efCtx.setLineDash([]);
  efCtx.strokeRect(-42, -50, 84, 100);
  drawStar(efCtx, 0, -14, 18, 6, 8, theme.foilColor, 0.9);
  efCtx.textAlign = 'center';
  efCtx.fillStyle = theme.foilColor;
  efCtx.font = '600 13px "Cormorant Garamond", Georgia, serif';
  efCtx.fillText('NORTH POLE', 0, 22);
  efCtx.font = '500 12px "Cormorant Garamond", Georgia, serif';
  efCtx.fillText('25 DEC 2026', 0, 38);
  // Subtle wavy postmark cancellation lines
  efCtx.globalAlpha = 0.4;
  efCtx.lineWidth = 1.2;
  for (let row = 0; row < 3; row++) {
    efCtx.beginPath();
    efCtx.moveTo(-110, -18 + row * 12);
    efCtx.bezierCurveTo(-80, -28 + row * 12, -55, -8 + row * 12, -25, -18 + row * 12);
    efCtx.stroke();
  }
  efCtx.restore();

  // Subtle folded envelope diagonal seams
  efCtx.save();
  efCtx.strokeStyle = theme.foilColor;
  efCtx.globalAlpha = 0.14;
  efCtx.lineWidth = 1.4;
  efCtx.beginPath();
  efCtx.moveTo(0, 680);
  efCtx.lineTo(512, 370);
  efCtx.lineTo(1024, 680);
  efCtx.stroke();
  efCtx.restore();

  // Recipient name centerpiece (shifted slightly lower so it sits beautifully below the ribbon/seal)
  efCtx.fillStyle = theme.coverTextColor;
  efCtx.textAlign = 'center';
  efCtx.font = 'italic 500 28px "Cormorant Garamond", "Noto Serif TC", Georgia, serif';
  efCtx.globalAlpha = 0.86;
  efCtx.fillText('A Special Christmas Greeting For', 512, 398);

  // Subtle glow behind recipient name
  const nameGlow = efCtx.createRadialGradient(512, 466, 8, 512, 466, 200);
  nameGlow.addColorStop(0, 'rgba(255, 232, 178, 0.2)');
  nameGlow.addColorStop(1, 'rgba(0,0,0,0)');
  efCtx.fillStyle = nameGlow;
  efCtx.globalAlpha = 1;
  efCtx.fillRect(280, 412, 464, 110);

  efCtx.fillStyle = theme.foilColor;
  efCtx.font = '600 72px "Cormorant Garamond", "Noto Serif TC", Georgia, serif';
  efCtx.fillText(payload.recipientName, 512, 476);

  efCtx.strokeStyle = theme.foilColor;
  efCtx.lineWidth = 1.8;
  efCtx.globalAlpha = 0.72;
  efCtx.beginPath();
  efCtx.moveTo(352, 506);
  efCtx.lineTo(486, 506);
  efCtx.moveTo(538, 506);
  efCtx.lineTo(672, 506);
  efCtx.stroke();
  drawStar(efCtx, 512, 506, 9, 3, 4, theme.foilColor, 0.9);

  efCtx.globalAlpha = 0.78;
  efCtx.fillStyle = theme.coverTextColor;
  efCtx.font = '500 22px "Cormorant Garamond", Georgia, serif';
  efCtx.fillText('25 DECEMBER 2026', 512, 598);
  efCtx.globalAlpha = 1;

  // 2. Envelope Back (1024 x 680)
  const envBackCanvas = document.createElement('canvas');
  envBackCanvas.width = 1024;
  envBackCanvas.height = 680;
  const ebCtx = envBackCanvas.getContext('2d')!;
  ebCtx.fillStyle = theme.envelopeColor;
  ebCtx.fillRect(0, 0, 1024, 680);
  addPaperGrain(ebCtx, 1024, 680, 12);
  ebCtx.strokeStyle = theme.foilColor;
  ebCtx.globalAlpha = 0.25;
  ebCtx.lineWidth = 2;
  ebCtx.beginPath();
  ebCtx.moveTo(0, 680);
  ebCtx.lineTo(512, 300);
  ebCtx.lineTo(1024, 680);
  ebCtx.stroke();

  // 3. Envelope Liner (512 x 512)
  const linerCanvas = document.createElement('canvas');
  linerCanvas.width = 512;
  linerCanvas.height = 512;
  const lCtx = linerCanvas.getContext('2d')!;
  lCtx.fillStyle = theme.envelopeLiner;
  lCtx.fillRect(0, 0, 512, 512);
  lCtx.strokeStyle = theme.envelopeColor;
  lCtx.globalAlpha = 0.16;
  lCtx.lineWidth = 1.5;
  for (let y = 0; y <= 512; y += 36) {
    for (let x = 0; x <= 512; x += 36) {
      drawSnowflakeSmall(lCtx, x, y, 10, theme.envelopeColor, 0.22);
    }
  }

  // 4. Card Cover (1000 x 1400) — Museum-grade luxury hot-foil Christmas cover
  const coverCanvas = document.createElement('canvas');
  coverCanvas.width = 1000;
  coverCanvas.height = 1400;
  const cCtx = coverCanvas.getContext('2d')!;

  // Deep velvety radial vignette gradient
  const grad = cCtx.createRadialGradient(500, 500, 50, 500, 680, 960);
  grad.addColorStop(0, theme.coverBgSecondary);
  grad.addColorStop(0.58, theme.coverBg);
  grad.addColorStop(1, '#090d14');
  cCtx.fillStyle = grad;
  cCtx.fillRect(0, 0, 1000, 1400);
  addPaperGrain(cCtx, 1000, 1400, 12);

  // Subtle geometric diamond lattice watermark across cover background
  cCtx.save();
  cCtx.strokeStyle = theme.foilColor;
  cCtx.globalAlpha = 0.045;
  cCtx.lineWidth = 1;
  for (let y = 0; y <= 1400; y += 72) {
    for (let x = 0; x <= 1000; x += 72) {
      cCtx.beginPath();
      cCtx.moveTo(x, y - 36);
      cCtx.lineTo(x + 36, y);
      cCtx.lineTo(x, y + 36);
      cCtx.lineTo(x - 36, y);
      cCtx.closePath();
      cCtx.stroke();
    }
  }
  cCtx.restore();

  // Ornate triple-line gold foil frame
  drawGoldFrame(cCtx, 1000, 1400, theme.foilColor, 50);

  // Arched Gothic/Botanical Foil Portal surrounding the central motif
  cCtx.save();
  cCtx.strokeStyle = theme.foilColor;
  cCtx.globalAlpha = 0.62;
  cCtx.lineWidth = 2.4;
  cCtx.beginPath();
  cCtx.moveTo(190, 770);
  cCtx.lineTo(190, 445);
  cCtx.arc(500, 445, 310, Math.PI, 0, false);
  cCtx.lineTo(810, 770);
  cCtx.closePath();
  cCtx.stroke();

  cCtx.globalAlpha = 0.3;
  cCtx.lineWidth = 1.2;
  cCtx.beginPath();
  cCtx.moveTo(208, 758);
  cCtx.lineTo(208, 445);
  cCtx.arc(500, 445, 292, Math.PI, 0, false);
  cCtx.lineTo(792, 758);
  cCtx.closePath();
  cCtx.stroke();
  // Arch keystone star
  drawStar(cCtx, 500, 135, 20, 6, 8, theme.foilColor, 0.95);
  cCtx.restore();

  // Lush sweeping pine garland swag draped along the top corners
  drawPineBough(cCtx, 62, 108, 265, 0.28, '#2d5c45', theme.foilColor, 0.72);
  drawPineBough(cCtx, 62, 134, 195, 0.62, '#234a37', theme.foilColor, 0.55);
  drawPineBough(cCtx, 938, 108, 265, Math.PI - 0.28, '#2d5c45', theme.foilColor, 0.72);
  drawPineBough(cCtx, 938, 134, 195, Math.PI - 0.62, '#234a37', theme.foilColor, 0.55);

  // Hanging ornate Christmas baubles (asymmetrical balanced composition)
  drawHangingBauble(cCtx, 152, 50, 195, 30, theme.foilColor, theme.waxSealColor);
  drawHangingBauble(cCtx, 232, 50, 118, 20, theme.foilColor, theme.coverBgSecondary);
  drawHangingBauble(cCtx, 848, 50, 185, 30, theme.foilColor, theme.waxSealColor);
  drawHangingBauble(cCtx, 768, 50, 126, 20, theme.foilColor, theme.coverBgSecondary);

  // Rich holly corner clusters at bottom corners & base of arch
  drawHollyCorner(cCtx, 112, 1288, 1.45, -0.75, '#2d5c45', theme.foilColor, 0.9);
  drawHollyCorner(cCtx, 888, 1288, 1.45, -Math.PI + 0.75, '#2d5c45', theme.foilColor, 0.9);
  drawHollyCorner(cCtx, 190, 770, 0.95, -0.35, '#2d5c45', theme.foilColor, 0.78);
  drawHollyCorner(cCtx, 810, 770, 0.95, -Math.PI + 0.35, '#2d5c45', theme.foilColor, 0.78);

  // Layered crystalline snowflakes & delicate stardust field
  const flakes = [
    [136, 460, 28],
    [864, 430, 32],
    [122, 860, 22],
    [878, 840, 24],
    [195, 1110, 20],
    [808, 1120, 22],
    [350, 250, 16],
    [650, 250, 16],
  ];
  for (const [fx, fy, fr] of flakes) {
    drawSnowflakeSmall(cCtx, fx, fy, fr, theme.foilColor, 0.48);
  }
  for (let i = 0; i < 42; i++) {
    const sx = 98 + ((i * 197) % 804);
    const sy = 115 + ((i * 313) % 1165);
    drawStar(cCtx, sx, sy, 4.5 + (i % 5), 1.6, 4, theme.foilColor, 0.28 + (i % 4) * 0.14);
  }

  // Soft radiant backdrop inside the arch + primary theme motif
  const archGlow = cCtx.createRadialGradient(500, 495, 20, 500, 500, 260);
  archGlow.addColorStop(0, 'rgba(255, 232, 178, 0.22)');
  archGlow.addColorStop(1, 'rgba(0,0,0,0)');
  cCtx.fillStyle = archGlow;
  cCtx.beginPath();
  cCtx.arc(500, 495, 260, 0, Math.PI * 2);
  cCtx.fill();

  // Unified Christmas tree centerpiece inside the arch on every card cover
  drawMotif(cCtx, 'tree', 500, 490, theme.foilColor);

  // Subtle foil glow behind Merry Christmas!
  const textGlow = cCtx.createRadialGradient(500, 912, 10, 500, 912, 320);
  textGlow.addColorStop(0, 'rgba(255, 236, 186, 0.24)');
  textGlow.addColorStop(1, 'rgba(0,0,0,0)');
  cCtx.fillStyle = textGlow;
  cCtx.fillRect(110, 795, 780, 240);

  // Hot-stamped metallic gold gradient for "Merry Christmas!"
  const foilTextGrad = cCtx.createLinearGradient(200, 845, 800, 945);
  foilTextGrad.addColorStop(0, theme.foilColor);
  foilTextGrad.addColorStop(0.32, '#fff6dc');
  foilTextGrad.addColorStop(0.62, theme.foilColor);
  foilTextGrad.addColorStop(1, '#fff1cc');

  cCtx.textAlign = 'center';
  cCtx.fillStyle = foilTextGrad;
  cCtx.font = '400 120px "Great Vibes", "Cormorant Garamond", cursive';
  cCtx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  cCtx.shadowBlur = 10;
  cCtx.shadowOffsetY = 3;
  cCtx.fillText('Merry Christmas!', 500, 922);
  cCtx.shadowBlur = 0;
  cCtx.shadowOffsetY = 0;

  // Ornate divider
  cCtx.strokeStyle = theme.foilColor;
  cCtx.globalAlpha = 0.78;
  cCtx.lineWidth = 1.8;
  cCtx.beginPath();
  cCtx.moveTo(255, 972);
  cCtx.lineTo(462, 972);
  cCtx.moveTo(538, 972);
  cCtx.lineTo(745, 972);
  cCtx.stroke();
  drawStar(cCtx, 500, 972, 13, 4.5, 4, theme.foilColor, 0.95);

  cCtx.fillStyle = theme.coverTextColor;
  cCtx.globalAlpha = 0.94;
  cCtx.font = 'italic 500 38px "Cormorant Garamond", "Noto Serif TC", Georgia, serif';
  cCtx.fillText(`For ${payload.recipientName}`, 500, 1038);

  cCtx.globalAlpha = 0.72;
  cCtx.font = '500 24px "Cormorant Garamond", Georgia, serif';
  cCtx.fillText('WARMEST WISHES  ·  SEASON 2026', 500, 1212);

  cCtx.globalAlpha = 0.82;
  cCtx.fillStyle = theme.foilColor;
  cCtx.font = '600 24px "Cormorant Garamond", Georgia, serif';
  cCtx.fillText('25 DECEMBER 2026', 500, 1265);
  cCtx.globalAlpha = 1;

  // 5. Card Inside Left (1000 x 1400) — Keepsake Illustrated Holiday Page
  const leftCanvas = document.createElement('canvas');
  leftCanvas.width = 1000;
  leftCanvas.height = 1400;
  const ilCtx = leftCanvas.getContext('2d')!;
  const ilGrad = ilCtx.createRadialGradient(500, 620, 60, 500, 700, 820);
  ilGrad.addColorStop(0, '#ffffff');
  ilGrad.addColorStop(1, theme.insidePaperBg);
  ilCtx.fillStyle = ilGrad;
  ilCtx.fillRect(0, 0, 1000, 1400);
  addPaperGrain(ilCtx, 1000, 1400, 8);
  drawGoldFrame(ilCtx, 1000, 1400, theme.insideAccentColor, 54);

  // Corner pine & holly flourishes
  drawHollyCorner(ilCtx, 120, 122, 1.15, 0.7, '#2d5c45', theme.insideAccentColor, 0.55);
  drawHollyCorner(ilCtx, 880, 122, 1.15, Math.PI - 0.7, '#2d5c45', theme.insideAccentColor, 0.55);
  drawHollyCorner(ilCtx, 120, 1278, 1.15, -0.7, '#2d5c45', theme.insideAccentColor, 0.55);
  drawHollyCorner(ilCtx, 880, 1278, 1.15, -Math.PI + 0.7, '#2d5c45', theme.insideAccentColor, 0.55);

  // Decorative inner vignette oval
  ilCtx.save();
  ilCtx.strokeStyle = theme.insideAccentColor;
  ilCtx.globalAlpha = 0.28;
  ilCtx.lineWidth = 2;
  ilCtx.beginPath();
  ilCtx.ellipse(500, 560, 290, 320, 0, 0, Math.PI * 2);
  ilCtx.stroke();
  ilCtx.globalAlpha = 0.14;
  ilCtx.lineWidth = 1;
  ilCtx.beginPath();
  ilCtx.ellipse(500, 560, 308, 338, 0, 0, Math.PI * 2);
  ilCtx.stroke();
  ilCtx.restore();

  ilCtx.save();
  ilCtx.globalAlpha = 0.62;
  // Unified Christmas tree illustration on the inside left page of every card
  drawMotif(ilCtx, 'tree', 500, 550, theme.insideAccentColor);
  ilCtx.restore();

  drawSnowflakeSmall(ilCtx, 210, 320, 20, theme.insideAccentColor, 0.28);
  drawSnowflakeSmall(ilCtx, 790, 320, 22, theme.insideAccentColor, 0.28);
  drawSnowflakeSmall(ilCtx, 185, 840, 18, theme.insideAccentColor, 0.24);
  drawSnowflakeSmall(ilCtx, 815, 840, 20, theme.insideAccentColor, 0.24);

  ilCtx.textAlign = 'center';
  ilCtx.fillStyle = theme.insideAccentColor;
  ilCtx.globalAlpha = 0.9;
  ilCtx.font = '400 72px "Great Vibes", "Cormorant Garamond", cursive';
  ilCtx.fillText('Merry Christmas', 500, 995);

  ilCtx.strokeStyle = theme.insideAccentColor;
  ilCtx.globalAlpha = 0.45;
  ilCtx.lineWidth = 1.4;
  ilCtx.beginPath();
  ilCtx.moveTo(310, 1028);
  ilCtx.lineTo(690, 1028);
  ilCtx.stroke();

  ilCtx.globalAlpha = 0.72;
  ilCtx.font = '500 26px "Cormorant Garamond", Georgia, serif';
  ilCtx.fillText('PEACE  ·  JOY  ·  WARMTH', 500, 1075);
  ilCtx.globalAlpha = 0.58;
  ilCtx.font = 'italic 400 28px "Cormorant Garamond", Georgia, serif';
  ilCtx.fillText('Wishing you bright moments all season long', 500, 1128);
  ilCtx.globalAlpha = 1;

  // 6. Card Inside Right (1000 x 1400) — Personal Message + Original Tommy Lam Signature
  const rightCanvas = document.createElement('canvas');
  rightCanvas.width = 1000;
  rightCanvas.height = 1400;
  const irCtx = rightCanvas.getContext('2d')!;
  const irGrad = irCtx.createRadialGradient(500, 620, 80, 500, 700, 820);
  irGrad.addColorStop(0, '#ffffff');
  irGrad.addColorStop(1, theme.insidePaperBg);
  irCtx.fillStyle = irGrad;
  irCtx.fillRect(0, 0, 1000, 1400);
  addPaperGrain(irCtx, 1000, 1400, 8);
  drawGoldFrame(irCtx, 1000, 1400, theme.insideAccentColor, 54);

  // Delicate top star & holly corners on right page
  drawHollyCorner(irCtx, 880, 120, 0.95, Math.PI - 0.75, '#2d5c45', theme.insideAccentColor, 0.45);
  drawStar(irCtx, 500, 140, 18, 5, 8, theme.insideAccentColor, 0.85);
  drawSnowflakeSmall(irCtx, 145, 1240, 18, theme.insideAccentColor, 0.22);
  drawSnowflakeSmall(irCtx, 855, 1240, 22, theme.insideAccentColor, 0.28);

  const marginX = 118;
  const maxTextWidth = 1000 - marginX * 2;
  let cursorY = 250;

  irCtx.textAlign = 'left';
  irCtx.fillStyle = theme.insideInkColor;
  irCtx.font = '600 46px "Cormorant Garamond", "Noto Serif TC", Georgia, serif';
  irCtx.fillText(payload.greeting, marginX, cursorY);

  // Subtle hairline accent under greeting
  irCtx.strokeStyle = theme.insideAccentColor;
  irCtx.globalAlpha = 0.45;
  irCtx.lineWidth = 1.5;
  irCtx.beginPath();
  irCtx.moveTo(marginX, cursorY + 20);
  irCtx.lineTo(marginX + 180, cursorY + 20);
  irCtx.stroke();
  irCtx.globalAlpha = 1;
  cursorY += 86;

  irCtx.font = '400 34px "Cormorant Garamond", "Noto Serif TC", Georgia, serif';
  const lineHeight = 52;

  for (const para of payload.paragraphs) {
    const lines = wrapLines(irCtx, para, maxTextWidth);
    for (const line of lines) {
      irCtx.fillText(line, marginX, cursorY);
      cursorY += lineHeight;
    }
    cursorY += 26;
  }

  cursorY = Math.max(cursorY + 18, 880);
  irCtx.font = 'italic 500 36px "Cormorant Garamond", Georgia, serif';
  irCtx.fillText(payload.closing, marginX, cursorY);
  cursorY += 20;

  // Draw Tommy Lam's original transparent PNG signature cleanly below "Best regards,"
  if (payload.signatureDataUrl) {
    try {
      const sigImg = await loadImage(payload.signatureDataUrl);
      const targetWidth = 350;
      const targetHeight = Math.round(targetWidth * (sigImg.height / sigImg.width));
      irCtx.drawImage(sigImg, marginX - 8, cursorY, targetWidth, targetHeight);
      cursorY += targetHeight + 38;
    } catch {
      irCtx.font = 'italic 600 42px "Cormorant Garamond", Georgia, serif';
      irCtx.fillText('Tommy', marginX, cursorY + 42);
      cursorY += 80;
    }
  } else {
    irCtx.font = 'italic 600 42px "Cormorant Garamond", Georgia, serif';
    irCtx.fillText('Tommy', marginX, cursorY + 42);
    cursorY += 80;
  }

  irCtx.fillStyle = theme.insideAccentColor;
  irCtx.font = '500 28px "Cormorant Garamond", Georgia, serif';
  irCtx.fillText(payload.date, marginX, Math.min(cursorY + 12, 1265));

  // 7. Card Back (1000 x 1400)
  const backCanvas = document.createElement('canvas');
  backCanvas.width = 1000;
  backCanvas.height = 1400;
  const bCtx = backCanvas.getContext('2d')!;
  const bGrad = bCtx.createRadialGradient(500, 660, 40, 500, 700, 860);
  bGrad.addColorStop(0, theme.coverBgSecondary);
  bGrad.addColorStop(1, theme.coverBg);
  bCtx.fillStyle = bGrad;
  bCtx.fillRect(0, 0, 1000, 1400);
  addPaperGrain(bCtx, 1000, 1400, 11);
  drawGoldFrame(bCtx, 1000, 1400, theme.foilColor, 54);

  drawHollyCorner(bCtx, 120, 120, 1.0, 0.7, '#2d5c45', theme.foilColor, 0.55);
  drawHollyCorner(bCtx, 880, 120, 1.0, Math.PI - 0.7, '#2d5c45', theme.foilColor, 0.55);
  drawHollyCorner(bCtx, 120, 1280, 1.0, -0.7, '#2d5c45', theme.foilColor, 0.55);
  drawHollyCorner(bCtx, 880, 1280, 1.0, -Math.PI + 0.7, '#2d5c45', theme.foilColor, 0.55);

  // Decorative emblem circle
  bCtx.save();
  bCtx.strokeStyle = theme.foilColor;
  bCtx.globalAlpha = 0.5;
  bCtx.lineWidth = 2;
  bCtx.beginPath();
  bCtx.arc(500, 640, 165, 0, Math.PI * 2);
  bCtx.stroke();
  bCtx.globalAlpha = 0.25;
  bCtx.lineWidth = 1.2;
  bCtx.beginPath();
  bCtx.arc(500, 640, 180, 0, Math.PI * 2);
  bCtx.stroke();
  bCtx.restore();

  drawStar(bCtx, 500, 548, 28, 8, 8, theme.foilColor, 0.92);
  bCtx.textAlign = 'center';
  bCtx.fillStyle = theme.coverTextColor;
  bCtx.globalAlpha = 0.78;
  bCtx.font = 'italic 400 28px "Cormorant Garamond", Georgia, serif';
  bCtx.fillText('With Warmest Wishes', 500, 616);

  bCtx.fillStyle = theme.foilColor;
  bCtx.globalAlpha = 1;
  bCtx.font = 'italic 600 46px "Cormorant Garamond", Georgia, serif';
  bCtx.fillText(payload.backNote, 500, 676);

  bCtx.fillStyle = theme.coverTextColor;
  bCtx.globalAlpha = 0.74;
  bCtx.font = '500 24px "Cormorant Garamond", Georgia, serif';
  bCtx.fillText(payload.date, 500, 728);
  bCtx.globalAlpha = 1;

  const envelopeFront = makeCanvasTexture(envFrontCanvas);
  const envelopeBack = makeCanvasTexture(envBackCanvas);
  const envelopeLiner = makeCanvasTexture(linerCanvas);
  const cardCover = makeCanvasTexture(coverCanvas);
  const cardInsideLeft = makeCanvasTexture(leftCanvas);
  const cardInsideRight = makeCanvasTexture(rightCanvas);
  const cardBack = makeCanvasTexture(backCanvas);

  return {
    envelopeFront,
    envelopeBack,
    envelopeLiner,
    cardCover,
    cardInsideLeft,
    cardInsideRight,
    cardBack,
    dispose: () => {
      envelopeFront.dispose();
      envelopeBack.dispose();
      envelopeLiner.dispose();
      cardCover.dispose();
      cardInsideLeft.dispose();
      cardInsideRight.dispose();
      cardBack.dispose();
    },
  };
}
