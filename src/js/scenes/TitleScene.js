import Scene from './Scene.js';
import Logo from '../art/Logo.js';
import Player from '../entities/Player.js';
import COLORS from '../art/Colors.js';
import { SCENE_CHANGE } from '../engine/EventBus.js';
import { Keys } from '../engine/InputManager.js';

// ── Constants ────────────────────────────────────────────────────────
const CANVAS_W = 800;
const CANVAS_H = 600;

const BG_COLOR          = '#1A0A2E';
const STAR_COUNT_MIN    = 40;
const STAR_COUNT_MAX    = 50;
const PARTICLE_COUNT    = 25;
const LOGO_ENTRANCE_DUR = 2.0; // seconds

const PARTICLE_COLORS = ['#FF69B4', '#FFD700', '#8B5FD0'];
const MENU_OPTIONS    = ['START GAME', 'GAME MODE', 'CREDITS'];
const MENU_Y          = 392;
const MENU_SPACING    = 55;
const BUTTON_H        = 46;

// Easing helpers
function easeOutBounce(t) {
  if (t < 1 / 2.75) return 7.5625 * t * t;
  if (t < 2 / 2.75) { t -= 1.5 / 2.75; return 7.5625 * t * t + 0.75; }
  if (t < 2.5 / 2.75) { t -= 2.25 / 2.75; return 7.5625 * t * t + 0.9375; }
  t -= 2.625 / 2.75;
  return 7.5625 * t * t + 0.984375;
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

function lerp(a, b, t) { return a + (b - a) * t; }

function hatLabel(style) {
  switch (style) {
    case 'topHat': return 'Top Hat';
    case 'goblinCrown': return 'Goblin Crown';
    case 'cowboyHat': return 'Cowboy Hat';
    case 'stormSailor': return 'Storm Sailor';
    case 'techVisor': return 'Tech Visor';
    case 'megaCrown': return 'Megalon Crown';
    default: return 'No Accessory';
  }
}

// ── TitleScene ───────────────────────────────────────────────────────
class TitleScene extends Scene {
  constructor(engine) {
    super(engine);
    this.logo = new Logo();
  }

  // ----------------------------------------------------------------
  //  enter
  // ----------------------------------------------------------------
  enter(data) {
    this.time = 0;
    this.logoEntranceComplete = false;
    this.logoEntranceTimer = 0;
    this.selectedOption = 0;
    this.focusArea = 'menu';

    // Reset logo entrance animation so it replays fresh
    this.logo.resetEntrance();

    // ── Stars ──
    const starCount = STAR_COUNT_MIN + Math.floor(Math.random() * (STAR_COUNT_MAX - STAR_COUNT_MIN + 1));
    this.stars = [];
    for (let i = 0; i < starCount; i++) {
      this.stars.push({
        x: Math.random() * CANVAS_W,
        y: Math.random() * CANVAS_H,
        size: 1 + Math.random(),                  // 1–2 px
        phase: Math.random() * Math.PI * 2,        // twinkle offset
        speed: 0.8 + Math.random() * 2.5,          // twinkle speed
        baseAlpha: 0.3 + Math.random() * 0.7,
      });
    }

    // ── Floating ambient particles ──
    this.particles = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      this.particles.push(this._spawnParticle(true));
    }

    // ── Mini blob character for the menu ──
    this.blobWalkTimer = 0;
    this.selectorDriftTimer = 0;
    this.selectorBlobX = this._getSelectorTargetX();
    this.selectorBlobY = this._getSelectorTargetY(0);
    this.selectorBlobTargetY = this.selectorBlobY;
    this.previewPlayer = new Player(0, 0);
    this.previewPlayer.setHatStyle(this.engine.equippedHat);
    this.previewPlayer.setColorStyle(this.engine.equippedColor);
    this.previewPlayer.setBabyMode(this.engine.gameMode === 'babyBuild');
    this.previewPlayer.hasArms = true;
    this.previewPlayer.grounded = true;

    this.unlockToast = this.engine.pendingUnlockToast ? { ...this.engine.pendingUnlockToast } : null;
    this.unlockToastTimer = this.unlockToast ? (this.unlockToast.duration || 10) : 0;
    this.engine.pendingUnlockToast = null;
  }

  // ----------------------------------------------------------------
  //  update
  // ----------------------------------------------------------------
  update(dt) {
    this.time += dt;

    // Keep the title timer advancing after the entrance so UI fade-ins can complete
    this.logoEntranceTimer += dt;
    if (!this.logoEntranceComplete && this.logoEntranceTimer >= LOGO_ENTRANCE_DUR) {
      this.logoEntranceComplete = true;
    }

    // ── Input (only after logo lands) ──
    if (this.logoEntranceComplete) {
      const input = this.engine.input;
      if (input) {
        if (input.wasPressed(Keys.LEFT) || input.wasPressed(Keys.RIGHT)) {
          this.focusArea = this.focusArea === 'menu' ? 'customize' : 'menu';
        }

        if (this.focusArea === 'menu' && (input.wasPressed(Keys.UP) || input.wasPressed(Keys.DOWN))) {
          const direction = input.wasPressed(Keys.UP) ? -1 : 1;
          this.selectedOption = (this.selectedOption + direction + MENU_OPTIONS.length) % MENU_OPTIONS.length;
          this.selectorBlobTargetY = this._getSelectorTargetY(this.selectedOption);
        }
        if (input.wasPressed(Keys.CONFIRM)) {
          if (this.focusArea === 'customize') {
            if (this.engine.events) {
              this.engine.events.emit(SCENE_CHANGE, { scene: 'customize' });
            }
            if (this.engine.sceneManager) {
              this.engine.sceneManager.switchTo('customize');
            }
          } else if (this.selectedOption === 0) {
            // Start Game
            this.engine.gameMode = 'normal';
            if (this.engine.events) {
              this.engine.events.emit(SCENE_CHANGE, { scene: 'storyIntro' });
            }
            if (this.engine.sceneManager) {
              this.engine.sceneManager.switchTo('storyIntro');
            }
          } else if (this.selectedOption === 1) {
            this.engine.gameMode = 'normal';
            if (this.engine.events) {
              this.engine.events.emit(SCENE_CHANGE, { scene: 'gameMode' });
            }
            if (this.engine.sceneManager) {
              this.engine.sceneManager.switchTo('gameMode');
            }
          } else {
            if (this.engine.events) {
              this.engine.events.emit(SCENE_CHANGE, { scene: 'credits' });
            }
            if (this.engine.sceneManager) {
              this.engine.sceneManager.switchTo('credits');
            }
          }
        }
      }
    }

    // ── Animate particles ──
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0 || p.y < -10 || p.y > CANVAS_H + 10 || p.x < -10 || p.x > CANVAS_W + 10) {
        this.particles[i] = this._spawnParticle(false);
      }
    }

    // Blob walk animation
    this.blobWalkTimer += dt;
    this.selectorDriftTimer += dt;
    this.previewPlayer.setHatStyle(this.engine.equippedHat);
    this.previewPlayer.setColorStyle(this.engine.equippedColor);
    this.previewPlayer.setBabyMode(this.engine.gameMode === 'babyBuild');
    this.previewPlayer.update(dt, { isDown: () => false, wasPressed: () => false });

    const targetX = this._getSelectorTargetX();
    const positionEase = 1 - Math.exp(-dt * 10);
    const xEase = 1 - Math.exp(-dt * 8);
    this.selectorBlobY += (this.selectorBlobTargetY - this.selectorBlobY) * positionEase;
    this.selectorBlobX += (targetX - this.selectorBlobX) * xEase;

    if (this.unlockToastTimer > 0) {
      this.unlockToastTimer = Math.max(0, this.unlockToastTimer - dt);
      if (this.unlockToastTimer === 0) {
        this.unlockToast = null;
      }
    }
  }

  // ----------------------------------------------------------------
  //  draw
  // ----------------------------------------------------------------
  draw(layers) {
    // Clear all layers
    const W = CANVAS_W, H = CANVAS_H;
    layers.bg.clearRect(0, 0, W, H);
    layers.particles.clearRect(0, 0, W, H);
    layers.entities.clearRect(0, 0, W, H);
    layers.fx.clearRect(0, 0, W, H);
    layers.ui.clearRect(0, 0, W, H);

    const t = this.time;

    // ────────── 1. Background ──────────
    this._drawBackground(layers.bg, t);

    // ────────── 2. Particles ──────────
    this._drawParticles(layers.particles, t);

    // ────────── 3. Entities (Logo) ──────────
    this._drawLogo(layers.entities, t);

    // ────────── 4. UI ──────────
    this._drawUI(layers.ui, t);
  }

  // ================================================================
  //  LAYER RENDERERS
  // ================================================================

  // ── Background: dark purple space + twinkling stars ──
  _drawBackground(ctx, t) {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Gradient background (deep purple space)
    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    grad.addColorStop(0, '#0D0520');
    grad.addColorStop(0.5, BG_COLOR);
    grad.addColorStop(1, '#120828');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle radial glow behind where the logo sits
    const glow = ctx.createRadialGradient(CANVAS_W / 2, 180, 30, CANVAS_W / 2, 180, 280);
    glow.addColorStop(0, 'rgba(139,95,208,0.12)');
    glow.addColorStop(1, 'rgba(139,95,208,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Stars
    for (const star of this.stars) {
      const twinkle = Math.sin(t * star.speed + star.phase);
      const alpha = clamp(star.baseAlpha + twinkle * 0.3, 0.05, 1);
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.fill();
    }
  }

  // ── Floating ambient particles ──
  _drawParticles(ctx, t) {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    for (const p of this.particles) {
      const lifeRatio = p.life / p.maxLife;
      const fadeAlpha = Math.min(lifeRatio, 1 - lifeRatio) * 2; // fade in/out
      const alpha = clamp(p.opacity * fadeAlpha, 0, 1);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;

      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Diamond
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.PI / 4 + Math.sin(t * 0.5 + p.phase) * 0.3);
        const s = p.radius;
        ctx.fillRect(-s / 2, -s / 2, s, s);
        ctx.restore();
      }
      ctx.restore();
    }
  }

  // ── Logo (Concept C – dramatic brain split) ──
  _drawLogo(ctx, t) {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Logo.drawTitleLogo expects time in ms
    const timeMs = t * 1000;
    const logoX = CANVAS_W / 2;
    const logoY = 120;
    const scale = 0.85;

    this.logo.drawTitleLogo(ctx, logoX, logoY, scale, timeMs);

    // Subtitle under the logo (appears after logo entrance)
    if (this.logoEntranceComplete) {
      const subAlpha = clamp((this.logoEntranceTimer - LOGO_ENTRANCE_DUR) / 0.5, 0, 1);
      ctx.save();
      ctx.globalAlpha = subAlpha;
      ctx.font = '12px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.shadowColor = COLORS.brainFortress.neuronPulse;
      ctx.shadowBlur = 12;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(8, 4, 20, 0.95)';
      ctx.fillStyle = '#F7E7A1';
      ctx.strokeText('SAVE YOUR VILLAGE', CANVAS_W / 2, 214);
      ctx.fillText('SAVE YOUR VILLAGE', CANVAS_W / 2, 210);
      ctx.restore();
    }
  }

  // ── UI layer: menu, press enter, version, blob preview ──
  _drawUI(ctx, t) {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    if (!this.logoEntranceComplete) return;

    const fadeIn = clamp((this.logoEntranceTimer - LOGO_ENTRANCE_DUR) / 0.6, 0, 1);

    ctx.save();
    ctx.globalAlpha = fadeIn;

    const menuY = MENU_Y;
    const menuCenterX = CANVAS_W / 2;
    const panelX = menuCenterX - 168;
    const panelY = menuY - 28;
    const panelW = 336;
    const panelH = 228;

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = 22;
    this._roundedRect(ctx, panelX, panelY, panelW, panelH, 22);
    const panelGrad = ctx.createLinearGradient(panelX, panelY, panelX, panelY + panelH);
    panelGrad.addColorStop(0, 'rgba(39, 19, 71, 0.84)');
    panelGrad.addColorStop(1, 'rgba(18, 8, 40, 0.92)');
    ctx.fillStyle = panelGrad;
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2;
    this._roundedRect(ctx, panelX, panelY, panelW, panelH, 22);
    ctx.stroke();
    ctx.restore();

    // ── Menu buttons ──
    for (let i = 0; i < MENU_OPTIONS.length; i++) {
      const isSelected = i === this.selectedOption;
      const btnY = menuY + i * MENU_SPACING;
      const btnW = 260;
      const btnH = BUTTON_H;
      const btnX = menuCenterX - btnW / 2;

      // Button background
      ctx.save();
      if (isSelected) {
        // Pulsing glow for selected
        const pulse = 0.7 + Math.sin(t * 4) * 0.3;
        ctx.shadowColor = COLORS.ui.gold;
        ctx.shadowBlur = 16 * pulse;
      }

      // Rounded rect button
      this._roundedRect(ctx, btnX, btnY, btnW, btnH, 12);
      const buttonGrad = ctx.createLinearGradient(btnX, btnY, btnX, btnY + btnH);
      if (isSelected) {
        buttonGrad.addColorStop(0, '#B784FF');
        buttonGrad.addColorStop(1, '#7346C9');
      } else {
        buttonGrad.addColorStop(0, '#6C4FA8');
        buttonGrad.addColorStop(1, '#42246D');
      }

      ctx.fillStyle = buttonGrad;
      ctx.fill();

      // Border
      ctx.strokeStyle = isSelected ? '#FFE082' : 'rgba(240, 222, 255, 0.55)';
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.stroke();
      ctx.restore();

      // Button text
      ctx.save();
      ctx.font = '14px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(16, 10, 32, 0.95)';
      ctx.fillStyle = isSelected ? '#FFF4C7' : '#FFF8F0';
      ctx.strokeText(MENU_OPTIONS[i], menuCenterX, btnY + btnH / 2 + 1);
      ctx.fillText(MENU_OPTIONS[i], menuCenterX, btnY + btnH / 2);
      ctx.restore();

    }

    // ── Animated blob selector on the left of the active button ──
    this._drawMiniBlob(ctx, this.selectorBlobX, this.selectorBlobY, t, {
      facing: 1,
      emphasize: this.focusArea === 'menu',
    });

    this._drawCustomizeButton(ctx, t);
    this._drawUnlockToast(ctx, t);

    // ── "PRESS ENTER" blinking text ──
    const pressAlpha = 0.35 + Math.sin(t * 3) * 0.35;
    ctx.save();
    ctx.globalAlpha = fadeIn * clamp(pressAlpha, 0, 1);
    ctx.font = '12px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(16, 10, 32, 0.95)';
    ctx.fillStyle = '#F7E7A1';
    ctx.strokeText('ENTER TO SELECT   LEFT/RIGHT FOR CUSTOMIZE', CANVAS_W / 2, 555);
    ctx.fillText('ENTER TO SELECT   LEFT/RIGHT FOR CUSTOMIZE', CANVAS_W / 2, 555);
    ctx.restore();

    // ── Version text ──
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('v1.0', CANVAS_W - 16, CANVAS_H - 10);
    ctx.restore();

    ctx.restore(); // global fadeIn
  }

  // ================================================================
  //  MINI BLOB (player preview walking in place)
  // ================================================================
  _drawMiniBlob(ctx, cx, cy, t, options = {}) {
    const facing = options.facing ?? 1;
    const emphasize = options.emphasize ?? false;
    const walkCycle = this.blobWalkTimer * 3;
    const travel = this.selectorBlobTargetY - this.selectorBlobY;
    const driftSway = Math.sin(this.selectorDriftTimer * 4.5) * 2.2;
    const bodyBob = Math.sin(walkCycle * 2) * (emphasize ? 2.4 : 2) + Math.sin(this.selectorDriftTimer * 3.2) * 0.8;
    const legSwing = Math.sin(walkCycle) * (Math.abs(travel) > 3 ? 0.55 : 0.32);

    ctx.save();
    ctx.translate(cx + driftSway, cy + bodyBob);
    ctx.scale(facing, 1);

    // Body (round blob)
    const bodyR = emphasize ? 11 : 10;
    ctx.beginPath();
    ctx.arc(0, -bodyR, bodyR, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.player.bodyFill;
    ctx.fill();
    ctx.strokeStyle = COLORS.player.outline;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Highlight
    ctx.beginPath();
    ctx.arc(-3, -bodyR - 3, 4, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.player.bodyHighlight + '88';
    ctx.fill();

    if (emphasize) {
      ctx.save();
      ctx.globalAlpha = 0.45 + Math.sin(t * 5) * 0.15;
      ctx.strokeStyle = '#FFE082';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -bodyR, bodyR + 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Eyes
    const blinkPhase = Math.floor(t * 2) % 8;
    const eyeH = blinkPhase === 0 ? 0.5 : 2;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-4, -bodyR - 2, 3, eyeH);
    ctx.fillRect(2, -bodyR - 2, 3, eyeH);
    // Pupils
    if (eyeH > 1) {
      ctx.fillStyle = '#1A1A1A';
      ctx.fillRect(-3, -bodyR - 1, 1.5, 1.5);
      ctx.fillRect(3, -bodyR - 1, 1.5, 1.5);
    }

    // Legs
    for (let leg = -1; leg <= 1; leg += 2) {
      const swing = legSwing * leg;
      ctx.save();
      ctx.translate(leg * 5, 0);
      ctx.rotate(swing);
      ctx.fillStyle = COLORS.player.legs;
      ctx.fillRect(-2, 0, 4, 8);
      // Foot
      ctx.fillStyle = COLORS.player.legsShadow;
      ctx.beginPath();
      ctx.arc(0, 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  _drawCustomizeButton(ctx, t) {
    const cardX = 636;
    const cardY = 386;
    const cardW = 132;
    const cardH = 174;
    const isFocused = this.focusArea === 'customize';
    const pulse = 0.72 + Math.sin(t * 4.5) * 0.18;

    ctx.save();
    if (isFocused) {
      ctx.shadowColor = '#FFE082';
      ctx.shadowBlur = 18 * pulse;
    }
    const grad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
    grad.addColorStop(0, 'rgba(49, 26, 84, 0.95)');
    grad.addColorStop(1, 'rgba(21, 10, 43, 0.95)');
    ctx.fillStyle = grad;
    this._roundedRect(ctx, cardX, cardY, cardW, cardH, 18);
    ctx.fill();
    ctx.strokeStyle = isFocused ? '#FFE082' : 'rgba(240, 222, 255, 0.45)';
    ctx.lineWidth = isFocused ? 3 : 2;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    this._roundedRect(ctx, cardX + 12, cardY + 12, cardW - 24, 84, 16);
    ctx.fill();
    ctx.restore();

    this.previewPlayer.x = cardX + cardW / 2;
    this.previewPlayer.y = cardY + 78;
    this.previewPlayer.draw(ctx);

    ctx.save();
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(16, 10, 32, 0.95)';
    ctx.fillStyle = isFocused ? '#FFF4C7' : '#FFF8F0';
    ctx.strokeText('CUSTOMIZE', cardX + cardW / 2, cardY + 116);
    ctx.fillText('CUSTOMIZE', cardX + cardW / 2, cardY + 115);

    ctx.font = '7px "Press Start 2P", monospace';
    ctx.fillStyle = '#DCCFFF';
    const hatText = hatLabel(this.engine.equippedHat);
    ctx.strokeText(hatText, cardX + cardW / 2, cardY + 140);
    ctx.fillText(hatText, cardX + cardW / 2, cardY + 139);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    const unlocked = Array.isArray(this.engine.unlockedHats) ? this.engine.unlockedHats.length : 0;
    ctx.strokeText(`${unlocked} UNLOCKED`, cardX + cardW / 2, cardY + 156);
    ctx.fillText(`${unlocked} UNLOCKED`, cardX + cardW / 2, cardY + 155);
    ctx.restore();
  }

  _drawUnlockToast(ctx, t) {
    if (!this.unlockToast || this.unlockToastTimer <= 0) return;

    const x = 22;
    const y = 22;
    const w = 218;
    const h = 96;
    const pulse = 0.82 + Math.sin(t * 5) * 0.18;

    ctx.save();
    ctx.shadowColor = 'rgba(89, 199, 255, 0.45)';
    ctx.shadowBlur = 16 * pulse;
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, 'rgba(27, 20, 54, 0.96)');
    grad.addColorStop(1, 'rgba(13, 8, 28, 0.96)');
    ctx.fillStyle = grad;
    this._roundedRect(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = '#59C7FF';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.font = '8px "Press Start 2P", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(16, 10, 32, 0.95)';
    ctx.fillStyle = '#FFF6C2';
    ctx.strokeText('CONGRATS!', x + 16, y + 14);
    ctx.fillText('CONGRATS!', x + 16, y + 14);
    ctx.strokeText('YOU EARNED A HAT', x + 16, y + 34);
    ctx.fillText('YOU EARNED A HAT', x + 16, y + 34);
    ctx.strokeText('FROM THE TUTORIAL', x + 16, y + 54);
    ctx.fillText('FROM THE TUTORIAL', x + 16, y + 54);
    ctx.restore();

    this._drawHatRewardIcon(ctx, x + 178, y + 63);
  }

  _drawHatRewardIcon(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);

    ctx.fillStyle = '#23202C';
    ctx.strokeStyle = '#08060D';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 10, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-14, -18, 28, 28);
    ctx.strokeRect(-14, -18, 28, 28);

    ctx.fillStyle = '#4AA3FF';
    ctx.fillRect(-14, -2, 28, 5);
    ctx.fillStyle = '#B9E4FF';
    ctx.fillRect(-10, -14, 20, 3);

    ctx.restore();
  }

  _getSelectorTargetY(optionIndex = this.selectedOption) {
    return MENU_Y + optionIndex * MENU_SPACING + BUTTON_H / 2 + 3;
  }

  _getSelectorTargetX() {
    return CANVAS_W / 2 - 166;
  }

  // ================================================================
  //  HELPERS
  // ================================================================

  _spawnParticle(randomizeLife) {
    const maxLife = 6 + Math.random() * 6;
    return {
      x: Math.random() * CANVAS_W,
      y: Math.random() * CANVAS_H,
      vx: (Math.random() - 0.5) * 15,
      vy: -8 - Math.random() * 20,  // drift upward
      radius: 2 + Math.random() * 3,
      color: PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)],
      opacity: 0.2 + Math.random() * 0.2, // 20–40%
      shape: Math.random() < 0.5 ? 'circle' : 'diamond',
      phase: Math.random() * Math.PI * 2,
      life: randomizeLife ? Math.random() * maxLife : maxLife,
      maxLife,
    };
  }

  _roundedRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.arcTo(x + w, y, x + w, y + radius, radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
    ctx.lineTo(x + radius, y + h);
    ctx.arcTo(x, y + h, x, y + h - radius, radius);
    ctx.lineTo(x, y + radius);
    ctx.arcTo(x, y, x + radius, y, radius);
    ctx.closePath();
  }
}

export default TitleScene;
