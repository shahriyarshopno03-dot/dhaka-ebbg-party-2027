import type { GuestEntry, PlateConfig } from './types';

const PASS_W = 1080;
const PASS_H = 1440;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    // First check if an already-loaded DOM image exists with this exact path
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
      if (lines.length === maxLines - 1) {
        break;
      }
    }
  }
  if (current) lines.push(current);

  if (lines.length > maxLines) {
    lines.length = maxLines;
  }
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    let last = lines[maxLines - 1];
    while (last.length > 3 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1);
    }
    lines[maxLines - 1] = `${last}…`;
  }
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
      // continue with fallback fonts
    }
  }
}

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

  const displayFont = `'Barlow Condensed', Impact, sans-serif`;
  const bodyFont = `'Plus Jakarta Sans', 'Hind Siliguri', system-ui, sans-serif`;
  const monoFont = `'JetBrains Mono', ui-monospace, monospace`;

  // Outer midnight background frame
  ctx.fillStyle = '#090E1D';
  ctx.fillRect(0, 0, PASS_W, PASS_H);

  // Subtle ambient ember glow
  const glow = ctx.createRadialGradient(540, 260, 40, 540, 260, 620);
  glow.addColorStop(0, 'rgba(255,100,40,0.22)');
  glow.addColorStop(1, 'rgba(9,14,29,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, PASS_W, 760);

  // Main ticket card bounds
  const cardX = 52;
  const cardY = 56;
  const cardW = PASS_W - 104;
  const cardH = PASS_H - 112;
  const headerH = 490;
  const footerH = 148;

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
    // Fallback gradient if image missing
  }

  // Smooth left scrim for razor-sharp typography
  const scrim = ctx.createLinearGradient(cardX, 0, cardX + cardW * 0.62, 0);
  scrim.addColorStop(0, '#0B1224');
  scrim.addColorStop(0.68, 'rgba(11,18,36,0.92)');
  scrim.addColorStop(1, 'rgba(11,18,36,0)');
  ctx.fillStyle = scrim;
  ctx.fillRect(cardX, cardY, cardW, headerH);

  // Header Typography
  ctx.fillStyle = '#F8C146';
  ctx.font = `700 22px ${bodyFont}`;
  ctx.fillText('DHAKA ROOFTOP  •  NEW YEAR 2027', cardX + 48, cardY + 86);

  ctx.font = `800 116px ${displayFont}`;
  ctx.fillStyle = '#7A2917';
  ctx.fillText('E-BBQ', cardX + 52, cardY + 206);
  ctx.fillStyle = '#FFF4DC';
  ctx.fillText('E-BBQ', cardX + 46, cardY + 198);

  ctx.font = `800 74px ${displayFont}`;
  ctx.fillStyle = '#FF6428';
  ctx.fillText('PARTY PASS', cardX + 46, cardY + 278);

  ctx.fillStyle = '#FFF4DC';
  ctx.font = `700 24px ${bodyFont}`;
  ctx.fillText('31 DEC 2026 – 1 JAN 2027', cardX + 48, cardY + 332);

  // Pass serial pill
  drawRoundedRect(ctx, cardX + 48, cardY + 372, 232, 52, 12);
  ctx.fillStyle = 'rgba(255,100,40,0.18)';
  ctx.fill();
  ctx.strokeStyle = '#FF6428';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#FFD8B5';
  ctx.font = `700 24px ${monoFont}`;
  ctx.fillText(`#${guest.passCode}`, cardX + 74, cardY + 406);

  // Orange top seam divider
  ctx.fillStyle = '#FF6428';
  ctx.fillRect(cardX, cardY + headerH, cardW, 10);

  // Cream perforated ticket body
  const bodyY = cardY + headerH + 10;
  const bodyH = cardH - headerH - 10 - footerH;
  ctx.fillStyle = '#FFF4DC';
  ctx.fillRect(cardX, bodyY, cardW, bodyH);

  // Row 1: Guest + Entry Confirmed
  ctx.fillStyle = '#6E5A47';
  ctx.font = `700 22px ${bodyFont}`;
  ctx.fillText('GUEST NAME', cardX + 52, bodyY + 60);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#B83D12';
  ctx.font = `800 22px ${bodyFont}`;
  ctx.fillText('ENTRY CONFIRMED  ✓', cardX + cardW - 52, bodyY + 60);
  ctx.textAlign = 'left';

  // Auto-fitted Guest Name
  const nameSize = fitTextSize(ctx, guest.name, cardW - 104, 72, 34, '800', bodyFont);
  ctx.fillStyle = '#0B1224';
  ctx.font = `800 ${nameSize}px ${bodyFont}`;
  ctx.fillText(guest.name, cardX + 52, bodyY + 136);

  // Location & Role pills
  const pillY = bodyY + 162;
  ctx.font = `700 22px ${bodyFont}`;
  const roleLabel = guest.role.toUpperCase();
  const roleW = ctx.measureText(roleLabel).width + 44;
  drawRoundedRect(ctx, cardX + 52, pillY, roleW, 44, 22);
  ctx.fillStyle = '#0B1224';
  ctx.fill();
  ctx.fillStyle = '#F8C146';
  ctx.fillText(roleLabel, cardX + 74, pillY + 30);

  ctx.fillStyle = '#4A3F35';
  ctx.font = `600 23px ${bodyFont}`;
  const locX = cardX + 52 + roleW + 20;
  const locMax = cardX + cardW - 52 - locX;
  const locText = guest.location.length > 26 ? `${guest.location.slice(0, 25)}…` : guest.location;
  if (locMax > 80) {
    ctx.fillText(`•  ${locText}`, locX, pillY + 30);
  }

  // Optional shoutout
  let tearY = bodyY + 286;
  if (guest.shoutout) {
    ctx.font = `500 21px ${bodyFont}`;
    const lines = wrapTextLines(ctx, `“${guest.shoutout}”`, cardW - 104, 2);
    ctx.fillStyle = '#5E4B3B';
    lines.forEach((line, idx) => {
      ctx.fillText(line, cardX + 52, bodyY + 244 + idx * 28);
    });
    tearY = bodyY + 298 + (lines.length > 1 ? 18 : 0);
  }

  // Dashed tear line
  ctx.save();
  ctx.strokeStyle = '#C9B596';
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  ctx.moveTo(cardX + 34, tearY);
  ctx.lineTo(cardX + cardW - 34, tearY);
  ctx.stroke();
  ctx.restore();

  // Schedule block
  const schedY = tearY + 54;
  ctx.fillStyle = '#0B1224';
  ctx.font = `800 32px ${displayFont}`;
  ctx.fillText('31 DEC 2026  /  1 JAN 2027', cardX + 52, schedY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#B83D12';
  ctx.font = `700 21px ${bodyFont}`;
  ctx.fillText('DHAKA TIME (UTC+6)', cardX + cardW - 52, schedY);
  ctx.textAlign = 'left';

  PASS_SCHEDULE.forEach(([time, label], idx) => {
    const ry = schedY + 52 + idx * 46;
    ctx.fillStyle = '#C84B18';
    ctx.font = `700 24px ${monoFont}`;
    ctx.fillText(time, cardX + 52, ry);
    ctx.fillStyle = '#182034';
    ctx.font = `600 25px ${bodyFont}`;
    ctx.fillText(label, cardX + 216, ry);
  });

  // Vibrant Ember Footer
  const footerY = cardY + cardH - footerH;
  ctx.fillStyle = '#FF6428';
  ctx.fillRect(cardX, footerY, cardW, footerH);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1A0D06';
  ctx.font = `700 21px ${bodyFont}`;
  ctx.fillText('INVITE YOUR FRIENDS TO THE ROOFTOP', PASS_W / 2, footerY + 52);

  const urlSize = fitTextSize(ctx, inviteHost, cardW - 100, 46, 26, '800', monoFont);
  ctx.font = `800 ${urlSize}px ${monoFont}`;
  ctx.fillStyle = '#090E1D';
  ctx.fillText(inviteHost, PASS_W / 2, footerY + 106);
  ctx.textAlign = 'left';

  ctx.restore();

  // Semicircular punch notches over tear line
  ctx.fillStyle = '#090E1D';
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

  const displayFont = `'Barlow Condensed', Impact, sans-serif`;
  const bodyFont = `'Plus Jakarta Sans', 'Hind Siliguri', system-ui, sans-serif`;
  const monoFont = `'JetBrains Mono', ui-monospace, monospace`;

  // Obsidian luxury background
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

  // Metallic gold foil outer border
  const goldGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  goldGrad.addColorStop(0, '#F8DC88');
  goldGrad.addColorStop(0.28, '#C89228');
  goldGrad.addColorStop(0.54, '#FCEAB0');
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

  // VIP header illustration
  ctx.fillStyle = '#090B12';
  ctx.fillRect(cardX, cardY, cardW, headerH);
  try {
    const vipImg = await loadImage('/images/pass-aiub-vip-header.png');
    drawCoverImage(ctx, vipImg, cardX, cardY, cardW, headerH, true);
  } catch {
    // Fallback
  }

  // Smooth velvet-black scrim on left
  const scrim = ctx.createLinearGradient(cardX, 0, cardX + cardW * 0.62, 0);
  scrim.addColorStop(0, '#090B12');
  scrim.addColorStop(0.68, 'rgba(9,11,18,0.92)');
  scrim.addColorStop(1, 'rgba(9,11,18,0)');
  ctx.fillStyle = scrim;
  ctx.fillRect(cardX, cardY, cardW, headerH);

  // Corner art-deco accents
  ctx.strokeStyle = '#E8BA4C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cardX + 36, cardY + 74);
  ctx.lineTo(cardX + 36, cardY + 36);
  ctx.lineTo(cardX + 74, cardY + 36);
  ctx.stroke();

  // Header typography
  ctx.fillStyle = '#F8DC88';
  ctx.font = `700 21px ${bodyFont}`;
  ctx.fillText('AMERICAN INTERNATIONAL UNIVERSITY-BANGLADESH', cardX + 48, cardY + 86);

  ctx.font = `800 108px ${displayFont}`;
  ctx.fillStyle = '#F8DC88';
  ctx.fillText('AIUB VIP', cardX + 46, cardY + 198);

  ctx.font = `800 62px ${displayFont}`;
  ctx.fillStyle = '#FFF4DC';
  ctx.fillText('E-BBQ PARTY PASS', cardX + 46, cardY + 266);

  ctx.fillStyle = '#D9B664';
  ctx.font = `600 22px ${bodyFont}`;
  ctx.fillText('ROOFTOP NEW YEAR 2027  •  DHAKA', cardX + 48, cardY + 314);

  // Official metallic gold serial badge
  drawRoundedRect(ctx, cardX + 48, cardY + 356, 300, 62, 14);
  ctx.fillStyle = 'rgba(232,186,76,0.16)';
  ctx.fill();
  ctx.strokeStyle = '#F8DC88';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#FCEAB0';
  ctx.font = `700 28px ${monoFont}`;
  ctx.fillText(guest.passCode, cardX + 78, cardY + 397);

  // Gold ribbon divider
  ctx.fillStyle = goldGrad;
  ctx.fillRect(cardX, cardY + headerH, cardW, 56);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#110D04';
  ctx.font = `800 24px ${bodyFont}`;
  ctx.fillText('★   AIUB VIP  •  OFFICIAL ENTRY CONFIRMED   ★', PASS_W / 2, cardY + headerH + 37);
  ctx.textAlign = 'left';

  // Midnight obsidian ticket body
  const bodyY = cardY + headerH + 56;
  const bodyH = cardH - headerH - 56 - footerH;
  ctx.fillStyle = '#0C0F19';
  ctx.fillRect(cardX, bodyY, cardW, bodyH);

  // Thin inner gold trim
  ctx.strokeStyle = 'rgba(232,186,76,0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(cardX + 24, bodyY + 18, cardW - 48, bodyH - 36);

  // Guest name & verified mark
  ctx.fillStyle = '#C9A44C';
  ctx.font = `700 21px ${bodyFont}`;
  ctx.fillText('VERIFIED AIUB GUEST', cardX + 56, bodyY + 62);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#F8DC88';
  ctx.font = `700 21px ${monoFont}`;
  ctx.fillText(guest.passCode, cardX + cardW - 56, bodyY + 62);
  ctx.textAlign = 'left';

  const nameSize = fitTextSize(ctx, guest.name, cardW - 112, 70, 32, '800', bodyFont);
  ctx.fillStyle = '#FCEAB0';
  ctx.font = `800 ${nameSize}px ${bodyFont}`;
  ctx.fillText(guest.name, cardX + 56, bodyY + 134);

  // Department & role pills
  let pillX = cardX + 56;
  const pillY = bodyY + 160;
  ctx.font = `700 21px ${bodyFont}`;
  if (guest.department) {
    const dText = guest.department.toUpperCase();
    const dW = ctx.measureText(dText).width + 40;
    drawRoundedRect(ctx, pillX, pillY, dW, 42, 21);
    ctx.fillStyle = 'rgba(232,186,76,0.22)';
    ctx.fill();
    ctx.strokeStyle = '#E8BA4C';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#FCEAB0';
    ctx.fillText(dText, pillX + 20, pillY + 29);
    pillX += dW + 14;
  }

  const roleText = guest.role.toUpperCase();
  const rW = ctx.measureText(roleText).width + 40;
  drawRoundedRect(ctx, pillX, pillY, rW, 42, 21);
  ctx.fillStyle = '#1B2236';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,244,220,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#FFF4DC';
  ctx.fillText(roleText, pillX + 20, pillY + 29);

  // Optional shoutout
  let tearY = bodyY + 258;
  if (guest.shoutout) {
    ctx.font = `500 21px ${bodyFont}`;
    const lines = wrapTextLines(ctx, `“${guest.shoutout}”`, cardW - 112, 2);
    ctx.fillStyle = '#CBD3E6';
    lines.forEach((line, idx) => {
      ctx.fillText(line, cardX + 56, bodyY + 236 + idx * 28);
    });
    tearY = bodyY + 286 + (lines.length > 1 ? 14 : 0);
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

  // Schedule block
  const schedY = tearY + 50;
  ctx.fillStyle = '#F8DC88';
  ctx.font = `800 32px ${displayFont}`;
  ctx.fillText('31 DEC 2026  /  1 JAN 2027', cardX + 56, schedY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#C9A44C';
  ctx.font = `700 20px ${bodyFont}`;
  ctx.fillText('DHAKA TIME (UTC+6)', cardX + cardW - 56, schedY);
  ctx.textAlign = 'left';

  PASS_SCHEDULE.forEach(([time, label], idx) => {
    const ry = schedY + 48 + idx * 42;
    ctx.fillStyle = '#F8DC88';
    ctx.font = `700 23px ${monoFont}`;
    ctx.fillText(time, cardX + 56, ry);
    ctx.fillStyle = '#E6EAF5';
    ctx.font = `500 24px ${bodyFont}`;
    ctx.fillText(label, cardX + 216, ry);
  });

  // Brushed gold bottom bar
  const footerY = cardY + cardH - footerH;
  ctx.fillStyle = goldGrad;
  ctx.fillRect(cardX, footerY, cardW, footerH);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1C1404';
  ctx.font = `800 20px ${bodyFont}`;
  ctx.fillText('AIUB EXCLUSIVE ROOFTOP ACCESS  •  INVITE FRIENDS', PASS_W / 2, footerY + 52);

  const urlSize = fitTextSize(ctx, inviteHost, cardW - 100, 44, 24, '800', monoFont);
  ctx.font = `800 ${urlSize}px ${monoFont}`;
  ctx.fillStyle = '#090B12';
  ctx.fillText(inviteHost, PASS_W / 2, footerY + 104);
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

  const displayFont = `'Barlow Condensed', Impact, sans-serif`;
  const bodyFont = `'Plus Jakarta Sans', 'Hind Siliguri', system-ui, sans-serif`;
  const monoFont = `'JetBrains Mono', ui-monospace, monospace`;

  ctx.fillStyle = '#090E1D';
  ctx.fillRect(0, 0, PASS_W, PASS_H);

  const cardX = 52;
  const cardY = 56;
  const cardW = PASS_W - 104;
  const cardH = PASS_H - 112;

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 34);
  ctx.clip();

  // Top feast art
  const artH = 510;
  try {
    const served = await loadImage('/images/stage-served.png');
    drawCoverImage(ctx, served, cardX, cardY, cardW, artH, false, 0.78);
  } catch {
    ctx.fillStyle = '#191F33';
    ctx.fillRect(cardX, cardY, cardW, artH);
  }

  const grad = ctx.createLinearGradient(0, cardY + 320, 0, cardY + artH);
  grad.addColorStop(0, 'rgba(9,14,29,0)');
  grad.addColorStop(1, '#FFF4DC');
  ctx.fillStyle = grad;
  ctx.fillRect(cardX, cardY + 320, cardW, artH - 320);

  // Cream receipt body
  ctx.fillStyle = '#FFF4DC';
  ctx.fillRect(cardX, cardY + artH, cardW, cardH - artH - 130);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#B83D12';
  ctx.font = `800 22px ${bodyFont}`;
  ctx.fillText('OFFICIAL 31ST NIGHT BBQ RECEIPT', PASS_W / 2, cardY + 556);

  ctx.fillStyle = '#090E1D';
  ctx.font = `800 72px ${displayFont}`;
  ctx.fillText('SERVED HOT FOR 2027', PASS_W / 2, cardY + 626);

  const safeName = guestName.trim() || 'Dhaka Foodie';
  ctx.fillStyle = '#4A3F35';
  ctx.font = `700 24px ${bodyFont}`;
  ctx.fillText(`PREPARED FOR: ${safeName.toUpperCase()}`, PASS_W / 2, cardY + 672);
  ctx.textAlign = 'left';

  // Items (spaced cleanly with zero overlap)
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
    ctx.fillStyle = '#12182B';
    ctx.font = `700 24px ${bodyFont}`;
    ctx.fillText(left, cardX + 60, ry);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#B83D12';
    ctx.font = `700 22px ${bodyFont}`;
    ctx.fillText(right, cardX + cardW - 60, ry);
    ctx.textAlign = 'left';

    ctx.strokeStyle = 'rgba(130,104,76,0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cardX + 60, ry + 15);
    ctx.lineTo(cardX + cardW - 60, ry + 15);
    ctx.stroke();
  });

  // Total ৳0 highlight strip cleanly below last item (ends ~1051, strip starts at 1094)
  drawRoundedRect(ctx, cardX + 48, cardY + 1094, cardW - 96, 72, 16);
  ctx.fillStyle = '#0B1224';
  ctx.fill();
  ctx.fillStyle = '#F8C146';
  ctx.font = `800 27px ${monoFont}`;
  ctx.fillText('TOTAL BILL', cardX + 76, cardY + 1140);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#4ADE80';
  ctx.font = `800 26px ${monoFont}`;
  ctx.fillText('৳0 • PAID BY FRIENDSHIP', cardX + cardW - 76, cardY + 1140);
  ctx.textAlign = 'left';

  // Footer
  ctx.fillStyle = '#FF6428';
  ctx.fillRect(cardX, cardY + cardH - 130, cardW, 130);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1A0D06';
  ctx.font = `700 20px ${bodyFont}`;
  ctx.fillText('BUILD YOUR OWN PLATE AT', PASS_W / 2, cardY + cardH - 80);
  const urlSize = fitTextSize(ctx, inviteHost, cardW - 100, 42, 24, '800', monoFont);
  ctx.font = `800 ${urlSize}px ${monoFont}`;
  ctx.fillStyle = '#090E1D';
  ctx.fillText(inviteHost, PASS_W / 2, cardY + cardH - 34);
  ctx.textAlign = 'left';

  ctx.restore();
  return canvas.toDataURL('image/png', 1.0);
}
