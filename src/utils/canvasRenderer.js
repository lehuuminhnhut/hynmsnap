import { BRAND_NAME } from '../data/presets';
import { getBeautifiedSource } from './beautyProcessor';

const imageCache = new Map();

export function computeLayoutMetrics(layout) {
  const { canvasWidth, paddingX, paddingTop, paddingBottom, gap, cols, rows, photoAspect, customType } = layout;

  if (customType === 'hero-top-2-bottom') {
    const usableWidth = canvasWidth - paddingX * 2;
    const heroHeight = Math.floor(usableWidth / (4 / 3));
    const smallWidth = Math.floor((usableWidth - gap) / 2);
    const smallHeight = Math.floor(smallWidth / 1.05);
    const canvasHeight = paddingTop + heroHeight + gap + smallHeight + paddingBottom;

    const slots = [
      {
        x: paddingX,
        y: paddingTop,
        width: usableWidth,
        height: heroHeight,
      },
      {
        x: paddingX,
        y: paddingTop + heroHeight + gap,
        width: smallWidth,
        height: smallHeight,
      },
      {
        x: paddingX + smallWidth + gap,
        y: paddingTop + heroHeight + gap,
        width: smallWidth,
        height: smallHeight,
      },
    ];

    return { canvasWidth, canvasHeight, slots };
  }

  const usableWidth = canvasWidth - paddingX * 2 - gap * (cols - 1);
  const slotWidth = Math.floor(usableWidth / cols);
  const slotHeight = Math.floor(slotWidth / photoAspect);
  const gridHeight = rows * slotHeight + (rows - 1) * gap;
  const canvasHeight = paddingTop + gridHeight + paddingBottom;

  const slots = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      slots.push({
        x: paddingX + c * (slotWidth + gap),
        y: paddingTop + r * (slotHeight + gap),
        width: slotWidth,
        height: slotHeight,
      });
    }
  }

  return { canvasWidth, canvasHeight, slots };
}

function roundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawFourPointStar(ctx, cx, cy, outerR, innerR, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSnowflake(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.4, r * 0.14);
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBlossom(ctx, cx, cy, r, petalColor, centerColor = '#FEF08A') {
  ctx.save();
  ctx.fillStyle = petalColor;
  for (let i = 0; i < 5; i++) {
    const angle = (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(angle) * r * 0.55, cy + Math.sin(angle) * r * 0.55, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = centerColor;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBow(ctx, cx, cy, size, fillColor, strokeColor = '#FFFFFF') {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.6;

  // Left loop
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-size * 1.1, -size * 0.85, -size * 1.25, size * 0.75, 0, 0);
  ctx.fill();
  ctx.stroke();

  // Right loop
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(size * 1.1, -size * 0.85, size * 1.25, size * 0.75, 0, 0);
  ctx.fill();
  ctx.stroke();

  // Tails
  ctx.strokeStyle = fillColor;
  ctx.lineWidth = size * 0.22;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, 2);
  ctx.quadraticCurveTo(-size * 0.5, size * 0.85, -size * 0.75, size * 1.15);
  ctx.moveTo(2, 2);
  ctx.quadraticCurveTo(size * 0.5, size * 0.85, size * 0.75, size * 1.15);
  ctx.stroke();

  // Center knot
  ctx.fillStyle = fillColor;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPillBadge(ctx, cx, cy, text, bgColor, textColor, borderColor = null, angle = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.font = '800 12px "Be Vietnam Pro", sans-serif';
  const tw = ctx.measureText(text).width;
  const pw = tw + 22;
  const ph = 24;
  roundedRectPath(ctx, -pw / 2, -ph / 2, pw, ph, 12);
  ctx.fillStyle = bgColor;
  ctx.fill();
  if (borderColor) {
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 0.5);
  ctx.restore();
}

function drawComicBurst(ctx, cx, cy, outerR, innerR, points, bgColor, strokeColor, text, textColor) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = '800 13px "Be Vietnam Pro", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

function drawBarcode(ctx, cx, topY, barHeight = 20, color = '#18181B') {
  ctx.save();
  ctx.fillStyle = color;
  const pattern = [2, 1, 3, 1, 1, 2, 4, 1, 2, 1, 3, 2, 1, 2, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 2, 3, 1, 2, 1, 2];
  const totalUnits = pattern.reduce((a, b) => a + b, 0);
  const unitW = 2.6;
  let bx = cx - (totalUnits * unitW) / 2;
  pattern.forEach((w, idx) => {
    if (idx % 2 === 0) ctx.fillRect(bx, topY, w * unitW * 0.85, barHeight);
    bx += w * unitW;
  });
  ctx.restore();
}

function drawFrameBackground(ctx, frame, width, height, slots) {
  ctx.save();

  switch (frame.pattern) {
    case 'spotify-player': {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#1E1B2E');
      grad.addColorStop(0.55, '#121216');
      grad.addColorStop(1, '#0A1F14');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Subtle glowing ambient blobs
      const glow1 = ctx.createRadialGradient(width * 0.2, height * 0.15, 10, width * 0.2, height * 0.15, 220);
      glow1.addColorStop(0, 'rgba(29, 185, 84, 0.24)');
      glow1.addColorStop(1, 'rgba(29, 185, 84, 0)');
      ctx.fillStyle = glow1;
      ctx.fillRect(0, 0, width, height);

      // Top playlist header bar
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PLAYING FROM PLAYLIST', width / 2, 24);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 14px "Be Vietnam Pro", sans-serif';
      ctx.fillText(`★ ${BRAND_NAME.toUpperCase()} MIXTAPE ★`, width / 2, 44);
      break;
    }

    case 'digicam-rec': {
      ctx.fillStyle = '#111113';
      ctx.fillRect(0, 0, width, height);

      // Brushed metal side bars
      ctx.fillStyle = '#1D1D22';
      ctx.fillRect(0, 0, 26, height);
      ctx.fillRect(width - 26, 0, 26, height);

      // Top camera LCD status bar
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(46, 34, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F4F4F5';
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('REC  00:04:12', 60, 38);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#4ADE80';
      ctx.fillText('BAT 88% [■■■]', width - 42, 38);
      break;
    }

    case 'toploader-deco': {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#F5D0FE');
      grad.addColorStop(0.35, '#E0F2FE');
      grad.addColorStop(0.7, '#FCE7F3');
      grad.addColorStop(1, '#DDD6FE');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Holographic diagonal light streaks
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = '#FFFFFF';
      for (let i = -height; i < width + height; i += 90) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 30, 0);
        ctx.lineTo(i - height + 30, height);
        ctx.lineTo(i - height, height);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Pearl bead chain around outer frame
      for (let x = 22; x < width - 16; x += 20) {
        [18, height - 18].forEach((y) => {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(x, y, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(236, 72, 153, 0.35)';
          ctx.lineWidth = 1;
          ctx.stroke();
        });
      }
      for (let y = 38; y < height - 24; y += 20) {
        [18, width - 18].forEach((x) => {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(x, y, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(236, 72, 153, 0.35)';
          ctx.lineWidth = 1;
          ctx.stroke();
        });
      }
      break;
    }

    case 'ig-post': {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);

      // IG top profile bar
      const avatarX = 58;
      const avatarY = 34;
      const ringGrad = ctx.createLinearGradient(avatarX - 16, avatarY - 16, avatarX + 16, avatarY + 16);
      ringGrad.addColorStop(0, '#F59E0B');
      ringGrad.addColorStop(0.5, '#EC4899');
      ringGrad.addColorStop(1, '#8B5CF6');
      ctx.strokeStyle = ringGrad;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(avatarX, avatarY, 16, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#FCE7F3';
      ctx.beginPath();
      ctx.arc(avatarX, avatarY, 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.font = '13px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✨', avatarX, avatarY + 1);

      ctx.textAlign = 'left';
      ctx.font = '800 15px "Be Vietnam Pro", sans-serif';
      ctx.fillStyle = '#111827';
      ctx.fillText(BRAND_NAME, avatarX + 26, avatarY - 4);
      ctx.font = '500 11px "Be Vietnam Pro", sans-serif';
      ctx.fillStyle = '#6B7280';
      ctx.fillText('Seoul Photobooth · Online', avatarX + 26, avatarY + 11);

      // Verified blue tick
      ctx.fillStyle = '#3B82F6';
      ctx.beginPath();
      ctx.arc(avatarX + 110, avatarY - 4, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓', avatarX + 110, avatarY - 3.5);

      // 3 dots on right
      ctx.fillStyle = '#111827';
      ctx.textAlign = 'right';
      ctx.font = '800 18px sans-serif';
      ctx.fillText('•••', width - 46, avatarY + 1);
      break;
    }

    case 'vogue-mag': {
      ctx.fillStyle = '#F6F2EB';
      ctx.fillRect(0, 0, width, height);

      // Giant glossy magazine masthead
      ctx.fillStyle = '#111111';
      ctx.textAlign = 'center';
      ctx.font = '700 44px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('HYNMSNAP', width / 2, 46);

      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(32, 54);
      ctx.lineTo(width - 32, 54);
      ctx.stroke();

      // Side vertical magazine issue tag
      ctx.save();
      ctx.translate(22, height / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#52525B';
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('LIMITED GEN-Z EDITION  ·  NO. 2026  ·  SEOUL / SAIGON', 0, 0);
      ctx.restore();
      break;
    }

    case 'thermal-receipt': {
      ctx.fillStyle = '#F9F9F6';
      ctx.fillRect(0, 0, width, height);

      // Serrated zig-zag paper edge at top & bottom
      ctx.fillStyle = '#E4E4E0';
      for (let x = 0; x < width; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 8, 8);
        ctx.lineTo(x + 16, 0);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(x, height);
        ctx.lineTo(x + 8, height - 8);
        ctx.lineTo(x + 16, height);
        ctx.fill();
      }

      ctx.fillStyle = '#18181B';
      ctx.textAlign = 'center';
      ctx.font = '700 17px "JetBrains Mono", monospace';
      ctx.fillText('*** HYNMSNAP STORE ***', width / 2, 32);
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#52525B';
      ctx.fillText('ORDER #2026-SLAY  ·  QTY: 4 CUTS', width / 2, 50);
      break;
    }

    case 'noel-candycane': {
      // Diagonal red & white candy-cane striped outer border
      ctx.fillStyle = '#FFF8F3';
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 18;
      for (let i = -height; i < width + height; i += 36) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + height, height);
        ctx.stroke();
      }
      ctx.restore();

      // Inner warm cream card
      roundedRectPath(ctx, 20, 20, width - 40, height - 40, 22);
      ctx.fillStyle = '#FFF9F2';
      ctx.fill();
      ctx.strokeStyle = '#15803D';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Hanging baubles from top inner border
      const baubles = [
        [82, 42, '#DC2626'],
        [width - 82, 42, '#15803D'],
      ];
      baubles.forEach(([bx, by, col]) => {
        ctx.strokeStyle = '#D97706';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx, 20);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(bx, by + 9, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.beginPath();
        ctx.arc(bx - 3, by + 6, 3, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'noel-tartan': {
      // Cozy red/green/gold Christmas tartan plaid
      ctx.fillStyle = '#8B151B';
      ctx.fillRect(0, 0, width, height);

      const stripe = 64;
      ctx.fillStyle = 'rgba(20, 83, 45, 0.62)';
      for (let x = 0; x < width; x += stripe * 2) ctx.fillRect(x, 0, stripe * 0.55, height);
      for (let y = 0; y < height; y += stripe * 2) ctx.fillRect(0, y, width, stripe * 0.55);

      ctx.strokeStyle = 'rgba(253, 224, 71, 0.52)';
      ctx.lineWidth = 2;
      for (let x = 16; x < width; x += stripe) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 16; y < height; y += stripe) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Glowing fairy light string curving at top
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 26);
      ctx.quadraticCurveTo(width / 2, 52, width, 26);
      ctx.stroke();

      for (let i = 1; i <= 9; i++) {
        const t = i / 10;
        const lx = t * width;
        const ly = (1 - t) * (1 - t) * 26 + 2 * (1 - t) * t * 52 + t * t * 26;
        ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#FCA5A5';
        ctx.beginPath();
        ctx.arc(lx, ly + 4, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'noel-snowglobe': {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#0C4A6E');
      grad.addColorStop(0.5, '#1E1B4B');
      grad.addColorStop(1, '#0F172A');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Soft bokeh winter lights
      for (let i = 0; i < 18; i++) {
        const bx = ((i * 113 + 31) % width);
        const by = ((i * 179 + 47) % height);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(125, 211, 252, 0.16)' : 'rgba(244, 114, 182, 0.14)';
        ctx.beginPath();
        ctx.arc(bx, by, 18 + (i % 4) * 9, 0, Math.PI * 2);
        ctx.fill();
      }

      [
        [36, 36, 11],
        [width - 36, 36, 12],
        [24, height * 0.4, 9],
        [width - 24, height * 0.56, 10],
        [44, height - 48, 12],
        [width - 44, height - 44, 11],
      ].forEach(([sx, sy, sr]) => drawSnowflake(ctx, sx, sy, sr, 'rgba(224, 242, 254, 0.8)'));
      break;
    }

    case 'tet-slay-2027': {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#DC2626');
      grad.addColorStop(1, '#7F1D1D');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Big graphic watermark 2027 in background
      ctx.fillStyle = 'rgba(254, 240, 138, 0.12)';
      ctx.font = '800 110px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('2027', width / 2, height - 22);

      // Double gold traditional-modern border
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 3;
      roundedRectPath(ctx, 16, 16, width - 32, height - 32, 14);
      ctx.stroke();

      // Golden firework starbursts
      [
        [56, 38, 14],
        [width - 56, 38, 14],
        [52, height - 56, 15],
        [width - 52, height - 56, 15],
      ].forEach(([fx, fy, fr]) => drawFourPointStar(ctx, fx, fy, fr, fr * 0.25, '#FDE047'));
      break;
    }

    case 'tet-dao-xuan': {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#FFF1F2');
      grad.addColorStop(1, '#FCE7F3');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Decorative dark cherry branch curves at top-left & bottom-right
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 62);
      ctx.quadraticCurveTo(70, 26, 140, 44);
      ctx.moveTo(width, height - 90);
      ctx.quadraticCurveTo(width - 80, height - 120, width - 150, height - 74);
      ctx.stroke();

      [
        [42, 38, 13],
        [94, 34, 11],
        [136, 46, 10],
        [width - 42, height - 92, 13],
        [width - 96, height - 102, 11],
        [width - 144, height - 78, 10],
      ].forEach(([fx, fy, fr]) => drawBlossom(ctx, fx, fy, fr, '#FB7185', '#FEF08A'));
      break;
    }

    case 'y2k-chrome': {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#C084FC');
      grad.addColorStop(0.45, '#F472B6');
      grad.addColorStop(1, '#60A5FA');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Liquid chrome tilted oval orbital rings
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(width / 2, 42, 170, 18, -0.06, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(width / 2, height - 64, 210, 26, 0.08, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Side mini racing checkerboard rail
      const sq = 12;
      for (let y = 60; y < height - 90; y += sq) {
        const isWhite = Math.floor(y / sq) % 2 === 0;
        ctx.fillStyle = isWhite ? 'rgba(255,255,255,0.75)' : 'rgba(30,27,75,0.45)';
        ctx.fillRect(10, y, sq, sq);
        ctx.fillRect(width - 10 - sq, y, sq, sq);
      }
      break;
    }

    case 'leopard-pink': {
      // Iconic Gen Z hot-pink leopard print!
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#FF9EC7');
      grad.addColorStop(1, '#F472B6');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Procedural organic leopard rosettes across background
      for (let i = 0; i < 65; i++) {
        const lx = ((i * 97 + 23) % (width - 16)) + 8;
        const ly = ((i * 149 + 19) % (height - 16)) + 8;
        const r = 10 + (i % 4) * 4;
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate((i * 1.1) % Math.PI);
        // Dark outer C-spots
        ctx.fillStyle = '#18181B';
        ctx.beginPath();
        ctx.ellipse(-r * 0.35, -r * 0.25, r * 0.55, r * 0.35, 0.4, 0, Math.PI * 2);
        ctx.ellipse(r * 0.4, r * 0.25, r * 0.5, r * 0.32, -0.5, 0, Math.PI * 2);
        ctx.ellipse(0, r * 0.52, r * 0.4, r * 0.25, 0.1, 0, Math.PI * 2);
        ctx.fill();
        // Warm berry center
        ctx.fillStyle = '#9D174D';
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.45, r * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'y2k-denim': {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#2E4975');
      grad.addColorStop(1, '#182845');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Woven denim diagonal texture
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1.2;
      for (let i = -height; i < width + height; i += 10) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i - height, height);
        ctx.stroke();
      }

      // Double gold jeans topstitching
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 6]);
      roundedRectPath(ctx, 14, 14, width - 28, height - 28, 12);
      ctx.stroke();
      ctx.lineWidth = 1.5;
      roundedRectPath(ctx, 21, 21, width - 42, height - 42, 9);
      ctx.stroke();
      ctx.setLineDash([]);

      // 4 metallic brass jeans rivets at corners
      [
        [28, 28],
        [width - 28, 28],
        [28, height - 28],
        [width - 28, height - 28],
      ].forEach(([rx, ry]) => {
        ctx.fillStyle = '#D97706';
        ctx.beginPath();
        ctx.arc(rx, ry, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath();
        ctx.arc(rx - 2, ry - 2, 3, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'neon-racing': {
      ctx.fillStyle = '#09090F';
      ctx.fillRect(0, 0, width, height);

      // Electric racing checkered columns on left & right
      const sq = 14;
      for (let y = 0; y < height; y += sq) {
        for (let col = 0; col < 2; col++) {
          const isAlt = (Math.floor(y / sq) + col) % 2 === 0;
          ctx.fillStyle = isAlt ? '#EC4899' : '#18181B';
          ctx.fillRect(col * sq, y, sq, sq);
          ctx.fillStyle = isAlt ? '#38BDF8' : '#18181B';
          ctx.fillRect(width - (col + 1) * sq, y, sq, sq);
        }
      }

      // Neon border glow
      ctx.strokeStyle = '#EC4899';
      ctx.lineWidth = 3;
      roundedRectPath(ctx, 32, 16, width - 64, height - 32, 12);
      ctx.stroke();
      break;
    }

    case 'manga-pop': {
      // Vibrant pop-art yellow + cyan halftone comic page
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#FEF08A');
      grad.addColorStop(0.5, '#FDE047');
      grad.addColorStop(1, '#BAE6FD');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Halftone comic dots
      ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
      for (let y = 14; y < height; y += 20) {
        for (let x = 14; x < width; x += 20) {
          ctx.beginPath();
          ctx.arc(x, y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 5;
      ctx.strokeRect(12, 12, width - 24, height - 24);
      break;
    }

    case 'coquette-lace': {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, '#FFF5F8');
      grad.addColorStop(1, '#FCE7F3');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Scalloped lace border along all 4 outer edges
      ctx.fillStyle = '#FFFFFF';
      for (let x = 16; x < width; x += 26) {
        ctx.beginPath();
        ctx.arc(x, 12, 13, 0, Math.PI * 2);
        ctx.arc(x, height - 12, 13, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let y = 16; y < height; y += 26) {
        ctx.beginPath();
        ctx.arc(12, y, 13, 0, Math.PI * 2);
        ctx.arc(width - 12, y, 13, 0, Math.PI * 2);
        ctx.fill();
      }

      // Delicate inner pink lace stitch line
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.55)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 5]);
      roundedRectPath(ctx, 26, 26, width - 52, height - 52, 18);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }

    case 'notebook-scrap': {
      ctx.fillStyle = '#FFFDF7';
      ctx.fillRect(0, 0, width, height);

      // Grid lines
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.36)';
      ctx.lineWidth = 1;
      for (let x = 24; x < width; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 24; y < height; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Red school notebook margin line
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(36, 0);
      ctx.lineTo(36, height);
      ctx.stroke();

      // Realistic notebook spiral wire rings along left edge!
      for (let y = 38; y < height - 24; y += 38) {
        // Punched hole
        ctx.fillStyle = '#D6D3D1';
        ctx.beginPath();
        ctx.arc(22, y, 6, 0, Math.PI * 2);
        ctx.fill();
        // Metallic wire ring
        ctx.strokeStyle = '#57534E';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(10, y, 11, -0.6, 0.6);
        ctx.stroke();
      }
      break;
    }

    case 'strawberry-milk': {
      // Soft pink gingham + cute milk polka accents
      ctx.fillStyle = '#FFF5F8';
      ctx.fillRect(0, 0, width, height);
      const tile = 26;
      ctx.fillStyle = 'rgba(249, 168, 212, 0.35)';
      for (let y = 0; y < height; y += tile * 2) ctx.fillRect(0, y, width, tile);
      for (let x = 0; x < width; x += tile * 2) ctx.fillRect(x, 0, tile, height);

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 6;
      roundedRectPath(ctx, 16, 16, width - 32, height - 32, 20);
      ctx.stroke();
      break;
    }

    case 'cow-pastel': {
      ctx.fillStyle = '#FFFBF5';
      ctx.fillRect(0, 0, width, height);

      // Organic chocolate cow-print patches around margins
      const spots = [
        [28, 44, 34, 22, 0.4],
        [width - 30, 56, 36, 24, -0.3],
        [18, height * 0.28, 28, 40, 0.2],
        [width - 18, height * 0.36, 32, 42, -0.4],
        [24, height * 0.62, 34, 28, 0.6],
        [width - 22, height * 0.72, 30, 38, -0.2],
        [68, height - 34, 42, 24, 0.15],
        [width - 76, height - 38, 44, 26, -0.2],
      ];
      ctx.fillStyle = '#5C3A21';
      spots.forEach(([sx, sy, rx, ry, rot]) => {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      break;
    }

    case 'matcha-cafe': {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, '#EDF5E6');
      grad.addColorStop(1, '#CFE3C1');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Cafe ticket cutout notches on left & right sides
      ctx.fillStyle = '#FAF7F2';
      [height * 0.33, height * 0.66].forEach((ny) => {
        ctx.beginPath();
        ctx.arc(0, ny, 14, 0, Math.PI * 2);
        ctx.arc(width, ny, 14, 0, Math.PI * 2);
        ctx.fill();
      });

      ctx.strokeStyle = 'rgba(77, 124, 62, 0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      roundedRectPath(ctx, 20, 20, width - 40, height - 40, 16);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }

    case 'couple-lovemail': {
      ctx.fillStyle = '#FFFDF8';
      ctx.fillRect(0, 0, width, height);

      // Classic red & blue slanted AirMail envelope stripes along all 4 borders!
      const borderT = 16;
      ctx.save();
      // Top & bottom stripes
      for (let x = -20; x < width + 20; x += 40) {
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 16, 0);
        ctx.lineTo(x + 6, borderT);
        ctx.lineTo(x - 10, borderT);
        ctx.fill();

        ctx.fillStyle = '#3B82F6';
        ctx.beginPath();
        ctx.moveTo(x + 20, 0);
        ctx.lineTo(x + 36, 0);
        ctx.lineTo(x + 26, borderT);
        ctx.lineTo(x + 10, borderT);
        ctx.fill();

        // Bottom
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(x, height - borderT, 16, borderT);
        ctx.fillStyle = '#3B82F6';
        ctx.fillRect(x + 20, height - borderT, 16, borderT);
      }
      ctx.restore();

      // Postage stamp top-right
      ctx.fillStyle = '#FFE4E6';
      ctx.strokeStyle = '#E11D48';
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.fillRect(width - 94, 24, 56, 30);
      ctx.strokeRect(width - 94, 24, 56, 30);
      ctx.setLineDash([]);
      ctx.fillStyle = '#E11D48';
      ctx.font = '800 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('LOVE ♥', width - 66, 43);
      break;
    }

    case 'win98-retro': {
      // Classic beveled Windows 98 window shell
      ctx.fillStyle = '#D4D0C8';
      ctx.fillRect(0, 0, width, height);

      // 3D outset highlight/shadow border
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, width - 4, height - 4);
      ctx.strokeStyle = '#404040';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(width - 2, 2);
      ctx.lineTo(width - 2, height - 2);
      ctx.lineTo(2, height - 2);
      ctx.stroke();

      // Blue-to-pink retro Windows 98 titlebar!
      const tbGrad = ctx.createLinearGradient(12, 12, width - 12, 12);
      tbGrad.addColorStop(0, '#0A246A');
      tbGrad.addColorStop(0.65, '#3B82F6');
      tbGrad.addColorStop(1, '#EC4899');
      ctx.fillStyle = tbGrad;
      ctx.fillRect(10, 10, width - 20, 36);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('📸 hynmsnap.exe - Photobooth', 22, 33);

      // Classic [−] [□] [×] buttons
      ['_', '□', '×'].forEach((sym, i) => {
        const bx = width - 92 + i * 26;
        ctx.fillStyle = '#D4D0C8';
        ctx.fillRect(bx, 16, 22, 24);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(bx, 16, 22, 24);
        ctx.fillStyle = '#111827';
        ctx.font = '800 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(sym, bx + 11, 32);
      });

      // Right retro scrollbar
      ctx.fillStyle = '#EBE9E4';
      ctx.fillRect(width - 28, 56, 16, height - 180);
      ctx.fillStyle = '#C0BDB5';
      ctx.fillRect(width - 26, 86, 12, 74);
      break;
    }

    case 'gameboy-pixel': {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#E9D5FF');
      grad.addColorStop(1, '#D8B4FE');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Handheld shell inner dark-screen bezel around all photo slots
      const minX = Math.min(...slots.map((s) => s.x));
      const minY = Math.min(...slots.map((s) => s.y));
      const maxX = Math.max(...slots.map((s) => s.x + s.width));
      const maxY = Math.max(...slots.map((s) => s.y + s.height));
      const bezelX = minX - 18;
      const bezelY = minY - 26;
      const bezelW = maxX - minX + 36;
      const bezelH = maxY - minY + 42;

      roundedRectPath(ctx, bezelX, bezelY, bezelW, bezelH, 18);
      ctx.fillStyle = '#2E1065';
      ctx.fill();

      // Red POWER LED dot on top-left of bezel
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(bezelX + 20, bezelY + 13, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E9D5FF';
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('BATTERY · HYNMSNAP COLOR', bezelX + 32, bezelY + 17);
      break;
    }

    case 'tiktok-fyp': {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#09090B');
      grad.addColorStop(0.5, '#120D16');
      grad.addColorStop(1, '#08171B');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // TikTok cyan & rose dual neon rim accents
      ctx.strokeStyle = 'rgba(37, 244, 238, 0.5)';
      ctx.lineWidth = 2;
      roundedRectPath(ctx, 12, 12, width - 24, height - 24, 16);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(254, 44, 85, 0.5)';
      roundedRectPath(ctx, 16, 16, width - 32, height - 32, 14);
      ctx.stroke();

      // Top "Đang follow | Dành cho bạn" TikTok header
      ctx.font = '700 13px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillText('Đang follow', width / 2 - 58, 36);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('Dành cho bạn', width / 2 + 44, 36);
      ctx.fillRect(width / 2 + 24, 43, 40, 2.5);
      break;
    }

    case 'apple-music-glass': {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#E11D48');
      grad.addColorStop(0.45, '#7E22CE');
      grad.addColorStop(1, '#1E1B4B');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Dreamy glass aurora circles
      const g1 = ctx.createRadialGradient(width * 0.8, height * 0.2, 10, width * 0.8, height * 0.2, 220);
      g1.addColorStop(0, 'rgba(251, 113, 133, 0.55)');
      g1.addColorStop(1, 'rgba(251, 113, 133, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, width, height);

      // Frosted glass card backdrop
      roundedRectPath(ctx, 18, 18, width - 36, height - 36, 22);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '700 12px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(' MUSIC  ·  LOSSLESS', width / 2, 40);
      break;
    }

    case 'cyber-angel': {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#E0F2FE');
      grad.addColorStop(0.45, '#F8FAFC');
      grad.addColorStop(1, '#C7D2FE');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Metallic chrome halo ellipse at top
      ctx.strokeStyle = '#60A5FA';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(width / 2, 34, 86, 12, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Chrome diagonal metallic sheen
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#FFFFFF';
      for (let i = -height; i < width + height; i += 110) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 26, 0);
        ctx.lineTo(i - height + 26, height);
        ctx.lineTo(i - height, height);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      [
        [32, 36, 12],
        [width - 32, 36, 12],
        [24, height * 0.5, 10],
        [width - 24, height * 0.5, 10],
        [44, height - 42, 13],
        [width - 44, height - 42, 13],
      ].forEach(([sx, sy, sr]) => drawFourPointStar(ctx, sx, sy, sr, sr * 0.22, '#3B82F6'));
      break;
    }

    case 'graffiti-street': {
      ctx.fillStyle = '#18181B';
      ctx.fillRect(0, 0, width, height);

      // Caution hazard tape stripes at top & bottom!
      const stripH = 18;
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(0, 0, width, stripH);
      ctx.fillRect(0, height - stripH, width, stripH);
      ctx.fillStyle = '#18181B';
      for (let x = -20; x < width + 20; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 14, 0);
        ctx.lineTo(x + 4, stripH);
        ctx.lineTo(x - 10, stripH);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(x, height - stripH);
        ctx.lineTo(x + 14, height - stripH);
        ctx.lineTo(x + 4, height);
        ctx.lineTo(x - 10, height);
        ctx.fill();
      }

      // Neon lime & orange spray splatters
      const splats = [
        [28, 90, 22, 'rgba(163, 230, 53, 0.35)'],
        [width - 26, height * 0.35, 26, 'rgba(251, 146, 60, 0.32)'],
        [24, height * 0.72, 24, 'rgba(251, 146, 60, 0.3)'],
        [width - 30, height - 90, 28, 'rgba(163, 230, 53, 0.34)'],
      ];
      splats.forEach(([sx, sy, sr, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'cherry-coquette': {
      ctx.fillStyle = '#FFF7F7';
      ctx.fillRect(0, 0, width, height);

      // Delicate red micro-plaid lines
      ctx.strokeStyle = 'rgba(252, 165, 165, 0.38)';
      ctx.lineWidth = 2;
      for (let x = 22; x < width; x += 44) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 22; y < height; y += 44) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      ctx.strokeStyle = '#FCA5A5';
      ctx.lineWidth = 2.5;
      roundedRectPath(ctx, 16, 16, width - 32, height - 32, 20);
      ctx.stroke();
      break;
    }

    case 'cat-paw-cute': {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, '#FFF7ED');
      grad.addColorStop(1, '#FFEDD5');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Cute subtle paw prints along margins
      ctx.font = '18px serif';
      ctx.globalAlpha = 0.6;
      [
        [26, 40],
        [width - 42, 42],
        [20, height * 0.45],
        [width - 36, height * 0.58],
        [32, height - 42],
        [width - 48, height - 42],
      ].forEach(([px, py]) => ctx.fillText('🐾', px, py));
      ctx.globalAlpha = 1;
      break;
    }

    case 'polaroid-sunset': {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, '#FB923C');
      grad.addColorStop(0.45, '#F472B6');
      grad.addColorStop(0.85, '#818CF8');
      grad.addColorStop(1, '#4F46E5');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Glowing golden sun disc near top
      const sun = ctx.createRadialGradient(width / 2, 46, 6, width / 2, 46, 90);
      sun.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
      sun.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, width, 150);

      for (let i = 0; i < 18; i++) {
        const px = ((i * 89 + 17) % (width - 20)) + 10;
        const py = ((i * 131 + 29) % (height - 20)) + 10;
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.arc(px, py, (i % 2) + 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'boarding-pass': {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, width, height);

      // Airline blue top header bar
      ctx.fillStyle = '#0284C7';
      ctx.fillRect(0, 0, width, 54);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 15px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText('✈ HYNMSNAP AIRLINES', 32, 33);
      ctx.textAlign = 'right';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.fillText('BOARDING PASS', width - 32, 33);

      // Ticket stub notches on left & right above footer
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(0, height - 122, 14, 0, Math.PI * 2);
      ctx.arc(width, height - 122, 14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    default: {
      ctx.fillStyle = frame.bgColor;
      ctx.fillRect(0, 0, width, height);
      break;
    }
  }

  ctx.restore();
}

/**
 * FOREGROUND OVERLAYS: Elements that overlap photo edges & corners — THIS is what gives
 * frames authentic Gen Z / Korean Photoism / Purikura depth!
 */
function drawFrameForegroundDecor(ctx, frame, width, height, slots) {
  ctx.save();

  switch (frame.pattern) {
    case 'digicam-rec': {
      const now = new Date();
      const stamp = `'${String(now.getFullYear()).slice(-2)} ${String(now.getMonth() + 1).padStart(2, '0')} ${String(now.getDate()).padStart(2, '0')}`;
      slots.forEach((slot, idx) => {
        const b = 14;
        const pad = 12;
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 2;
        // 4 viewfinder corner brackets inside each photo
        ctx.beginPath();
        // TL
        ctx.moveTo(slot.x + pad, slot.y + pad + b);
        ctx.lineTo(slot.x + pad, slot.y + pad);
        ctx.lineTo(slot.x + pad + b, slot.y + pad);
        // TR
        ctx.moveTo(slot.x + slot.width - pad - b, slot.y + pad);
        ctx.lineTo(slot.x + slot.width - pad, slot.y + pad);
        ctx.lineTo(slot.x + slot.width - pad, slot.y + pad + b);
        // BL
        ctx.moveTo(slot.x + pad, slot.y + slot.height - pad - b);
        ctx.lineTo(slot.x + pad, slot.y + slot.height - pad);
        ctx.lineTo(slot.x + pad + b, slot.y + slot.height - pad);
        // BR
        ctx.moveTo(slot.x + slot.width - pad - b, slot.y + slot.height - pad);
        ctx.lineTo(slot.x + slot.width - pad, slot.y + slot.height - pad);
        ctx.lineTo(slot.x + slot.width - pad, slot.y + slot.height - pad - b);
        ctx.stroke();

        // Retro orange glowing digital timestamp bottom-right of each photo
        ctx.fillStyle = '#FB923C';
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(stamp, slot.x + slot.width - 16, slot.y + slot.height - 16);

        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`ISO400  0${idx + 1}`, slot.x + 18, slot.y + 24);
      });
      break;
    }

    case 'toploader-deco': {
      slots.forEach((slot, idx) => {
        // Glossy corner rhinestones & sparkles overlapping photo edges
        drawFourPointStar(ctx, slot.x + 6, slot.y + 8, 14, 4, '#FFFFFF');
        drawFourPointStar(ctx, slot.x + slot.width - 8, slot.y + slot.height - 8, 12, 3.5, '#F472B6');
        if (idx === 0) {
          drawPillBadge(ctx, slot.x + slot.width - 42, slot.y + 4, 'MY BIAS ♡', '#EC4899', '#FFFFFF', '#FFFFFF', 0.08);
        }
        if (idx === slots.length - 1) {
          drawPillBadge(ctx, slot.x + 48, slot.y + slot.height - 4, '10/10 VISUAL', '#7C3AED', '#FFFFFF', '#FFFFFF', -0.06);
        }
      });
      break;
    }

    case 'vogue-mag': {
      if (slots[0]) {
        drawPillBadge(ctx, slots[0].x + slots[0].width - 48, slots[0].y + 18, 'TRENDSETTER', '#DC2626', '#FFFFFF', null, 0);
      }
      if (slots[slots.length - 1]) {
        drawBarcode(ctx, slots[slots.length - 1].x + 76, slots[slots.length - 1].y + slots[slots.length - 1].height - 34, 22, '#FFFFFF');
      }
      break;
    }

    case 'noel-candycane': {
      // Fluffy snowbanks sitting right on top of each photo border!
      slots.forEach((slot) => {
        ctx.fillStyle = '#FFFFFF';
        for (let sx = slot.x + 14; sx < slot.x + slot.width - 10; sx += 26) {
          const r = 9 + ((sx * 7) % 6);
          ctx.beginPath();
          ctx.arc(sx, slot.y + 2, r, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      drawPillBadge(ctx, width / 2, slots[0].y - 10, '❄ MERRY XMAS ❄', '#DC2626', '#FFF8F3', '#FDE68A', 0);
      break;
    }

    case 'noel-tartan': {
      slots.forEach((slot, idx) => {
        // Holly berries + green leaves at alternating corners
        const cx = idx % 2 === 0 ? slot.x + 6 : slot.x + slot.width - 6;
        const cy = slot.y + 6;
        ctx.fillStyle = '#15803D';
        ctx.beginPath();
        ctx.ellipse(cx - 10, cy + 4, 10, 5, -0.4, 0, Math.PI * 2);
        ctx.ellipse(cx + 10, cy + 4, 10, 5, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
        ctx.arc(cx - 5, cy + 5, 4, 0, Math.PI * 2);
        ctx.arc(cx + 5, cy + 5, 4, 0, Math.PI * 2);
        ctx.fill();
      });
      break;
    }

    case 'noel-snowglobe': {
      slots.forEach((slot, idx) => {
        drawSnowflake(ctx, slot.x + 10, slot.y + 10, 12, '#E0F2FE');
        if (idx % 2 === 1) drawFourPointStar(ctx, slot.x + slot.width - 10, slot.y + 10, 12, 3.5, '#FEF08A');
      });
      break;
    }

    case 'tet-slay-2027': {
      drawPillBadge(ctx, width / 2, slots[0].y - 8, '🧧 TẾT ĐINH MÙI 2027 🧧', '#FACC15', '#991B1B', '#FFFBEB', 0);
      slots.forEach((slot, idx) => {
        drawBlossom(
          ctx,
          idx % 2 === 0 ? slot.x + 8 : slot.x + slot.width - 8,
          slot.y + slot.height - 8,
          12,
          '#FACC15',
          '#DC2626'
        );
      });
      break;
    }

    case 'tet-dao-xuan': {
      slots.forEach((slot, idx) => {
        drawBlossom(ctx, idx % 2 === 0 ? slot.x + 10 : slot.x + slot.width - 10, slot.y + 8, 11, '#FB7185', '#FEF08A');
      });
      break;
    }

    case 'y2k-chrome': {
      slots.forEach((slot, idx) => {
        drawFourPointStar(ctx, slot.x + 8, slot.y + 8, 16, 4, '#FFFFFF');
        drawFourPointStar(ctx, slot.x + slot.width - 8, slot.y + slot.height - 8, 14, 3.5, '#FEF08A');
        if (idx === 0) {
          drawPillBadge(ctx, slot.x + slot.width - 42, slot.y + 2, '★ 2000s', '#1E1B4B', '#FFFFFF', '#FFFFFF', 0.1);
        }
        if (idx === 1 || (slots.length === 2 && idx === 1)) {
          drawPillBadge(ctx, slot.x + 42, slot.y + slot.height - 2, 'SO COOL', '#EC4899', '#FFFFFF', '#FFFFFF', -0.08);
        }
      });
      break;
    }

    case 'leopard-pink': {
      if (slots[0]) {
        drawPillBadge(ctx, slots[0].x + 56, slots[0].y + 2, 'HOT GIRL 💋', '#18181B', '#FF9EC7', '#FFFFFF', -0.08);
      }
      slots.forEach((slot, idx) => {
        if (idx % 2 === 1) {
          drawFourPointStar(ctx, slot.x + slot.width - 6, slot.y + 8, 14, 4, '#FFFFFF');
        }
      });
      break;
    }

    case 'y2k-denim': {
      if (slots[0]) {
        drawPillBadge(ctx, slots[0].x + slots[0].width - 48, slots[0].y + 2, 'EST. 2000', '#FBBF24', '#1E293B', '#FFFFFF', 0.06);
      }
      slots.forEach((slot) => {
        drawFourPointStar(ctx, slot.x + 6, slot.y + slot.height - 6, 11, 3.5, '#E0F2FE');
      });
      break;
    }

    case 'neon-racing': {
      drawPillBadge(ctx, width / 2, slots[0].y - 8, '⚡ NITRO SPEED 99 ⚡', '#EC4899', '#FFFFFF', '#38BDF8', 0);
      break;
    }

    case 'manga-pop': {
      if (slots[0]) {
        drawComicBurst(ctx, slots[0].x + slots[0].width - 14, slots[0].y + 14, 34, 22, 10, '#EF4444', '#111827', 'WOW!', '#FEF08A');
      }
      if (slots.length >= 2) {
        const last = slots[slots.length - 1];
        drawComicBurst(ctx, last.x + 20, last.y + last.height - 14, 34, 22, 10, '#38BDF8', '#111827', 'CUTE!', '#FFFFFF');
      }
      break;
    }

    case 'coquette-lace': {
      // Satin bows tied right on top center of photos!
      slots.forEach((slot, idx) => {
        drawBow(ctx, slot.x + slot.width / 2, slot.y + 2, 16, idx % 2 === 0 ? '#F472B6' : '#18181B', '#FFFFFF');
      });
      break;
    }

    case 'notebook-scrap': {
      // Colorful translucent washi tape crossing corners/tops of every photo
      const tapeColors = [
        'rgba(251, 191, 36, 0.72)',
        'rgba(244, 114, 182, 0.68)',
        'rgba(96, 165, 250, 0.68)',
        'rgba(52, 211, 153, 0.68)',
      ];
      slots.forEach((slot, idx) => {
        ctx.save();
        ctx.translate(slot.x + slot.width / 2, slot.y + 2);
        ctx.rotate(idx % 2 === 0 ? -0.07 : 0.07);
        ctx.fillStyle = tapeColors[idx % tapeColors.length];
        ctx.fillRect(-38, -10, 76, 20);
        ctx.restore();
      });
      if (slots[0]) {
        drawPillBadge(ctx, slots[0].x + slots[0].width - 42, slots[0].y + slots[0].height - 2, 'BESTIE ♡', '#3B82F6', '#FFFFFF', '#FFFFFF', 0.07);
      }
      break;
    }

    case 'strawberry-milk': {
      slots.forEach((slot, idx) => {
        ctx.font = '22px serif';
        ctx.textAlign = 'center';
        ctx.fillText(idx % 2 === 0 ? '🍓' : '🎀', idx % 2 === 0 ? slot.x + 8 : slot.x + slot.width - 8, slot.y + 12);
      });
      break;
    }

    case 'cow-pastel': {
      if (slots[0]) {
        drawPillBadge(ctx, slots[0].x + slots[0].width - 44, slots[0].y + 2, 'MOO ♡', '#78350F', '#FFFBF5', '#FFFFFF', 0.08);
      }
      break;
    }

    case 'matcha-cafe': {
      drawPillBadge(ctx, width / 2, slots[0].y - 8, '🍵 SEOUL MATCHA CLUB', '#4D7C3E', '#FFFFFF', '#FAFDF7', 0);
      break;
    }

    case 'couple-lovemail': {
      // Wax heart seal overlapping bottom-right of last photo
      const last = slots[slots.length - 1];
      if (last) {
        ctx.fillStyle = '#E11D48';
        ctx.beginPath();
        ctx.arc(last.x + last.width - 14, last.y + last.height - 8, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FDA4AF';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '16px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('♥', last.x + last.width - 14, last.y + last.height - 7);
      }
      break;
    }

    case 'tiktok-fyp': {
      // Iconic TikTok right-rail floating action stack on bottom-right photo!
      const last = slots[slots.length - 1];
      if (last) {
        const rx = last.x + last.width - 26;
        const baseY = last.y + last.height - 108;
        const items = [
          ['♥', '1.2M', '#FE2C55'],
          ['💬', '12K', '#FFFFFF'],
          ['🔖', '88K', '#FACC15'],
        ];
        items.forEach(([ic, lbl, col], idx) => {
          const iy = baseY + idx * 36;
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.beginPath();
          ctx.arc(rx, iy, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = col;
          ctx.font = '16px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(ic, rx, iy);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 9px "Be Vietnam Pro", sans-serif';
          ctx.fillText(lbl, rx, iy + 18);
        });
      }
      break;
    }

    case 'cyber-angel': {
      if (slots[0]) {
        drawPillBadge(ctx, width / 2, slots[0].y - 6, '🪽 ANGEL MODE 🪽', '#2563EB', '#FFFFFF', '#FFFFFF', 0);
      }
      slots.forEach((slot, idx) => {
        drawFourPointStar(
          ctx,
          idx % 2 === 0 ? slot.x + 8 : slot.x + slot.width - 8,
          slot.y + slot.height - 8,
          15,
          3.8,
          '#FFFFFF'
        );
      });
      break;
    }

    case 'graffiti-street': {
      if (slots[0]) {
        drawPillBadge(ctx, slots[0].x + 68, slots[0].y + 2, 'CAUTION · SLAY', '#FACC15', '#18181B', '#18181B', -0.06);
      }
      if (slots[slots.length - 1]) {
        const last = slots[slots.length - 1];
        drawPillBadge(ctx, last.x + last.width - 52, last.y + last.height - 2, '🔥 100% FIRE', '#A3E635', '#18181B', '#18181B', 0.06);
      }
      break;
    }

    case 'cherry-coquette': {
      slots.forEach((slot, idx) => {
        drawBow(ctx, idx % 2 === 0 ? slot.x + 14 : slot.x + slot.width - 14, slot.y + 4, 15, '#DC2626', '#FFFFFF');
        ctx.font = '20px serif';
        ctx.textAlign = 'center';
        ctx.fillText('🍒', idx % 2 === 0 ? slot.x + slot.width - 12 : slot.x + 12, slot.y + slot.height - 10);
      });
      break;
    }

    case 'cat-paw-cute': {
      // Cute drawn cat ears popping up on top of the first photo!
      if (slots[0]) {
        const s0 = slots[0];
        const drawEar = (ex, flip) => {
          ctx.save();
          ctx.translate(ex, s0.y + 4);
          ctx.fillStyle = '#FB923C';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-22, 0);
          ctx.lineTo(flip * -6, -30);
          ctx.lineTo(22, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Inner pink ear
          ctx.fillStyle = '#FBCFE8';
          ctx.beginPath();
          ctx.moveTo(-11, -2);
          ctx.lineTo(flip * -4, -18);
          ctx.lineTo(11, -2);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        };
        drawEar(s0.x + 48, 1);
        drawEar(s0.x + s0.width - 48, -1);
      }
      if (slots[slots.length - 1]) {
        const last = slots[slots.length - 1];
        drawPillBadge(ctx, last.x + last.width - 46, last.y + last.height - 2, 'MEOW ♡', '#FB923C', '#FFFFFF', '#FFFFFF', 0.07);
      }
      break;
    }

    case 'polaroid-sunset': {
      if (slots[0]) {
        drawPillBadge(ctx, width / 2, slots[0].y - 8, '🌅 GOLDEN HOUR', '#FFF7ED', '#C2410C', '#FED7AA', 0);
      }
      break;
    }

    case 'boarding-pass': {
      if (slots[0]) {
        drawPillBadge(ctx, slots[0].x + slots[0].width - 48, slots[0].y + 2, 'GATE 26', '#0284C7', '#FFFFFF', '#FFFFFF', 0.05);
      }
      break;
    }

    default:
      break;
  }

  ctx.restore();
}

function drawCoverSource(
  ctx,
  source,
  x,
  y,
  w,
  h,
  radius,
  filterCss,
  borderColor,
  borderWidth,
  zoom = 1,
  beauty = null,
  maxBeautyDim = null
) {
  ctx.save();
  roundedRectPath(ctx, x, y, w, h, radius);
  ctx.clip();

  const dprScale = ctx.getTransform?.().a || 1;
  const maxDim = maxBeautyDim || Math.max(360, Math.min(960, Math.round(Math.max(w, h) * dprScale)));
  const renderSource = beauty ? getBeautifiedSource(source, beauty, maxDim) : source;

  const srcW = renderSource.videoWidth || renderSource.naturalWidth || renderSource.width;
  const srcH = renderSource.videoHeight || renderSource.naturalHeight || renderSource.height;

  if (srcW && srcH) {
    const targetRatio = w / h;
    const srcRatio = srcW / srcH;

    let drawW = w * zoom;
    let drawH = h * zoom;

    if (srcRatio > targetRatio) {
      drawH = h * zoom;
      drawW = drawH * srcRatio;
    } else {
      drawW = w * zoom;
      drawH = drawW / srcRatio;
    }

    const dx = x + (w - drawW) / 2;
    const dy = y + (h - drawH) / 2;

    if (filterCss && filterCss !== 'none') {
      ctx.filter = filterCss;
    }
    ctx.drawImage(renderSource, dx, dy, drawW, drawH);
    ctx.filter = 'none';
  } else {
    ctx.fillStyle = '#E7E5E4';
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();

  if (borderWidth > 0 && borderColor) {
    ctx.save();
    roundedRectPath(ctx, x, y, w, h, radius);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = borderWidth;
    ctx.stroke();
    ctx.restore();
  }
}

function drawFooter(ctx, frame, width, height, caption, showDate, captionFont, hideWatermark = false) {
  ctx.save();
  const now = new Date();
  const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
  const text = (caption || '').trim();

  // === CUSTOM INTERACTIVE-STYLE FOOTERS FOR SIGNATURE GEN Z FRAMES ===
  if (frame.pattern === 'spotify-player') {
    const padX = 48;
    const topY = height - 118;

    // Song title + Green heart
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 20px "Be Vietnam Pro", sans-serif';
    ctx.fillText(text || 'Best Day With You', padX, topY, width - padX * 2 - 36);

    ctx.fillStyle = '#A1A1AA';
    ctx.font = '500 12px "JetBrains Mono", monospace';
    const subSpotify = hideWatermark
      ? showDate
        ? dateStr
        : 'Now Playing'
      : showDate
      ? `${BRAND_NAME} · ${dateStr}`
      : `${BRAND_NAME} studio`;
    ctx.fillText(subSpotify, padX, topY + 20);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#1DB954';
    ctx.font = '22px serif';
    ctx.fillText('♥', width - padX, topY + 6);

    // Progress bar
    const barY = topY + 42;
    const barW = width - padX * 2;
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    roundedRectPath(ctx, padX, barY, barW, 5, 3);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    roundedRectPath(ctx, padX, barY, barW * 0.58, 5, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(padX + barW * 0.58, barY + 2.5, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#A1A1AA';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('01:42', padX, barY + 18);
    ctx.textAlign = 'right';
    ctx.fillText('03:18', width - padX, barY + 18);

    // Player controls
    const ctrlY = barY + 38;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = '700 18px sans-serif';
    ctx.fillText('⏮', width / 2 - 58, ctrlY + 6);
    ctx.fillText('⏭', width / 2 + 58, ctrlY + 6);
    ctx.beginPath();
    ctx.arc(width / 2, ctrlY, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#121212';
    ctx.fillRect(width / 2 - 6, ctrlY - 7, 4, 14);
    ctx.fillRect(width / 2 + 2, ctrlY - 7, 4, 14);

    ctx.restore();
    return;
  }

  if (frame.pattern === 'ig-post') {
    const padX = 48;
    const topY = height - 116;

    // Action icons row
    ctx.textAlign = 'left';
    ctx.font = '24px serif';
    ctx.fillStyle = '#E11D48';
    ctx.fillText('♥', padX, topY);
    ctx.fillStyle = '#111827';
    ctx.font = '20px sans-serif';
    ctx.fillText('💬   ✈', padX + 32, topY - 1);

    ctx.textAlign = 'right';
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#6B7280';
    ctx.fillText(showDate ? dateStr : 'SAVED', width - padX, topY - 2);

    // Caption line
    ctx.textAlign = 'left';
    ctx.fillStyle = '#111827';
    ctx.font = '800 15px "Be Vietnam Pro", sans-serif';
    ctx.fillText(text || '99,999 lượt thích · cute xỉu', padX, topY + 32, width - padX * 2);

    ctx.fillStyle = '#9CA3AF';
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText(hideWatermark ? '#photobooth #genz' : `#${BRAND_NAME} #photobooth #genz`, padX, topY + 56);
    ctx.restore();
    return;
  }

  if (frame.pattern === 'thermal-receipt') {
    const topY = height - 122;
    ctx.strokeStyle = '#71717A';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(36, topY - 8);
    ctx.lineTo(width - 36, topY - 8);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#18181B';
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(text || 'TOTAL: 100% XINH ĐẸP', width / 2, topY + 18, width - 80);

    ctx.fillStyle = '#52525B';
    ctx.font = '600 11px "JetBrains Mono", monospace';
    const receiptSub = hideWatermark
      ? showDate
        ? `${dateStr} · CASH 0 VND`
        : 'THANK YOU'
      : showDate
      ? `${dateStr} · CASH 0 VND · ${BRAND_NAME}`
      : `THANK YOU · ${BRAND_NAME}`;
    ctx.fillText(receiptSub, width / 2, topY + 38);

    drawBarcode(ctx, width / 2, topY + 50, 26, '#18181B');
    ctx.restore();
    return;
  }

  if (frame.pattern === 'win98-retro') {
    const topY = height - 108;
    ctx.fillStyle = '#111827';
    ctx.textAlign = 'center';
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.fillText(text || 'photobooth.exe · OK', width / 2, topY + 6, width - 80);

    // Classic 3D OK & SAVE buttons
    [
      [width / 2 - 66, 'OK'],
      [width / 2 + 66, showDate ? dateStr : 'SAVE'],
    ].forEach(([bx, label]) => {
      ctx.fillStyle = '#D4D0C8';
      ctx.fillRect(bx - 54, topY + 26, 108, 32);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.strokeRect(bx - 54, topY + 26, 108, 32);
      ctx.strokeStyle = '#404040';
      ctx.beginPath();
      ctx.moveTo(bx + 54, topY + 26);
      ctx.lineTo(bx + 54, topY + 58);
      ctx.lineTo(bx - 54, topY + 58);
      ctx.stroke();
      ctx.fillStyle = '#111827';
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillText(label, bx, topY + 46);
    });
    ctx.restore();
    return;
  }

  if (frame.pattern === 'gameboy-pixel') {
    const midY = height - 68;
    const dx = 94;
    ctx.fillStyle = '#3B0764';
    roundedRectPath(ctx, dx - 30, midY - 10, 60, 20, 4);
    ctx.fill();
    roundedRectPath(ctx, dx - 10, midY - 30, 20, 60, 4);
    ctx.fill();

    const ax = width - 78;
    const bx = width - 124;
    [
      [ax, midY - 10, 'A'],
      [bx, midY + 10, 'B'],
    ].forEach(([px, py, lbl]) => {
      ctx.fillStyle = '#DB2777';
      ctx.beginPath();
      ctx.arc(px, py, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, px, py + 1);
    });

    ctx.textAlign = 'center';
    ctx.fillStyle = '#3B0764';
    ctx.font = '800 15px "JetBrains Mono", monospace';
    ctx.fillText(text || 'LEVEL 99 CUTENESS', width / 2, midY - 6, width - 300);
    ctx.fillStyle = '#7E22CE';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    const gbSub = hideWatermark ? (showDate ? dateStr : '') : showDate ? `${dateStr} · ${BRAND_NAME}` : BRAND_NAME;
    if (gbSub) ctx.fillText(gbSub, width / 2, midY + 18);
    ctx.restore();
    return;
  }

  if (frame.pattern === 'tiktok-fyp') {
    const padX = 46;
    const topY = height - 108;

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 17px "Be Vietnam Pro", sans-serif';
    ctx.fillText(text || '@lehuuminhnhut · lên xu hướng ✨', padX, topY, width - padX * 2 - 58);

    ctx.fillStyle = '#25F4EE';
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText(showDate ? `♫ Âm thanh gốc - ${BRAND_NAME} · ${dateStr}` : `♫ Âm thanh gốc - ${BRAND_NAME}`, padX, topY + 26, width - padX * 2 - 58);

    // Spinning vinyl disc icon on bottom-right
    const vx = width - padX - 18;
    const vy = topY + 16;
    ctx.fillStyle = '#27272A';
    ctx.beginPath();
    ctx.arc(vx, vy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FE2C55';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#25F4EE';
    ctx.beginPath();
    ctx.arc(vx, vy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (frame.pattern === 'apple-music-glass') {
    const padX = 48;
    const topY = height - 116;

    // Frosted glass pill bar
    roundedRectPath(ctx, padX - 12, topY - 22, width - (padX - 12) * 2, 100, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 18px "Be Vietnam Pro", sans-serif';
    ctx.fillText(text || 'Favorite Song With You', padX, topY + 4, width - padX * 2 - 44);
    ctx.fillStyle = '#FBCFE8';
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText(showDate ? `${BRAND_NAME} · ${dateStr}` : `${BRAND_NAME} · Lossless`, padX, topY + 24);

    // Mini animated-style equalizer bars on right
    const eqX = width - padX - 24;
    [10, 18, 13, 20].forEach((bh, i) => {
      ctx.fillStyle = '#FB7185';
      roundedRectPath(ctx, eqX + i * 7, topY + 24 - bh, 4, bh, 2);
      ctx.fill();
    });

    // Sleek glowing progress bar
    const barY = topY + 46;
    const barW = width - padX * 2;
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    roundedRectPath(ctx, padX, barY, barW, 5, 3);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    roundedRectPath(ctx, padX, barY, barW * 0.64, 5, 3);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (frame.pattern === 'boarding-pass') {
    const topY = height - 122;
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(22, topY);
    ctx.lineTo(width - 22, topY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 18px "JetBrains Mono", monospace';
    ctx.fillText(text || 'SGN ✈ ICN · SEAT 04A', width / 2, topY + 30, width - 80);

    ctx.fillStyle = '#0284C7';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillText(showDate ? `DATE ${dateStr} · PASSENGER · ${BRAND_NAME}` : `BOARDING PASS · ${BRAND_NAME}`, width / 2, topY + 52);

    drawBarcode(ctx, width / 2, topY + 66, 26, '#0F172A');
    ctx.restore();
    return;
  }

  // === STANDARD ART-DIRECTED FOOTER ===
  const footerCenterY = height - 70;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (text) {
    ctx.fillStyle = frame.textColor;
    if (captionFont === 'serif') {
      ctx.font = 'italic 700 30px "Cormorant Garamond", Georgia, serif';
    } else if (captionFont === 'mono') {
      ctx.font = '700 18px "JetBrains Mono", monospace';
    } else {
      ctx.font = '800 22px "Be Vietnam Pro", sans-serif';
    }
    ctx.fillText(text, width / 2, footerCenterY - 12, width - 88);
  }

  const bottomMeta = hideWatermark
    ? showDate
      ? dateStr
      : ''
    : showDate
    ? `${dateStr}  ·  ${BRAND_NAME}`
    : `made with ${BRAND_NAME}`;

  if (bottomMeta) {
    ctx.fillStyle = frame.subTextColor;
    ctx.globalAlpha = 0.92;
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillText(bottomMeta, width / 2, footerCenterY + 26);
  }
  ctx.restore();
}

function drawStickers(ctx, stickers, width, height) {
  if (!stickers || stickers.length === 0) return;
  stickers.forEach((st) => {
    ctx.save();
    const px = st.x * width;
    const py = st.y * height;
    ctx.translate(px, py);
    ctx.rotate(((st.rotation || 0) * Math.PI) / 180);
    const fontSize = Math.round(54 * (st.scale || 1));
    ctx.font = `${fontSize}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(st.label, 0, 0);
    ctx.restore();
  });
}

export function loadImage(src) {
  if (!src) return Promise.resolve(null);
  if (imageCache.has(src)) {
    return Promise.resolve(imageCache.get(src));
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (imageCache.size > 80) {
        const firstKey = imageCache.keys().next().value;
        imageCache.delete(firstKey);
      }
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Render photobooth strip.
 * - previewMode=true: 1x fast JPEG (~15ms) so mobile UI & scrolling stay 60fps
 * - previewMode=false: 2x Retina PNG for crisp final download
 */
export async function renderPhotoboothStrip(photoUrls, options) {
  const {
    layout,
    frame,
    filter,
    beauty,
    caption,
    showDate,
    captionFont,
    hideWatermark = false,
    stickers,
    previewMode = false,
  } = options;
  const { canvasWidth, canvasHeight, slots } = computeLayoutMetrics(layout);
  const scale = previewMode ? 1 : 2;

  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth * scale;
  canvas.height = canvasHeight * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  drawFrameBackground(ctx, frame, canvasWidth, canvasHeight, slots);

  const loadedImages = await Promise.all(
    slots.map((_, idx) => (photoUrls[idx] ? loadImage(photoUrls[idx]) : Promise.resolve(null)))
  );

  slots.forEach((slot, idx) => {
    const img = loadedImages[idx];
    if (img) {
      drawCoverSource(
        ctx,
        img,
        slot.x,
        slot.y,
        slot.width,
        slot.height,
        frame.photoRadius,
        filter.css,
        frame.photoBorderColor,
        frame.photoBorderWidth,
        1.0,
        beauty
      );
    }
  });

  drawFrameForegroundDecor(ctx, frame, canvasWidth, canvasHeight, slots);
  drawFooter(ctx, frame, canvasWidth, canvasHeight, caption, showDate, captionFont, hideWatermark);
  drawStickers(ctx, stickers, canvasWidth, canvasHeight);

  return previewMode ? canvas.toDataURL('image/jpeg', 0.88) : canvas.toDataURL('image/png', 1.0);
}

export function pickSupportedVideoMimeType() {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates = [
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return '';
}

/**
 * Generate an authentic real-life Korean Photobooth Behind-The-Scenes Timelapse Video
 * (Photoism / Haru Film / Phototime style):
 * - Full-screen camera view (clean edge-to-edge, natural camera aspect ratio)
 * - Fast-forward posing timelapse (~2.5x speed) leading into each shot
 * - Crisp ~0.8s freeze-frame on each captured photo, then clean cut to the next shot
 */
export async function generateRecapVideo(photoUrls, motionFrames, options, onProgress) {
  const mimeType = pickSupportedVideoMimeType();
  if (mimeType === null) {
    throw new Error('Trình duyệt này chưa hỗ trợ xuất Video Recap. Hãy mở bằng Safari hoặc Chrome nhé!');
  }

  const { layout, filter, beauty } = options;
  const totalSlots = layout?.shots || photoUrls.length;

  const staticImages = await Promise.all(
    Array.from({ length: totalSlots }, (_, idx) => (photoUrls[idx] ? loadImage(photoUrls[idx]).catch(() => null) : Promise.resolve(null)))
  );

  const loadedMotionSequences = await Promise.all(
    Array.from({ length: totalSlots }, async (_, idx) => {
      const seq = motionFrames?.[idx];
      if (!seq || seq.length < 2) return null;
      const imgs = await Promise.all(seq.map((src) => loadImage(src).catch(() => null)));
      const valid = imgs.filter(Boolean);
      return valid.length >= 2 ? valid : null;
    })
  );

  const validShotIndices = [];
  for (let i = 0; i < totalSlots; i++) {
    if (staticImages[i] || loadedMotionSequences[i]) {
      validShotIndices.push(i);
    }
  }
  if (validShotIndices.length === 0) {
    throw new Error('Chưa có ảnh để dựng Video Recap.');
  }

  // Giữ đúng tỉ lệ khung hình gốc của camera (vd: 3:2 / 4:3 ngang hoặc 3:4 dọc trên điện thoại)
  const refImg = staticImages[validShotIndices[0]] || loadedMotionSequences[validShotIndices[0]][0];
  const natW = refImg.naturalWidth || refImg.width || 640;
  const natH = refImg.naturalHeight || refImg.height || 480;
  const rawAspect = Math.max(0.56, Math.min(1.78, natW / natH));

  const maxSide = 840;
  let videoW;
  let videoH;
  if (rawAspect >= 1) {
    videoW = maxSide;
    videoH = Math.round(maxSide / rawAspect);
  } else {
    videoH = maxSide;
    videoW = Math.round(maxSide * rawAspect);
  }
  // Đảm bảo kích thước chẵn để encoder H.264 / MP4 trên mọi máy Android & iOS hoạt động ổn định
  videoW = Math.max(320, Math.round(videoW / 2) * 2);
  videoH = Math.max(320, Math.round(videoH / 2) * 2);

  const canvas = document.createElement('canvas');
  canvas.width = videoW;
  canvas.height = videoH;
  const ctx = canvas.getContext('2d');

  // Offscreen cache canvas để vẽ từng ảnh 1 lần rồi blit mượt 24fps (nhanh gấp 4x trên mobile)
  const frameCacheCanvas = document.createElement('canvas');
  frameCacheCanvas.width = videoW;
  frameCacheCanvas.height = videoH;
  const cacheCtx = frameCacheCanvas.getContext('2d');

  function renderFullFrameToCache(img, zoom = 1.0, beautyMaxDim = 540) {
    cacheCtx.fillStyle = '#0F0F11';
    cacheCtx.fillRect(0, 0, videoW, videoH);
    if (img) {
      drawCoverSource(
        cacheCtx,
        img,
        0,
        0,
        videoW,
        videoH,
        0,
        filter?.css || 'none',
        null,
        0,
        zoom,
        beauty,
        beautyMaxDim
      );
    }

    // Dấu thương hiệu hynmsnap tinh tế nhỏ gọn ở góc phải dưới (không che khung hình)
    cacheCtx.save();
    cacheCtx.font = '700 14px "Be Vietnam Pro", sans-serif';
    cacheCtx.textAlign = 'right';
    cacheCtx.textBaseline = 'bottom';
    cacheCtx.shadowColor = 'rgba(0, 0, 0, 0.42)';
    cacheCtx.shadowBlur = 6;
    cacheCtx.fillStyle = 'rgba(255, 255, 255, 0.52)';
    cacheCtx.fillText(BRAND_NAME, videoW - 14, videoH - 12);
    cacheCtx.restore();
  }

  // Xây dựng kịch bản từng shot chuẩn kiểu Video Timelapse tiệm Hàn:
  // Mỗi tấm: [Tua nhanh cảnh hậu trường ~1.6s - 2.6s] -> [Đứng hình sắc nét ảnh vừa chụp ~0.8s]
  const fps = 24;
  const frameIntervalMs = 1000 / fps;
  const freezeFrames = 19; // ~0.79s freeze-frame chuẩn tiệm Photoism / Haru Film

  const timelineSteps = [];
  for (const idx of validShotIndices) {
    const staticImg = staticImages[idx];
    const seq = loadedMotionSequences[idx];

    if (seq && seq.length >= 2) {
      // Loại frame cuối nếu trùng ảnh chụp chính để chuyển thẳng sang freeze mượt
      const liveSeq = seq.length > 2 ? seq.slice(0, -1) : seq;
      const holdFrames =
        liveSeq.length >= 24 ? 2 : liveSeq.length >= 14 ? 3 : liveSeq.length >= 8 ? 4 : 5;

      for (const frameImg of liveSeq) {
        timelineSteps.push({
          type: 'timelapse',
          img: frameImg,
          zoom: 1.0,
          beautyMaxDim: 480,
          durationFrames: holdFrames,
        });
      }
    } else if (staticImg) {
      // Fallback đẹp cho ảnh tải từ thư viện (không có cảnh hậu trường camera)
      const motionSteps = 26;
      for (let m = 0; m < motionSteps; m++) {
        const t = m / Math.max(1, motionSteps - 1);
        const easeOut = 1 - Math.pow(1 - t, 2);
        timelineSteps.push({
          type: 'still-motion',
          img: staticImg,
          zoom: 1.06 - easeOut * 0.06,
          beautyMaxDim: 680,
          durationFrames: 1,
        });
      }
    }

    // Freeze-frame sắc nét trên ảnh chụp cuối cùng
    const finalFreezeImg = staticImg || (seq ? seq[seq.length - 1] : null);
    if (finalFreezeImg) {
      timelineSteps.push({
        type: 'freeze',
        img: finalFreezeImg,
        zoom: 1.0,
        beautyMaxDim: 760,
        durationFrames: freezeFrames,
      });
    }
  }

  const totalFrames = timelineSteps.reduce((sum, step) => sum + step.durationFrames, 0);

  const stream = canvas.captureStream(fps);
  const recorderOptions = mimeType ? { mimeType, videoBitsPerSecond: 2_800_000 } : { videoBitsPerSecond: 2_800_000 };
  const recorder = new MediaRecorder(stream, recorderOptions);
  const chunks = [];

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const recordingPromise = new Promise((resolve, reject) => {
    recorder.onstop = () => {
      const actualType = recorder.mimeType || mimeType || 'video/webm';
      const blob = new Blob(chunks, { type: actualType });
      const ext = actualType.includes('mp4') ? 'mp4' : 'webm';
      resolve({ blob, url: URL.createObjectURL(blob), ext, mimeType: actualType });
    };
    recorder.onerror = (err) => reject(err);
  });

  recorder.start();

  let renderedFrames = 0;
  for (const step of timelineSteps) {
    renderFullFrameToCache(step.img, step.zoom, step.beautyMaxDim);

    for (let k = 0; k < step.durationFrames; k++) {
      ctx.drawImage(frameCacheCanvas, 0, 0);
      renderedFrames += 1;
      onProgress?.(Math.min(99, Math.round((renderedFrames / totalFrames) * 100)));
      await new Promise((r) => setTimeout(r, frameIntervalMs));
    }
  }

  onProgress?.(100);
  recorder.stop();
  return recordingPromise;
}
