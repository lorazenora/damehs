import Scene from './Scene.js';
import Player from '../entities/Player.js';
import COLORS from '../art/Colors.js';
import Backgrounds from '../art/Backgrounds.js';
import Effects from '../systems/Effects.js';
import { Keys } from '../engine/InputManager.js';

// ── Constants ────────────────────────────────────────────────────────
const W = 800;
const H = 600;

const APPROACH_DURATION = 2.0;
const CASTING_DURATION = 1.5;
const GRANTING_DURATION = 1.0;
const CELEBRATION_DURATION = 2.0;
const ARM_SPROUT_MS = 300;

const DIALOGUE_LINES = [
    { speaker: 'Armsworth', text: 'HALT! I am Armsworth the Adequate!' },
    { speaker: 'Armsworth', text: 'I have waited my ENTIRE LIFE for someone like you!' },
    { speaker: 'Blip', text: 'Someone brave and heroic?' },
    { speaker: 'Armsworth', text: 'Someone with no arms.' },
    { speaker: 'Armsworth', text: 'Behold... ARM CONJURATION!' },
];

const CELEBRATION_LINES = [
    { speaker: '', text: 'Blip received ARMS!' },
    { speaker: '', text: 'Blip received the ENCHANTED SWORD!' },
    { speaker: 'Armsworth', text: 'Now go! Save your village!' },
];

// ── Easing helpers ───────────────────────────────────────────────────
function easeOutElastic(t) {
    if (t === 0 || t === 1) return t;
    const c4 = (2 * Math.PI) / 3;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

// ── WizardScene ──────────────────────────────────────────────────────
class WizardScene extends Scene {
    constructor(engine) {
        super(engine);
        this.skipButton = null;
    }

    // ----------------------------------------------------------------
    //  enter
    // ----------------------------------------------------------------
    enter(data) {
        this.time = 0;
        this.phase = 'approach'; // approach, dialogue, casting, granting, celebration, exit
        this._mountSkipButton();

        this.player = new Player(100, 450);
        this.player.setHatStyle(this.engine.equippedHat);
        this.player.setColorStyle(this.engine.equippedColor);
        this.player.setBabyMode(this.engine.gameMode === 'babyBuild');
        this.effects = new Effects();

        // Wizard position
        this.wizardX = 500;
        this.wizardY = 350;

        // Dialogue state
        this.dialogueIndex = 0;
        this.dialogueTimer = 0;

        // Phase timers
        this.castingTimer = 0;
        this.grantingTimer = 0;
        this.celebrationTimer = 0;

        // Wizard animation
        this.orbGlow = 0;
        this.magicParticles = [];
        this.armSproutProgress = 0;

        // Wizard idle
        this._wizardStars = [];
        for (let i = 0; i < 7; i++) {
            this._wizardStars.push({
                ox: (Math.random() - 0.5) * 22,
                oy: 10 + Math.random() * 40,
                size: 2 + Math.random() * 2,
                phase: Math.random() * Math.PI * 2,
            });
        }

        // Casting magic circle
        this._circleAngle = 0;

        // Granting flash
        this._flashOpacity = 0;

        // Sword materialise
        this._swordAppear = 0;
        this._swordAngle = 0;

        // Celebration dialogue sub-index
        this._celebLineIndex = 0;
        this._celebLineTimer = 0;
    }

    exit() {
        this._removeSkipButton();
    }

    // ----------------------------------------------------------------
    //  update
    // ----------------------------------------------------------------
    update(dt) {
        this.time += dt;
        this.effects.update(dt);

        // Wizard idle bob
        this.orbGlow = 10 + 10 * Math.sin(this.time * 3);

        switch (this.phase) {
            case 'approach':
                this._updateApproach(dt);
                break;
            case 'dialogue':
                this._updateDialogue(dt);
                break;
            case 'casting':
                this._updateCasting(dt);
                break;
            case 'granting':
                this._updateGranting(dt);
                break;
            case 'celebration':
                this._updateCelebration(dt);
                break;
            case 'exit':
                this._updateExit(dt);
                break;
        }
    }

    // ── Phase updates ────────────────────────────────────────────────

    _updateApproach(dt) {
        this.dialogueTimer += dt;
        // Walk player toward wizard
        const targetX = 300;
        if (this.player.x < targetX) {
            this.player.x += 100 * dt;
            this.player.state = 'walking';
            this.player.walkCycle += dt * 8;
            this.player.facing = 1;
        } else {
            this.player.x = targetX;
            this.player.state = 'idle';
        }
        this.player.idleBob = Math.sin(this.player.animTimer * (Math.PI * 2 / 1.5)) * 2;
        this.player.animTimer += dt;

        if (this.dialogueTimer >= APPROACH_DURATION) {
            this.phase = 'dialogue';
            this.dialogueIndex = 0;
            this.dialogueTimer = 0;
            this.player.state = 'idle';
        }
    }

    _updateDialogue(dt) {
        this.player.animTimer += dt;
        this.player.idleBob = Math.sin(this.player.animTimer * (Math.PI * 2 / 1.5)) * 2;

        const input = this.engine.input;
        if (input.wasPressed(Keys.CONFIRM)) {
            this.dialogueIndex++;
            if (this.dialogueIndex >= DIALOGUE_LINES.length) {
                this.phase = 'casting';
                this.castingTimer = 0;
            }
        }
    }

    _updateCasting(dt) {
        this.castingTimer += dt;
        this.player.animTimer += dt;
        this.player.idleBob = Math.sin(this.player.animTimer * (Math.PI * 2 / 1.5)) * 2;

        // Intensify orb glow
        this.orbGlow = 20 + 10 * Math.sin(this.time * 6);

        // Magic circle rotation
        this._circleAngle += dt * 2;

        // Spawn golden particles from orb
        if (Math.random() < 0.6) {
            this.magicParticles.push({
                x: this.wizardX + 18,
                y: this.wizardY - 60,
                vx: (Math.random() - 0.5) * 60,
                vy: -(40 + Math.random() * 60),
                life: 0.6 + Math.random() * 0.4,
                maxLife: 1.0,
                size: 2 + Math.random() * 3,
            });
        }

        // Update magic particles
        this._updateMagicParticles(dt);

        if (this.castingTimer >= CASTING_DURATION) {
            this.phase = 'granting';
            this.grantingTimer = 0;
            this.armSproutProgress = 0;
            this._flashOpacity = 0;
            this._swordAppear = 0;
            this._swordAngle = Math.PI * 4;
        }
    }

    _updateGranting(dt) {
        this.grantingTimer += dt;
        this.player.animTimer += dt;
        this.player.idleBob = Math.sin(this.player.animTimer * (Math.PI * 2 / 1.5)) * 2;

        const t = this.grantingTimer / GRANTING_DURATION;

        // Screen flash: opacity 0 -> 0.6 -> 0
        if (t < 0.3) {
            this._flashOpacity = (t / 0.3) * 0.6;
        } else {
            this._flashOpacity = 0.6 * (1 - (t - 0.3) / 0.7);
        }
        this._flashOpacity = clamp(this._flashOpacity, 0, 0.6);

        // Arm sprout (elastic ease-out over 300ms)
        const sproutT = clamp(this.grantingTimer / (ARM_SPROUT_MS / 1000), 0, 1);
        this.armSproutProgress = easeOutElastic(sproutT);

        // Grant arms on player at the right moment
        if (sproutT >= 0.5 && !this.player.hasArms) {
            this.player.grantArms();
        }

        // Sword materialise (rotate in, shrink angle)
        this._swordAppear = clamp(t * 1.5, 0, 1);
        this._swordAngle = Math.PI * 4 * (1 - this._swordAppear);

        // Radial burst particles
        if (this.grantingTimer < 0.2) {
            for (let i = 0; i < 3; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = 80 + Math.random() * 120;
                this.effects.spawn({
                    x: this.player.x,
                    y: this.player.y - 10,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    life: 0.4 + Math.random() * 0.3,
                    size: 3 + Math.random() * 3,
                    color: '#FFD700',
                    type: 'star',
                    rotation: Math.random() * Math.PI * 2,
                    rotSpeed: (Math.random() - 0.5) * 8,
                    gravity: 0,
                });
            }
        }

        this._updateMagicParticles(dt);

        if (this.grantingTimer >= GRANTING_DURATION) {
            this.phase = 'celebration';
            this.celebrationTimer = 0;
            this._celebLineIndex = 0;
            this._celebLineTimer = 0;
            this.player.state = 'victory';
            this.player.victoryTimer = 0;
            // Big sparkle burst
            this.effects.sparkles(this.player.x, this.player.y - 10, '#FFD700', 20);
            this.effects.sparkles(this.player.x, this.player.y - 10, '#E0AAFF', 12);
        }
    }

    _updateCelebration(dt) {
        this.celebrationTimer += dt;
        this._celebLineTimer += dt;

        // Player victory bounce
        this.player.victoryTimer += dt;
        this.player.y = 450 - Math.abs(Math.sin(this.player.victoryTimer * 5)) * 20;
        this.player.animTimer += dt;

        const input = this.engine.input;

        // Auto-advance celebration lines or on confirm
        if (input.wasPressed(Keys.CONFIRM) || this._celebLineTimer > 1.5) {
            if (this._celebLineIndex < CELEBRATION_LINES.length - 1) {
                this._celebLineIndex++;
                this._celebLineTimer = 0;
            }
        }

        if (this.celebrationTimer >= CELEBRATION_DURATION) {
            this.phase = 'exit';
        }
    }

    _updateExit(dt) {
        // Transition to pre-boss1 story scene (main.js wrapper injects data)
        this.engine.sceneManager.switchTo('storyPreBoss1');
    }

    _skipScene() {
        this.engine.sceneManager.switchTo('storyPreBoss1');
    }

    // ── Magic particles ──────────────────────────────────────────────

    _updateMagicParticles(dt) {
        for (let i = this.magicParticles.length - 1; i >= 0; i--) {
            const p = this.magicParticles[i];
            p.life -= dt;
            if (p.life <= 0) {
                this.magicParticles.splice(i, 1);
                continue;
            }
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 30 * dt; // slight gravity arc
        }
    }

    // ----------------------------------------------------------------
    //  draw
    // ----------------------------------------------------------------
    draw(layers) {
        const { bg, particles, entities, fx, ui } = layers;

        // Clear all layers
        bg.clearRect(0, 0, W, H);
        particles.clearRect(0, 0, W, H);
        entities.clearRect(0, 0, W, H);
        fx.clearRect(0, 0, W, H);
        ui.clearRect(0, 0, W, H);

        // Background - tutorial area
        Backgrounds.drawTutorialArea(bg, this.time);

        // Magic particles (on particles layer)
        this._drawMagicParticles(particles);

        // Wizard (entities layer)
        this._drawWizard(entities);

        // Player (entities layer)
        this.player.draw(entities);

        // Effects particles + flash
        this.effects.draw(fx);

        // Casting magic circle
        if (this.phase === 'casting' || this.phase === 'granting') {
            this._drawMagicCircle(fx);
        }

        // Granting flash
        if (this._flashOpacity > 0) {
            fx.save();
            fx.globalAlpha = this._flashOpacity * 0.2;
            fx.fillStyle = '#FFFFFF';
            fx.fillRect(0, 0, W, H);
            fx.restore();
        }

        // Dialogue box
        this._drawDialogue(ui);
    }

    // ── Wizard drawing ───────────────────────────────────────────────

    _drawWizard(ctx) {
        const wx = this.wizardX;
        const wy = this.wizardY;
        const c = COLORS.wizard;

        // Idle hover bob
        const bob = Math.sin(this.time * 2) * 2;

        ctx.save();
        ctx.translate(wx, wy + bob);

        // 1. Robe / body - curved triangle
        ctx.fillStyle = c.robe;
        ctx.beginPath();
        ctx.moveTo(0, -30); // top center (shoulders)
        ctx.bezierCurveTo(-8, -10, -18, 15, -15, 30); // left side
        ctx.lineTo(15, 30); // bottom
        ctx.bezierCurveTo(18, 15, 8, -10, 0, -30); // right side
        ctx.closePath();
        ctx.fill();

        // Gold trim at bottom
        ctx.strokeStyle = c.stars;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-15, 30);
        ctx.lineTo(15, 30);
        ctx.stroke();

        // 2. Stars on robe (four-pointed stars = two overlapping rotated diamonds)
        for (const star of this._wizardStars) {
            const twinkle = 0.3 + 0.7 * Math.abs(Math.sin(this.time * 2 + star.phase));
            ctx.save();
            ctx.globalAlpha = twinkle;
            ctx.fillStyle = c.stars;
            ctx.translate(star.ox, star.oy - 30);
            const s = star.size;
            // First diamond
            ctx.beginPath();
            ctx.moveTo(0, -s);
            ctx.lineTo(s * 0.35, 0);
            ctx.lineTo(0, s);
            ctx.lineTo(-s * 0.35, 0);
            ctx.closePath();
            ctx.fill();
            // Second diamond (rotated 90 degrees)
            ctx.beginPath();
            ctx.moveTo(-s, 0);
            ctx.lineTo(0, s * 0.35);
            ctx.lineTo(s, 0);
            ctx.lineTo(0, -s * 0.35);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        // 3. Head
        ctx.fillStyle = c.skin;
        ctx.strokeStyle = COLORS.player.outline;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -38, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // 4. Wizard hat
        // Brim (ellipse)
        ctx.fillStyle = c.robe;
        ctx.beginPath();
        ctx.ellipse(0, -50, 15, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Hat body (pointed triangle)
        ctx.beginPath();
        ctx.moveTo(0, -85); // tip
        ctx.lineTo(-12, -50);
        ctx.lineTo(12, -50);
        ctx.closePath();
        ctx.fill();

        // Gold band
        ctx.strokeStyle = c.stars;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-12, -52);
        ctx.lineTo(12, -52);
        ctx.stroke();

        // Gold star at tip
        ctx.fillStyle = c.stars;
        ctx.save();
        ctx.translate(0, -85);
        const ts = 5;
        ctx.beginPath();
        ctx.moveTo(0, -ts);
        ctx.lineTo(ts * 0.35, 0);
        ctx.lineTo(0, ts);
        ctx.lineTo(-ts * 0.35, 0);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-ts, 0);
        ctx.lineTo(0, ts * 0.35);
        ctx.lineTo(ts, 0);
        ctx.lineTo(0, -ts * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // 5. Eyes - white circles with purple-glow pupils
        for (let side = -1; side <= 1; side += 2) {
            const ex = side * 6;
            const ey = -40;
            // White
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(ex, ey, 5, 0, Math.PI * 2);
            ctx.fill();
            // Pupil with purple glow
            ctx.save();
            ctx.shadowBlur = 4;
            ctx.shadowColor = c.orb;
            ctx.fillStyle = COLORS.player.outline;
            ctx.beginPath();
            ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // 6. Beard - wavy triangle from chin
        ctx.fillStyle = c.beard;
        ctx.beginPath();
        ctx.moveTo(-6, -24); // left of chin
        ctx.lineTo(6, -24);  // right of chin
        // Wavy bottom edge
        ctx.bezierCurveTo(5, -14, 3, -8, 0, -4);
        ctx.bezierCurveTo(-3, -8, -5, -14, -6, -24);
        ctx.closePath();
        ctx.fill();

        // 7. Staff - right side
        const staffX = 18;
        ctx.strokeStyle = '#8D6E43';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(staffX, -60);
        ctx.lineTo(staffX, 10);
        ctx.stroke();

        // Orb on top of staff
        const orbPulse = this.phase === 'casting' ? 30 : this.orbGlow;
        const orbSizePulse = this.phase === 'casting'
            ? 8 + 2 * Math.sin(this.time * 8)
            : 8;
        ctx.save();
        ctx.shadowBlur = orbPulse;
        ctx.shadowColor = c.orb;
        const orbGrad = ctx.createRadialGradient(staffX, -60, 0, staffX, -60, orbSizePulse);
        orbGrad.addColorStop(0, c.orb);
        orbGrad.addColorStop(1, c.orbEdge);
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(staffX, -60, orbSizePulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.restore();
    }

    // ── Magic circle on ground below player ──────────────────────────

    _drawMagicCircle(ctx) {
        const cx = this.player.x;
        const cy = this.player.y + 20;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(this._circleAngle);

        // Outer ring
        ctx.strokeStyle = '#FFD700';
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.7;
        ctx.beginPath();
        ctx.ellipse(0, 0, 35, 10, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Inner ring
        ctx.beginPath();
        ctx.ellipse(0, 0, 25, 7, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Rune-like marks around the ring
        for (let i = 0; i < 8; i++) {
            const angle = (Math.PI * 2 * i) / 8;
            const rx = Math.cos(angle) * 30;
            const ry = Math.sin(angle) * 8.5;
            ctx.save();
            ctx.translate(rx, ry);
            ctx.fillStyle = '#FFD700';
            ctx.globalAlpha = 0.8;
            // Small diamond rune
            ctx.beginPath();
            ctx.moveTo(0, -3);
            ctx.lineTo(2, 0);
            ctx.lineTo(0, 3);
            ctx.lineTo(-2, 0);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        ctx.restore();
    }

    // ── Magic particles (golden fountain from orb) ───────────────────

    _drawMagicParticles(ctx) {
        for (const p of this.magicParticles) {
            const alpha = clamp(p.life / p.maxLife, 0, 1);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = '#FFD700';
            ctx.shadowBlur = 6;
            ctx.shadowColor = '#FFD700';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    // ── Dialogue box ─────────────────────────────────────────────────

    _drawDialogue(ctx) {
        let line = null;
        let showPrompt = false;

        if (this.phase === 'dialogue' && this.dialogueIndex < DIALOGUE_LINES.length) {
            line = DIALOGUE_LINES[this.dialogueIndex];
            showPrompt = true;
        } else if (this.phase === 'celebration' && this._celebLineIndex < CELEBRATION_LINES.length) {
            line = CELEBRATION_LINES[this._celebLineIndex];
        }

        if (!line) return;

        const boxX = 60;
        const boxY = H - 140;
        const boxW = W - 120;
        const boxH = 100;
        const uiC = COLORS.ui;

        // Box background
        ctx.save();
        ctx.fillStyle = uiC.dialogueBg;
        ctx.strokeStyle = uiC.dialogueBorder;
        ctx.lineWidth = 3;

        // Rounded rect
        const r = 8;
        ctx.beginPath();
        ctx.moveTo(boxX + r, boxY);
        ctx.lineTo(boxX + boxW - r, boxY);
        ctx.quadraticCurveTo(boxX + boxW, boxY, boxX + boxW, boxY + r);
        ctx.lineTo(boxX + boxW, boxY + boxH - r);
        ctx.quadraticCurveTo(boxX + boxW, boxY + boxH, boxX + boxW - r, boxY + boxH);
        ctx.lineTo(boxX + r, boxY + boxH);
        ctx.quadraticCurveTo(boxX, boxY + boxH, boxX, boxY + boxH - r);
        ctx.lineTo(boxX, boxY + r);
        ctx.quadraticCurveTo(boxX, boxY, boxX + r, boxY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner border
        ctx.strokeStyle = uiC.dialogueInnerBorder;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(boxX + r + 4, boxY + 4);
        ctx.lineTo(boxX + boxW - r - 4, boxY + 4);
        ctx.quadraticCurveTo(boxX + boxW - 4, boxY + 4, boxX + boxW - 4, boxY + r + 4);
        ctx.lineTo(boxX + boxW - 4, boxY + boxH - r - 4);
        ctx.quadraticCurveTo(boxX + boxW - 4, boxY + boxH - 4, boxX + boxW - r - 4, boxY + boxH - 4);
        ctx.lineTo(boxX + r + 4, boxY + boxH - 4);
        ctx.quadraticCurveTo(boxX + 4, boxY + boxH - 4, boxX + 4, boxY + boxH - r - 4);
        ctx.lineTo(boxX + 4, boxY + r + 4);
        ctx.quadraticCurveTo(boxX + 4, boxY + 4, boxX + r + 4, boxY + 4);
        ctx.closePath();
        ctx.stroke();

        // Speaker name
        let textY = boxY + 30;
        if (line.speaker) {
            ctx.font = 'bold 18px Bangers, cursive';
            ctx.fillStyle = uiC.dialogueBorder;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(line.speaker + ':', boxX + 18, textY);
            textY += 26;
        }

        // Dialogue text
        ctx.font = '16px Bangers, cursive';
        ctx.fillStyle = uiC.textPrimary;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(line.text, boxX + 18, textY);

        // Advance prompt (blinking triangle)
        if (showPrompt) {
            const blink = Math.sin(this.time * 5) > 0;
            if (blink) {
                ctx.fillStyle = uiC.dialogueBorder;
                ctx.beginPath();
                const tx = boxX + boxW - 24;
                const ty = boxY + boxH - 20;
                ctx.moveTo(tx, ty);
                ctx.lineTo(tx + 10, ty + 5);
                ctx.lineTo(tx, ty + 10);
                ctx.closePath();
                ctx.fill();
            }
        }

        ctx.restore();
    }

    _mountSkipButton() {
        this._removeSkipButton();

        const container = document.getElementById('game-container');
        if (!container) return;

        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Skip';
        button.setAttribute('aria-label', 'Skip cutscene');
        button.style.cssText = [
            'position:absolute',
            'top:16px',
            'right:16px',
            'z-index:200',
            'padding:10px 14px',
            'border:2px solid #FFE082',
            'border-radius:999px',
            'background:rgba(24, 12, 48, 0.88)',
            'color:#FFF4C7',
            'font:12px "Press Start 2P", monospace',
            'cursor:pointer',
            'box-shadow:0 8px 24px rgba(0,0,0,0.28)'
        ].join(';');
        button.addEventListener('click', this._onSkipClick);

        this.skipButton = button;
        container.appendChild(button);
    }

    _removeSkipButton() {
        if (!this.skipButton) return;
        this.skipButton.removeEventListener('click', this._onSkipClick);
        this.skipButton.remove();
        this.skipButton = null;
    }

    _onSkipClick = () => {
        this._skipScene();
    };
}

export default WizardScene;
