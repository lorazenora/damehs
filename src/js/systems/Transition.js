// Transition.js - Screen transition system for DAMEHS
// Handles iris wipe, fade, and slide up transitions between scenes

function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

class Transition {
    constructor() {
        this.active = false;
        this.type = null; // 'iris', 'fade', 'slideUp'
        this.progress = 0; // 0 to 1
        this.duration = 0.6;
        this.phase = 'out'; // 'out' = closing/hiding, 'in' = opening/revealing
        this.onMidpoint = null;
        this.onComplete = null;
        this.playerX = 400;
        this.playerY = 300;
        this.color = '#000000';
    }

    start(type, duration, onMidpoint, onComplete) {
        this.active = true;
        this.type = type;
        this.duration = duration || 0.6;
        this.progress = 0;
        this.phase = 'out';
        this.onMidpoint = onMidpoint || null;
        this.onComplete = onComplete || null;
    }

    setCenter(x, y) {
        this.playerX = x;
        this.playerY = y;
    }

    update(dt) {
        if (!this.active) return;

        this.progress += dt / this.duration;

        if (this.progress >= 0.5 && this.phase === 'out') {
            this.phase = 'in';
            if (this.onMidpoint) {
                this.onMidpoint();
                this.onMidpoint = null;
            }
        }

        if (this.progress >= 1.0) {
            this.progress = 1.0;
            this.active = false;
            this.phase = 'out';
            if (this.onComplete) {
                this.onComplete();
                this.onComplete = null;
            }
        }
    }

    draw(ctx) {
        if (!this.active) return;

        const w = ctx.canvas.width;
        const h = ctx.canvas.height;

        // Compute eased phase progress (0-1 within current half)
        let phaseT;
        if (this.phase === 'out') {
            // Out phase: progress goes 0 -> 0.5, map to 0 -> 1
            phaseT = easeInOutCubic(this.progress * 2);
        } else {
            // In phase: progress goes 0.5 -> 1.0, map to 1 -> 0
            phaseT = easeInOutCubic(1 - (this.progress - 0.5) * 2);
        }

        switch (this.type) {
            case 'iris':
                this._drawIris(ctx, w, h, phaseT);
                break;
            case 'fade':
                this._drawFade(ctx, w, h, phaseT);
                break;
            case 'slideUp':
                this._drawSlideUp(ctx, w, h, phaseT);
                break;
        }
    }

    _drawIris(ctx, w, h, phaseT) {
        // Max radius = diagonal of screen
        const maxRadius = Math.sqrt(w * w + h * h);
        // phaseT=0 means fully open, phaseT=1 means fully closed
        const radius = maxRadius * (1 - phaseT);

        ctx.save();

        // Draw full-screen black with circular cutout
        ctx.beginPath();
        // Outer rect (clockwise)
        ctx.moveTo(0, 0);
        ctx.lineTo(w, 0);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        // Inner circle (counter-clockwise for cutout)
        ctx.moveTo(this.playerX + radius, this.playerY);
        ctx.arc(this.playerX, this.playerY, Math.max(0, radius), 0, Math.PI * 2, true);

        ctx.fillStyle = this.color;
        ctx.fill();

        ctx.restore();
    }

    _drawFade(ctx, w, h, phaseT) {
        ctx.save();
        ctx.globalAlpha = phaseT;
        ctx.fillStyle = this.color;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
    }

    _drawSlideUp(ctx, w, h, phaseT) {
        // phaseT=0: rect is below screen (y=h), phaseT=1: rect covers screen (y=0)
        const y = h * (1 - phaseT);

        ctx.save();
        ctx.fillStyle = this.color;
        ctx.fillRect(0, y, w, h);
        ctx.restore();
    }

    isActive() {
        return this.active;
    }

    isBlocked() {
        // True when fully covered at midpoint (safe to switch scenes)
        if (!this.active) return false;
        return this.progress >= 0.5 && this.progress < 0.55;
    }
}

export default Transition;
