import Scene from './Scene.js';
import Logo from '../art/Logo.js';
import COLORS from '../art/Colors.js';
import UI from '../art/UI.js';
import { SCENE_CHANGE } from '../engine/EventBus.js';
import { Keys } from '../engine/InputManager.js';

// ── Constants ────────────────────────────────────────────────────────
const CANVAS_W = 800;
const CANVAS_H = 600;

const FIREWORK_COLORS = [
  '#E63946', '#FFD700', '#4CAF50', '#5B9BD5', '#FF69B4',
  '#FF6B35', '#8B5FD0', '#00FF41', '#F0E68C', '#FF85A2'
];

const CREDIT_LINES = [
  'Created with love',
  '',
  'A DAMEHS Production',
  '',
  'Thanks for playing!',
];

// Phase timing (seconds)
const PHASE_FLASH_END      = 1;
const PHASE_REVEAL_END     = 3;
const PHASE_CELEBRATION_END = 8;

// Helpers
function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function lerp(a, b, t) { return a + (b - a) * t; }

function easeOutBounce(t) {
  if (t < 1 / 2.75) return 7.5625 * t * t;
  if (t < 2 / 2.75) { t -= 1.5 / 2.75; return 7.5625 * t * t + 0.75; }
  if (t < 2.5 / 2.75) { t -= 2.25 / 2.75; return 7.5625 * t * t + 0.9375; }
  t -= 2.625 / 2.75;
  return 7.5625 * t * t + 0.984375;
}

// ── VictoryScene ────────────────────────────────────────────────────
class VictoryScene extends Scene {
  constructor(engine) {
    super(engine);
    this.logo = new Logo();
  }

  // ----------------------------------------------------------------
  //  enter
  // ----------------------------------------------------------------
  enter(data) {
    this.time = 0;
    this.phase = 'flash'; // flash -> reveal -> celebration -> credits
    this.fireworks = [];
    this.stars = [];

    // Generate twinkling background stars
    for (let i = 0; i < 60; i++) {
      this.stars.push({
        x: Math.random() * CANVAS_W,
        y: Math.random() * CANVAS_H * 0.5,
        size: 0.8 + Math.random() * 1.5,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 2,
        baseAlpha: 0.3 + Math.random() * 0.7,
      });
    }

    // NPC blobs for celebration
    this.npcs = [];
    for (let i = 0; i < 6; i++) {
      this.npcs.push({
        x: 100 + i * 110,
        baseY: 460,
        phase: Math.random() * Math.PI * 2,
        color: FIREWORK_COLORS[i % FIREWORK_COLORS.length],
        size: 8 + Math.random() * 4,
      });
    }

    // Player blob position
    this.playerX = CANVAS_W / 2;
    this.playerBaseY = 440;

    // Logo entrance reset
    this.logo.resetEntrance();

    // Credits scroll offset
    this.creditsY = 0;
  }

  // ----------------------------------------------------------------
  //  update
  // ----------------------------------------------------------------
  update(dt) {
    this.time += dt;

    // Phase transitions
    if (this.time < PHASE_FLASH_END) {
      this.phase = 'flash';
    } else if (this.time < PHASE_REVEAL_END) {
      this.phase = 'reveal';
    } else if (this.time < PHASE_CELEBRATION_END) {
      this.phase = 'celebration';
    } else {
      this.phase = 'credits';
    }

    // Spawn fireworks during celebration
    if (this.phase === 'celebration' || this.phase === 'credits') {
      if (Math.random() < dt * 2.5) {
        this._spawnFirework(
          100 + Math.random() * (CANVAS_W - 200),
          80 + Math.random() * 200
        );
      }
    }

    // Update firework particles
    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const p = this.fireworks[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 60 * dt; // gravity
      p.life -= dt;
      if (p.life <= 0) {
        this.fireworks.splice(i, 1);
      }
    }

    // Credits: press ENTER to restart
    if (this.phase === 'credits') {
      const input = this.engine.input;
      if (input && input.wasPressed(Keys.CONFIRM)) {
        if (this.engine.events) {
          this.engine.events.emit(SCENE_CHANGE, { scene: 'title' });
        }
        if (this.engine.sceneManager) {
          this.engine.sceneManager.switchTo('title');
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
    this._drawParticles(layers.particles, t);
    this._drawEntities(layers.entities, t);
    this._drawUI(layers.ui, t);
  }

  // ================================================================
  //  LAYER RENDERERS
  // ================================================================

  // ── Background: village with dawn/celebration palette ──
  _drawBackground(ctx, t) {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Flash phase: white screen fading out
    if (this.phase === 'flash') {
      const flashAlpha = 1 - clamp(t / PHASE_FLASH_END, 0, 1);
      // Draw sky behind
      this._drawVillageSky(ctx, t);
      // White overlay
      ctx.fillStyle = `rgba(255,255,255,${flashAlpha})`;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      return;
    }

    // Village background with bright dawn colors
    this._drawVillageSky(ctx, t);
    this._drawVillageGround(ctx, t);
  }

  _drawVillageSky(ctx, t) {
    // Sunrise gradient - brighter than normal village
    const sunProgress = clamp((t - PHASE_FLASH_END) / 2, 0, 1);
    const skyTopR = Math.round(lerp(40, 135, sunProgress));
    const skyTopG = Math.round(lerp(20, 206, sunProgress));
    const skyTopB = Math.round(lerp(60, 235, sunProgress));
    const skyBotR = Math.round(lerp(80, 255, sunProgress));
    const skyBotG = Math.round(lerp(50, 200, sunProgress));
    const skyBotB = Math.round(lerp(100, 150, sunProgress));

    const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H * 0.7);
    grad.addColorStop(0, `rgb(${skyTopR},${skyTopG},${skyTopB})`);
    grad.addColorStop(1, `rgb(${skyBotR},${skyBotG},${skyBotB})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Sun rising
    const sunY = lerp(CANVAS_H * 0.6, CANVAS_H * 0.2, sunProgress);
    const sunGlow = ctx.createRadialGradient(CANVAS_W / 2, sunY, 10, CANVAS_W / 2, sunY, 120);
    sunGlow.addColorStop(0, 'rgba(255,224,130,0.9)');
    sunGlow.addColorStop(0.4, 'rgba(255,200,80,0.3)');
    sunGlow.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Sun disc
    ctx.beginPath();
    ctx.arc(CANVAS_W / 2, sunY, 30, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.village.sun;
    ctx.fill();

    // Twinkling stars (fade out as sun rises)
    const starAlpha = 1 - sunProgress;
    if (starAlpha > 0) {
      for (const star of this.stars) {
        const twinkle = Math.sin(t * star.speed + star.phase);
        const alpha = clamp(star.baseAlpha + twinkle * 0.3, 0.05, 1) * starAlpha;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
        ctx.fill();
      }
    }
  }

  _drawVillageGround(ctx, t) {
    const groundY = CANVAS_H * 0.75;

    // Grass
    const grassGrad = ctx.createLinearGradient(0, groundY, 0, CANVAS_H);
    grassGrad.addColorStop(0, '#6ECF6E');
    grassGrad.addColorStop(0.5, COLORS.village.grass);
    grassGrad.addColorStop(1, COLORS.village.grassDark);
    ctx.fillStyle = grassGrad;
    ctx.fillRect(0, groundY, CANVAS_W, CANVAS_H - groundY);

    // Simple village huts silhouettes
    const huts = [
      { x: 80, w: 60, h: 50 },
      { x: 200, w: 50, h: 40 },
      { x: 550, w: 65, h: 55 },
      { x: 680, w: 55, h: 45 },
    ];

    for (const hut of huts) {
      const hutY = groundY - hut.h;
      // Wall
      ctx.fillStyle = COLORS.village.hutWood;
      ctx.fillRect(hut.x, hutY, hut.w, hut.h);
      // Roof
      ctx.beginPath();
      ctx.moveTo(hut.x - 8, hutY);
      ctx.lineTo(hut.x + hut.w / 2, hutY - 25);
      ctx.lineTo(hut.x + hut.w + 8, hutY);
      ctx.closePath();
      ctx.fillStyle = COLORS.village.hutRoof;
      ctx.fill();
      // Door
      ctx.fillStyle = COLORS.village.door;
      ctx.fillRect(hut.x + hut.w / 2 - 7, hutY + hut.h - 20, 14, 20);
      // Lantern glow
      ctx.beginPath();
      ctx.arc(hut.x + hut.w / 2, hutY - 5, 4, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.village.lantern;
      ctx.fill();
    }

    // Path
    ctx.fillStyle = COLORS.village.dirt;
    ctx.fillRect(350, groundY, 100, CANVAS_H - groundY);
    ctx.strokeStyle = COLORS.village.pathOutline;
    ctx.lineWidth = 2;
    ctx.strokeRect(350, groundY, 100, CANVAS_H - groundY);
  }

  // ── Firework particles ──
  _drawParticles(ctx, t) {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    for (const p of this.fireworks) {
      const lifeRatio = p.life / p.maxLife;
      const alpha = clamp(lifeRatio, 0, 1);
      const size = p.size * (0.5 + lifeRatio * 0.5);

      ctx.beginPath();
      ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.fill();

      // Sparkle trail
      if (lifeRatio > 0.3) {
        ctx.beginPath();
        ctx.arc(p.x - p.vx * 0.02, p.y - p.vy * 0.02, size * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.globalAlpha = alpha * 0.5;
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  // ── Entities: player blob, NPC blobs ──
  _drawEntities(ctx, t) {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    if (this.phase === 'flash') return;

    const showEntities = clamp((t - PHASE_REVEAL_END) / 0.5, 0, 1);
    if (showEntities <= 0 && this.phase === 'reveal') return;

    ctx.save();
    ctx.globalAlpha = this.phase === 'reveal' ? showEntities : 1;

    // Player blob bouncing happily
    const bounceH = Math.abs(Math.sin(t * 4)) * 20;
    this._drawBlob(
      ctx, this.playerX, this.playerBaseY - bounceH,
      14, COLORS.player.bodyFill, COLORS.player.outline,
      COLORS.player.bodyHighlight, t, true
    );

    // NPC blobs celebrating
    if (this.phase === 'celebration' || this.phase === 'credits') {
      for (const npc of this.npcs) {
        const npcBounce = Math.abs(Math.sin(t * 3.5 + npc.phase)) * 15;
        this._drawBlob(
          ctx, npc.x, npc.baseY - npcBounce,
          npc.size, npc.color, '#1A1A1A', '#FFFFFF', t, false
        );
      }
    }

    ctx.restore();
  }

  // ── UI: text overlays, logo, credits ──
  _drawUI(ctx, t) {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // "BLOBTON IS SAVED!" during reveal/celebration
    if (this.phase === 'reveal' || this.phase === 'celebration' || this.phase === 'credits') {
      const textAlpha = clamp((t - PHASE_FLASH_END - 0.5) / 1, 0, 1);
      ctx.save();
      ctx.globalAlpha = textAlpha;
      ctx.font = '36px "Bangers", Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#1A1A1A';
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.strokeText('BLOBTON IS SAVED!', CANVAS_W / 2, 100);
      ctx.fillStyle = '#FFD700';
      ctx.fillText('BLOBTON IS SAVED!', CANVAS_W / 2, 100);
      ctx.restore();
    }

    // "THE END" + Logo during celebration
    if (this.phase === 'celebration' || this.phase === 'credits') {
      const theEndAlpha = clamp((t - PHASE_REVEAL_END - 1) / 1, 0, 1);
      ctx.save();
      ctx.globalAlpha = theEndAlpha;

      // "THE END"
      ctx.font = '48px "Bangers", Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#1A1A1A';
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.strokeText('THE END', CANVAS_W / 2, 180);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('THE END', CANVAS_W / 2, 180);

      ctx.restore();

      // Logo (Concept A) bouncing in
      const logoDelay = PHASE_REVEAL_END + 2;
      const logoProgress = clamp((t - logoDelay) / 1.5, 0, 1);
      if (logoProgress > 0) {
        ctx.save();
        const logoBounce = easeOutBounce(logoProgress);
        const logoY = lerp(-100, 280, logoBounce);
        const logoScale = 0.5;
        this.logo.drawMenuLogo(ctx, CANVAS_W / 2, logoY, logoScale, t * 1000);
        ctx.restore();
      }
    }

    // Credits phase
    if (this.phase === 'credits') {
      const creditsAlpha = clamp((t - PHASE_CELEBRATION_END) / 1, 0, 1);
      ctx.save();
      ctx.globalAlpha = creditsAlpha;

      // Credits text scrolling up slowly
      const scrollSpeed = 15; // px per second
      const scrollOffset = (t - PHASE_CELEBRATION_END) * scrollSpeed;
      const startY = CANVAS_H * 0.65 - scrollOffset;

      ctx.font = '14px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = COLORS.ui.menuText;

      for (let i = 0; i < CREDIT_LINES.length; i++) {
        const lineY = startY + i * 35;
        if (lineY > 0 && lineY < CANVAS_H - 40) {
          ctx.strokeStyle = '#1A1A1A';
          ctx.lineWidth = 2;
          ctx.lineJoin = 'round';
          ctx.strokeText(CREDIT_LINES[i], CANVAS_W / 2, lineY);
          ctx.fillText(CREDIT_LINES[i], CANVAS_W / 2, lineY);
        }
      }

      // "Press ENTER to play again" blinking at bottom
      const blinkAlpha = 0.4 + Math.sin(t * 3.5) * 0.4;
      ctx.save();
      ctx.globalAlpha = clamp(blinkAlpha, 0, 1);
      ctx.font = '12px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = COLORS.ui.gold;
      ctx.fillText('PRESS ENTER TO PLAY AGAIN', CANVAS_W / 2, CANVAS_H - 30);
      ctx.restore();

      ctx.restore();
    }
  }

  // ================================================================
  //  HELPERS
  // ================================================================

  _spawnFirework(cx, cy) {
    const color = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
    const count = 12 + Math.floor(Math.random() * 10);

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const speed = 80 + Math.random() * 120;
      const maxLife = 0.8 + Math.random() * 0.8;
      this.fireworks.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2 + Math.random() * 3,
        color,
        life: maxLife,
        maxLife,
      });
    }
  }

  _drawBlob(ctx, cx, cy, radius, bodyColor, outlineColor, highlightColor, t, isPlayer) {
    const walkCycle = t * 3;
    const legSwing = Math.sin(walkCycle) * 0.4;

    ctx.save();
    ctx.translate(cx, cy);

    // Body
    ctx.beginPath();
    ctx.arc(0, -radius, radius, 0, Math.PI * 2);
    ctx.fillStyle = bodyColor;
    ctx.fill();
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Highlight
    ctx.beginPath();
    ctx.arc(-radius * 0.3, -radius - radius * 0.3, radius * 0.4, 0, Math.PI * 2);
    ctx.fillStyle = highlightColor + '88';
    ctx.fill();

    // Eyes (happy squint for celebration)
    ctx.fillStyle = '#1A1A1A';
    const eyeY = -radius - 1;
    // Happy closed eyes (arc smiles)
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#1A1A1A';
    ctx.beginPath();
    ctx.arc(-3, eyeY, 2.5, 0, Math.PI, false);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(3, eyeY, 2.5, 0, Math.PI, false);
    ctx.stroke();

    // Smile
    ctx.beginPath();
    ctx.arc(0, eyeY + 4, 3, 0, Math.PI, false);
    ctx.stroke();

    // Legs
    if (isPlayer) {
      for (let leg = -1; leg <= 1; leg += 2) {
        const swing = legSwing * leg;
        ctx.save();
        ctx.translate(leg * (radius * 0.4), 0);
        ctx.rotate(swing);
        ctx.fillStyle = COLORS.player.legs;
        ctx.fillRect(-2, 0, 4, 8);
        ctx.beginPath();
        ctx.arc(0, 8, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.player.legsShadow;
        ctx.fill();
        ctx.restore();
      }
    } else {
      // NPC simple legs
      for (let leg = -1; leg <= 1; leg += 2) {
        const swing = Math.sin(t * 3 + leg) * 0.3;
        ctx.save();
        ctx.translate(leg * (radius * 0.35), 0);
        ctx.rotate(swing);
        ctx.fillStyle = '#D4A76A';
        ctx.fillRect(-1.5, 0, 3, 6);
        ctx.beginPath();
        ctx.arc(0, 6, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#B08050';
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.restore();
  }
}

export default VictoryScene;
