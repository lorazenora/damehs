import COLORS from './Colors.js';

const LETTER_COLORS = [
  COLORS.logo.D, COLORS.logo.A, COLORS.logo.M,
  COLORS.logo.E, COLORS.logo.H, COLORS.logo.S
];
const LETTERS = ['D', 'A', 'M', 'E', 'H', 'S'];
const OUTLINE_COLOR = '#1A1A1A';
const SHADOW_COLOR = 'rgba(0,0,0,0.25)';
const SUBTITLE_COLOR = COLORS.ui.menuText;
const TITLE_FONT = '"Fredoka One", "Trebuchet MS", sans-serif';

// Easing: easeOutBounce for entrance animation
function easeOutBounce(t) {
  if (t < 1 / 2.75) return 7.5625 * t * t;
  if (t < 2 / 2.75) { t -= 1.5 / 2.75; return 7.5625 * t * t + 0.75; }
  if (t < 2.5 / 2.75) { t -= 2.25 / 2.75; return 7.5625 * t * t + 0.9375; }
  t -= 2.625 / 2.75;
  return 7.5625 * t * t + 0.984375;
}

// Clamp helper
function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

class Logo {
  constructor() {
    // Entrance state: time (ms) when logo first started rendering
    this._entranceStart = -1;
    this._entranceDuration = 1800; // total entrance ms
  }

  // ----------------------------------------------------------------
  //  CONCEPT A  -  "The Blobby Blockbuster" (menu logo)
  // ----------------------------------------------------------------
  drawMenuLogo(ctx, x, y, scale, time) {
    const s = scale;
    const letterW = 52 * s;
    const gap = 8 * s;
    const totalW = LETTERS.length * letterW + (LETTERS.length - 1) * gap;
    const startX = x - totalW / 2;

    // Entrance tracking
    if (this._entranceStart < 0) this._entranceStart = time;
    const elapsed = time - this._entranceStart;

    ctx.save();

    // --- Draw each letter ---
    for (let i = 0; i < LETTERS.length; i++) {
      const phase = (i * Math.PI) / 3;

      // Per-letter entrance: staggered drop-in with bounce
      const dropDelay = i * 120; // ms between each letter
      const dropT = clamp((elapsed - dropDelay) / 600, 0, 1);
      const bounceFactor = easeOutBounce(dropT);
      const entranceY = (1 - bounceFactor) * -120 * s;

      // Bob animation (only after entrance settles)
      const bobAmount = 4 * s;
      const heightJitter = [0, 3, -2, 4, -1, 2][i] * s;
      const bob = Math.sin(time * 0.003 + phase) * bobAmount;

      const lx = startX + i * (letterW + gap);
      const ly = y + bob + heightJitter + entranceY;
      const lh = (58 + [0, 4, -3, 2, -4, 3][i]) * s;
      const radius = 8 * s;

      // Shadow shifts with bob
      const shadowOx = 3 * s;
      const shadowOy = (3 + bob * 0.3) * s;

      // --- Drop shadow ---
      this._roundRect(ctx, lx + shadowOx, ly + shadowOy, letterW, lh, radius);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fill();

      // --- Outline (thick) ---
      const outPad = 3 * s;
      this._roundRect(ctx, lx - outPad, ly - outPad, letterW + outPad * 2, lh + outPad * 2, radius + outPad);
      ctx.fillStyle = OUTLINE_COLOR;
      ctx.fill();

      // --- Colored block ---
      this._roundRect(ctx, lx, ly, letterW, lh, radius);
      ctx.fillStyle = LETTER_COLORS[i];
      ctx.fill();

      // --- Specular highlight on top half ---
      ctx.save();
      this._roundRect(ctx, lx, ly, letterW, lh, radius);
      ctx.clip();
      const hlGrad = ctx.createLinearGradient(lx, ly, lx, ly + lh * 0.5);
      hlGrad.addColorStop(0, 'rgba(255,255,255,0.35)');
      hlGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = hlGrad;
      ctx.fillRect(lx, ly, letterW, lh * 0.5);
      ctx.restore();

      // --- Letter glyph ---
      ctx.save();
      ctx.font = `bold ${(34 * s)}px ${TITLE_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Text shadow/outline
      ctx.lineWidth = 4 * s;
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineJoin = 'round';
      ctx.strokeText(LETTERS[i], lx + letterW / 2, ly + lh / 2);

      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(LETTERS[i], lx + letterW / 2, ly + lh / 2);
      ctx.restore();

      // --- "A" blob legs ---
      if (i === 1) {
        this._drawBlobLegs(ctx, lx, ly, letterW, lh, s, time);
      }
    }

    // --- Subtitle: "SAVE YOUR VILLAGE" ---
    const subDelay = LETTERS.length * 120 + 300;
    const subAlpha = clamp((elapsed - subDelay) / 500, 0, 1);
    if (subAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = subAlpha;
      const subSize = Math.max(8, Math.round(10 * s));
      ctx.font = `${subSize}px "Press Start 2P", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      // Subtle glow
      ctx.shadowColor = SUBTITLE_COLOR;
      ctx.shadowBlur = 6 * s;

      ctx.fillStyle = SUBTITLE_COLOR;
      ctx.fillText('SAVE YOUR VILLAGE', x, y + 70 * s);
      ctx.restore();
    }

    ctx.restore();
  }

  // ----------------------------------------------------------------
  //  CONCEPT C  -  "The Brain Split" (title screen dramatic)
  // ----------------------------------------------------------------
  drawTitleLogo(ctx, x, y, scale, time) {
    const s = scale;
    const letterW = 64 * s;
    const gap = 10 * s;
    const brainGap = 80 * s; // space for the brain in the middle
    const lh = 68 * s;
    const radius = 10 * s;

    const leftLetters = ['D', 'A', 'M'];
    const rightLetters = ['E', 'H', 'S'];

    // Entrance
    if (this._entranceStart < 0) this._entranceStart = time;
    const elapsed = time - this._entranceStart;

    ctx.save();

    // --- "DAM" on left side ---
    const leftTotalW = leftLetters.length * letterW + (leftLetters.length - 1) * gap;
    const leftStartX = x - brainGap / 2 - leftTotalW;

    for (let i = 0; i < leftLetters.length; i++) {
      const dropDelay = i * 140;
      const dropT = clamp((elapsed - dropDelay) / 700, 0, 1);
      const entranceX = (1 - easeOutBounce(dropT)) * -200 * s;

      const lx = leftStartX + i * (letterW + gap) + entranceX;
      const ly = y;

      this._drawTitleLetter(ctx, leftLetters[i], lx, ly, letterW, lh, radius, s, time);
    }

    // --- "EHS" on right side ---
    const rightStartX = x + brainGap / 2;

    for (let i = 0; i < rightLetters.length; i++) {
      const dropDelay = (i + 3) * 140;
      const dropT = clamp((elapsed - dropDelay) / 700, 0, 1);
      const entranceX = (1 - easeOutBounce(dropT)) * 200 * s;

      const lx = rightStartX + i * (letterW + gap) + entranceX;
      const ly = y;

      this._drawTitleLetter(ctx, rightLetters[i], lx, ly, letterW, lh, radius, s, time);
    }

    // --- Evil Brain in the gap ---
    const brainDelay = 800;
    const brainAlpha = clamp((elapsed - brainDelay) / 600, 0, 1);
    if (brainAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = brainAlpha;
      this._drawEvilBrain(ctx, x, y + lh / 2, brainGap * 0.42, s, time);
      ctx.restore();
    }

    ctx.restore();
  }

  // ----------------------------------------------------------------
  //  Mini Logo  -  HUD corner version
  // ----------------------------------------------------------------
  drawMiniLogo(ctx, x, y, time) {
    const s = 0.45;
    const letterW = 52 * s;
    const gap = 4 * s;
    const totalW = LETTERS.length * letterW + (LETTERS.length - 1) * gap;
    const startX = x;

    ctx.save();
    for (let i = 0; i < LETTERS.length; i++) {
      const phase = (i * Math.PI) / 3;
      const bob = Math.sin(time * 0.003 + phase) * 1.5;
      const lx = startX + i * (letterW + gap);
      const ly = y + bob;
      const lh = 26;
      const radius = 4;

      // Outline
      const outPad = 1.5;
      this._roundRect(ctx, lx - outPad, ly - outPad, letterW + outPad * 2, lh + outPad * 2, radius + outPad);
      ctx.fillStyle = OUTLINE_COLOR;
      ctx.fill();

      // Color block
      this._roundRect(ctx, lx, ly, letterW, lh, radius);
      ctx.fillStyle = LETTER_COLORS[i];
      ctx.fill();

      // Letter
      ctx.font = `bold 16px ${TITLE_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 2;
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineJoin = 'round';
      ctx.strokeText(LETTERS[i], lx + letterW / 2, ly + lh / 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(LETTERS[i], lx + letterW / 2, ly + lh / 2);
    }
    ctx.restore();
  }

  // ----------------------------------------------------------------
  //  Reset entrance so it replays on next draw
  // ----------------------------------------------------------------
  resetEntrance() {
    this._entranceStart = -1;
  }

  // ================================================================
  //  PRIVATE HELPERS
  // ================================================================

  /**
   * Draw the "A"'s dangling blob legs with pendulum swing.
   */
  _drawBlobLegs(ctx, lx, ly, letterW, lh, s, time) {
    const legLen = 14 * s;
    const legW = 5 * s;
    const footR = 3 * s;

    // Two legs, offset from center
    const offsets = [-8 * s, 8 * s];
    ctx.save();
    for (let li = 0; li < 2; li++) {
      const swing = Math.sin(time * 0.004 + li * Math.PI * 0.7) * 0.35; // radians
      const baseX = lx + letterW / 2 + offsets[li];
      const baseY = ly + lh - 2 * s; // attach at bottom of A block

      ctx.save();
      ctx.translate(baseX, baseY);
      ctx.rotate(swing);

      // Leg (rounded rectangle-ish)
      ctx.beginPath();
      ctx.moveTo(-legW / 2, 0);
      ctx.lineTo(-legW / 2, legLen);
      ctx.arc(0, legLen, footR, Math.PI, 0, false); // foot
      ctx.lineTo(legW / 2, 0);
      ctx.closePath();

      ctx.fillStyle = COLORS.player.legs;
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 2 * s;
      ctx.lineJoin = 'round';
      ctx.fill();
      ctx.stroke();

      // Shoe highlight
      ctx.beginPath();
      ctx.arc(0, legLen, footR * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.player.legsShadow;
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();
  }

  /**
   * Draw a single title-screen letter (white w/ outline).
   */
  _drawTitleLetter(ctx, letter, lx, ly, letterW, lh, radius, s, time) {
    // Subtle breathing
    const breathe = Math.sin(time * 0.002) * 1.5 * s;

    const drawY = ly + breathe;

    // Shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 12 * s;
    ctx.shadowOffsetX = 4 * s;
    ctx.shadowOffsetY = 4 * s;

    // Outline block
    const outPad = 3 * s;
    this._roundRect(ctx, lx - outPad, drawY - outPad, letterW + outPad * 2, lh + outPad * 2, radius + outPad);
    ctx.fillStyle = OUTLINE_COLOR;
    ctx.fill();
    ctx.restore();

    // Main block
    this._roundRect(ctx, lx, drawY, letterW, lh, radius);
    ctx.fillStyle = COLORS.ui.menuText; // #F5F0E8
    ctx.fill();

    // Inner highlight
    ctx.save();
    this._roundRect(ctx, lx, drawY, letterW, lh, radius);
    ctx.clip();
    const hlGrad = ctx.createLinearGradient(lx, drawY, lx, drawY + lh * 0.4);
    hlGrad.addColorStop(0, 'rgba(255,255,255,0.5)');
    hlGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hlGrad;
    ctx.fillRect(lx, drawY, letterW, lh * 0.4);
    ctx.restore();

    // Letter text
    ctx.save();
    ctx.font = `bold ${40 * s}px ${TITLE_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3 * s;
    ctx.strokeStyle = '#12091F';
    ctx.lineJoin = 'round';
    ctx.strokeText(letter, lx + letterW / 2, drawY + lh / 2);
    ctx.fillStyle = '#24123C';
    ctx.fillText(letter, lx + letterW / 2, drawY + lh / 2);
    ctx.restore();
  }

  /**
   * The Evil Brain with glowing crack.
   */
  _drawEvilBrain(ctx, cx, cy, radius, s, time) {
    const r = radius;

    // Slow rotation
    const rot = Math.sin(time * 0.001) * 0.08;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);

    // --- Brain body (two hemispheres with a crack) ---
    // Outer glow
    ctx.shadowColor = COLORS.brainFortress.neuronPulse;
    ctx.shadowBlur = 20 * s + Math.sin(time * 0.005) * 8 * s;

    // Left hemisphere
    ctx.beginPath();
    ctx.ellipse(-r * 0.15, 0, r * 0.72, r * 0.88, 0, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.bosses.evilBrain.body;
    ctx.fill();
    ctx.strokeStyle = COLORS.bosses.evilBrain.outline;
    ctx.lineWidth = 3 * s;
    ctx.stroke();

    // Right hemisphere
    ctx.beginPath();
    ctx.ellipse(r * 0.15, 0, r * 0.72, r * 0.88, 0, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.bosses.evilBrain.body;
    ctx.fill();
    ctx.strokeStyle = COLORS.bosses.evilBrain.outline;
    ctx.lineWidth = 3 * s;
    ctx.stroke();

    ctx.shadowBlur = 0;

    // Brain folds (sulci) -- left
    ctx.strokeStyle = COLORS.bosses.evilBrain.dark;
    ctx.lineWidth = 2 * s;
    ctx.lineCap = 'round';
    this._brainFold(ctx, -r * 0.4, -r * 0.25, r * 0.3, -0.3);
    this._brainFold(ctx, -r * 0.35, r * 0.15, r * 0.25, 0.2);
    this._brainFold(ctx, -r * 0.5, r * 0.0, r * 0.15, -0.5);

    // Brain folds -- right
    this._brainFold(ctx, r * 0.2, -r * 0.3, r * 0.3, 0.25);
    this._brainFold(ctx, r * 0.25, r * 0.1, r * 0.28, -0.15);
    this._brainFold(ctx, r * 0.45, -r * 0.05, r * 0.15, 0.4);

    // Highlight on top
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.35, r * 0.38, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.bosses.evilBrain.highlight + '55';
    ctx.fill();

    // --- THE CRACK ---
    const crackPulse = 0.6 + Math.sin(time * 0.006) * 0.4; // 0.2 to 1.0

    // Crack glow (broad)
    ctx.save();
    ctx.shadowColor = COLORS.ui.gold;
    ctx.shadowBlur = 18 * s * crackPulse;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.85);
    ctx.lineTo(-r * 0.06, -r * 0.5);
    ctx.lineTo(r * 0.08, -r * 0.2);
    ctx.lineTo(-r * 0.04, r * 0.15);
    ctx.lineTo(r * 0.05, r * 0.45);
    ctx.lineTo(0, r * 0.85);
    ctx.strokeStyle = COLORS.ui.gold;
    ctx.lineWidth = (4 + crackPulse * 3) * s;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();

    // Crack core (bright white line)
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.85);
    ctx.lineTo(-r * 0.06, -r * 0.5);
    ctx.lineTo(r * 0.08, -r * 0.2);
    ctx.lineTo(-r * 0.04, r * 0.15);
    ctx.lineTo(r * 0.05, r * 0.45);
    ctx.lineTo(0, r * 0.85);
    ctx.strokeStyle = `rgba(255,255,255,${0.7 + crackPulse * 0.3})`;
    ctx.lineWidth = 2 * s;
    ctx.stroke();

    // Light spill particles from crack
    const particleCount = 5;
    for (let p = 0; p < particleCount; p++) {
      const pt = (time * 0.002 + p * 1.3) % 3;
      if (pt > 1) continue; // only show part of the time
      const py = -r * 0.8 + (r * 1.6 * ((time * 0.0005 + p * 0.2) % 1));
      const px = Math.sin(time * 0.003 + p * 2.1) * r * 0.15;
      const pAlpha = (1 - pt) * crackPulse * 0.6;
      const pRad = (2 + pt * 3) * s;
      ctx.beginPath();
      ctx.arc(px, py, pRad, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,215,0,${pAlpha})`;
      ctx.fill();
    }

    // Evil eyes (tiny glowing dots)
    const eyeY = -r * 0.15;
    const eyeSpread = r * 0.32;
    for (let e = -1; e <= 1; e += 2) {
      ctx.beginPath();
      ctx.arc(e * eyeSpread, eyeY, 3 * s, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.bosses.evilBrain.eyes;
      ctx.shadowColor = COLORS.bosses.evilBrain.eyes;
      ctx.shadowBlur = 8 * s;
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    ctx.restore();
  }

  /**
   * Draw a single wavy brain fold / sulcus.
   */
  _brainFold(ctx, sx, sy, len, curve) {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + len * 0.5, sy + curve * len, sx + len, sy + curve * len * 0.3);
    ctx.stroke();
  }

  /**
   * Canvas rounded rectangle path helper.
   */
  _roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }
}

export default Logo;
