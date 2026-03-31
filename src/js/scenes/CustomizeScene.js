import Scene from './Scene.js';
import Logo from '../art/Logo.js';
import Player from '../entities/Player.js';
import COLORS from '../art/Colors.js';
import { SCENE_CHANGE } from '../engine/EventBus.js';
import { Keys } from '../engine/InputManager.js';

const CANVAS_W = 800;
const CANVAS_H = 600;
const TABS = ['accessories', 'color'];
const COLOR_OPTIONS = ['blue', 'yellow', 'orange', 'white', 'red', 'pink', 'purple', 'green'];

function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
}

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

function colorLabel(style) {
    if (!style) return 'Blue';
    return style.charAt(0).toUpperCase() + style.slice(1);
}

function colorSwatch(style) {
    const swatches = {
        blue: '#5B9BD5',
        yellow: '#F2D15B',
        orange: '#F28C3C',
        white: '#E8EEF7',
        red: '#E35D6A',
        pink: '#F38BCB',
        purple: '#9A72E8',
        green: '#5FCB83',
    };
    return swatches[style] || swatches.blue;
}

export default class CustomizeScene extends Scene {
    constructor(engine) {
        super(engine);
        this.logo = new Logo();
        this.previewPlayer = new Player(0, 0);
        this.previewPlayer.hasArms = true;
        this.previewPlayer.grounded = true;
        this.stars = [];
    }

    enter() {
        this.time = 0;
        this.activeTab = 'accessories';
        this.selectedIndices = { accessories: 0, color: 0 };
        this.stars = [];

        this.accessoryOptions = [{ id: null, label: 'No Accessory' }];
        const unlocked = Array.isArray(this.engine.unlockedHats) ? this.engine.unlockedHats : [];
        for (const hat of unlocked) {
            this.accessoryOptions.push({ id: hat, label: hatLabel(hat) });
        }

        this.colorOptions = COLOR_OPTIONS.map((color) => ({
            id: color,
            label: colorLabel(color),
        }));

        const equippedAccessoryIndex = this.accessoryOptions.findIndex((option) => option.id === this.engine.equippedHat);
        if (equippedAccessoryIndex >= 0) {
            this.selectedIndices.accessories = equippedAccessoryIndex;
        }

        const equippedColorIndex = this.colorOptions.findIndex((option) => option.id === this.engine.equippedColor);
        if (equippedColorIndex >= 0) {
            this.selectedIndices.color = equippedColorIndex;
        }

        for (let i = 0; i < 48; i++) {
            this.stars.push({
                x: Math.random() * CANVAS_W,
                y: Math.random() * CANVAS_H,
                size: 1 + Math.random() * 1.5,
                alpha: 0.25 + Math.random() * 0.55,
                phase: Math.random() * Math.PI * 2,
                speed: 0.8 + Math.random() * 2.0,
            });
        }
    }

    update(dt) {
        this.time += dt;
        this.previewPlayer.setHatStyle(this._getPreviewHat());
        this.previewPlayer.setColorStyle(this._getPreviewColor());
        this.previewPlayer.update(dt, { isDown: () => false, wasPressed: () => false });

        const input = this.engine.input;
        if (!input) return;

        if (input.wasPressed(Keys.UP)) {
            this._moveVertical(-1);
        } else if (input.wasPressed(Keys.DOWN)) {
            this._moveVertical(1);
        }

        const options = this._getActiveOptions();
        if (input.wasPressed(Keys.LEFT)) {
            this.selectedIndices[this.activeTab] = (this.selectedIndices[this.activeTab] - 1 + options.length) % options.length;
        } else if (input.wasPressed(Keys.RIGHT)) {
            this.selectedIndices[this.activeTab] = (this.selectedIndices[this.activeTab] + 1) % options.length;
        }

        if (input.wasPressed(Keys.CONFIRM)) {
            const selected = options[this.selectedIndices[this.activeTab]];
            if (this.activeTab === 'accessories') {
                this.engine.equippedHat = selected.id;
            } else {
                this.engine.equippedColor = selected.id;
            }
        }

        if (input.wasPressed(Keys.PAUSE)) {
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
        this._drawPreview(entities);
        this._drawInventory(ui);
    }

    _getActiveOptions() {
        return this.activeTab === 'accessories' ? this.accessoryOptions : this.colorOptions;
    }

    _getPreviewHat() {
        const option = this.accessoryOptions[this.selectedIndices.accessories];
        return option ? option.id : this.engine.equippedHat;
    }

    _getPreviewColor() {
        const option = this.colorOptions[this.selectedIndices.color];
        return option ? option.id : this.engine.equippedColor;
    }

    _moveVertical(direction) {
        const columns = 4;
        const options = this._getActiveOptions();
        const currentIndex = this.selectedIndices[this.activeTab];
        const currentRow = Math.floor(currentIndex / columns);
        const maxRow = Math.floor((options.length - 1) / columns);

        if (direction < 0) {
            if (currentRow > 0) {
                this.selectedIndices[this.activeTab] = Math.max(0, currentIndex - columns);
                return;
            }

            if (this.activeTab !== TABS[0]) {
                this.activeTab = TABS[TABS.indexOf(this.activeTab) - 1];
            }
            return;
        }

        if (currentRow < maxRow) {
            this.selectedIndices[this.activeTab] = Math.min(options.length - 1, currentIndex + columns);
            return;
        }

        if (this.activeTab !== TABS[TABS.length - 1]) {
            this.activeTab = TABS[TABS.indexOf(this.activeTab) + 1];
        }
    }

    _drawBackground(ctx) {
        const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
        grad.addColorStop(0, '#0A0418');
        grad.addColorStop(0.55, '#180C32');
        grad.addColorStop(1, '#0A0411');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        const glow = ctx.createRadialGradient(CANVAS_W / 2, 140, 30, CANVAS_W / 2, 140, 280);
        glow.addColorStop(0, 'rgba(255, 224, 130, 0.10)');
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

    _drawPreview(ctx) {
        this.logo.drawTitleLogo(ctx, CANVAS_W / 2, 64, 0.42, this.time * 1000);

        ctx.save();
        ctx.fillStyle = 'rgba(21, 10, 43, 0.92)';
        ctx.fillRect(150, 136, 500, 222);
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 2;
        ctx.strokeRect(150, 136, 500, 222);

        ctx.font = '24px "Bangers", Impact, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#120818';
        ctx.fillStyle = '#FFE082';
        ctx.strokeText('CURRENT OUTFIT', CANVAS_W / 2, 166);
        ctx.fillText('CURRENT OUTFIT', CANVAS_W / 2, 166);
        ctx.restore();

        this.previewPlayer.x = CANVAS_W / 2;
        this.previewPlayer.y = 278;
        this.previewPlayer.draw(ctx);

        ctx.save();
        ctx.font = '9px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(16, 10, 32, 0.95)';
        ctx.fillStyle = '#F6F0FF';
        ctx.strokeText(`Preview Accessory: ${hatLabel(this._getPreviewHat())}`, CANVAS_W / 2, 320);
        ctx.fillText(`Preview Accessory: ${hatLabel(this._getPreviewHat())}`, CANVAS_W / 2, 319);
        ctx.strokeText(`Preview Color: ${colorLabel(this._getPreviewColor())}`, CANVAS_W / 2, 342);
        ctx.fillText(`Preview Color: ${colorLabel(this._getPreviewColor())}`, CANVAS_W / 2, 341);
        ctx.strokeText(`Equipped: ${hatLabel(this.engine.equippedHat)} / ${colorLabel(this.engine.equippedColor)}`, CANVAS_W / 2, 354);
        ctx.fillText(`Equipped: ${hatLabel(this.engine.equippedHat)} / ${colorLabel(this.engine.equippedColor)}`, CANVAS_W / 2, 353);
        ctx.restore();
    }

    _drawInventory(ctx) {
        const panelX = 70;
        const panelY = 386;
        const panelW = 660;
        const panelH = 178;

        ctx.save();
        ctx.fillStyle = 'rgba(20, 10, 38, 0.88)';
        ctx.fillRect(panelX, panelY, panelW, panelH);
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 2;
        ctx.strokeRect(panelX, panelY, panelW, panelH);
        ctx.restore();

        this._drawTabs(ctx, panelX, panelY);

        const options = this._getActiveOptions();
        if (this.activeTab === 'accessories' && options.length === 1) {
            ctx.save();
            ctx.font = '10px "Press Start 2P", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'rgba(16, 10, 32, 0.95)';
            ctx.fillStyle = '#F6F0FF';
            ctx.strokeText('BEAT BOSSES TO EARN ACCESSORIES', CANVAS_W / 2, panelY + 100);
            ctx.fillText('BEAT BOSSES TO EARN ACCESSORIES', CANVAS_W / 2, panelY + 99);
            ctx.restore();
        }

        const columns = 4;
        const slotW = 140;
        const slotH = 48;
        const gapX = 12;
        const gapY = 12;
        const startX = 100;
        const startY = panelY + 62;

        for (let i = 0; i < options.length; i++) {
            const option = options[i];
            const col = i % columns;
            const row = Math.floor(i / columns);
            const x = startX + col * (slotW + gapX);
            const y = startY + row * (slotH + gapY);
            const isSelected = i === this.selectedIndices[this.activeTab];
            const isEquipped = this.activeTab === 'accessories'
                ? option.id === this.engine.equippedHat
                : option.id === this.engine.equippedColor;

            ctx.save();
            if (isEquipped) {
                ctx.shadowColor = '#59C7FF';
                ctx.shadowBlur = 16;
            }
            ctx.fillStyle = isSelected ? 'rgba(183, 132, 255, 0.34)' : 'rgba(59, 31, 95, 0.84)';
            ctx.fillRect(x, y, slotW, slotH);
            ctx.strokeStyle = isEquipped ? '#59C7FF' : 'rgba(240, 222, 255, 0.4)';
            ctx.lineWidth = isEquipped ? 3 : 2;
            ctx.strokeRect(x, y, slotW, slotH);

            if (isSelected) {
                ctx.shadowBlur = 0;
                ctx.strokeStyle = '#FFE082';
                ctx.lineWidth = 3;
                ctx.strokeRect(x + 4, y + 4, slotW - 8, slotH - 8);
            }
            ctx.restore();

            if (this.activeTab === 'color') {
                ctx.save();
                ctx.fillStyle = colorSwatch(option.id);
                ctx.beginPath();
                ctx.arc(x + 22, y + slotH / 2, 12, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = 'rgba(16, 10, 32, 0.95)';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.restore();
            }

            ctx.save();
            ctx.font = '8px "Press Start 2P", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'rgba(16, 10, 32, 0.95)';
            ctx.fillStyle = '#FFF8F0';
            const textX = this.activeTab === 'color' ? x + 82 : x + slotW / 2;
            ctx.strokeText(option.label, textX, y + 18);
            ctx.fillText(option.label, textX, y + 17);
            if (isEquipped) {
                ctx.fillStyle = '#8CDEFF';
                ctx.strokeText('EQUIPPED', textX, y + 34);
                ctx.fillText('EQUIPPED', textX, y + 33);
            }
            ctx.restore();
        }

        ctx.save();
        ctx.font = '8px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(16, 10, 32, 0.95)';
        ctx.fillStyle = '#F7E7A1';
        ctx.strokeText('UP/DOWN MOVE ROW   LEFT/RIGHT BROWSE   ENTER EQUIP   ESC RETURN', CANVAS_W / 2, panelY + panelH - 14);
        ctx.fillText('UP/DOWN MOVE ROW   LEFT/RIGHT BROWSE   ENTER EQUIP   ESC RETURN', CANVAS_W / 2, panelY + panelH - 15);
        ctx.restore();
    }

    _drawTabs(ctx, panelX, panelY) {
        const tabs = [
            { id: 'accessories', label: 'ACCESSORIES', x: panelX + 70 },
            { id: 'color', label: 'COLOR', x: panelX + 250 },
        ];

        for (const tab of tabs) {
            const isActive = this.activeTab === tab.id;
            ctx.save();
            ctx.fillStyle = isActive ? 'rgba(183, 132, 255, 0.32)' : 'rgba(50, 26, 82, 0.85)';
            ctx.fillRect(tab.x, panelY + 14, 150, 28);
            ctx.strokeStyle = isActive ? '#FFE082' : 'rgba(240, 222, 255, 0.35)';
            ctx.lineWidth = isActive ? 3 : 2;
            ctx.strokeRect(tab.x, panelY + 14, 150, 28);
            ctx.font = '8px "Press Start 2P", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'rgba(16, 10, 32, 0.95)';
            ctx.fillStyle = isActive ? '#FFF4C7' : '#FFF8F0';
            ctx.strokeText(tab.label, tab.x + 75, panelY + 29);
            ctx.fillText(tab.label, tab.x + 75, panelY + 28);
            ctx.restore();
        }
    }
}
