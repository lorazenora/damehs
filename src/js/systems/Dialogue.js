/**
 * Dialogue - Story text display system with typewriter effect for DAMEHS.
 * Manages sequential dialogue entries with speaker names, word-wrapped text,
 * and polished visual presentation.
 */

import { Keys } from '../engine/InputManager.js';

class Dialogue {
    constructor(engine) {
        this.engine = engine;

        this.active = false;
        this.queue = [];
        this.currentEntry = null;
        this.charIndex = 0;
        this.charTimer = 0;
        this.charSpeed = 0.03; // 30ms per character
        this.waitingForInput = false;
        this.onComplete = null;
        this.portraitDrawFn = null;

        // Internal timer for continue-arrow bob animation
        this._bobTimer = 0;
    }

    // ---- public API ----

    /**
     * Begin showing a sequence of dialogue entries.
     * @param {Array<{speaker: string, text: string, portrait: *}>} entries
     * @param {Function|null} onComplete - Called when all entries have been dismissed.
     */
    start(entries, onComplete = null) {
        if (!entries || entries.length === 0) return;

        this.queue = entries.slice();
        this.onComplete = onComplete;
        this.active = true;
        this._advanceToNext();
    }

    /**
     * Tick the typewriter each frame.
     * @param {number} dt - Delta time in seconds.
     */
    update(dt) {
        if (!this.active || !this.currentEntry) return;

        this._bobTimer += dt;

        if (!this.waitingForInput) {
            // Advance typewriter
            this.charTimer += dt;
            while (this.charTimer >= this.charSpeed && this.charIndex < this.currentEntry.text.length) {
                this.charTimer -= this.charSpeed;
                this.charIndex++;

                // Play dialogue tick sound every 3rd character
                if (this.charIndex % 3 === 0 && this.engine.audio) {
                    this.engine.audio.play('dialogue');
                }
            }

            // All characters shown
            if (this.charIndex >= this.currentEntry.text.length) {
                this.charIndex = this.currentEntry.text.length;
                this.waitingForInput = true;
            }
        } else {
            // Waiting for player to press CONFIRM to advance
            if (this.engine.input && this.engine.input.wasPressed(Keys.CONFIRM)) {
                this._advanceToNext();
            }
        }
    }

    /**
     * Draw the dialogue box on the provided canvas context.
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
        if (!this.active || !this.currentEntry) return;

        const canvasW = 800;
        const boxW = 560; // 70% of 800
        const padX = 16;
        const padY = 14;
        const lineHeight = 20;
        const bottomMargin = 32;

        // Measure wrapped text to compute box height
        ctx.font = '14px "Press Start 2P", monospace';
        const visibleText = this.currentEntry.text.substring(0, this.charIndex);
        const allLines = this.wrapText(ctx, this.currentEntry.text, boxW - padX * 2);
        const visibleLines = this.wrapText(ctx, visibleText, boxW - padX * 2);

        const textBlockHeight = allLines.length * lineHeight;
        const boxH = textBlockHeight + padY * 2 + 8; // extra 8px breathing room

        const boxX = (canvasW - boxW) / 2;
        const boxY = 600 - bottomMargin - boxH;

        // ---- Draw outer box (fill + border) ----
        this._drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 8);
        ctx.fillStyle = '#FFF8E7';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#8B6914';
        ctx.stroke();

        // Inner border inset 4px
        this._drawRoundedRect(ctx, boxX + 4, boxY + 4, boxW - 8, boxH - 8, 5);
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#D4A76A';
        ctx.stroke();

        // ---- Speaker name tab ----
        if (this.currentEntry.speaker) {
            const tabW = 80;
            const tabH = 24;
            const tabX = boxX + 16;
            const tabY = boxY - tabH + 4; // overlap the top of the box slightly

            this._drawRoundedRect(ctx, tabX, tabY, tabW, tabH, 6);
            ctx.fillStyle = '#8B6914';
            ctx.fill();

            ctx.font = '12px "Fredoka One", cursive';
            ctx.fillStyle = '#FFF8E7';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(this.currentEntry.speaker, tabX + tabW / 2, tabY + tabH / 2);
        }

        // ---- Portrait (optional) ----
        if (this.portraitDrawFn && this.currentEntry.portrait) {
            this.portraitDrawFn(ctx, this.currentEntry.portrait, boxX + padX, boxY + padY);
        }

        // ---- Draw visible text ----
        ctx.font = '14px "Press Start 2P", monospace';
        ctx.fillStyle = '#1A1A1A';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        const textX = boxX + padX;
        const textY = boxY + padY;

        for (let i = 0; i < visibleLines.length; i++) {
            ctx.fillText(visibleLines[i], textX, textY + i * lineHeight);
        }

        // ---- Continue arrow (when waiting for input) ----
        if (this.waitingForInput) {
            const bobOffset = Math.sin(this._bobTimer * 4) * 2;
            const arrowX = boxX + boxW - padX - 8;
            const arrowY = boxY + boxH - padY - 4 + bobOffset;
            const arrowSize = 8;

            ctx.fillStyle = '#8B6914';
            ctx.beginPath();
            ctx.moveTo(arrowX, arrowY);
            ctx.lineTo(arrowX + arrowSize, arrowY);
            ctx.lineTo(arrowX + arrowSize / 2, arrowY + arrowSize);
            ctx.closePath();
            ctx.fill();
        }
    }

    /**
     * Skip: if typing, instantly reveal all text. If waiting, advance to next entry.
     */
    skip() {
        if (!this.active || !this.currentEntry) return;

        if (!this.waitingForInput) {
            // Instantly show all text
            this.charIndex = this.currentEntry.text.length;
            this.waitingForInput = true;
        } else {
            this._advanceToNext();
        }
    }

    /**
     * Returns whether the dialogue system is currently active.
     * @returns {boolean}
     */
    isActive() {
        return this.active;
    }

    /**
     * Immediately stop the dialogue, clearing all state.
     */
    clear() {
        this.active = false;
        this.queue = [];
        this.currentEntry = null;
        this.charIndex = 0;
        this.charTimer = 0;
        this.waitingForInput = false;
        this._bobTimer = 0;
        this.onComplete = null;
    }

    // ---- word wrap helper ----

    /**
     * Break text into lines that fit within maxWidth using ctx.measureText.
     * @param {CanvasRenderingContext2D} ctx
     * @param {string} text
     * @param {number} maxWidth
     * @returns {string[]}
     */
    wrapText(ctx, text, maxWidth) {
        const words = text.split(' ');
        const lines = [];
        let currentLine = '';

        for (let i = 0; i < words.length; i++) {
            const testLine = currentLine ? currentLine + ' ' + words[i] : words[i];
            const metrics = ctx.measureText(testLine);

            if (metrics.width > maxWidth && currentLine) {
                lines.push(currentLine);
                currentLine = words[i];
            } else {
                currentLine = testLine;
            }
        }

        if (currentLine) {
            lines.push(currentLine);
        }

        return lines.length > 0 ? lines : [''];
    }

    // ---- internal helpers ----

    /**
     * Advance to the next queued entry, or complete if none remain.
     */
    _advanceToNext() {
        if (this.queue.length > 0) {
            this.currentEntry = this.queue.shift();
            this.charIndex = 0;
            this.charTimer = 0;
            this.waitingForInput = false;
            this._bobTimer = 0;
        } else {
            // All entries shown
            const callback = this.onComplete;
            this.clear();
            if (callback) {
                callback();
            }
        }
    }

    /**
     * Draw a rounded rectangle path (does not fill or stroke).
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x
     * @param {number} y
     * @param {number} w
     * @param {number} h
     * @param {number} r - Corner radius
     */
    _drawRoundedRect(ctx, x, y, w, h, r) {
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
}

export default Dialogue;
