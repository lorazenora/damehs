export default class Entity {
    constructor(x, y, width, height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.vx = 0;
        this.vy = 0;
        this.alive = true;
        this.facing = 1;
        this.animTimer = 0;
        this.scaleX = 1;
        this.scaleY = 1;
        this.opacity = 1;
        this.flashTimer = 0;
        this.shakeX = 0;
        this.shakeY = 0;
    }

    update(dt) {
        this.animTimer += dt;

        this.x += this.vx * dt;
        this.y += this.vy * dt;

        if (this.flashTimer > 0) {
            this.flashTimer -= dt;
            if (this.flashTimer < 0) this.flashTimer = 0;
        }

        if (this.shakeX !== 0) {
            this.shakeX *= 0.85;
            if (Math.abs(this.shakeX) < 0.5) this.shakeX = 0;
        }
        if (this.shakeY !== 0) {
            this.shakeY *= 0.85;
            if (Math.abs(this.shakeY) < 0.5) this.shakeY = 0;
        }

        // Decay squash/stretch back toward 1
        if (this.scaleX !== 1) {
            this.scaleX += (1 - this.scaleX) * 0.1;
            if (Math.abs(this.scaleX - 1) < 0.01) this.scaleX = 1;
        }
        if (this.scaleY !== 1) {
            this.scaleY += (1 - this.scaleY) * 0.1;
            if (Math.abs(this.scaleY - 1) < 0.01) this.scaleY = 1;
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x + this.shakeX, this.y + this.shakeY);
        ctx.scale(this.scaleX, this.scaleY);
        ctx.globalAlpha = this.opacity;

        if (this.flashTimer > 0) {
            ctx.globalCompositeOperation = 'source-atop';
        }

        this.drawBody(ctx);

        if (this.flashTimer > 0) {
            ctx.globalCompositeOperation = 'source-over';
            ctx.fillStyle = 'rgba(255, 255, 255, ' + Math.min(this.flashTimer * 4, 0.8) + ')';
            ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
        }

        ctx.restore();
    }

    drawBody(ctx) {
        // Override in subclass
    }

    getHitbox() {
        return {
            x: this.x - this.width / 2,
            y: this.y - this.height / 2,
            w: this.width,
            h: this.height
        };
    }

    collidesWith(other) {
        return Entity.checkCollision(this.getHitbox(), other.getHitbox());
    }

    takeDamage(amount) {
        this.flash(0.15);
        this.shakeX = (Math.random() - 0.5) * 8;
        this.shakeY = (Math.random() - 0.5) * 4;
    }

    flash(duration) {
        this.flashTimer = duration;
    }

    squash(intensity = 0.3, duration) {
        this.scaleX = 1 + intensity;
        this.scaleY = 1 - intensity;
    }

    stretch(intensity = 0.3, duration) {
        this.scaleX = 1 - intensity;
        this.scaleY = 1 + intensity;
    }

    static checkCollision(a, b) {
        return (
            a.x < b.x + b.w &&
            a.x + a.w > b.x &&
            a.y < b.y + b.h &&
            a.y + a.h > b.y
        );
    }
}
