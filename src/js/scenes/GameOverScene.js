import Scene from './Scene.js';
import COLORS from '../art/Colors.js';
import UI from '../art/UI.js';
import { SCENE_CHANGE } from '../engine/EventBus.js';
import { Keys } from '../engine/InputManager.js';

// ── Constants ────────────────────────────────────────────────────────
const CANVAS_W = 800;
const CANVAS_H = 600;

const DEFAULT_MENU_OPTIONS = ['TRY AGAIN', 'QUIT TO TITLE'];

// Helpers
function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

// ── GameOverScene ───────────────────────────────────────────────────
class GameOverScene extends Scene {
  constructor(engine) {
    super(engine);
  }

  // ----------------------------------------------------------------
  //  enter
  // ----------------------------------------------------------------
  enter(data) {
    this.retryScene = data && data.retryScene || null;
    this.time = 0;
    this.oneLifeMode = this.engine.gameMode === 'oneLife';
    this.menuOptions = this.oneLifeMode ? ['QUIT TO TITLE'] : DEFAULT_MENU_OPTIONS;
    if (this.oneLifeMode) {
      this.retryScene = null;
    }
    this.selectedOption = 0;
    this.ghostY = 300;
  }

  // ----------------------------------------------------------------
  //  update
  // ----------------------------------------------------------------
  update(dt) {
    this.time += dt;

    // Ghost blob floats upward and fades
    this.ghostY -= 15 * dt;

    // Input
    const input = this.engine.input;
    if (input) {
      if (this.menuOptions.length > 1 && (input.wasPressed(Keys.UP) || input.wasPressed(Keys.DOWN))) {
        this.selectedOption = this.selectedOption === 0 ? 1 : 0;
      }

      if (input.wasPressed(Keys.CONFIRM)) {
        if (this.selectedOption === 0 && this.retryScene) {
          // Retry: go back to the boss fight (wrapper injects boss config)
          if (this.engine.events) {
            this.engine.events.emit(SCENE_CHANGE, { scene: this.retryScene });
          }
          if (this.engine.sceneManager) {
            this.engine.sceneManager.switchTo(this.retryScene);
          }
        } else {
          // Quit to title
          if (this.engine.events) {
            this.engine.events.emit(SCENE_CHANGE, { scene: 'title' });
          }
          if (this.engine.sceneManager) {
            this.engine.sceneManager.switchTo('title');
          }
        }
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

    this._drawBackground(layers.bg, t);
    this._drawEntities(layers.entities, t);
    this._drawUI(layers.ui, t);
  }

  // ================================================================
  //  LAYER RENDERERS
  // ================================================================

  // ── Background: dark vignette overlay ──
  _drawBackground(ctx, t) {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Solid dark background
    ctx.fillStyle = '#0A0A0A';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Vignette: radial gradient darker at edges
    const vignette = ctx.createRadialGradient(
      CANVAS_W / 2, CANVAS_H / 2, 50,
      CANVAS_W / 2, CANVAS_H / 2, CANVAS_W * 0.7
    );
    vignette.addColorStop(0, 'rgba(30,10,10,0)');
    vignette.addColorStop(0.6, 'rgba(10,5,5,0.3)');
    vignette.addColorStop(1, 'rgba(0,0,0,0.8)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle red pulse
    const pulse = 0.03 + Math.sin(t * 2) * 0.02;
    ctx.fillStyle = `rgba(230,57,70,${clamp(pulse, 0, 0.08)})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }

  // ── Ghost blob floating upward, fading ──
  _drawEntities(ctx, t) {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Ghost fades as it rises
    const fadeStart = 300;
    const fadeEnd = 100;
    const ghostAlpha = clamp((this.ghostY - fadeEnd) / (fadeStart - fadeEnd), 0, 0.7);

    if (ghostAlpha <= 0) return;

    ctx.save();
    ctx.globalAlpha = ghostAlpha;

    const cx = CANVAS_W / 2;
    const cy = this.ghostY;
    const radius = 16;

    // Ghostly wobble
    const wobble = Math.sin(t * 3) * 3;

    ctx.save();
    ctx.translate(cx + wobble, cy);

    // Ghost body (semi-transparent player blob)
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    const ghostGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    ghostGrad.addColorStop(0, 'rgba(91,155,213,0.6)');
    ghostGrad.addColorStop(1, 'rgba(91,155,213,0.1)');
    ctx.fillStyle = ghostGrad;
    ctx.fill();

    // Ghostly outline
    ctx.strokeStyle = 'rgba(142,200,242,0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // X eyes (defeated)
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';

    // Left X eye
    ctx.beginPath();
    ctx.moveTo(-5, -4);
    ctx.lineTo(-2, -1);
    ctx.moveTo(-2, -4);
    ctx.lineTo(-5, -1);
    ctx.stroke();

    // Right X eye
    ctx.beginPath();
    ctx.moveTo(2, -4);
    ctx.lineTo(5, -1);
    ctx.moveTo(5, -4);
    ctx.lineTo(2, -1);
    ctx.stroke();

    // Wavy ghost bottom (ectoplasm trail)
    ctx.beginPath();
    ctx.moveTo(-radius, radius * 0.3);
    for (let i = 0; i <= 6; i++) {
      const wx = -radius + (radius * 2 / 6) * i;
      const wy = radius * 0.3 + Math.sin(t * 5 + i * 1.2) * 4 + (i % 2 === 0 ? 6 : 0);
      ctx.lineTo(wx, wy);
    }
    ctx.strokeStyle = 'rgba(91,155,213,0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Dangling legs (limp)
    for (let leg = -1; leg <= 1; leg += 2) {
      ctx.fillStyle = 'rgba(245,214,168,0.3)';
      ctx.fillRect(leg * 5 - 1.5, radius * 0.2, 3, 10);
      ctx.beginPath();
      ctx.arc(leg * 5, radius * 0.2 + 10, 2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(212,167,106,0.3)';
      ctx.fill();
    }

    ctx.restore();
    ctx.restore();
  }

  // ── UI: GAME OVER text and menu options ──
  _drawUI(ctx, t) {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Fade-in for entire UI
    const uiFade = clamp(t / 0.8, 0, 1);
    ctx.save();
    ctx.globalAlpha = uiFade;

    // ── "GAME OVER" text ──
    const shakeX = t < 1 ? (Math.random() - 0.5) * 4 * (1 - t) : 0;
    const shakeY = t < 1 ? (Math.random() - 0.5) * 4 * (1 - t) : 0;

    ctx.save();
    ctx.font = '48px "Bangers", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const titleX = CANVAS_W / 2 + shakeX;
    const titleY = 180 + shakeY;

    // Heavy dark outline
    ctx.strokeStyle = '#1A1A1A';
    ctx.lineWidth = 8;
    ctx.lineJoin = 'round';
    ctx.strokeText('GAME OVER', titleX, titleY);

    // Secondary dark red outline
    ctx.strokeStyle = '#9B1B24';
    ctx.lineWidth = 4;
    ctx.strokeText('GAME OVER', titleX, titleY);

    // Main fill
    ctx.fillStyle = '#E63946';
    ctx.fillText('GAME OVER', titleX, titleY);

    // Inner highlight
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#FF8A94';
    ctx.fillText('GAME OVER', titleX, titleY - 1);
    ctx.restore();

    ctx.restore();

    // ── Menu options ──
    const menuFade = clamp((t - 0.8) / 0.5, 0, 1);
    if (menuFade > 0) {
      ctx.save();
      ctx.globalAlpha = menuFade;

      const menuY = 360;
      const menuCenterX = CANVAS_W / 2;

      for (let i = 0; i < this.menuOptions.length; i++) {
        const isSelected = i === this.selectedOption;
        const btnY = menuY + i * 55;
        const btnW = 280;
        const btnH = 42;
        const btnX = menuCenterX - btnW / 2;

        // Button background
        ctx.save();
        if (isSelected) {
          const pulse = 0.7 + Math.sin(t * 4) * 0.3;
          ctx.shadowColor = i === 0 ? COLORS.ui.gold : '#E63946';
          ctx.shadowBlur = 16 * pulse;
        }

        // Rounded rect
        const r = 8;
        ctx.beginPath();
        ctx.moveTo(btnX + r, btnY);
        ctx.lineTo(btnX + btnW - r, btnY);
        ctx.arcTo(btnX + btnW, btnY, btnX + btnW, btnY + r, r);
        ctx.lineTo(btnX + btnW, btnY + btnH - r);
        ctx.arcTo(btnX + btnW, btnY + btnH, btnX + btnW - r, btnY + btnH, r);
        ctx.lineTo(btnX + r, btnY + btnH);
        ctx.arcTo(btnX, btnY + btnH, btnX, btnY + btnH - r, r);
        ctx.lineTo(btnX, btnY + r);
        ctx.arcTo(btnX, btnY, btnX + r, btnY, r);
        ctx.closePath();

        ctx.fillStyle = isSelected ? 'rgba(139,95,208,0.6)' : 'rgba(60,30,80,0.5)';
        ctx.fill();

        // Border
        ctx.strokeStyle = isSelected ? COLORS.ui.gold : '#5A3A8A';
        ctx.lineWidth = isSelected ? 2.5 : 1.5;
        ctx.stroke();
        ctx.restore();

        // Button text
        ctx.save();
        ctx.font = '14px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isSelected ? COLORS.ui.gold : COLORS.ui.menuText;
        ctx.fillText(this.menuOptions[i], menuCenterX, btnY + btnH / 2);
        ctx.restore();

        // Selection arrow
        if (isSelected) {
          const arrowBob = Math.sin(t * 6) * 3;
          ctx.save();
          ctx.font = '14px "Press Start 2P", monospace';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = COLORS.ui.gold;
          ctx.fillText('\u25B6', btnX - 12 + arrowBob, btnY + btnH / 2);
          ctx.restore();
        }
      }

      if (this.oneLifeMode) {
        ctx.save();
        ctx.font = '10px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFB3BA';
        ctx.fillText('ONE LIFE RUN LOST', CANVAS_W / 2, menuY - 38);
        ctx.restore();
      }

      ctx.restore();
    }

    ctx.restore(); // uiFade
  }
}

export default GameOverScene;
