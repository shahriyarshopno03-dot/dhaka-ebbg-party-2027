import QRCode from 'qrcode';
import type {
  FortuneResult,
  GiftTreatData,
  GuestEntry,
  LetterCardData,
  LetterCardTheme,
  PassFormat,
  PlateConfig,
  SelfieFrameConfig,
  TimeCapsuleData,
} from './types';

const PASS_W = 1080;
const PASS_H = 1440;
const STORY_W = 1080;
const STORY_H = 1920;

const DISPLAY_FONT = `'Barlow Condensed', Impact, sans-serif`;
const BODY_FONT = `'Outfit', 'Hind Siliguri', system-ui, sans-serif`;
const BANGLA_FONT = `'Hind Siliguri', 'Outfit', system-ui, sans-serif`;
const FUN_FONT = `'Permanent Marker', cursive`;
const MONO_FONT = `'JetBrains Mono', ui-monospace, monospace`;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (typeof document !== 'undefined') {
      const existing = Array.from(document.querySelectorAll('img')).find((el) => {
        const attrSrc = el.getAttribute('src') || '';
        return (attrSrc === src || el.src.endsWith(src)) && el.complete && el.naturalWidth > 0;
      });
      if (existing) {
        resolve(existing);
        return;
      }
    }

    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

async function generateQrCanvas(
  url: string,
  darkColor: string,
  lightColor: string
): Promise<HTMLCanvasElement> {
  const c = document.createElement('canvas');
  await QRCode.toCanvas(c, url, {
    width: 220,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: darkColor,
      light: lightColor,
    },
  });
  return c;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fitTextSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  minSize: number,
  weight: string,
  family: string
): number {
  let size = startSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) return size;
    size -= 2;
  }
  return minSize;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) lines.length = maxLines;
  return lines;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  alignRight = false,
  verticalBias = 0.5
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const imgRatio = iw / ih;
  const targetRatio = dw / dh;
  let sx = 0;
  let sy = 0;
  let sw = iw;
  let sh = ih;

  if (imgRatio > targetRatio) {
    sw = ih * targetRatio;
    sx = alignRight ? iw - sw : (iw - sw) / 2;
  } else {
    sh = iw / targetRatio;
    sy = (ih - sh) * verticalBias;
  }
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
}

function drawOfficialSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  strokeColor: string,
  topText: string,
  centerText: string,
  bottomText: string,
  alpha = 0.14
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(-0.22);
  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = strokeColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius - 14, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `800 13px ${BODY_FONT}`;
  ctx.fillText(topText, 0, -28);
  ctx.font = `900 34px ${DISPLAY_FONT}`;
  ctx.fillText(centerText, 0, 10);
  ctx.font = `800 13px ${BODY_FONT}`;
  ctx.fillText(bottomText, 0, 38);
  ctx.restore();
}

const PASS_SCHEDULE: [string, string][] = [
  ['11:00 PM', 'Grilling begins'],
  ['11:30 PM', 'Spicy naga glaze'],
  ['12:00 AM', '2027 fireworks'],
  ['12:10 AM', 'Plating begins'],
  ['12:20 AM', 'BBQ & paratha served'],
];

async function waitForFonts() {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // continue cleanly
    }
  }
}

function wrapInStoryFrame(
  ticketCanvas: HTMLCanvasElement,
  isVip: boolean,
  hostLabel: string
): string {
  const story = document.createElement('canvas');
  story.width = STORY_W;
  story.height = STORY_H;
  const ctx = story.getContext('2d');
  if (!ctx) return ticketCanvas.toDataURL('image/png', 1.0);

  const bg = ctx.createLinearGradient(0, 0, 0, STORY_H);
  if (isVip) {
    bg.addColorStop(0, '#07080F');
    bg.addColorStop(0.5, '#13100A');
    bg.addColorStop(1, '#06070B');
  } else {
    bg.addColorStop(0, '#090D1D');
    bg.addColorStop(0.5, '#141729');
    bg.addColorStop(1, '#090C18');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, STORY_W, STORY_H);

  // Atmospheric radial halo
  const halo = ctx.createRadialGradient(STORY_W / 2, 920, 80, STORY_W / 2, 920, 740);
  halo.addColorStop(0, isVip ? 'rgba(232,186,76,0.28)' : 'rgba(255,105,45,0.26)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, STORY_W, STORY_H);

  // Scattered subtle golden bokeh embers
  for (let i = 0; i < 36; i++) {
    const px = ((i * 197) % (STORY_W - 80)) + 40;
    const py = ((i * 313) % (STORY_H - 80)) + 40;
    const r = 2 + (i % 5);
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fillStyle =
      i % 2 === 0
        ? `rgba(255,202,98,${0.12 + (i % 3) * 0.09})`
        : `rgba(255,105,45,${0.12 + (i % 3) * 0.07})`;
    ctx.fill();
  }

  // Story Top Headline
  ctx.textAlign = 'center';
  ctx.fillStyle = isVip ? '#FCEAB0' : '#FFCA62';
  ctx.font = `800 26px ${BODY_FONT}`;
  ctx.fillText(
    isVip ? '★  AIUB EXCLUSIVE ACCESS  ★' : '31 DEC 2026  •  DHAKA ROOFTOP',
    STORY_W / 2,
    132
  );
  ctx.fillStyle = isVip ? '#FFF2C6' : '#FFF2D7';
  ctx.font = `900 76px ${DISPLAY_FONT}`;
  ctx.fillText(
    isVip ? 'AIUB VIP UNLOCKED!' : "I'M GOING TO E-BBQ 2027",
    STORY_W / 2,
    214
  );

  // Centered Collector's Ticket with rich drop shadow
  const tw = 930;
  const th = Math.round((tw / PASS_W) * PASS_H);
  const tx = (STORY_W - tw) / 2;
  const ty = 266;

  ctx.save();
  ctx.shadowColor = isVip ? 'rgba(232,186,76,0.32)' : 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 48;
  ctx.shadowOffsetY = 20;
  drawRoundedRect(ctx, tx, ty, tw, th, 36);
  ctx.fillStyle = '#090B12';
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, tx, ty, tw, th, 36);
  ctx.clip();
  ctx.drawImage(ticketCanvas, tx, ty, tw, th);
  ctx.restore();

  // Story Footer CTA
  ctx.textAlign = 'center';
  ctx.fillStyle = isVip ? '#FCEAB0' : '#FFF2D7';
  ctx.font = `800 28px ${BODY_FONT}`;
  ctx.fillText('SCAN THE QR OR VISIT TO JOIN TONIGHT', STORY_W / 2, 1658);

  const urlSize = fitTextSize(ctx, hostLabel, STORY_W - 140, 44, 24, '700', MONO_FONT);
  ctx.font = `700 ${urlSize}px ${MONO_FONT}`;
  ctx.fillStyle = isVip ? '#FFCA62' : '#FF692D';
  ctx.fillText(hostLabel, STORY_W / 2, 1720);

  ctx.fillStyle = 'rgba(255,242,215,0.55)';
  ctx.font = `600 21px ${BANGLA_FONT}`;
  ctx.fillText('শুভ নববর্ষ ২০২৭ — চলে এসো ছাদে! 🔥', STORY_W / 2, 1784);

  return story.toDataURL('image/png', 1.0);
}

export async function renderStandardPassPng(
  guest: GuestEntry,
  inviteHost: string,
  inviteFullUrl?: string,
  format: PassFormat = 'ticket'
): Promise<string> {
  await waitForFonts();
  const canvas = document.createElement('canvas');
  canvas.width = PASS_W;
  canvas.height = PASS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.fillStyle = '#0A0E1C';
  ctx.fillRect(0, 0, PASS_W, PASS_H);

  const glow = ctx.createRadialGradient(540, 260, 40, 540, 260, 620);
  glow.addColorStop(0, 'rgba(255,105,45,0.22)');
  glow.addColorStop(1, 'rgba(10,14,28,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, PASS_W, 760);

  const cardX = 50;
  const cardY = 52;
  const cardW = PASS_W - 100;
  const cardH = PASS_H - 104;
  const headerH = 472;
  const footerH = 140;

  // Crisp subtle ember outer rim
  ctx.save();
  drawRoundedRect(ctx, cardX - 3, cardY - 3, cardW + 6, cardH + 6, 36);
  ctx.strokeStyle = 'rgba(255,105,45,0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 34);
  ctx.clip();

  // Header illustration
  ctx.fillStyle = '#0C1326';
  ctx.fillRect(cardX, cardY, cardW, headerH);
  try {
    const heroImg = await loadImage('/images/pass-standard-header.png');
    drawCoverImage(ctx, heroImg, cardX, cardY, cardW, headerH, true);
  } catch {
    // Fallback gradient
  }

  const scrim = ctx.createLinearGradient(cardX, 0, cardX + cardW * 0.64, 0);
  scrim.addColorStop(0, '#0B1224');
  scrim.addColorStop(0.66, 'rgba(11,18,36,0.92)');
  scrim.addColorStop(1, 'rgba(11,18,36,0)');
  ctx.fillStyle = scrim;
  ctx.fillRect(cardX, cardY, cardW, headerH);

  // Registration bracket
  ctx.strokeStyle = 'rgba(255,202,98,0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cardX + 36, cardY + 72);
  ctx.lineTo(cardX + 36, cardY + 36);
  ctx.lineTo(cardX + 72, cardY + 36);
  ctx.stroke();

  ctx.fillStyle = '#FFCA62';
  ctx.font = `700 20px ${BODY_FONT}`;
  ctx.fillText('DHAKA ROOFTOP  •  NEW YEAR’S EVE', cardX + 48, cardY + 84);

  ctx.font = `900 116px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#7A2917';
  ctx.fillText('E-BBQ', cardX + 52, cardY + 196);
  ctx.fillStyle = '#FFF2D7';
  ctx.fillText('E-BBQ', cardX + 46, cardY + 188);

  ctx.font = `900 72px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#FF692D';
  ctx.fillText('PARTY', cardX + 46, cardY + 266);

  ctx.font = `400 46px ${FUN_FONT}`;
  ctx.fillStyle = '#FFCA62';
  ctx.fillText('2027', cardX + 272, cardY + 264);

  ctx.fillStyle = '#FFF2D7';
  ctx.font = `700 22px ${BODY_FONT}`;
  ctx.fillText('31 DEC 2026 – 1 JAN 2027  •  DHAKA', cardX + 48, cardY + 318);

  drawRoundedRect(ctx, cardX + 48, cardY + 356, 232, 52, 12);
  ctx.fillStyle = 'rgba(255,105,45,0.22)';
  ctx.fill();
  ctx.strokeStyle = '#FF692D';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#FFD8B5';
  ctx.font = `700 24px ${MONO_FONT}`;
  ctx.fillText(`#${guest.passCode}`, cardX + 74, cardY + 390);

  ctx.fillStyle = '#FF692D';
  ctx.fillRect(cardX, cardY + headerH, cardW, 10);

  // Warm tactile parchment body
  const bodyY = cardY + headerH + 10;
  const bodyH = cardH - headerH - 10 - footerH;
  ctx.fillStyle = '#FDF2D8';
  ctx.fillRect(cardX, bodyY, cardW, bodyH);

  // Fine horizontal parchment grain
  ctx.fillStyle = 'rgba(130, 96, 56, 0.045)';
  for (let ly = bodyY + 12; ly < bodyY + bodyH; ly += 14) {
    ctx.fillRect(cardX, ly, cardW, 1.5);
  }

  // Official ink stamp watermark
  drawOfficialSeal(
    ctx,
    cardX + cardW - 150,
    bodyY + 148,
    78,
    '#B83D12',
    'DHAKA ROOFTOP',
    '2027',
    'VERIFIED PASS',
    0.16
  );

  ctx.fillStyle = '#735C44';
  ctx.font = `700 20px ${BODY_FONT}`;
  ctx.fillText('OFFICIAL GUEST PASS', cardX + 52, bodyY + 54);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#B83D12';
  ctx.font = `800 20px ${BODY_FONT}`;
  ctx.fillText('ENTRY CONFIRMED  ✓', cardX + cardW - 52, bodyY + 54);
  ctx.textAlign = 'left';

  const nameSize = fitTextSize(ctx, guest.name, cardW - 220, 72, 34, '800', BODY_FONT);
  ctx.fillStyle = '#0A0E1C';
  ctx.font = `800 ${nameSize}px ${BODY_FONT}`;
  ctx.fillText(guest.name, cardX + 52, bodyY + 130);

  const pillY = bodyY + 158;
  ctx.font = `700 20px ${BODY_FONT}`;
  const roleLabel = guest.role.toUpperCase();
  const roleW = ctx.measureText(roleLabel).width + 42;
  drawRoundedRect(ctx, cardX + 52, pillY, roleW, 42, 21);
  ctx.fillStyle = '#0A0E1C';
  ctx.fill();
  ctx.fillStyle = '#FFCA62';
  ctx.fillText(roleLabel, cardX + 73, pillY + 28);

  ctx.fillStyle = '#4A3F35';
  ctx.font = `600 22px ${BODY_FONT}`;
  const locX = cardX + 52 + roleW + 18;
  const locMax = cardX + cardW - 52 - locX;
  const locText = guest.location.length > 26 ? `${guest.location.slice(0, 25)}…` : guest.location;
  if (locMax > 80) {
    ctx.fillText(`•  ${locText}`, locX, pillY + 29);
  }

  let tearY = bodyY + 276;
  if (guest.shoutout) {
    ctx.font = `600 21px ${BANGLA_FONT}`;
    const lines = wrapTextLines(ctx, `“${guest.shoutout}”`, cardW - 104, 2);
    ctx.fillStyle = '#5B4634';
    lines.forEach((line, idx) => {
      ctx.fillText(line, cardX + 52, bodyY + 236 + idx * 29);
    });
    tearY = bodyY + 286 + (lines.length > 1 ? 16 : 0);
  }

  // Dashed perforation tear line
  ctx.save();
  ctx.strokeStyle = '#C9B18F';
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  ctx.moveTo(cardX + 34, tearY);
  ctx.lineTo(cardX + cardW - 34, tearY);
  ctx.stroke();
  ctx.restore();

  // Left: Connected vertical timeline schedule
  const schedY = tearY + 52;
  ctx.fillStyle = '#0A0E1C';
  ctx.font = `800 30px ${DISPLAY_FONT}`;
  ctx.fillText('31 DEC 2026  /  1 JAN 2027', cardX + 52, schedY);

  ctx.fillStyle = '#B83D12';
  ctx.font = `700 18px ${BODY_FONT}`;
  ctx.fillText('DHAKA TIME (UTC+6)', cardX + 52, schedY + 28);

  const lineTop = schedY + 62;
  const lineStep = 48;
  ctx.strokeStyle = 'rgba(200,75,24,0.32)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cardX + 62, lineTop);
  ctx.lineTo(cardX + 62, lineTop + (PASS_SCHEDULE.length - 1) * lineStep);
  ctx.stroke();

  PASS_SCHEDULE.forEach(([time, label], idx) => {
    const ry = lineTop + idx * lineStep;
    ctx.beginPath();
    ctx.arc(cardX + 62, ry - 6, 7, 0, Math.PI * 2);
    ctx.fillStyle = idx === 2 ? '#FF692D' : '#0A0E1C';
    ctx.fill();

    ctx.fillStyle = '#C84B18';
    ctx.font = `700 22px ${MONO_FONT}`;
    ctx.fillText(time, cardX + 86, ry);
    ctx.fillStyle = '#182034';
    ctx.font = `600 23px ${BODY_FONT}`;
    ctx.fillText(label, cardX + 228, ry);
  });

  // Right: Real Scannable QR Code Stub
  const qrBoxW = 244;
  const qrBoxH = 290;
  const qrBoxX = cardX + cardW - qrBoxW - 48;
  const qrBoxY = tearY + 42;
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxW, qrBoxH, 20);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#D3BC9A';
  ctx.lineWidth = 3;
  ctx.stroke();

  const qrTargetUrl =
    inviteFullUrl || `https://${inviteHost}/?invitedBy=${encodeURIComponent(guest.name)}`;
  try {
    const qrCanvas = await generateQrCanvas(qrTargetUrl, '#0A0E1C', '#FFFFFF');
    ctx.drawImage(qrCanvas, qrBoxX + 22, qrBoxY + 20, 200, 200);
  } catch {
    // skip QR on unexpected failure
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#0A0E1C';
  ctx.font = `800 18px ${DISPLAY_FONT}`;
  ctx.fillText('SCAN TO JOIN PARTY', qrBoxX + qrBoxW / 2, qrBoxY + 248);
  ctx.fillStyle = '#B83D12';
  ctx.font = `700 14px ${MONO_FONT}`;
  ctx.fillText(`#${guest.passCode}`, qrBoxX + qrBoxW / 2, qrBoxY + 271);
  ctx.textAlign = 'left';

  // Footer
  const footerY = cardY + cardH - footerH;
  ctx.fillStyle = '#FF692D';
  ctx.fillRect(cardX, footerY, cardW, footerH);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1A0D06';
  ctx.font = `800 19px ${BODY_FONT}`;
  ctx.fillText('ONE OFFICIAL PASS PER DEVICE  •  INVITE FRIENDS', PASS_W / 2, footerY + 48);

  const urlSize = fitTextSize(ctx, inviteHost, cardW - 100, 36, 19, '700', MONO_FONT);
  ctx.font = `700 ${urlSize}px ${MONO_FONT}`;
  ctx.fillStyle = '#0A0E1C';
  ctx.fillText(inviteHost, PASS_W / 2, footerY + 98);
  ctx.textAlign = 'left';

  ctx.restore();

  // Semicircular punch notches
  ctx.fillStyle = '#0A0E1C';
  ctx.beginPath();
  ctx.arc(cardX, tearY, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cardX + cardW, tearY, 26, 0, Math.PI * 2);
  ctx.fill();

  if (format === 'story') {
    return wrapInStoryFrame(canvas, false, inviteHost);
  }
  return canvas.toDataURL('image/png', 1.0);
}

export async function renderAiubVipPassPng(
  guest: GuestEntry,
  inviteHost: string,
  inviteFullUrl?: string,
  format: PassFormat = 'ticket'
): Promise<string> {
  await waitForFonts();
  const canvas = document.createElement('canvas');
  canvas.width = PASS_W;
  canvas.height = PASS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.fillStyle = '#06070C';
  ctx.fillRect(0, 0, PASS_W, PASS_H);

  const goldHalo = ctx.createRadialGradient(540, 320, 60, 540, 320, 680);
  goldHalo.addColorStop(0, 'rgba(232,186,76,0.22)');
  goldHalo.addColorStop(1, 'rgba(6,7,12,0)');
  ctx.fillStyle = goldHalo;
  ctx.fillRect(0, 0, PASS_W, PASS_H);

  const cardX = 50;
  const cardY = 52;
  const cardW = PASS_W - 100;
  const cardH = PASS_H - 104;
  const headerH = 472;
  const footerH = 140;

  const goldGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  goldGrad.addColorStop(0, '#FCEAB0');
  goldGrad.addColorStop(0.28, '#C89228');
  goldGrad.addColorStop(0.54, '#FFF2C6');
  goldGrad.addColorStop(0.78, '#B8841E');
  goldGrad.addColorStop(1, '#F3D06E');

  // Double metallic 24K frame
  ctx.save();
  drawRoundedRect(ctx, cardX - 7, cardY - 7, cardW + 14, cardH + 14, 38);
  ctx.fillStyle = goldGrad;
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 34);
  ctx.clip();

  ctx.fillStyle = '#090B12';
  ctx.fillRect(cardX, cardY, cardW, headerH);
  try {
    const vipImg = await loadImage('/images/pass-aiub-vip-header.png');
    drawCoverImage(ctx, vipImg, cardX, cardY, cardW, headerH, true);
  } catch {
    // Fallback
  }

  const scrim = ctx.createLinearGradient(cardX, 0, cardX + cardW * 0.65, 0);
  scrim.addColorStop(0, '#090B12');
  scrim.addColorStop(0.66, 'rgba(9,11,18,0.92)');
  scrim.addColorStop(1, 'rgba(9,11,18,0)');
  ctx.fillStyle = scrim;
  ctx.fillRect(cardX, cardY, cardW, headerH);

  // Subtle diagonal gold foil sheen streak
  ctx.save();
  const sheen = ctx.createLinearGradient(cardX + 180, cardY, cardX + 520, cardY + headerH);
  sheen.addColorStop(0, 'rgba(255,242,198,0)');
  sheen.addColorStop(0.5, 'rgba(255,242,198,0.11)');
  sheen.addColorStop(1, 'rgba(255,242,198,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(cardX, cardY, cardW, headerH);
  ctx.restore();

  // Corner art-deco accents
  ctx.strokeStyle = '#FCEAB0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cardX + 36, cardY + 74);
  ctx.lineTo(cardX + 36, cardY + 36);
  ctx.lineTo(cardX + 74, cardY + 36);
  ctx.stroke();

  ctx.fillStyle = '#FCEAB0';
  ctx.font = `700 19px ${BODY_FONT}`;
  ctx.fillText('AMERICAN INTERNATIONAL UNIVERSITY-BANGLADESH', cardX + 48, cardY + 86);

  ctx.font = `900 112px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#FCEAB0';
  ctx.fillText('AIUB VIP', cardX + 46, cardY + 194);

  ctx.font = `800 58px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#FFF2D7';
  ctx.fillText('E-BBQ PARTY', cardX + 46, cardY + 258);

  ctx.font = `400 40px ${FUN_FONT}`;
  ctx.fillStyle = '#FFCA62';
  ctx.fillText('2027', cardX + 338, cardY + 256);

  ctx.fillStyle = '#D9B664';
  ctx.font = `600 21px ${BODY_FONT}`;
  ctx.fillText('24K EDITION  •  DHAKA ROOFTOP', cardX + 48, cardY + 306);

  drawRoundedRect(ctx, cardX + 48, cardY + 344, 304, 62, 14);
  ctx.fillStyle = 'rgba(232,186,76,0.18)';
  ctx.fill();
  ctx.strokeStyle = '#FCEAB0';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#FFF2C6';
  ctx.font = `700 28px ${MONO_FONT}`;
  ctx.fillText(guest.passCode, cardX + 78, cardY + 385);

  // Gold security ribbon
  ctx.fillStyle = goldGrad;
  ctx.fillRect(cardX, cardY + headerH, cardW, 56);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#110D04';
  ctx.font = `800 23px ${BODY_FONT}`;
  ctx.fillText('★   AIUB VIP  •  OFFICIAL ENTRY CONFIRMED   ★', PASS_W / 2, cardY + headerH + 37);
  ctx.textAlign = 'left';

  // Obsidian velvet ticket body
  const bodyY = cardY + headerH + 56;
  const bodyH = cardH - headerH - 56 - footerH;
  ctx.fillStyle = '#0B0E17';
  ctx.fillRect(cardX, bodyY, cardW, bodyH);

  // Thin inner gold border
  ctx.strokeStyle = 'rgba(232,186,76,0.3)';
  ctx.lineWidth = 2;
  ctx.strokeRect(cardX + 24, bodyY + 18, cardW - 48, bodyH - 36);

  // Embossed circular gold crest watermark
  drawOfficialSeal(
    ctx,
    cardX + cardW - 150,
    bodyY + 138,
    76,
    '#E8BA4C',
    'AIUB EXCLUSIVE',
    'VIP',
    '2027 EDITION',
    0.16
  );

  ctx.fillStyle = '#C9A44C';
  ctx.font = `700 20px ${BODY_FONT}`;
  ctx.fillText('VERIFIED AIUB STUDENT', cardX + 54, bodyY + 58);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FCEAB0';
  ctx.font = `700 20px ${MONO_FONT}`;
  ctx.fillText(guest.passCode, cardX + cardW - 54, bodyY + 58);
  ctx.textAlign = 'left';

  const nameSize = fitTextSize(ctx, guest.name, cardW - 220, 70, 32, '800', BODY_FONT);
  ctx.fillStyle = '#FFF2C6';
  ctx.font = `800 ${nameSize}px ${BODY_FONT}`;
  ctx.fillText(guest.name, cardX + 54, bodyY + 128);

  let pillX = cardX + 54;
  const pillY = bodyY + 154;
  ctx.font = `700 20px ${BODY_FONT}`;
  if (guest.department) {
    const dText = guest.department.toUpperCase();
    const dW = ctx.measureText(dText).width + 40;
    drawRoundedRect(ctx, pillX, pillY, dW, 42, 21);
    ctx.fillStyle = 'rgba(232,186,76,0.22)';
    ctx.fill();
    ctx.strokeStyle = '#E8BA4C';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#FFF2C6';
    ctx.fillText(dText, pillX + 20, pillY + 28);
    pillX += dW + 14;
  }

  const roleText = guest.role.toUpperCase();
  const rW = ctx.measureText(roleText).width + 40;
  drawRoundedRect(ctx, pillX, pillY, rW, 42, 21);
  ctx.fillStyle = '#1B2236';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,242,215,0.26)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#FFF2D7';
  ctx.fillText(roleText, pillX + 20, pillY + 28);

  let tearY = bodyY + 258;
  if (guest.shoutout) {
    ctx.font = `600 20px ${BANGLA_FONT}`;
    const lines = wrapTextLines(ctx, `“${guest.shoutout}”`, cardW - 108, 2);
    ctx.fillStyle = '#CBD3E6';
    lines.forEach((line, idx) => {
      ctx.fillText(line, cardX + 54, bodyY + 228 + idx * 29);
    });
    tearY = bodyY + 276 + (lines.length > 1 ? 14 : 0);
  }

  // Golden dashed tear line
  ctx.save();
  ctx.strokeStyle = 'rgba(232,186,76,0.52)';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  ctx.moveTo(cardX + 38, tearY);
  ctx.lineTo(cardX + cardW - 38, tearY);
  ctx.stroke();
  ctx.restore();

  // Left: Golden connected schedule timeline
  const schedY = tearY + 46;
  ctx.fillStyle = '#FCEAB0';
  ctx.font = `800 30px ${DISPLAY_FONT}`;
  ctx.fillText('31 DEC 2026  /  1 JAN 2027', cardX + 54, schedY);

  ctx.fillStyle = '#C9A44C';
  ctx.font = `700 18px ${BODY_FONT}`;
  ctx.fillText('DHAKA TIME (UTC+6)', cardX + 54, schedY + 26);

  const lineTop = schedY + 58;
  const lineStep = 44;
  ctx.strokeStyle = 'rgba(232,186,76,0.34)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cardX + 64, lineTop);
  ctx.lineTo(cardX + 64, lineTop + (PASS_SCHEDULE.length - 1) * lineStep);
  ctx.stroke();

  PASS_SCHEDULE.forEach(([time, label], idx) => {
    const ry = lineTop + idx * lineStep;
    ctx.beginPath();
    ctx.arc(cardX + 64, ry - 6, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = idx === 2 ? '#FCEAB0' : '#C89228';
    ctx.fill();

    ctx.fillStyle = '#FCEAB0';
    ctx.font = `700 21px ${MONO_FONT}`;
    ctx.fillText(time, cardX + 86, ry);
    ctx.fillStyle = '#E6EAF5';
    ctx.font = `500 22px ${BODY_FONT}`;
    ctx.fillText(label, cardX + 226, ry);
  });

  // Right: Real Scannable Gold-on-Obsidian QR Code
  const qrBoxW = 240;
  const qrBoxH = 278;
  const qrBoxX = cardX + cardW - qrBoxW - 48;
  const qrBoxY = tearY + 34;
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxW, qrBoxH, 20);
  ctx.fillStyle = '#121521';
  ctx.fill();
  ctx.strokeStyle = '#E8BA4C';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const qrTargetUrl =
    inviteFullUrl || `https://${inviteHost}/?invitedBy=${encodeURIComponent(guest.name)}`;
  try {
    const qrCanvas = await generateQrCanvas(qrTargetUrl, '#FCEAB0', '#121521');
    ctx.drawImage(qrCanvas, qrBoxX + 20, qrBoxY + 18, 200, 200);
  } catch {
    // skip QR on unexpected failure
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FCEAB0';
  ctx.font = `800 18px ${DISPLAY_FONT}`;
  ctx.fillText('VIP INVITE QR CODE', qrBoxX + qrBoxW / 2, qrBoxY + 242);
  ctx.fillStyle = '#C9A44C';
  ctx.font = `700 13px ${MONO_FONT}`;
  ctx.fillText('1 PASS • 1 DEVICE', qrBoxX + qrBoxW / 2, qrBoxY + 263);
  ctx.textAlign = 'left';

  // Footer
  const footerY = cardY + cardH - footerH;
  ctx.fillStyle = goldGrad;
  ctx.fillRect(cardX, footerY, cardW, footerH);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1C1404';
  ctx.font = `800 19px ${BODY_FONT}`;
  ctx.fillText('AIUB EXCLUSIVE ROOFTOP ACCESS  •  INVITE FRIENDS', PASS_W / 2, footerY + 46);

  const urlSize = fitTextSize(ctx, inviteHost, cardW - 100, 35, 19, '700', MONO_FONT);
  ctx.font = `700 ${urlSize}px ${MONO_FONT}`;
  ctx.fillStyle = '#090B12';
  ctx.fillText(inviteHost, PASS_W / 2, footerY + 96);
  ctx.textAlign = 'left';

  ctx.restore();

  // Semicircular punch notches
  ctx.fillStyle = '#06070C';
  ctx.beginPath();
  ctx.arc(cardX, tearY, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cardX + cardW, tearY, 26, 0, Math.PI * 2);
  ctx.fill();

  if (format === 'story') {
    return wrapInStoryFrame(canvas, true, inviteHost);
  }
  return canvas.toDataURL('image/png', 1.0);
}

export async function renderPlateCardPng(
  plate: PlateConfig,
  guestName: string,
  inviteHost: string
): Promise<string> {
  await waitForFonts();
  const canvas = document.createElement('canvas');
  canvas.width = PASS_W;
  canvas.height = PASS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.fillStyle = '#070A14';
  ctx.fillRect(0, 0, PASS_W, PASS_H);

  const glow = ctx.createRadialGradient(540, 260, 40, 540, 260, 620);
  glow.addColorStop(0, 'rgba(255,158,68,0.22)');
  glow.addColorStop(1, 'rgba(7,10,20,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, PASS_W, 820);

  const cardX = 50;
  const cardY = 52;
  const cardW = PASS_W - 100;
  const cardH = PASS_H - 104;

  // Double metallic 24K brass-gold border
  const goldGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  goldGrad.addColorStop(0, '#FCEAB0');
  goldGrad.addColorStop(0.32, '#C89228');
  goldGrad.addColorStop(0.58, '#FFF2C6');
  goldGrad.addColorStop(0.84, '#B8841E');
  goldGrad.addColorStop(1, '#F3D06E');

  ctx.save();
  drawRoundedRect(ctx, cardX - 6, cardY - 6, cardW + 12, cardH + 12, 38);
  ctx.fillStyle = goldGrad;
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 34);
  ctx.clip();

  const artH = 515;
  try {
    const served = await loadImage('/images/stage-served.png');
    drawCoverImage(ctx, served, cardX, cardY, cardW, artH, false, 0.78);
  } catch {
    ctx.fillStyle = '#191F33';
    ctx.fillRect(cardX, cardY, cardW, artH);
  }

  const grad = ctx.createLinearGradient(0, cardY + 300, 0, cardY + artH);
  grad.addColorStop(0, 'rgba(10,14,28,0)');
  grad.addColorStop(1, '#FFF5E0');
  ctx.fillStyle = grad;
  ctx.fillRect(cardX, cardY + 300, cardW, artH - 300);

  // Floating top pill on platter image
  drawRoundedRect(ctx, cardX + 36, cardY + 30, 390, 48, 24);
  ctx.fillStyle = 'rgba(10,14,28,0.82)';
  ctx.fill();
  ctx.strokeStyle = '#FFCA62';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#FCEAB0';
  ctx.font = `800 18px ${BODY_FONT}`;
  ctx.fillText('DHAKA E-BBQ 2027  •  ROYAL THALI', cardX + 60, cardY + 61);

  ctx.fillStyle = '#FFF5E0';
  ctx.fillRect(cardX, cardY + artH, cardW, cardH - artH - 134);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#B83D12';
  ctx.font = `700 22px ${BANGLA_FONT}`;
  ctx.fillText('OFFICIAL 31ST NIGHT DHAKA FEAST  •  পেট ভরে খাও!', PASS_W / 2, cardY + 558);

  ctx.fillStyle = '#0A0E1C';
  ctx.font = `900 72px ${DISPLAY_FONT}`;
  ctx.fillText('SERVED HOT FOR 2027', PASS_W / 2, cardY + 628);

  const safeName = guestName.trim() || 'Dhaka Foodie';
  ctx.fillStyle = '#4A3F35';
  ctx.font = `700 24px ${BODY_FONT}`;
  ctx.fillText(`PREPARED FOR: ${safeName.toUpperCase()}`, PASS_W / 2, cardY + 672);
  ctx.textAlign = 'left';

  const items: [string, string][] = [
    ['1× BBQ Chicken Leg Quarter', plate.glaze],
    [`${plate.parathaCount}× Flaky Golden Paratha`, 'Hot off the tawa'],
    ['Green Mint-Coriander Chutney', plate.chutney ? 'Included' : 'Skipped'],
    ['Red Onion & Cucumber Salad', plate.salad ? 'Included' : 'Skipped'],
    ['Charred Lime Wedge', plate.lime ? 'Squeezed' : 'Skipped'],
    ['Chilled Fizzy Cold Drink', plate.coldDrink ? 'Ice Cold' : 'Skipped'],
    ['Dhaka Spice Meter', '🔥'.repeat(plate.spiceLevel)],
  ];

  items.forEach(([left, right], i) => {
    const ry = cardY + 736 + i * 50;
    ctx.fillStyle = '#121729';
    ctx.font = `700 24px ${BODY_FONT}`;
    ctx.fillText(left, cardX + 60, ry);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#B83D12';
    ctx.font = `700 22px ${BODY_FONT}`;
    ctx.fillText(right, cardX + cardW - 60, ry);
    ctx.textAlign = 'left';

    ctx.strokeStyle = 'rgba(130,104,76,0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cardX + 60, ry + 15);
    ctx.lineTo(cardX + cardW - 60, ry + 15);
    ctx.stroke();
  });

  drawRoundedRect(ctx, cardX + 48, cardY + 1094, cardW - 96, 74, 18);
  ctx.fillStyle = '#0A0E1C';
  ctx.fill();
  ctx.strokeStyle = '#D4A24C';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#FCEAB0';
  ctx.font = `700 25px ${MONO_FONT}`;
  ctx.fillText('TOTAL BILL', cardX + 76, cardY + 1141);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#4ADE80';
  ctx.font = `700 25px ${MONO_FONT}`;
  ctx.fillText('৳0 • PAID BY FRIENDSHIP', cardX + cardW - 76, cardY + 1141);
  ctx.textAlign = 'left';

  ctx.fillStyle = goldGrad;
  ctx.fillRect(cardX, cardY + cardH - 134, cardW, 134);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1C1404';
  ctx.font = `800 19px ${BODY_FONT}`;
  ctx.fillText('BUILD YOUR OWN ROYAL BBQ PLATE AT', PASS_W / 2, cardY + cardH - 82);
  const urlSize = fitTextSize(ctx, inviteHost, cardW - 100, 36, 19, '700', MONO_FONT);
  ctx.font = `700 ${urlSize}px ${MONO_FONT}`;
  ctx.fillStyle = '#0A0E1C';
  ctx.fillText(inviteHost, PASS_W / 2, cardY + cardH - 34);
  ctx.textAlign = 'left';

  ctx.restore();
  return canvas.toDataURL('image/png', 1.0);
}

export async function renderFortuneCardPng(
  fortune: FortuneResult,
  guestName: string,
  inviteHost: string
): Promise<string> {
  await waitForFonts();
  const canvas = document.createElement('canvas');
  canvas.width = PASS_W;
  canvas.height = PASS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const bg = ctx.createLinearGradient(0, 0, 0, PASS_H);
  bg.addColorStop(0, '#090D1A');
  bg.addColorStop(0.5, '#141729');
  bg.addColorStop(1, '#090B14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, PASS_W, PASS_H);

  const halo1 = ctx.createRadialGradient(540, 290, 20, 540, 290, 520);
  halo1.addColorStop(0, 'rgba(255,202,98,0.22)');
  halo1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo1;
  ctx.fillRect(0, 0, PASS_W, 900);

  const cardX = 56;
  const cardY = 60;
  const cardW = PASS_W - 112;
  const cardH = PASS_H - 120;

  const goldGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  goldGrad.addColorStop(0, '#FCEAB0');
  goldGrad.addColorStop(0.5, '#FF692D');
  goldGrad.addColorStop(1, '#FFCA62');

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36);
  ctx.fillStyle = '#0D1222';
  ctx.fill();
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.clip();

  try {
    const heroImg = await loadImage('/images/hero-chef.png');
    drawCoverImage(ctx, heroImg, cardX, cardY, cardW, 380, false, 0.25);
  } catch {
    // skip gracefully
  }

  const scrim = ctx.createLinearGradient(0, cardY + 120, 0, cardY + 380);
  scrim.addColorStop(0, 'rgba(13,18,34,0.2)');
  scrim.addColorStop(1, '#0D1222');
  ctx.fillStyle = scrim;
  ctx.fillRect(cardX, cardY + 120, cardW, 260);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFCA62';
  ctx.font = `700 22px ${BODY_FONT}`;
  ctx.fillText('DHAKA E-BBQ  •  OFFICIAL 2027 PROPHECY', PASS_W / 2, cardY + 412);

  ctx.fillStyle = '#FFCA62';
  ctx.font = `400 72px ${FUN_FONT}`;
  ctx.fillText('2027', PASS_W / 2, cardY + 496);

  const safeName = (guestName || 'Dhaka Legend').trim().toUpperCase();
  ctx.fillStyle = '#B3B8CC';
  ctx.font = `700 22px ${BODY_FONT}`;
  ctx.fillText(`FOR ${safeName}`, PASS_W / 2, cardY + 548);

  ctx.fillStyle = '#FFF2D7';
  const titleSize = fitTextSize(ctx, fortune.title.toUpperCase(), cardW - 110, 62, 34, '900', DISPLAY_FONT);
  ctx.font = `900 ${titleSize}px ${DISPLAY_FONT}`;
  ctx.fillText(fortune.title.toUpperCase(), PASS_W / 2, cardY + 622);

  drawRoundedRect(ctx, cardX + 54, cardY + 662, cardW - 108, 224, 24);
  ctx.fillStyle = 'rgba(255,202,98,0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,202,98,0.34)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FCEAB0';
  ctx.font = `700 34px ${BANGLA_FONT}`;
  const bLines = wrapTextLines(ctx, `“${fortune.banglaQuote}”`, cardW - 170, 3);
  const startBY = cardY + 748 - (bLines.length - 1) * 22;
  bLines.forEach((line, i) => {
    ctx.fillText(line, PASS_W / 2, startBY + i * 48);
  });

  ctx.fillStyle = '#C9D0E3';
  ctx.font = `500 24px ${BODY_FONT}`;
  const eLines = wrapTextLines(ctx, fortune.englishNote, cardW - 140, 2);
  eLines.forEach((line, i) => {
    ctx.fillText(line, PASS_W / 2, cardY + 946 + i * 34);
  });

  const meterX = cardX + 90;
  const meterW = cardW - 180;
  const meterY = cardY + 1040;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#B3B8CC';
  ctx.font = `700 20px ${BODY_FONT}`;
  ctx.fillText('2027 LUCK SCORE', meterX, meterY - 14);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#4ADE80';
  ctx.font = `700 28px ${MONO_FONT}`;
  ctx.fillText(`${fortune.luckScore}%`, meterX + meterW, meterY - 12);

  drawRoundedRect(ctx, meterX, meterY, meterW, 20, 10);
  ctx.fillStyle = '#1D243C';
  ctx.fill();
  drawRoundedRect(ctx, meterX, meterY, meterW * (fortune.luckScore / 100), 20, 10);
  ctx.fillStyle = goldGrad;
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFCA62';
  ctx.font = `700 22px ${BODY_FONT}`;
  ctx.fillText(`🍖 ${fortune.luckyCombo}   •   👑 ${fortune.powerRole}`, PASS_W / 2, cardY + 1120);

  ctx.fillStyle = '#FF692D';
  ctx.fillRect(cardX, cardY + cardH - 134, cardW, 134);
  ctx.fillStyle = '#160B04';
  ctx.font = `700 20px ${BODY_FONT}`;
  ctx.fillText('CRACK YOUR 2027 DHAKA FORTUNE AT', PASS_W / 2, cardY + cardH - 82);
  const urlSize = fitTextSize(ctx, inviteHost, cardW - 100, 36, 19, '700', MONO_FONT);
  ctx.font = `700 ${urlSize}px ${MONO_FONT}`;
  ctx.fillStyle = '#0A0E1C';
  ctx.fillText(inviteHost, PASS_W / 2, cardY + cardH - 36);

  ctx.restore();
  return canvas.toDataURL('image/png', 1.0);
}

export async function renderGiftCardPng(
  gift: GiftTreatData,
  inviteHost: string,
  giftUrl: string
): Promise<string> {
  await waitForFonts();
  const canvas = document.createElement('canvas');
  canvas.width = PASS_W;
  canvas.height = PASS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const bg = ctx.createLinearGradient(0, 0, PASS_W, PASS_H);
  bg.addColorStop(0, '#0E1A3D');
  bg.addColorStop(0.55, '#2A1D38');
  bg.addColorStop(1, '#361A20');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, PASS_W, PASS_H);

  const halo = ctx.createRadialGradient(540, 310, 40, 540, 310, 560);
  halo.addColorStop(0, 'rgba(255,202,98,0.28)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, PASS_W, PASS_H);

  const cardX = 56;
  const cardY = 60;
  const cardW = PASS_W - 112;
  const cardH = PASS_H - 120;

  const goldGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  goldGrad.addColorStop(0, '#FFF0B5');
  goldGrad.addColorStop(0.5, '#FF8B3D');
  goldGrad.addColorStop(1, '#FFCA62');

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36);
  ctx.fillStyle = '#131B36';
  ctx.fill();
  ctx.strokeStyle = goldGrad;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.clip();

  try {
    const img = await loadImage('/images/stage-served.png');
    drawCoverImage(ctx, img, cardX, cardY, cardW, 430, false, 0.72);
  } catch {
    ctx.fillStyle = '#1F2544';
    ctx.fillRect(cardX, cardY, cardW, 430);
  }

  const scrim = ctx.createLinearGradient(0, cardY + 210, 0, cardY + 430);
  scrim.addColorStop(0, 'rgba(19,27,54,0.12)');
  scrim.addColorStop(1, '#131B36');
  ctx.fillStyle = scrim;
  ctx.fillRect(cardX, cardY + 210, cardW, 220);

  // Badge pill
  drawRoundedRect(ctx, PASS_W / 2 - 220, cardY + 390, 440, 56, 28);
  ctx.fillStyle = '#FFCA62';
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#161004';
  ctx.font = `800 22px ${BODY_FONT}`;
  ctx.fillText('🎁  31ST NIGHT BBQ TREAT', PASS_W / 2, cardY + 426);

  ctx.fillStyle = '#FFF2D7';
  const itemSize = fitTextSize(
    ctx,
    `${gift.itemEmoji} ${gift.itemLabel.toUpperCase()}`,
    cardW - 100,
    56,
    30,
    '900',
    DISPLAY_FONT
  );
  ctx.font = `900 ${itemSize}px ${DISPLAY_FONT}`;
  ctx.fillText(`${gift.itemEmoji} ${gift.itemLabel.toUpperCase()}`, PASS_W / 2, cardY + 518);

  // FROM / TO cards
  const boxW = (cardW - 130) / 2;
  drawRoundedRect(ctx, cardX + 48, cardY + 558, boxW, 118, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,202,98,0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawRoundedRect(ctx, cardX + 82 + boxW, cardY + 558, boxW, 118, 22);
  ctx.fillStyle = 'rgba(255,202,98,0.12)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,202,98,0.52)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#B3B8CC';
  ctx.font = `700 18px ${BODY_FONT}`;
  ctx.fillText('FROM', cardX + 76, cardY + 596);
  ctx.fillStyle = '#FFF2D7';
  const fromSize = fitTextSize(ctx, gift.from, boxW - 52, 34, 20, '800', BODY_FONT);
  ctx.font = `800 ${fromSize}px ${BODY_FONT}`;
  ctx.fillText(gift.from, cardX + 76, cardY + 644);

  ctx.fillStyle = '#FFCA62';
  ctx.font = `700 18px ${BODY_FONT}`;
  ctx.fillText('TREATED FOR', cardX + 110 + boxW, cardY + 596);
  ctx.fillStyle = '#FFF0B5';
  const toSize = fitTextSize(ctx, gift.to, boxW - 52, 34, 20, '800', BODY_FONT);
  ctx.font = `800 ${toSize}px ${BODY_FONT}`;
  ctx.fillText(gift.to, cardX + 110 + boxW, cardY + 644);

  // Note block
  drawRoundedRect(ctx, cardX + 48, cardY + 706, cardW - 96, 178, 24);
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,105,45,0.42)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FCEAB0';
  ctx.font = `700 30px ${BANGLA_FONT}`;
  const lines = wrapTextLines(ctx, `“${gift.note}”`, cardW - 168, 3);
  const startY = cardY + 786 - (lines.length - 1) * 18;
  lines.forEach((line, idx) => ctx.fillText(line, PASS_W / 2, startY + idx * 42));

  // QR + Verified Seal row
  try {
    const qr = await generateQrCanvas(giftUrl, '#0E1A3D', '#FFF8E6');
    drawRoundedRect(ctx, cardX + 68, cardY + 918, 198, 198, 20);
    ctx.fillStyle = '#FFF8E6';
    ctx.fill();
    ctx.drawImage(qr, cardX + 78, cardY + 928, 178, 178);
  } catch {
    // skip QR safely
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#4ADE80';
  ctx.font = `800 22px ${MONO_FONT}`;
  ctx.fillText('৳0 • PAID BY FRIENDSHIP', cardX + 300, cardY + 972);
  ctx.fillStyle = '#FFF2D7';
  ctx.font = `700 26px ${BODY_FONT}`;
  ctx.fillText('Scan to unwrap your live treat', cardX + 300, cardY + 1016);
  ctx.fillStyle = '#B3B8CC';
  ctx.font = `500 21px ${BODY_FONT}`;
  ctx.fillText('31 Dec 2026 • Dhaka E-BBQ 2027', cardX + 300, cardY + 1054);

  drawOfficialSeal(ctx, cardX + cardW - 120, cardY + 1020, 74, '#FFCA62', 'PAID IN', '৳0', 'LOVE', 0.28);

  // Footer strip
  ctx.fillStyle = '#FF692D';
  ctx.fillRect(cardX, cardY + cardH - 130, cardW, 130);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#180B04';
  ctx.font = `700 20px ${BODY_FONT}`;
  ctx.fillText('SEND A FREE BBQ TREAT AT', PASS_W / 2, cardY + cardH - 80);
  const urlSize = fitTextSize(ctx, inviteHost, cardW - 100, 34, 18, '700', MONO_FONT);
  ctx.font = `700 ${urlSize}px ${MONO_FONT}`;
  ctx.fillStyle = '#0A0E1C';
  ctx.fillText(inviteHost, PASS_W / 2, cardY + cardH - 34);

  ctx.restore();
  return canvas.toDataURL('image/png', 1.0);
}

const CAPSULE_META: Record<TimeCapsuleData['category'], { label: string; emoji: string }> = {
  academic: { label: 'ACADEMIC WIN', emoji: '🎓' },
  career: { label: 'CAREER GLOW-UP', emoji: '🚀' },
  trips: { label: 'SQUAD TRIPS', emoji: '✈️' },
  glowup: { label: 'GLOW-UP MODE', emoji: '💪' },
};

export async function renderTimeCapsulePng(
  capsule: TimeCapsuleData,
  inviteHost: string
): Promise<string> {
  await waitForFonts();
  const canvas = document.createElement('canvas');
  canvas.width = PASS_W;
  canvas.height = PASS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const bg = ctx.createLinearGradient(0, 0, 0, PASS_H);
  bg.addColorStop(0, '#0C1736');
  bg.addColorStop(0.5, '#1B1A33');
  bg.addColorStop(1, '#120E1D');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, PASS_W, PASS_H);

  const glow = ctx.createRadialGradient(540, 420, 40, 540, 420, 540);
  glow.addColorStop(0, 'rgba(255,202,98,0.22)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, PASS_W, PASS_H);

  const cardX = 56;
  const cardY = 60;
  const cardW = PASS_W - 112;
  const cardH = PASS_H - 120;
  const cat = CAPSULE_META[capsule.category] || CAPSULE_META.glowup;

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36);
  ctx.fillStyle = '#11162B';
  ctx.fill();
  ctx.strokeStyle = '#E8BA4C';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.clip();

  // Inner subtle border
  drawRoundedRect(ctx, cardX + 22, cardY + 22, cardW - 44, cardH - 44, 24);
  ctx.strokeStyle = 'rgba(232,186,76,0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFCA62';
  ctx.font = `800 22px ${BODY_FONT}`;
  ctx.fillText('DHAKA E-BBQ 2027  •  TIME CAPSULE VAULT', PASS_W / 2, cardY + 116);

  ctx.fillStyle = '#FFF2D7';
  ctx.font = `900 84px ${DISPLAY_FONT}`;
  ctx.fillText('SEALED FOR 2027', PASS_W / 2, cardY + 206);

  ctx.fillStyle = '#B3B8CC';
  ctx.font = `700 22px ${MONO_FONT}`;
  ctx.fillText('LOCKED: 31 DEC 2026  →  OPEN: 31 DEC 2027', PASS_W / 2, cardY + 260);

  // Category pill
  drawRoundedRect(ctx, PASS_W / 2 - 190, cardY + 306, 380, 58, 29);
  ctx.fillStyle = 'rgba(255,202,98,0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,202,98,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#FCEAB0';
  ctx.font = `800 23px ${BODY_FONT}`;
  ctx.fillText(`${cat.emoji}  ${cat.label}`, PASS_W / 2, cardY + 344);

  // Pledge parchment box
  drawRoundedRect(ctx, cardX + 66, cardY + 412, cardW - 132, 430, 28);
  ctx.fillStyle = 'rgba(255,242,215,0.06)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,202,98,0.34)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FFCA62';
  ctx.font = `700 20px ${BODY_FONT}`;
  ctx.fillText('MY PROMISE TO MY FUTURE SELF', PASS_W / 2, cardY + 474);

  ctx.fillStyle = '#FFF2D7';
  ctx.font = `700 36px ${BANGLA_FONT}`;
  const lines = wrapTextLines(ctx, `“${capsule.pledge}”`, cardW - 220, 5);
  const startY = cardY + 626 - (lines.length - 1) * 24;
  lines.forEach((line, idx) => ctx.fillText(line, PASS_W / 2, startY + idx * 52));

  // Signature + Wax seal
  ctx.fillStyle = '#B3B8CC';
  ctx.font = `700 20px ${BODY_FONT}`;
  ctx.fillText('SEALED BY', PASS_W / 2, cardY + 908);

  const safeName = (capsule.name || 'Dhaka Dreamer').trim();
  ctx.fillStyle = '#FCEAB0';
  const nameSize = fitTextSize(ctx, safeName, cardW - 160, 58, 28, '400', FUN_FONT);
  ctx.font = `400 ${nameSize}px ${FUN_FONT}`;
  ctx.fillText(safeName, PASS_W / 2, cardY + 974);

  drawOfficialSeal(ctx, PASS_W / 2, cardY + 1096, 78, '#FF692D', 'SEALED ON', '31 DEC', 'DHAKA 2026', 0.42);

  // Bottom bar
  ctx.fillStyle = '#E8BA4C';
  ctx.fillRect(cardX, cardY + cardH - 122, cardW, 122);
  ctx.fillStyle = '#181003';
  ctx.font = `700 19px ${BODY_FONT}`;
  ctx.fillText('SEAL YOUR 2027 PROMISE AT', PASS_W / 2, cardY + cardH - 76);
  const urlSize = fitTextSize(ctx, inviteHost, cardW - 100, 34, 18, '700', MONO_FONT);
  ctx.font = `700 ${urlSize}px ${MONO_FONT}`;
  ctx.fillText(inviteHost, PASS_W / 2, cardY + cardH - 32);

  ctx.restore();
  return canvas.toDataURL('image/png', 1.0);
}

export async function renderSelfieFramePng(
  selfie: SelfieFrameConfig,
  inviteHost: string
): Promise<string> {
  await waitForFonts();
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const isGold = selfie.style === 'aiub-gold';
  const isNeon = selfie.style === 'hatirjheel-neon';

  const bg = ctx.createLinearGradient(0, 0, W, H);
  if (isGold) {
    bg.addColorStop(0, '#1B140B');
    bg.addColorStop(0.5, '#2A1F10');
    bg.addColorStop(1, '#120D07');
  } else if (isNeon) {
    bg.addColorStop(0, '#072233');
    bg.addColorStop(0.5, '#191D3D');
    bg.addColorStop(1, '#32142F');
  } else {
    bg.addColorStop(0, '#0E1A3D');
    bg.addColorStop(0.5, '#2E192D');
    bg.addColorStop(1, '#26140F');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const accentA = isGold ? '#FFF0B5' : isNeon ? '#22D3EE' : '#FFCA62';
  const accentB = isGold ? '#D4A24C' : isNeon ? '#FB7185' : '#FF692D';
  const borderGrad = ctx.createLinearGradient(52, 52, W - 52, H - 52);
  borderGrad.addColorStop(0, accentA);
  borderGrad.addColorStop(1, accentB);

  const cardX = 52;
  const cardY = 52;
  const cardW = W - 104;
  const cardH = H - 104;

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 38);
  ctx.fillStyle = 'rgba(10,14,28,0.88)';
  ctx.fill();
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.clip();

  // Top Header Strip
  ctx.textAlign = 'center';
  ctx.fillStyle = accentA;
  ctx.font = `800 22px ${BODY_FONT}`;
  ctx.fillText(
    isGold ? '★  AIUB VIP 31ST NIGHT EDITION  ★' : '31 DEC 2026  •  DHAKA ROOFTOP',
    W / 2,
    cardY + 62
  );
  ctx.fillStyle = '#FFF2D7';
  ctx.font = `900 58px ${DISPLAY_FONT}`;
  ctx.fillText('DHAKA E-BBQ PARTY 2027', W / 2, cardY + 124);

  // User Photo Frame (with safe naturalWidth/naturalHeight cover crop)
  const px = cardX + 46;
  const py = cardY + 162;
  const pw = cardW - 92;
  const ph = 700;

  ctx.save();
  drawRoundedRect(ctx, px, py, pw, ph, 26);
  ctx.clip();
  try {
    const img = await loadImage(selfie.photoDataUrl || '/images/hero-chef.png');
    drawCoverImage(ctx, img, px, py, pw, ph, false, 0.35);
  } catch {
    ctx.fillStyle = '#1B223C';
    ctx.fillRect(px, py, pw, ph);
  }
  ctx.restore();

  drawRoundedRect(ctx, px, py, pw, ph, 26);
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Sticker pill top-right of photo
  ctx.beginPath();
  ctx.arc(px + pw - 52, py + 52, 46, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(10,14,28,0.82)';
  ctx.fill();
  ctx.strokeStyle = accentA;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = `400 52px ${BODY_FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText(selfie.sticker || '🔥', px + pw - 52, py + 56);
  ctx.textBaseline = 'alphabetic';

  // Caption & Name
  ctx.fillStyle = accentA;
  ctx.font = `700 34px ${BANGLA_FONT}`;
  const lines = wrapTextLines(ctx, `“${selfie.caption || 'Happy New Year 2027!'}”`, cardW - 140, 2);
  lines.forEach((line, i) => ctx.fillText(line, W / 2, py + ph + 78 + i * 44));

  ctx.fillStyle = '#FFF2D7';
  const nameSize = fitTextSize(
    ctx,
    (selfie.name || 'Dhaka Legend').toUpperCase(),
    cardW - 140,
    46,
    24,
    '400',
    FUN_FONT
  );
  ctx.font = `400 ${nameSize}px ${FUN_FONT}`;
  ctx.fillText((selfie.name || 'Dhaka Legend').toUpperCase(), W / 2, cardY + cardH - 178);

  // Footer
  ctx.fillStyle = accentB;
  ctx.fillRect(cardX, cardY + cardH - 118, cardW, 118);
  ctx.fillStyle = '#140B04';
  ctx.font = `700 18px ${BODY_FONT}`;
  ctx.fillText('MAKE YOUR 2027 PHOTO FRAME AT', W / 2, cardY + cardH - 72);
  const urlSize = fitTextSize(ctx, inviteHost, cardW - 100, 32, 18, '700', MONO_FONT);
  ctx.font = `700 ${urlSize}px ${MONO_FONT}`;
  ctx.fillStyle = '#0A0E1C';
  ctx.fillText(inviteHost, W / 2, cardY + cardH - 28);

  ctx.restore();
  return canvas.toDataURL('image/png', 1.0);
}

interface LetterThemePalette {
  outerStops: [string, string, string];
  frameA: string;
  frameB: string;
  sheetStops: [string, string];
  sheetBorder: string;
  ruledLine: string;
  eyebrow: string;
  title: string;
  ink: string;
  signature: string;
  sealA: string;
  sealB: string;
  sealText: string;
  badgeBg: string;
  badgeInk: string;
  footer: string;
  bokeh: string;
}

const LETTER_THEME_PALETTES: Record<LetterCardTheme, LetterThemePalette> = {
  'royal-ivory': {
    outerStops: ['#070D21', '#101A3B', '#090E22'],
    frameA: '#E7B85A',
    frameB: '#FCEAB0',
    sheetStops: ['#FFF4D6', '#FCE8B6'],
    sheetBorder: 'rgba(162, 66, 20, 0.22)',
    ruledLine: 'rgba(162, 66, 20, 0.09)',
    eyebrow: '#F5C467',
    title: '#FFF2D6',
    ink: '#1B1610',
    signature: '#A24214',
    sealA: '#FCEAB0',
    sealB: '#C98E2B',
    sealText: '#1A1002',
    badgeBg: '#A24214',
    badgeInk: '#FFF6DE',
    footer: '#F4C971',
    bokeh: 'rgba(255, 212, 128, 0.14)',
  },
  'midnight-gold': {
    outerStops: ['#07060A', '#1A1308', '#09070B'],
    frameA: '#FCEAB0',
    frameB: '#D4A24C',
    sheetStops: ['#16120B', '#1E180D'],
    sheetBorder: 'rgba(248, 213, 126, 0.34)',
    ruledLine: 'rgba(255, 215, 128, 0.08)',
    eyebrow: '#F8D57E',
    title: '#FFF5DC',
    ink: '#FFF3D4',
    signature: '#F8D57E',
    sealA: '#FFF1BD',
    sealB: '#C8922E',
    sealText: '#140E02',
    badgeBg: '#E8BA4C',
    badgeInk: '#140E02',
    footer: '#F8D57E',
    bokeh: 'rgba(252, 234, 176, 0.16)',
  },
  'dhaka-ember': {
    outerStops: ['#180C1E', '#2C151A', '#160D0B'],
    frameA: '#FF7A38',
    frameB: '#FFCA62',
    sheetStops: ['#FFF1DE', '#FDE3C2'],
    sheetBorder: 'rgba(194, 65, 12, 0.22)',
    ruledLine: 'rgba(194, 65, 12, 0.08)',
    eyebrow: '#FFAE66',
    title: '#FFF0DC',
    ink: '#24140D',
    signature: '#C2410C',
    sealA: '#FFCA62',
    sealB: '#EA580C',
    sealText: '#FFF2D7',
    badgeBg: '#C2410C',
    badgeInk: '#FFF2D7',
    footer: '#FFBE70',
    bokeh: 'rgba(255, 122, 56, 0.16)',
  },
  'rose-moonlight': {
    outerStops: ['#130C24', '#281438', '#140C22'],
    frameA: '#F9A8D4',
    frameB: '#FDE68A',
    sheetStops: ['#FFF5F8', '#FCE7F3'],
    sheetBorder: 'rgba(190, 24, 93, 0.22)',
    ruledLine: 'rgba(190, 24, 93, 0.08)',
    eyebrow: '#FBCFE8',
    title: '#FFF5F8',
    ink: '#26112B',
    signature: '#BE185D',
    sealA: '#FDE68A',
    sealB: '#DB2777',
    sealText: '#FFF5F8',
    badgeBg: '#BE185D',
    badgeInk: '#FFF5F8',
    footer: '#F9A8D4',
    bokeh: 'rgba(249, 168, 212, 0.16)',
  },
};

function wrapMultilineText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  const lines: string[] = [];

  for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
    const para = paragraphs[pIdx].trim();
    if (!para) {
      if (lines.length > 0 && lines.length < maxLines - 1) {
        lines.push('');
      }
      continue;
    }

    const words = para.split(/\s+/).filter(Boolean);
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
        continue;
      }

      if (current) {
        lines.push(current);
        current = '';
        if (lines.length >= maxLines) return lines;
      }

      if (ctx.measureText(word).width <= maxWidth) {
        current = word;
      } else {
        // Safely split extra-long unbroken tokens so nothing overflows the sheet
        let chunk = '';
        for (const ch of Array.from(word)) {
          const test = chunk + ch;
          if (ctx.measureText(test).width > maxWidth && chunk) {
            lines.push(chunk);
            chunk = ch;
            if (lines.length >= maxLines) return lines;
          } else {
            chunk = test;
          }
        }
        current = chunk;
      }
    }

    if (current) {
      lines.push(current);
      if (lines.length >= maxLines) return lines;
    }
  }

  return lines.slice(0, maxLines);
}

export async function renderWishLetterCardPng(
  data: LetterCardData,
  inviteHost: string
): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // proceed with loaded fonts
    }
  }

  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const pal = LETTER_THEME_PALETTES[data.theme] || LETTER_THEME_PALETTES['royal-ivory'];

  // Outer night gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, pal.outerStops[0]);
  bg.addColorStop(0.52, pal.outerStops[1]);
  bg.addColorStop(1, pal.outerStops[2]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient starry / fairy-light bokeh dots in the outer border zone
  const bokehCoords = [
    [95, 118, 2.5], [220, 62, 1.8], [410, 48, 2.1], [690, 56, 2.8], [940, 82, 2.2],
    [1018, 178, 2.0], [52, 340, 1.8], [1036, 460, 2.5], [46, 780, 2.4], [1032, 920, 1.9],
    [120, 1295, 2.0], [540, 1308, 2.6], [965, 1290, 2.1], [860, 132, 1.6], [305, 1288, 1.7],
  ];
  ctx.save();
  for (const [bx, by, br] of bokehCoords) {
    const rad = ctx.createRadialGradient(bx, by, 0, bx, by, br * 6);
    rad.addColorStop(0, pal.bokeh);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.beginPath();
    ctx.arc(bx, by, br * 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.frameB;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Outer double gold/accent frame
  const frameGrad = ctx.createLinearGradient(28, 28, W - 28, H - 28);
  frameGrad.addColorStop(0, pal.frameA);
  frameGrad.addColorStop(0.5, pal.frameB);
  frameGrad.addColorStop(1, pal.frameA);

  ctx.strokeStyle = frameGrad;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(28, 28, W - 56, H - 56);

  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1;
  ctx.strokeRect(38, 38, W - 76, H - 76);
  ctx.restore();

  // Ornamental L-shaped corner brackets
  ctx.save();
  ctx.strokeStyle = pal.frameB;
  ctx.lineWidth = 4;
  const cLen = 32;
  const cPad = 28;
  ctx.beginPath();
  ctx.moveTo(cPad, cPad + cLen);
  ctx.lineTo(cPad, cPad);
  ctx.lineTo(cPad + cLen, cPad);
  ctx.moveTo(W - cPad - cLen, cPad);
  ctx.lineTo(W - cPad, cPad);
  ctx.lineTo(W - cPad, cPad + cLen);
  ctx.moveTo(cPad, H - cPad - cLen);
  ctx.lineTo(cPad, H - cPad);
  ctx.lineTo(cPad + cLen, H - cPad);
  ctx.moveTo(W - cPad - cLen, H - cPad);
  ctx.lineTo(W - cPad, H - cPad);
  ctx.lineTo(W - cPad, H - cPad - cLen);
  ctx.stroke();
  ctx.restore();

  // Top Header Eyebrow + Date Pill
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = pal.eyebrow;
  ctx.font = `800 22px ${BODY_FONT}`;
  const eyebrow =
    data.mode === 'wishlist'
      ? 'DHAKA E-BBQ 2027  /  MY 2027 WISH LIST'
      : 'DHAKA E-BBQ 2027  /  A LETTER TO MYSELF';
  ctx.fillText(eyebrow, 72, 96);

  const dateText = (data.dateLabel || '31 DEC 2026 • DHAKA').toUpperCase();
  ctx.font = `700 17px ${MONO_FONT}`;
  const dateW = ctx.measureText(dateText).width + 32;
  ctx.save();
  drawRoundedRect(ctx, W - 72 - dateW, 66, dateW, 38, 19);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fill();
  ctx.strokeStyle = pal.frameA;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'right';
  ctx.fillStyle = pal.frameB;
  ctx.font = `700 17px ${MONO_FONT}`;
  ctx.fillText(dateText, W - 72 - 16, 91);

  // Main Display Title
  ctx.textAlign = 'left';
  ctx.fillStyle = pal.title;
  ctx.font = `900 72px ${DISPLAY_FONT}`;
  const mainTitle = data.mode === 'wishlist' ? 'MY 2027 WISH LIST' : 'DEAR ME IN 2027,';
  ctx.fillText(mainTitle, 72, 184);

  // Inner Stationery Sheet
  const sheetX = 68;
  const sheetY = 232;
  const sheetW = 944;
  const sheetH = 972;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 38;
  ctx.shadowOffsetY = 18;
  drawRoundedRect(ctx, sheetX, sheetY, sheetW, sheetH, 22);
  const sheetGrad = ctx.createLinearGradient(sheetX, sheetY, sheetX, sheetY + sheetH);
  sheetGrad.addColorStop(0, pal.sheetStops[0]);
  sheetGrad.addColorStop(1, pal.sheetStops[1]);
  ctx.fillStyle = sheetGrad;
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, sheetX, sheetY, sheetW, sheetH, 22);
  ctx.strokeStyle = pal.sheetBorder;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.clip();

  // Faint horizontal notebook guide lines every 58px
  ctx.strokeStyle = pal.ruledLine;
  ctx.lineWidth = 1.5;
  for (let ly = sheetY + 96; ly < sheetY + sheetH - 140; ly += 58) {
    ctx.beginPath();
    ctx.moveTo(sheetX + 46, ly);
    ctx.lineTo(sheetX + sheetW - 46, ly);
    ctx.stroke();
  }

  // Body content
  const contentLeft = sheetX + 54;
  const contentTop = sheetY + 86;
  const maxBodyBottom = sheetY + sheetH - 175;

  if (data.mode === 'wishlist') {
    const cleanWishes = data.wishes.map((w) => w.trim()).filter(Boolean).slice(0, 5);
    const displayWishes = cleanWishes.length ? cleanWishes : ['Make 2027 unforgettable!'];
    const rowStep = displayWishes.length <= 3 ? 185 : displayWishes.length === 4 ? 156 : 132;
    let curY = sheetY + (displayWishes.length <= 3 ? 112 : 90);

    displayWishes.forEach((wishText, idx) => {
      const badgeCx = sheetX + 80;
      const badgeCy = curY + 12;

      ctx.beginPath();
      ctx.arc(badgeCx, badgeCy, 24, 0, Math.PI * 2);
      ctx.fillStyle = pal.badgeBg;
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = pal.badgeInk;
      ctx.font = `800 20px ${MONO_FONT}`;
      ctx.fillText(String(idx + 1).padStart(2, '0'), badgeCx, badgeCy + 1);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = pal.ink;
      ctx.font = `600 30px ${BANGLA_FONT}`;
      const wishLines = wrapMultilineText(ctx, wishText, sheetW - 188, 2);
      wishLines.forEach((line, li) => {
        const yPos = wishLines.length === 1 ? curY + 21 : curY + 4 + li * 40;
        ctx.fillText(line, sheetX + 124, yPos);
      });

      if (idx < displayWishes.length - 1) {
        ctx.save();
        ctx.strokeStyle = pal.sheetBorder;
        ctx.setLineDash([7, 7]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sheetX + 54, curY + rowStep - 56);
        ctx.lineTo(sheetX + sheetW - 54, curY + rowStep - 56);
        ctx.stroke();
        ctx.restore();
      }

      curY += rowStep;
    });
  } else {
    const cleanBody =
      (data.body || '').trim() || 'Wishing myself peace, courage, and unforgettable memories in 2027.';
    const len = cleanBody.length;
    const fontSize = len <= 110 ? 40 : len <= 240 ? 34 : len <= 380 ? 30 : 27;
    const lineHeight = Math.round(fontSize * 1.52);
    const maxLines = Math.max(4, Math.floor((maxBodyBottom - contentTop) / lineHeight));

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = pal.ink;
    ctx.font = `600 ${fontSize}px ${BANGLA_FONT}`;
    const lines = wrapMultilineText(ctx, cleanBody, sheetW - 108, maxLines);

    let y = contentTop + fontSize * 0.2;
    for (const line of lines) {
      if (y > maxBodyBottom) break;
      if (line) {
        ctx.fillText(line, contentLeft, y);
      }
      y += lineHeight;
    }
  }

  // Bottom-left signature
  const sigText = `— ${(data.signature || 'With love, me').trim().slice(0, 34)}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = pal.signature;
  const sigSize = fitTextSize(ctx, sigText, sheetW - 260, 34, 22, '700', BANGLA_FONT);
  ctx.font = `700 ${sigSize}px ${BANGLA_FONT}`;
  ctx.fillText(sigText, sheetX + 54, sheetY + sheetH - (data.isVip ? 74 : 62));

  if (data.isVip) {
    ctx.fillStyle = pal.badgeBg;
    ctx.font = `800 16px ${BODY_FONT}`;
    ctx.fillText('★ AIUB VIP OFFICIAL EDITION', sheetX + 54, sheetY + sheetH - 36);
  }

  // Bottom-right embossed circular 2027 Wax Seal
  const sealCx = sheetX + sheetW - 92;
  const sealCy = sheetY + sheetH - 86;
  const sealR = 52;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  const sealGrad = ctx.createRadialGradient(sealCx - 16, sealCy - 18, 6, sealCx, sealCy, sealR);
  sealGrad.addColorStop(0, pal.sealA);
  sealGrad.addColorStop(1, pal.sealB);
  ctx.beginPath();
  ctx.arc(sealCx, sealCy, sealR, 0, Math.PI * 2);
  ctx.fillStyle = sealGrad;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = pal.sealText;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(sealCx, sealCy, 42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = pal.sealText;
  ctx.font = `900 22px ${DISPLAY_FONT}`;
  ctx.fillText('✦ 2027 ✦', sealCx, sealCy - 8);
  ctx.font = `800 13px ${BODY_FONT}`;
  ctx.fillText('SEALED', sealCx, sealCy + 16);

  ctx.restore();

  // Bottom Footer
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = pal.footer;
  const safeHost = (inviteHost || 'dhaka-ebbg-party-2027.vercel.app').toUpperCase();
  const footUrlSize = fitTextSize(ctx, safeHost, 640, 21, 15, '700', MONO_FONT);
  ctx.font = `700 ${footUrlSize}px ${MONO_FONT}`;
  ctx.fillText(safeHost, 72, 1278);

  ctx.textAlign = 'right';
  ctx.fillStyle = pal.frameB;
  ctx.font = `800 24px ${BODY_FONT}`;
  ctx.fillText('2026  ✦  2027', W - 72, 1278);

  return canvas.toDataURL('image/png', 1.0);
}


