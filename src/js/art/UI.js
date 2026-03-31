import COLORS from './Colors.js';

class UI {

  // ── Helper: outlined text ──────────────────────────────────────────
  static drawText(ctx, text, x, y, font, size, color, outline = true) {
    ctx.save();
    ctx.font = `${size}px ${font}`;
    ctx.fillStyle = color;
    if (outline) {
      ctx.strokeStyle = '#1A1A1A';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.strokeText(text, x, y);
    }
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  // ── Rounded rectangle utility ──────────────────────────────────────
  static _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // ── easeOutBack helper ─────────────────────────────────────────────
  static _easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  // ── Button ─────────────────────────────────────────────────────────
  static drawButton(ctx, x, y, width, height, text, state = 'normal') {
    ctx.save();

    let cx = x + width / 2;
    let cy = y + height / 2;
    let scale = 1;

    if (state === 'hover') {
      scale = 1.05;
      ctx.shadowColor = 'rgba(139, 95, 208, 0.6)';
      ctx.shadowBlur = 8;
    } else if (state === 'pressed') {
      scale = 0.95;
    }

    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.translate(-cx, -cy);

    // Background
    UI._roundRect(ctx, x, y, width, height, 8);

    if (state === 'pressed') {
      ctx.fillStyle = '#5A2E90';
    } else {
      const grad = ctx.createLinearGradient(x, y, x, y + height);
      if (state === 'hover') {
        grad.addColorStop(0, '#A070E0');
        grad.addColorStop(1, '#8B5FD0');
      } else {
        grad.addColorStop(0, '#8B5FD0');
        grad.addColorStop(1, '#6B3FA0');
      }
      ctx.fillStyle = grad;
    }
    ctx.fill();

    // Border
    ctx.strokeStyle = '#2D1B4E';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Text
    ctx.font = '18px "Fredoka One"';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F5F0E8';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 1;
    ctx.fillText(text, cx, cy);

    ctx.restore();

    return { x, y, w: width, h: height };
  }

  // ── Boss Intro Banner ──────────────────────────────────────────────
  static drawBossIntroBanner(ctx, bossName, subtitle, progress) {
    const cw = ctx.canvas.width;
    const ch = ctx.canvas.height;

    ctx.save();

    // Phase calculations
    const overlayAlpha = Math.min(1, progress / 0.3) * 0.7;
    const nameT = progress < 0.3 ? 0 : Math.min(1, (progress - 0.3) / 0.3);
    const subT = progress < 0.6 ? 0 : Math.min(1, (progress - 0.6) / 0.2);

    // Overlay
    ctx.fillStyle = `rgba(0, 0, 0, ${overlayAlpha})`;
    ctx.fillRect(0, 0, cw, ch);

    // Banner background
    const bannerH = 120;
    const bannerY = (ch - bannerH) / 2;
    ctx.fillStyle = '#1A1A1A';
    ctx.fillRect(0, bannerY, cw, bannerH);

    // Boss name
    if (nameT > 0) {
      const nameScale = 2 - UI._easeOutBack(nameT);
      const nameCx = cw / 2;
      const nameCy = bannerY + bannerH / 2 - 10;

      ctx.save();
      ctx.translate(nameCx, nameCy);
      ctx.scale(nameScale, nameScale);
      ctx.translate(-nameCx, -nameCy);

      ctx.font = '48px "Bangers"';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.strokeText(bossName, nameCx, nameCy);
      ctx.fillStyle = '#E63946';
      ctx.fillText(bossName, nameCx, nameCy);

      ctx.restore();

      // Decorative lines with diamond ends
      const textMetrics = ctx.measureText(bossName);
      // Re-measure with correct font
      ctx.save();
      ctx.font = '48px "Bangers"';
      const tw = ctx.measureText(bossName).width;
      ctx.restore();

      const lineY = bannerY + bannerH / 2 - 10;
      const gap = 20;
      ctx.strokeStyle = '#E63946';
      ctx.lineWidth = 2;

      // Left line
      const leftLineEnd = cw / 2 - tw / 2 - gap;
      if (leftLineEnd > 0) {
        ctx.beginPath();
        ctx.moveTo(0, lineY);
        ctx.lineTo(leftLineEnd, lineY);
        ctx.stroke();
        // Diamond
        UI._drawDiamond(ctx, leftLineEnd, lineY, 6, '#E63946');
      }

      // Right line
      const rightLineStart = cw / 2 + tw / 2 + gap;
      if (rightLineStart < cw) {
        ctx.beginPath();
        ctx.moveTo(rightLineStart, lineY);
        ctx.lineTo(cw, lineY);
        ctx.stroke();
        // Diamond
        UI._drawDiamond(ctx, rightLineStart, lineY, 6, '#E63946');
      }
    }

    // Subtitle
    if (subT > 0) {
      ctx.globalAlpha = subT;
      ctx.font = '14px "Press Start 2P"';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.fillText(subtitle, cw / 2, bannerY + bannerH / 2 + 30);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  // ── Diamond shape helper ───────────────────────────────────────────
  static _drawDiamond(ctx, x, y, size, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size, y);
    ctx.moveTo(x, y + size);
    ctx.lineTo(x - size, y);
    ctx.closePath();
    // Use a proper diamond path
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x, y + size);
    ctx.lineTo(x - size, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ── Damage Number ──────────────────────────────────────────────────
  static drawDamageNumber(ctx, x, y, text, type, progress) {
    ctx.save();

    // Color and size by type
    let color = '#FFFFFF';
    let size = 24;
    switch (type) {
      case 'player':
        color = '#E63946';
        break;
      case 'critical':
        color = '#FF6B35';
        size = 36;
        break;
      case 'heal':
        color = '#4CAF50';
        break;
      default:
        color = '#FFFFFF';
        break;
    }

    // Seeded horizontal drift based on position
    const seed = ((x * 7 + y * 13) % 20) - 10;
    const drawX = x + seed * progress;
    const drawY = y - progress * 30;

    // Scale pop: 1.3 -> 1.0
    const scale = 1 + 0.3 * (1 - progress);
    const alpha = 1 - progress;

    ctx.globalAlpha = Math.max(0, alpha);
    ctx.translate(drawX, drawY);
    ctx.scale(scale, scale);
    ctx.translate(-drawX, -drawY);

    ctx.font = `${size}px "Bangers"`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Outline
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.strokeText(text, drawX, drawY);

    // Fill
    ctx.fillStyle = color;
    ctx.fillText(text, drawX, drawY);

    ctx.restore();
  }

  // ── Dialogue Box ───────────────────────────────────────────────────
  static drawDialogueBox(ctx, speaker, text, progress, portrait = null) {
    const cw = ctx.canvas.width;
    const ch = ctx.canvas.height;

    ctx.save();

    const boxW = cw * 0.7;
    const padding = 16;
    const fontSize = 14;
    const lineHeight = 20;
    const minH = 80;

    // Calculate text area width (account for portrait)
    const portraitSpace = portrait ? 60 : 0;
    const textAreaW = boxW - padding * 2 - portraitSpace;

    // Measure wrapped text height
    ctx.font = `${fontSize}px "Press Start 2P"`;
    const visibleText = text.substring(0, Math.floor(text.length * progress));
    const lines = UI._wrapText(ctx, text, textAreaW);
    const textH = lines.length * lineHeight;
    const boxH = Math.max(minH, textH + padding * 2);

    const boxX = (cw - boxW) / 2;
    const boxY = ch - boxH - 20;

    // Outer box
    UI._roundRect(ctx, boxX, boxY, boxW, boxH, 12);
    ctx.fillStyle = '#FFF8E7';
    ctx.fill();
    ctx.strokeStyle = '#8B6914';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner border
    UI._roundRect(ctx, boxX + 4, boxY + 4, boxW - 8, boxH - 8, 8);
    ctx.strokeStyle = '#D4A76A';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Speaker tab
    if (speaker) {
      const tabW = 80;
      const tabH = 20;
      const tabX = boxX + 16;
      const tabY = boxY - tabH;
      UI._roundRect(ctx, tabX, tabY, tabW, tabH, 4);
      ctx.fillStyle = '#8B6914';
      ctx.fill();

      ctx.font = '12px "Fredoka One"';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFF8E7';
      ctx.fillText(speaker, tabX + tabW / 2, tabY + tabH / 2);
    }

    // Portrait
    let textOffsetX = 0;
    if (portrait) {
      const pX = boxX + padding;
      const pY = boxY + padding;
      ctx.strokeStyle = '#8B6914';
      ctx.lineWidth = 2;
      ctx.strokeRect(pX, pY, 48, 48);
      // Draw portrait image if it's an Image/Canvas, otherwise placeholder
      if (portrait instanceof Image || portrait instanceof HTMLCanvasElement) {
        ctx.drawImage(portrait, pX, pY, 48, 48);
      } else {
        ctx.fillStyle = '#D4A76A';
        ctx.fillRect(pX + 1, pY + 1, 46, 46);
      }
      textOffsetX = 60;
    }

    // Typewriter text
    ctx.font = `${fontSize}px "Press Start 2P"`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#1A1A1A';

    const visibleLines = UI._wrapText(ctx, visibleText, textAreaW);
    const textX = boxX + padding + textOffsetX;
    const textY = boxY + padding;
    for (let i = 0; i < visibleLines.length; i++) {
      ctx.fillText(visibleLines[i], textX, textY + i * lineHeight);
    }

    // Blinking continue arrow (only when fully revealed)
    if (progress >= 1) {
      const now = Date.now();
      const bob = Math.sin((now % 600) / 600 * Math.PI * 2) * 2;
      const arrowX = boxX + boxW - padding - 8;
      const arrowY = boxY + boxH - padding - 4 + bob;

      ctx.fillStyle = '#8B6914';
      ctx.beginPath();
      ctx.moveTo(arrowX, arrowY);
      ctx.lineTo(arrowX + 8, arrowY);
      ctx.lineTo(arrowX + 4, arrowY + 8);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  // ── Text wrapping helper ───────────────────────────────────────────
  static _wrapText(ctx, text, maxWidth) {
    const words = text.split(' ');
    const lines = [];
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? currentLine + ' ' + word : word;
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) {
      lines.push(currentLine);
    }
    return lines.length ? lines : [''];
  }

  // ── Menu Background ────────────────────────────────────────────────
  static drawMenuBackground(ctx) {
    const cw = ctx.canvas.width;
    const ch = ctx.canvas.height;

    ctx.save();

    // Radial gradient background
    const grad = ctx.createRadialGradient(cw / 2, ch / 2, 0, cw / 2, ch / 2, Math.max(cw, ch) * 0.6);
    grad.addColorStop(0, '#3D2B6E');
    grad.addColorStop(1, '#2D1B4E');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    // Floating particle dots
    const now = Date.now() / 1000;
    const particleCount = 30;
    for (let i = 0; i < particleCount; i++) {
      const seed = i * 137.508; // golden angle
      const px = ((seed * 7.3 + now * 10 * ((i % 3) + 1)) % cw + cw) % cw;
      const py = ((seed * 3.7 + now * 8 * ((i % 2) + 1)) % ch + ch) % ch;
      const radius = 1 + (i % 3);
      const alpha = 0.15 + 0.15 * Math.sin(now * 2 + i);

      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(224, 170, 255, ${alpha})`;
      ctx.fill();
    }

    ctx.restore();
  }

  // ── Boss Health Bar ────────────────────────────────────────────────
  static drawBossHealthBar(ctx, hp, maxHp, bossName) {
    const cw = ctx.canvas.width;
    const ch = ctx.canvas.height;

    ctx.save();

    const barW = 300;
    const barH = 12;
    const barX = (cw - barW) / 2;
    const barY = ch - barH - 16;

    // Background
    ctx.fillStyle = '#1A1A1A';
    ctx.fillRect(barX, barY, barW, barH);
    ctx.strokeStyle = '#666666';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, barY, barW, barH);

    // Health fill
    const ratio = Math.max(0, Math.min(1, hp / maxHp));
    if (ratio > 0) {
      const hpGrad = ctx.createLinearGradient(barX, barY, barX + barW * ratio, barY);
      hpGrad.addColorStop(0, '#E63946');
      hpGrad.addColorStop(1, '#FF6B35');
      ctx.fillStyle = hpGrad;
      ctx.fillRect(barX, barY, barW * ratio, barH);
    }

    // Boss name above
    ctx.font = '12px "Fredoka One"';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = '#F5F0E8';
    ctx.fillText(bossName, cw / 2, barY - 4);

    ctx.restore();
  }
}

export default UI;
