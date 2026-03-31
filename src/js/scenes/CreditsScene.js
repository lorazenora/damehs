import Scene from './Scene.js';
import Logo from '../art/Logo.js';
import COLORS from '../art/Colors.js';
import { SCENE_CHANGE } from '../engine/EventBus.js';
import { Keys } from '../engine/InputManager.js';

const CANVAS_W = 800;
const CANVAS_H = 600;

const CREDIT_LINES = [
    'DAMEHS',
    '',
    'A very serious blob adventure',
    '',
    'Created with family game-dev energy',
    'and a deeply questionable amount of AI help',
    '',
    'Thanks for playing',
    '',
    'Press ENTER or ESC to return',
];

function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
}

export default class CreditsScene extends Scene {
    constructor(engine) {
        super(engine);
        this.logo = new Logo();
        this.stars = [];
    }

    enter() {
        this.time = 0;
        this.scrollOffset = 0;
        this.stars = [];

        for (let i = 0; i < 55; i++) {
            this.stars.push({
                x: Math.random() * CANVAS_W,
                y: Math.random() * CANVAS_H,
                size: 1 + Math.random() * 1.6,
                phase: Math.random() * Math.PI * 2,
                speed: 0.8 + Math.random() * 2.2,
                alpha: 0.25 + Math.random() * 0.6,
            });
        }
    }

    update(dt) {
        this.time += dt;
        this.scrollOffset += dt * 22;

        const input = this.engine.input;
        if (!input) return;

        if (input.wasPressed(Keys.CONFIRM) || input.wasPressed(Keys.PAUSE)) {
            if (this.engine.events) {
                this.engine.events.emit(SCENE_CHANGE, { scene: 'title' });
            }
            this.engine.sceneManager.switchTo('title');
        }
    }

    draw(layers) {
        const { bg, particles, entities, fx, ui } = layers;

        bg.clearRect(0, 0, CANVAS_W, CANVAS_H);
        particles.clearRect(0, 0, CANVAS_W, CANVAS_H);
        entities.clearRect(0, 0, CANVAS_W, CANVAS_H);
        fx.clearRect(0, 0, CANVAS_W, CANVAS_H);
        ui.clearRect(0, 0, CANVAS_W, CANVAS_H);

        this._drawBackground(bg);
        this._drawLogo(entities);
        this._drawCredits(ui);
    }

    _drawBackground(ctx) {
        const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
        grad.addColorStop(0, '#090318');
        grad.addColorStop(0.55, '#160A2D');
        grad.addColorStop(1, '#090411');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        const glow = ctx.createRadialGradient(CANVAS_W / 2, 160, 25, CANVAS_W / 2, 160, 260);
        glow.addColorStop(0, 'rgba(255, 215, 120, 0.14)');
        glow.addColorStop(1, 'rgba(255, 215, 120, 0)');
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

    _drawLogo(ctx) {
        const bob = Math.sin(this.time * 1.4) * 4;
        this.logo.drawTitleLogo(ctx, CANVAS_W / 2, 105 + bob, 0.58, this.time * 1000);
    }

    _drawCredits(ctx) {
        const panelX = 140;
        const panelY = 190;
        const panelW = 520;
        const panelH = 330;

        ctx.save();
        ctx.fillStyle = 'rgba(20, 10, 38, 0.82)';
        ctx.fillRect(panelX, panelY, panelW, panelH);
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 2;
        ctx.strokeRect(panelX, panelY, panelW, panelH);

        ctx.font = '28px "Bangers", Impact, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#130A22';
        ctx.fillStyle = '#FFE082';
        ctx.strokeText('CREDITS', CANVAS_W / 2, 215);
        ctx.fillText('CREDITS', CANVAS_W / 2, 215);

        ctx.beginPath();
        ctx.rect(panelX + 26, panelY + 48, panelW - 52, panelH - 82);
        ctx.clip();

        ctx.font = '13px "Press Start 2P", monospace';
        ctx.fillStyle = COLORS.ui.menuText;
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(5, 5, 10, 0.9)';

        const startY = panelY + 315 - this.scrollOffset;
        for (let i = 0; i < CREDIT_LINES.length; i++) {
            const y = startY + i * 34;
            if (y < panelY + 28 || y > panelY + panelH - 22) continue;
            ctx.strokeText(CREDIT_LINES[i], CANVAS_W / 2, y);
            ctx.fillText(CREDIT_LINES[i], CANVAS_W / 2, y);
        }

        ctx.restore();

        const blinkAlpha = 0.45 + Math.sin(this.time * 3.2) * 0.35;
        ctx.save();
        ctx.globalAlpha = clamp(blinkAlpha, 0.15, 1);
        ctx.font = '12px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = COLORS.ui.gold;
        ctx.fillText('ENTER / ESC TO RETURN', CANVAS_W / 2, 548);
        ctx.restore();
    }
}
