import Scene from './Scene.js';
import Logo from '../art/Logo.js';
import COLORS from '../art/Colors.js';
import { SCENE_CHANGE } from '../engine/EventBus.js';
import { Keys } from '../engine/InputManager.js';

const CANVAS_W = 800;
const CANVAS_H = 600;

const MODE_OPTIONS = [
    { label: 'NORMAL', scene: 'storyIntro', mode: 'normal', subtitle: 'Play the full adventure normally.' },
    { label: 'BABY BUILD', scene: 'storyIntro', mode: 'babyBuild', subtitle: 'Softer bosses, fewer attacks, diaper mode.' },
    { label: 'BOSS RUSH', scene: 'bossRush', mode: 'bossRush', subtitle: 'Pick any boss fight instantly for testing.' },
    { label: 'ONE LIFE', scene: 'storyIntro', mode: 'oneLife', subtitle: 'One death ends the whole run. No retries.' },
    { label: 'BACK TO TITLE', scene: 'title', mode: null, subtitle: 'Return to the main menu.' },
];

function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
}

export default class GameModeScene extends Scene {
    constructor(engine) {
        super(engine);
        this.logo = new Logo();
        this.stars = [];
    }

    enter() {
        this.time = 0;
        this.selectedOption = 0;
        this.stars = [];

        for (let i = 0; i < 52; i++) {
            this.stars.push({
                x: Math.random() * CANVAS_W,
                y: Math.random() * CANVAS_H,
                size: 1 + Math.random() * 1.4,
                alpha: 0.25 + Math.random() * 0.55,
                phase: Math.random() * Math.PI * 2,
                speed: 0.9 + Math.random() * 1.8,
            });
        }
    }

    update(dt) {
        this.time += dt;
        const input = this.engine.input;
        if (!input) return;

        if (input.wasPressed(Keys.UP)) {
            this.selectedOption = (this.selectedOption - 1 + MODE_OPTIONS.length) % MODE_OPTIONS.length;
        } else if (input.wasPressed(Keys.DOWN)) {
            this.selectedOption = (this.selectedOption + 1) % MODE_OPTIONS.length;
        }

        if (input.wasPressed(Keys.PAUSE)) {
            this._goToOption(MODE_OPTIONS[MODE_OPTIONS.length - 1]);
            return;
        }

        if (input.wasPressed(Keys.CONFIRM)) {
            this._goToOption(MODE_OPTIONS[this.selectedOption]);
        }
    }

    _goToOption(option) {
        if (option.mode) {
            this.engine.gameMode = option.mode;
        }

        if (this.engine.events) {
            this.engine.events.emit(SCENE_CHANGE, { scene: option.scene });
        }
        this.engine.sceneManager.switchTo(option.scene);
    }

    draw(layers) {
        const { bg, particles, entities, fx, ui } = layers;

        bg.clearRect(0, 0, CANVAS_W, CANVAS_H);
        particles.clearRect(0, 0, CANVAS_W, CANVAS_H);
        entities.clearRect(0, 0, CANVAS_W, CANVAS_H);
        fx.clearRect(0, 0, CANVAS_W, CANVAS_H);
        ui.clearRect(0, 0, CANVAS_W, CANVAS_H);

        this._drawBackground(bg);
        this._drawHeader(entities);
        this._drawMenu(ui);
    }

    _drawBackground(ctx) {
        const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
        grad.addColorStop(0, '#080315');
        grad.addColorStop(0.5, '#160C2E');
        grad.addColorStop(1, '#090411');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        const glow = ctx.createRadialGradient(CANVAS_W / 2, 110, 25, CANVAS_W / 2, 110, 260);
        glow.addColorStop(0, 'rgba(255, 224, 130, 0.12)');
        glow.addColorStop(1, 'rgba(255, 224, 130, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        for (const star of this.stars) {
            const twinkle = 0.5 + Math.sin(this.time * star.speed + star.phase) * 0.5;
            ctx.globalAlpha = clamp(star.alpha * twinkle, 0.08, 1);
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
            ctx.fillStyle = '#FFFFFF';
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }

    _drawHeader(ctx) {
        this.logo.drawTitleLogo(ctx, CANVAS_W / 2, 74, 0.45, this.time * 1000);

        ctx.save();
        ctx.font = '28px "Bangers", Impact, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#120818';
        ctx.fillStyle = '#FFE082';
        ctx.strokeText('GAME MODE', CANVAS_W / 2, 170);
        ctx.fillText('GAME MODE', CANVAS_W / 2, 170);

        ctx.font = '10px "Press Start 2P", monospace';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(10, 6, 20, 0.95)';
        ctx.fillStyle = '#F7E7A1';
        ctx.strokeText('CHOOSE HOW YOU WANT TO PLAY', CANVAS_W / 2, 202);
        ctx.fillText('CHOOSE HOW YOU WANT TO PLAY', CANVAS_W / 2, 202);
        ctx.restore();
    }

    _drawMenu(ctx) {
        const panelX = 116;
        const panelY = 238;
        const panelW = 568;
        const panelH = 292;

        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
        ctx.shadowBlur = 24;
        ctx.fillStyle = 'rgba(20, 10, 38, 0.86)';
        ctx.fillRect(panelX, panelY, panelW, panelH);
        ctx.restore();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 2;
        ctx.strokeRect(panelX, panelY, panelW, panelH);

        for (let i = 0; i < MODE_OPTIONS.length; i++) {
            const option = MODE_OPTIONS[i];
            const isSelected = i === this.selectedOption;
            const rowY = panelY + 22 + i * 42;
            const rowH = 32;

            if (isSelected) {
                const pulse = 0.72 + Math.sin(this.time * 5) * 0.18;
                ctx.save();
                ctx.globalAlpha = pulse;
                ctx.fillStyle = 'rgba(183, 132, 255, 0.28)';
                ctx.fillRect(panelX + 14, rowY - 2, panelW - 28, rowH);
                ctx.restore();
            }

            ctx.save();
            ctx.font = '12px "Press Start 2P", monospace';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'rgba(10, 6, 20, 0.95)';
            ctx.fillStyle = isSelected ? '#FFF4C7' : '#F6F0FF';
            ctx.strokeText(option.label, panelX + 44, rowY + 13);
            ctx.fillText(option.label, panelX + 44, rowY + 12);

            if (isSelected) {
                ctx.textAlign = 'right';
                ctx.fillStyle = '#FFE082';
                ctx.strokeText('▶', panelX + 30, rowY + 13);
                ctx.fillText('▶', panelX + 30, rowY + 12);
            }
            ctx.restore();
        }

        const selected = MODE_OPTIONS[this.selectedOption];
        ctx.save();
        ctx.font = '10px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(10, 6, 20, 0.95)';
        ctx.fillStyle = COLORS.ui.menuText;
        ctx.strokeText(selected.subtitle, CANVAS_W / 2, panelY + panelH - 44);
        ctx.fillText(selected.subtitle, CANVAS_W / 2, panelY + panelH - 45);

        ctx.fillStyle = COLORS.ui.gold;
        ctx.strokeText('ENTER TO SELECT   ESC TO RETURN', CANVAS_W / 2, panelY + panelH - 18);
        ctx.fillText('ENTER TO SELECT   ESC TO RETURN', CANVAS_W / 2, panelY + panelH - 19);
        ctx.restore();
    }
}
