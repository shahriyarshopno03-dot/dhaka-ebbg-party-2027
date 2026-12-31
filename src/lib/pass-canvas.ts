import type { FortuneResult, GuestEntry, PlateConfig } from './types';

const PASS_W = 1080;
const PASS_H = 1440;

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

const PASS_SCHEDULE: [string, string][] = [
  ['11:00 PM', 'Entry closes & grilling begins'],
  ['11:30 PM', 'Brushing spicy naga glaze'],
  ['12:00 AM', 'New Year 2027 fireworks'],
  ['12:10 AM', 'Plating begins'],
  ['12:20 AM', 'BBQ chicken & paratha served'],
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

const DISPLAY_FONT = `'Barlow Condensed', Impact, sans-serif`;
const BODY_FONT = `'Outfit', 'Hind Siliguri', system-ui, sans-serif`;
const BANGLA_FONT = `'Hind Siliguri', 'Outfit', system-ui, sans-serif`;
const FUN_FONT = `'Permanent Marker', cursive`;
const MONO_FONT = `'JetBrains Mono', ui-monospace, monospace`;

export async function renderStandardPassPng(
  guest: GuestEntry,
  inviteHost: string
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

  const cardX = 52;
  const cardY = 56;
  const cardW = PASS_W - 104;
  const cardH = PASS_H - 112;
  const headerH = 490;
  const footerH = 148;

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 34);
  ctx.clip();

  ctx.fillStyle = '#0C1326';
  ctx.fillRect(cardX, cardY, cardW, headerH);
  try {
    const heroImg = await loadImage('/images/pass-standard-header.png');
    drawCoverImage(ctx, heroImg, cardX, cardY, cardW, headerH, true);
  } catch {
    // Fallback gradient
  }

  const scrim = ctx.createLinearGradient(cardX, 0, cardX + cardW * 0.62, 0);
  scrim.addColorStop(0, '#0B1224');
  scrim.addColorStop(0.68, 'rgba(11,18,36,0.92)');
  scrim.addColorStop(1, 'rgba(11,18,36,0)');
  ctx.fillStyle = scrim;
  ctx.fillRect(cardX, cardY, cardW, headerH);

  ctx.fillStyle = '#FFCA62';
  ctx.font = `700 21px ${BODY_FONT}`;
  ctx.fillText('DHAKA ROOFTOP  •  NEW YEAR 2027', cardX + 48, cardY + 84);

  ctx.font = `900 120px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#7A2917';
  ctx.fillText('E-BBQ', cardX + 52, cardY + 206);
  ctx.fillStyle = '#FFF2D7';
  ctx.fillText('E-BBQ', cardX + 46, cardY + 198);

  ctx.font = `900 76px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#FF692D';
  ctx.fillText('PARTY PASS', cardX + 46, cardY + 278);

  ctx.fillStyle = '#FFF2D7';
  ctx.font = `700 23px ${BODY_FONT}`;
  ctx.fillText('31 DEC 2026 – 1 JAN 2027', cardX + 48, cardY + 332);

  drawRoundedRect(ctx, cardX + 48, cardY + 372, 232, 52, 12);
  ctx.fillStyle = 'rgba(255,105,45,0.2)';
  ctx.fill();
  ctx.strokeStyle = '#FF692D';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#FFD8B5';
  ctx.font = `700 24px ${MONO_FONT}`;
  ctx.fillText(`#${guest.passCode}`, cardX + 74, cardY + 406);

  ctx.fillStyle = '#FF692D';
  ctx.fillRect(cardX, cardY + headerH, cardW, 10);

  const bodyY = cardY + headerH + 10;
  const bodyH = cardH - headerH - 10 - footerH;
  ctx.fillStyle = '#FFF2D7';
  ctx.fillRect(cardX, bodyY, cardW, bodyH);

  ctx.fillStyle = '#6E5A47';
  ctx.font = `700 21px ${BODY_FONT}`;
  ctx.fillText('GUEST NAME', cardX + 52, bodyY + 60);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#B83D12';
  ctx.font = `800 21px ${BODY_FONT}`;
  ctx.fillText('ENTRY CONFIRMED  ✓', cardX + cardW - 52, bodyY + 60);
  ctx.textAlign = 'left';

  const nameSize = fitTextSize(ctx, guest.name, cardW - 104, 72, 34, '800', BODY_FONT);
  ctx.fillStyle = '#0A0E1C';
  ctx.font = `800 ${nameSize}px ${BODY_FONT}`;
  ctx.fillText(guest.name, cardX + 52, bodyY + 136);

  const pillY = bodyY + 162;
  ctx.font = `700 21px ${BODY_FONT}`;
  const roleLabel = guest.role.toUpperCase();
  const roleW = ctx.measureText(roleLabel).width + 44;
  drawRoundedRect(ctx, cardX + 52, pillY, roleW, 44, 22);
  ctx.fillStyle = '#0A0E1C';
  ctx.fill();
  ctx.fillStyle = '#FFCA62';
  ctx.fillText(roleLabel, cardX + 74, pillY + 30);

  ctx.fillStyle = '#4A3F35';
  ctx.font = `600 22px ${BODY_FONT}`;
  const locX = cardX + 52 + roleW + 20;
  const locMax = cardX + cardW - 52 - locX;
  const locText = guest.location.length > 26 ? `${guest.location.slice(0, 25)}…` : guest.location;
  if (locMax > 80) {
    ctx.fillText(`•  ${locText}`, locX, pillY + 30);
  }

  let tearY = bodyY + 286;
  if (guest.shoutout) {
    ctx.font = `600 21px ${BANGLA_FONT}`;
    const lines = wrapTextLines(ctx, `“${guest.shoutout}”`, cardW - 104, 2);
    ctx.fillStyle = '#5E4B3B';
    lines.forEach((line, idx) => {
      ctx.fillText(line, cardX + 52, bodyY + 244 + idx * 30);
    });
    tearY = bodyY + 300 + (lines.length > 1 ? 18 : 0);
  }

  ctx.save();
  ctx.strokeStyle = '#C9B596';
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  ctx.moveTo(cardX + 34, tearY);
  ctx.lineTo(cardX + cardW - 34, tearY);
  ctx.stroke();
  ctx.restore();

  const schedY = tearY + 54;
  ctx.fillStyle = '#0A0E1C';
  ctx.font = `800 32px ${DISPLAY_FONT}`;
  ctx.fillText('31 DEC 2026  /  1 JAN 2027', cardX + 52, schedY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#B83D12';
  ctx.font = `700 20px ${BODY_FONT}`;
  ctx.fillText('DHAKA TIME (UTC+6)', cardX + cardW - 52, schedY);
  ctx.textAlign = 'left';

  PASS_SCHEDULE.forEach(([time, label], idx) => {
    const ry = schedY + 52 + idx * 46;
    ctx.fillStyle = '#C84B18';
    ctx.font = `700 23px ${MONO_FONT}`;
    ctx.fillText(time, cardX + 52, ry);
    ctx.fillStyle = '#182034';
    ctx.font = `600 24px ${BODY_FONT}`;
    ctx.fillText(label, cardX + 216, ry);
  });

  const footerY = cardY + cardH - footerH;
  ctx.fillStyle = '#FF692D';
  ctx.fillRect(cardX, footerY, cardW, footerH);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1A0D06';
  ctx.font = `700 20px ${BODY_FONT}`;
  ctx.fillText('INVITE YOUR FRIENDS TO THE ROOFTOP', PASS_W / 2, footerY + 50);

  const urlSize = fitTextSize(ctx, inviteHost, cardW - 100, 38, 20, '700', MONO_FONT);
  ctx.font = `700 ${urlSize}px ${MONO_FONT}`;
  ctx.fillStyle = '#0A0E1C';
  ctx.fillText(inviteHost, PASS_W / 2, footerY + 104);
  ctx.textAlign = 'left';

  ctx.restore();

  ctx.fillStyle = '#0A0E1C';
  ctx.beginPath();
  ctx.arc(cardX, tearY, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cardX + cardW, tearY, 26, 0, Math.PI * 2);
  ctx.fill();

  return canvas.toDataURL('image/png', 1.0);
}

export async function renderAiubVipPassPng(
  guest: GuestEntry,
  inviteHost: string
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
  goldHalo.addColorStop(0, 'rgba(232,186,76,0.20)');
  goldHalo.addColorStop(1, 'rgba(6,7,12,0)');
  ctx.fillStyle = goldHalo;
  ctx.fillRect(0, 0, PASS_W, PASS_H);

  const cardX = 52;
  const cardY = 56;
  const cardW = PASS_W - 104;
  const cardH = PASS_H - 112;
  const headerH = 490;
  const footerH = 148;

  const goldGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  goldGrad.addColorStop(0, '#FCEAB0');
  goldGrad.addColorStop(0.28, '#C89228');
  goldGrad.addColorStop(0.54, '#FFF2C6');
  goldGrad.addColorStop(0.78, '#B8841E');
  goldGrad.addColorStop(1, '#F3D06E');

  ctx.save();
  drawRoundedRect(ctx, cardX - 6, cardY - 6, cardW + 12, cardH + 12, 38);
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

  const scrim = ctx.createLinearGradient(cardX, 0, cardX + cardW * 0.62, 0);
  scrim.addColorStop(0, '#090B12');
  scrim.addColorStop(0.68, 'rgba(9,11,18,0.92)');
  scrim.addColorStop(1, 'rgba(9,11,18,0)');
  ctx.fillStyle = scrim;
  ctx.fillRect(cardX, cardY, cardW, headerH);

  ctx.strokeStyle = '#E8BA4C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cardX + 36, cardY + 74);
  ctx.lineTo(cardX + 36, cardY + 36);
  ctx.lineTo(cardX + 74, cardY + 36);
  ctx.stroke();

  ctx.fillStyle = '#FCEAB0';
  ctx.font = `700 20px ${BODY_FONT}`;
  ctx.fillText('AMERICAN INTERNATIONAL UNIVERSITY-BANGLADESH', cardX + 48, cardY + 86);

  ctx.font = `900 112px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#FCEAB0';
  ctx.fillText('AIUB VIP', cardX + 46, cardY + 198);

  ctx.font = `800 62px ${DISPLAY_FONT}`;
  ctx.fillStyle = '#FFF2D7';
  ctx.fillText('E-BBQ PARTY PASS', cardX + 46, cardY + 266);

  ctx.fillStyle = '#D9B664';
  ctx.font = `600 22px ${BODY_FONT}`;
  ctx.fillText('ROOFTOP NEW YEAR 2027  •  DHAKA', cardX + 48, cardY + 314);

  drawRoundedRect(ctx, cardX + 48, cardY + 356, 300, 62, 14);
  ctx.fillStyle = 'rgba(232,186,76,0.16)';
  ctx.fill();
  ctx.strokeStyle = '#FCEAB0';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#FFF2C6';
  ctx.font = `700 28px ${MONO_FONT}`;
  ctx.fillText(guest.passCode, cardX + 78, cardY + 397);

  ctx.fillStyle = goldGrad;
  ctx.fillRect(cardX, cardY + headerH, cardW, 56);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#110D04';
  ctx.font = `800 24px ${BODY_FONT}`;
  ctx.fillText('★   AIUB VIP  •  OFFICIAL ENTRY CONFIRMED   ★', PASS_W / 2, cardY + headerH + 37);
  ctx.textAlign = 'left';

  const bodyY = cardY + headerH + 56;
  const bodyH = cardH - headerH - 56 - footerH;
  ctx.fillStyle = '#0C0F19';
  ctx.fillRect(cardX, bodyY, cardW, bodyH);

  ctx.strokeStyle = 'rgba(232,186,76,0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(cardX + 24, bodyY + 18, cardW - 48, bodyH - 36);

  ctx.fillStyle = '#C9A44C';
  ctx.font = `700 21px ${BODY_FONT}`;
  ctx.fillText('VERIFIED AIUB GUEST', cardX + 56, bodyY + 62);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FCEAB0';
  ctx.font = `700 21px ${MONO_FONT}`;
  ctx.fillText(guest.passCode, cardX + cardW - 56, bodyY + 62);
  ctx.textAlign = 'left';

  const nameSize = fitTextSize(ctx, guest.name, cardW - 112, 70, 32, '800', BODY_FONT);
  ctx.fillStyle = '#FFF2C6';
  ctx.font = `800 ${nameSize}px ${BODY_FONT}`;
  ctx.fillText(guest.name, cardX + 56, bodyY + 134);

  let pillX = cardX + 56;
  const pillY = bodyY + 160;
  ctx.font = `700 21px ${BODY_FONT}`;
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
    ctx.fillText(dText, pillX + 20, pillY + 29);
    pillX += dW + 14;
  }

  const roleText = guest.role.toUpperCase();
  const rW = ctx.measureText(roleText).width + 40;
  drawRoundedRect(ctx, pillX, pillY, rW, 42, 21);
  ctx.fillStyle = '#1B2236';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,242,215,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#FFF2D7';
  ctx.fillText(roleText, pillX + 20, pillY + 29);

  let tearY = bodyY + 258;
  if (guest.shoutout) {
    ctx.font = `600 21px ${BANGLA_FONT}`;
    const lines = wrapTextLines(ctx, `“${guest.shoutout}”`, cardW - 112, 2);
    ctx.fillStyle = '#CBD3E6';
    lines.forEach((line, idx) => {
      ctx.fillText(line, cardX + 56, bodyY + 236 + idx * 30);
    });
    tearY = bodyY + 286 + (lines.length > 1 ? 16 : 0);
  }

  ctx.save();
  ctx.strokeStyle = 'rgba(232,186,76,0.52)';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  ctx.moveTo(cardX + 38, tearY);
  ctx.lineTo(cardX + cardW - 38, tearY);
  ctx.stroke();
  ctx.restore();

  const schedY = tearY + 50;
  ctx.fillStyle = '#FCEAB0';
  ctx.font = `800 32px ${DISPLAY_FONT}`;
  ctx.fillText('31 DEC 2026  /  1 JAN 2027', cardX + 56, schedY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#C9A44C';
  ctx.font = `700 20px ${BODY_FONT}`;
  ctx.fillText('DHAKA TIME (UTC+6)', cardX + cardW - 56, schedY);
  ctx.textAlign = 'left';

  PASS_SCHEDULE.forEach(([time, label], idx) => {
    const ry = schedY + 48 + idx * 42;
    ctx.fillStyle = '#FCEAB0';
    ctx.font = `700 22px ${MONO_FONT}`;
    ctx.fillText(time, cardX + 56, ry);
    ctx.fillStyle = '#E6EAF5';
    ctx.font = `500 23px ${BODY_FONT}`;
    ctx.fillText(label, cardX + 216, ry);
  });

  const footerY = cardY + cardH - footerH;
  ctx.fillStyle = goldGrad;
  ctx.fillRect(cardX, footerY, cardW, footerH);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1C1404';
  ctx.font = `800 19px ${BODY_FONT}`;
  ctx.fillText('AIUB EXCLUSIVE ROOFTOP ACCESS  •  INVITE FRIENDS', PASS_W / 2, footerY + 50);

  const urlSize = fitTextSize(ctx, inviteHost, cardW - 100, 36, 19, '700', MONO_FONT);
  ctx.font = `700 ${urlSize}px ${MONO_FONT}`;
  ctx.fillStyle = '#090B12';
  ctx.fillText(inviteHost, PASS_W / 2, footerY + 104);
  ctx.textAlign = 'left';

  ctx.restore();

  ctx.fillStyle = '#06070C';
  ctx.beginPath();
  ctx.arc(cardX, tearY, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cardX + cardW, tearY, 26, 0, Math.PI * 2);
  ctx.fill();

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

  ctx.fillStyle = '#0A0E1C';
  ctx.fillRect(0, 0, PASS_W, PASS_H);

  const cardX = 52;
  const cardY = 56;
  const cardW = PASS_W - 104;
  const cardH = PASS_H - 112;

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 34);
  ctx.clip();

  const artH = 510;
  try {
    const served = await loadImage('/images/stage-served.png');
    drawCoverImage(ctx, served, cardX, cardY, cardW, artH, false, 0.78);
  } catch {
    ctx.fillStyle = '#191F33';
    ctx.fillRect(cardX, cardY, cardW, artH);
  }

  const grad = ctx.createLinearGradient(0, cardY + 320, 0, cardY + artH);
  grad.addColorStop(0, 'rgba(10,14,28,0)');
  grad.addColorStop(1, '#FFF2D7');
  ctx.fillStyle = grad;
  ctx.fillRect(cardX, cardY + 320, cardW, artH - 320);

  ctx.fillStyle = '#FFF2D7';
  ctx.fillRect(cardX, cardY + artH, cardW, cardH - artH - 130);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#B83D12';
  ctx.font = `800 22px ${BODY_FONT}`;
  ctx.fillText('OFFICIAL 31ST NIGHT BBQ RECEIPT', PASS_W / 2, cardY + 556);

  ctx.fillStyle = '#0A0E1C';
  ctx.font = `900 72px ${DISPLAY_FONT}`;
  ctx.fillText('SERVED HOT FOR 2027', PASS_W / 2, cardY + 626);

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

  drawRoundedRect(ctx, cardX + 48, cardY + 1094, cardW - 96, 72, 16);
  ctx.fillStyle = '#0A0E1C';
  ctx.fill();
  ctx.fillStyle = '#FFCA62';
  ctx.font = `700 26px ${MONO_FONT}`;
  ctx.fillText('TOTAL BILL', cardX + 76, cardY + 1140);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#4ADE80';
  ctx.font = `700 25px ${MONO_FONT}`;
  ctx.fillText('৳0 • PAID BY FRIENDSHIP', cardX + cardW - 76, cardY + 1140);
  ctx.textAlign = 'left';

  ctx.fillStyle = '#FF692D';
  ctx.fillRect(cardX, cardY + cardH - 130, cardW, 130);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1A0D06';
  ctx.font = `700 20px ${BODY_FONT}`;
  ctx.fillText('BUILD YOUR OWN PLATE AT', PASS_W / 2, cardY + cardH - 80);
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

  // Deep starry rooftop gradient
  const bg = ctx.createLinearGradient(0, 0, 0, PASS_H);
  bg.addColorStop(0, '#090D1A');
  bg.addColorStop(0.5, '#141729');
  bg.addColorStop(1, '#090B14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, PASS_W, PASS_H);

  // Subtle ambient ember + gold halos
  const halo1 = ctx.createRadialGradient(540, 290, 20, 540, 290, 520);
  halo1.addColorStop(0, 'rgba(255,202,98,0.22)');
  halo1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo1;
  ctx.fillRect(0, 0, PASS_W, 900);

  const halo2 = ctx.createRadialGradient(220, 1100, 20, 220, 1100, 440);
  halo2.addColorStop(0, 'rgba(255,105,45,0.18)');
  halo2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo2;
  ctx.fillRect(0, 600, PASS_W, 840);

  const cardX = 56;
  const cardY = 60;
  const cardW = PASS_W - 112;
  const cardH = PASS_H - 120;

  // Gold hairline frame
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

  // Top header art peek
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

  // Fortune Title
  ctx.fillStyle = '#FFF2D7';
  const titleSize = fitTextSize(ctx, fortune.title.toUpperCase(), cardW - 110, 62, 34, '900', DISPLAY_FONT);
  ctx.font = `900 ${titleSize}px ${DISPLAY_FONT}`;
  ctx.fillText(fortune.title.toUpperCase(), PASS_W / 2, cardY + 622);

  // Bangla Prophecy Box
  drawRoundedRect(ctx, cardX + 54, cardY + 662, cardW - 108, 224, 24);
  ctx.fillStyle = 'rgba(255,202,98,0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,202,98,0.34)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FCEAB0';
  ctx.font = `700 34px ${BANGLA_FONT}`;
  const bLines = wrapTextLines(ctx, `“${fortune.banglaQuote}”`, cardW - 170, 3);
  const startBY = cardY + 748 - ((bLines.length - 1) * 22);
  bLines.forEach((line, i) => {
    ctx.fillText(line, PASS_W / 2, startBY + i * 48);
  });

  // English note
  ctx.fillStyle = '#C9D0E3';
  ctx.font = `500 24px ${BODY_FONT}`;
  const eLines = wrapTextLines(ctx, fortune.englishNote, cardW - 140, 2);
  eLines.forEach((line, i) => {
    ctx.fillText(line, PASS_W / 2, cardY + 946 + i * 34);
  });

  // Luck Meter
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

  // Stats Pills
  ctx.textAlign = 'center';
  const pillY = cardY + 1094;
  ctx.fillStyle = '#FFCA62';
  ctx.font = `700 22px ${BODY_FONT}`;
  ctx.fillText(`🍖 ${fortune.luckyCombo}   •   👑 ${fortune.powerRole}`, PASS_W / 2, pillY + 26);

  // Bottom bar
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
