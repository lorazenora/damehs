class Health {
    constructor(maxHearts = 5) {
        this.maxHearts = maxHearts;
        this.currentHearts = maxHearts;
        this.heartAnimations = [];
        this.invulnerable = false;
        this.invulnerableTimer = 0;
        this.invulnerableDuration = 1.0;

        for (let i = 0; i < maxHearts; i++) {
            this.heartAnimations.push({ type: null, timer: 0, duration: 0 });
        }
    }

    takeDamage(amount = 1) {
        if (this.invulnerable) return false;

        const previous = this.currentHearts;
        this.currentHearts = Math.max(0, this.currentHearts - amount);

        // Trigger heart loss animation on each lost heart
        for (let i = this.currentHearts; i < previous; i++) {
            this.heartAnimations[i] = { type: 'loss', timer: 0, duration: 0.3 };
        }

        this.invulnerable = true;
        this.invulnerableTimer = 0;

        return true;
    }

    heal(amount = 1) {
        const previous = this.currentHearts;
        this.currentHearts = Math.min(this.maxHearts, this.currentHearts + amount);

        // Trigger heal animation on each restored heart
        for (let i = previous; i < this.currentHearts; i++) {
            this.heartAnimations[i] = { type: 'heal', timer: 0, duration: 0.3 };
        }
    }

    reset() {
        this.currentHearts = this.maxHearts;
        this.invulnerable = false;
        this.invulnerableTimer = 0;

        for (let i = 0; i < this.maxHearts; i++) {
            this.heartAnimations[i] = { type: null, timer: 0, duration: 0 };
        }
    }

    isDead() {
        return this.currentHearts <= 0;
    }

    update(dt) {
        // Tick invulnerability timer
        if (this.invulnerable) {
            this.invulnerableTimer += dt;
            if (this.invulnerableTimer >= this.invulnerableDuration) {
                this.invulnerable = false;
                this.invulnerableTimer = 0;
            }
        }

        // Tick heart animations
        for (let i = 0; i < this.heartAnimations.length; i++) {
            const anim = this.heartAnimations[i];
            if (anim.type !== null) {
                anim.timer += dt;
                if (anim.timer >= anim.duration) {
                    anim.type = null;
                    anim.timer = 0;
                    anim.duration = 0;
                }
            }
        }
    }

    draw(ctx) {
        const startX = 12;
        const startY = 12;
        const heartSize = 24;
        const gap = 4;

        for (let i = 0; i < this.maxHearts; i++) {
            const x = startX + i * (heartSize + gap) + heartSize * 0.5;
            const y = startY;
            const filled = i < this.currentHearts;
            const anim = this.heartAnimations[i];
            const animProgress = anim.type !== null ? anim.timer / anim.duration : -1;

            ctx.save();

            if (anim.type === 'loss') {
                // Flash white, scale 1.3x -> 1.0x over 300ms
                const scale = 1.3 - 0.3 * animProgress;
                ctx.translate(x, y + heartSize * 0.5);
                ctx.scale(scale, scale);
                ctx.translate(-x, -(y + heartSize * 0.5));
            } else if (anim.type === 'heal') {
                // Scale 0 -> 1.2 -> 1.0 with green glow
                let scale;
                if (animProgress < 0.5) {
                    scale = animProgress * 2 * 1.2;
                } else {
                    scale = 1.2 - (animProgress - 0.5) * 2 * 0.2;
                }
                ctx.translate(x, y + heartSize * 0.5);
                ctx.scale(scale, scale);
                ctx.translate(-x, -(y + heartSize * 0.5));

                // Green glow
                ctx.shadowColor = '#00FF00';
                ctx.shadowBlur = 10 * (1 - animProgress);
            }

            this.drawHeart(ctx, x, y, heartSize * 0.5, filled, animProgress);

            ctx.restore();
        }
    }

    drawHeart(ctx, x, y, size, filled, animProgress) {
        ctx.beginPath();
        ctx.moveTo(x, y + size * 0.3);
        ctx.bezierCurveTo(x, y, x - size * 0.5, y, x - size * 0.5, y + size * 0.3);
        ctx.bezierCurveTo(x - size * 0.5, y + size * 0.6, x, y + size * 0.8, x, y + size);
        ctx.bezierCurveTo(x, y + size * 0.8, x + size * 0.5, y + size * 0.6, x + size * 0.5, y + size * 0.3);
        ctx.bezierCurveTo(x + size * 0.5, y, x, y, x, y + size * 0.3);
        ctx.closePath();

        if (filled) {
            if (animProgress >= 0 && animProgress < 1) {
                // During loss animation, flash white
                const whiteness = 1 - animProgress;
                const r = Math.round(230 + (255 - 230) * whiteness);
                const g = Math.round(57 + (255 - 57) * whiteness);
                const b = Math.round(70 + (255 - 70) * whiteness);
                ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
            } else {
                ctx.fillStyle = '#E63946';
            }
            ctx.fill();

            // White highlight
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(x - size * 0.2, y + size * 0.25);
            ctx.bezierCurveTo(x - size * 0.2, y + size * 0.15, x - size * 0.35, y + size * 0.15, x - size * 0.3, y + size * 0.3);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.fill();
            ctx.restore();

            // Outline
            ctx.strokeStyle = '#9B1B24';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        } else {
            // Empty heart: grey at 40% opacity
            ctx.fillStyle = 'rgba(74, 74, 74, 0.4)';
            ctx.fill();
        }
    }
}

export default Health;
