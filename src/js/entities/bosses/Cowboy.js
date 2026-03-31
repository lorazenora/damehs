import Entity from '../Entity.js';
import COLORS from '../../art/Colors.js';

export default class Cowboy extends Entity {
    constructor(x, y) {
        super(x, y, 70, 73);

        this.maxHp = 12;
        this.hp = 12;
        this.damage = 1;
        this.state = 'idle';
        this.attackPattern = 0; // cycles: quickDraw, lasso, stomp
        this.attackTimer = 0;
        this.attackCooldown = 2.5;
        this.babyMode = false;
        this.bullets = [];
        this.lassoRadius = 0;
        this.lassoActive = false;
        this.swayPhase = 0;

        // Quick draw flash
        this.muzzleFlashTimer = 0;

        // Stomp
        this.stompPhase = 'none'; // 'none', 'jump', 'slam'
        this.stompTimer = 0;
        this.stompOffsetY = 0;
        this.shockwaveRadius = 0;
        this.shockwaveOpacity = 0;

        // Lasso animation
        this.lassoTimer = 0;
        this.lassoDuration = 0.6;

        // Boss subtitle
        this.subtitle = 'FASTEST DRAW IN THE BLOB-WEST';

        // Attack names for cycling
        this._attacks = ['quickDraw', 'lasso', 'stomp'];
    }

    // ----------------------------------------------------------------
    // Update
    // ----------------------------------------------------------------

    update(dt, playerX, playerY) {
        super.update(dt);

        // Build a lightweight player reference from coordinates
        const player = (playerX !== undefined)
            ? { x: playerX, y: playerY, alive: true }
            : null;

        this.swayPhase += dt * 1.8;

        // Sway side to side (weight shift)
        if (this.state === 'idle') {
            this.x += Math.sin(this.swayPhase) * 0.4;
        }

        // Muzzle flash decay
        if (this.muzzleFlashTimer > 0) {
            this.muzzleFlashTimer -= dt;
        }

        // Update bullets
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const b = this.bullets[i];
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.life -= dt;
            if (b.life <= 0) {
                this.bullets.splice(i, 1);
            }
        }

        // Lasso animation
        if (this.lassoActive) {
            this.lassoTimer += dt;
            const progress = Math.min(this.lassoTimer / this.lassoDuration, 1);
            this.lassoRadius = progress * 60;
            if (progress >= 1) {
                this.lassoActive = false;
                this.lassoTimer = 0;
                this.lassoRadius = 0;
            }
        }

        // Stomp phases
        if (this.stompPhase === 'jump') {
            this.stompTimer += dt;
            const progress = Math.min(this.stompTimer / 0.3, 1);
            this.stompOffsetY = -30 * Math.sin(progress * Math.PI);
            if (progress >= 1) {
                this.stompPhase = 'slam';
                this.stompTimer = 0;
                this.stompOffsetY = 0;
                this.shockwaveRadius = 0;
                this.shockwaveOpacity = 1;
                this.squash(0.25);
            }
        } else if (this.stompPhase === 'slam') {
            this.stompTimer += dt;
            const progress = Math.min(this.stompTimer / 0.5, 1);
            this.shockwaveRadius = progress * (this.babyMode ? 54 : 80);
            this.shockwaveOpacity = 1 - progress;
            if (progress >= 1) {
                this.stompPhase = 'none';
                this.stompTimer = 0;
                this.shockwaveRadius = 0;
                this.shockwaveOpacity = 0;
            }
        }

        // Attack cooldown
        if (this.state === 'idle' && this.attackTimer > 0) {
            this.attackTimer -= dt;
        }

        // Initiate next attack when cooldown expires
        if (this.state === 'idle' && this.attackTimer <= 0 && player) {
            this._executeAttack(player);
        }
    }

    _executeAttack(player) {
        const attacks = this.babyMode ? ['quickDraw', 'stomp'] : this._attacks;
        const attack = attacks[this.attackPattern % attacks.length];
        this.attackPattern = (this.attackPattern + 1) % attacks.length;
        this.attackTimer = this.attackCooldown;

        switch (attack) {
            case 'quickDraw':
                this._doQuickDraw(player);
                break;
            case 'lasso':
                this._doLasso(player);
                break;
            case 'stomp':
                this._doStomp();
                break;
        }
    }

    _doQuickDraw(player) {
        this.state = 'quickDraw';
        this.muzzleFlashTimer = 0.05; // 50ms flash

        // Face the player
        this.facing = player.x < this.x ? -1 : 1;

        // Spawn bullet toward player
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const speed = this.babyMode ? 250 : 400;
        this.bullets.push({
            x: this.x + this.facing * 35,
            y: this.y - 5,
            vx: (dx / dist) * speed,
            vy: (dy / dist) * speed,
            life: 3,
            trail: []
        });

        // Return to idle after brief delay
        setTimeout(() => { if (this.alive) this.state = 'idle'; }, 200);
    }

    _doLasso(player) {
        this.state = 'lasso';
        this.lassoActive = true;
        this.lassoTimer = 0;
        this.lassoRadius = 0;

        // Face the player
        this.facing = player.x < this.x ? -1 : 1;

        setTimeout(() => { if (this.alive) this.state = 'idle'; }, 700);
    }

    _doStomp() {
        this.state = 'stomp';
        this.stompPhase = 'jump';
        this.stompTimer = 0;

        setTimeout(() => { if (this.alive) this.state = 'idle'; }, 900);
    }

    // ----------------------------------------------------------------
    // Collision helpers
    // ----------------------------------------------------------------

    getBullets() {
        return this.bullets;
    }

    getLassoHitbox() {
        if (!this.lassoActive || this.lassoRadius <= 0) return null;
        return {
            x: this.x + this.facing * 30 - this.lassoRadius,
            y: this.y - 10 - this.lassoRadius * 0.6,
            w: this.lassoRadius * 2,
            h: this.lassoRadius * 1.2
        };
    }

    getShockwaveRadius() {
        if (this.stompPhase === 'slam') return this.shockwaveRadius;
        return 0;
    }

    takeDamage(amount) {
        super.takeDamage(amount);
        this.hp -= amount;
        if (this.hp <= 0) {
            this.hp = 0;
            this.alive = false;
            this.state = 'dead';
        }
    }

    // ----------------------------------------------------------------
    // Drawing
    // ----------------------------------------------------------------

    draw(ctx) {
        // Draw bullets behind boss
        this._drawBullets(ctx);

        // Apply stomp offset
        const origY = this.y;
        this.y += this.stompOffsetY;
        super.draw(ctx);
        this.y = origY;

        // Draw shockwave at feet
        if (this.stompPhase === 'slam' && this.shockwaveOpacity > 0) {
            this._drawShockwave(ctx);
        }

        // Draw lasso
        if (this.lassoActive) {
            this._drawLasso(ctx);
        }
    }

    drawBody(ctx) {
        const bob = Math.sin(this.swayPhase) * 2;
        const sway = Math.sin(this.swayPhase) * 0.03;

        ctx.save();
        ctx.rotate(sway);

        // 1. Ground shadow
        this._drawShadow(ctx);

        // 2. Boots
        this._drawBoots(ctx, bob);

        // 3. Legs
        this._drawLegs(ctx, bob);

        // 4. Belt
        this._drawBelt(ctx, bob);

        // 5. Body (blob)
        this._drawBlobBody(ctx, bob);

        // 6. Revolver arm (behind or in front based on facing)
        this._drawRevolver(ctx, bob);

        // 7. Bandana
        this._drawBandana(ctx, bob);

        // 8. Eyes (squinting)
        this._drawEyes(ctx, bob);

        // 9. Smirk + toothpick
        this._drawSmirk(ctx, bob);

        // 10. Hat
        this._drawHat(ctx, bob);

        // Muzzle flash
        if (this.muzzleFlashTimer > 0) {
            this._drawMuzzleFlash(ctx, bob);
        }

        ctx.restore();
    }

    // ---- Shadow ----

    _drawShadow(ctx) {
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
        ctx.beginPath();
        ctx.ellipse(0, this.height / 2, 28, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // ---- Boots ----

    _drawBoots(ctx, bob) {
        const bootW = 12;
        const bootH = 10;
        const heelH = 2;
        const legSpacing = 12;
        const bootY = 22 + bob;

        for (let side = -1; side <= 1; side += 2) {
            const bx = side * legSpacing;
            ctx.save();
            ctx.translate(bx, bootY);

            // Boot body
            ctx.fillStyle = '#5C3A1E';
            ctx.strokeStyle = COLORS.bosses.cowboy.outline;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.rect(-bootW / 2, 0, bootW, bootH);
            ctx.fill();
            ctx.stroke();

            // Heel
            ctx.fillStyle = '#4A2E15';
            ctx.fillRect(-bootW / 2, bootH, bootW, heelH);

            // Gold star spur
            ctx.fillStyle = '#FFD700';
            this._drawStar(ctx, side * (bootW / 2 + 2), bootH - 3, 4, 5);

            ctx.restore();
        }
    }

    // ---- Legs ----

    _drawLegs(ctx, bob) {
        const legW = 7;
        const legH = 18;
        const legSpacing = 12;
        const legY = 4 + bob;

        for (let side = -1; side <= 1; side += 2) {
            ctx.save();
            ctx.translate(side * legSpacing, legY);

            ctx.fillStyle = COLORS.bosses.cowboy.body;
            ctx.strokeStyle = COLORS.bosses.cowboy.outline;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.rect(-legW / 2, 0, legW, legH);
            ctx.fill();
            ctx.stroke();

            ctx.restore();
        }
    }

    // ---- Belt ----

    _drawBelt(ctx, bob) {
        const beltY = 2 + bob;

        // Belt strap
        ctx.save();
        ctx.strokeStyle = '#5C3A1E';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-28, beltY);
        ctx.lineTo(28, beltY);
        ctx.stroke();

        // Gold buckle
        ctx.fillStyle = '#FFD700';
        ctx.strokeStyle = '#B8860B';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.rect(-4, beltY - 3, 8, 6);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
    }

    // ---- Blob Body ----

    _drawBlobBody(ctx, bob) {
        const bw = 70;
        const bh = 55;
        const by = -12 + bob;

        ctx.save();
        ctx.translate(0, by);

        // Radial gradient for tanned body
        const grad = ctx.createRadialGradient(0, -4, 4, 0, 0, bw / 2);
        grad.addColorStop(0, '#E0B896');
        grad.addColorStop(1, COLORS.bosses.cowboy.body); // #D4A574

        ctx.fillStyle = grad;
        ctx.strokeStyle = COLORS.bosses.cowboy.outline;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, bw / 2, bh / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
    }

    // ---- Revolver ----

    _drawRevolver(ctx, bob) {
        const armX = this.facing * 32;
        const armY = -8 + bob;

        ctx.save();
        ctx.translate(armX, armY);

        // Arm
        ctx.fillStyle = COLORS.bosses.cowboy.body;
        ctx.strokeStyle = COLORS.bosses.cowboy.outline;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.rect(-3, -2, 6, 14);
        ctx.fill();
        ctx.stroke();

        // Revolver L-shape
        const gunX = this.facing * 4;

        // Handle (angled)
        ctx.save();
        ctx.translate(gunX, -2);
        ctx.rotate(this.facing * 0.3);
        ctx.fillStyle = '#6D4C2A';
        ctx.strokeStyle = '#4A3319';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.rect(-2, 0, 5, 10);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Barrel
        ctx.fillStyle = '#78909C';
        ctx.strokeStyle = '#546E7A';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.rect(gunX - 2, -20, 4, 18);
        ctx.fill();
        ctx.stroke();

        // Cylinder
        ctx.fillStyle = '#607D8B';
        ctx.beginPath();
        ctx.arc(gunX, -4, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#455A64';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.restore();
    }

    // ---- Bandana ----

    _drawBandana(ctx, bob) {
        const bandY = -18 + bob;

        ctx.save();
        ctx.translate(0, bandY);

        // Red triangle covering lower face
        ctx.fillStyle = COLORS.bosses.cowboy.bandana; // #C62828
        ctx.strokeStyle = '#8E1B1B';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-16, -4);
        ctx.lineTo(16, -4);
        ctx.lineTo(0, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Bandana knot lines
        ctx.strokeStyle = '#8E1B1B';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-8, -2);
        ctx.lineTo(0, 6);
        ctx.lineTo(8, -2);
        ctx.stroke();

        ctx.restore();
    }

    // ---- Eyes (squinting) ----

    _drawEyes(ctx, bob) {
        const eyeY = -26 + bob;
        const eyeSpacing = 10;

        for (let side = -1; side <= 1; side += 2) {
            ctx.save();
            ctx.translate(side * eyeSpacing, eyeY);

            // Squinting narrow ellipse
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.ellipse(0, 0, 10 / 2, 4 / 2, 0, 0, Math.PI * 2);
            ctx.fill();

            // Tiny pupil
            ctx.fillStyle = '#1A1A1A';
            ctx.beginPath();
            ctx.arc(this.facing * 1, 0, 2 / 2, 0, Math.PI * 2);
            ctx.fill();

            // Squint lines (eyelid creases)
            ctx.strokeStyle = COLORS.bosses.cowboy.outline;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(-6, -2);
            ctx.lineTo(6, -2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-6, 2);
            ctx.lineTo(6, 2);
            ctx.stroke();

            ctx.restore();
        }
    }

    // ---- Smirk + Toothpick ----

    _drawSmirk(ctx, bob) {
        const mouthY = -14 + bob;

        ctx.save();
        ctx.translate(0, mouthY);

        // Smirk: short arc on one side
        ctx.strokeStyle = COLORS.bosses.cowboy.outline;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(4, 0, 5, 0.2, Math.PI * 0.7);
        ctx.stroke();

        // Toothpick: 1px line at 15 degrees from smirk
        ctx.strokeStyle = '#C8B078';
        ctx.lineWidth = 1;
        ctx.beginPath();
        const angle = (15 * Math.PI) / 180;
        ctx.moveTo(8, -1);
        ctx.lineTo(8 + Math.cos(angle) * 12, -1 - Math.sin(angle) * 12);
        ctx.stroke();

        ctx.restore();
    }

    // ---- Cowboy Hat ----

    _drawHat(ctx, bob) {
        const hatY = -38 + bob;

        ctx.save();
        ctx.translate(0, hatY);

        // Brim: wide ellipse
        ctx.fillStyle = '#5C3A1E';
        ctx.strokeStyle = COLORS.bosses.cowboy.outline;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 40, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Crown: trapezoid
        ctx.fillStyle = COLORS.bosses.cowboy.hat; // #6B4226
        ctx.strokeStyle = COLORS.bosses.cowboy.outline;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-18, 0);
        ctx.lineTo(-14, -20);
        ctx.lineTo(14, -20);
        ctx.lineTo(18, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Crown dent (concave top)
        ctx.fillStyle = '#5A3720';
        ctx.beginPath();
        ctx.moveTo(-12, -20);
        ctx.quadraticCurveTo(0, -14, 12, -20);
        ctx.lineTo(12, -20);
        ctx.lineTo(-12, -20);
        ctx.closePath();
        ctx.fill();

        // Red hat band
        ctx.fillStyle = COLORS.bosses.cowboy.bandana; // #C62828
        ctx.beginPath();
        ctx.rect(-18, -4, 36, 4);
        ctx.fill();

        ctx.restore();
    }

    // ---- Muzzle Flash ----

    _drawMuzzleFlash(ctx, bob) {
        const flashX = this.facing * 38;
        const flashY = -26 + bob;

        ctx.save();
        ctx.translate(flashX, flashY);

        // White-yellow radial flash
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 15);
        grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        grad.addColorStop(0.4, 'rgba(255, 255, 100, 0.8)');
        grad.addColorStop(1, 'rgba(255, 200, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    // ---- Bullets ----

    _drawBullets(ctx) {
        for (const b of this.bullets) {
            ctx.save();
            ctx.translate(b.x, b.y);

            // Motion blur trail
            const trailLen = 4;
            const nx = b.vx / (Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1);
            const ny = b.vy / (Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1);
            for (let i = 1; i <= trailLen; i++) {
                ctx.globalAlpha = 0.3 - i * 0.06;
                ctx.fillStyle = '#999';
                ctx.beginPath();
                ctx.arc(-nx * i * 4, -ny * i * 4, 3, 0, Math.PI * 2);
                ctx.fill();
            }

            // Bullet
            ctx.globalAlpha = 1;
            ctx.fillStyle = '#666';
            ctx.strokeStyle = '#333';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(0, 0, 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.restore();
        }
    }

    // ---- Lasso ----

    _drawLasso(ctx) {
        if (this.lassoRadius <= 0) return;

        const lassoX = this.x + this.facing * 30;
        const lassoY = this.y - 10;

        ctx.save();
        ctx.translate(lassoX, lassoY);

        // Rope from hand to lasso
        ctx.strokeStyle = '#D4A76A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-this.facing * 30, 0);
        ctx.quadraticCurveTo(
            -this.facing * 15, -20,
            0, 0
        );
        ctx.stroke();

        // Lasso loop: expanding ellipse with rope texture
        ctx.strokeStyle = '#D4A76A';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 3]);
        ctx.beginPath();
        ctx.ellipse(0, 0, this.lassoRadius, this.lassoRadius * 0.6, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.restore();
    }

    // ---- Shockwave ----

    _drawShockwave(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y + this.height / 2 - 5);

        ctx.strokeStyle = COLORS.bosses.cowboy.body; // #D4A574
        ctx.lineWidth = 3;
        ctx.globalAlpha = this.shockwaveOpacity;
        ctx.beginPath();
        ctx.arc(0, 0, this.shockwaveRadius, 0, Math.PI * 2);
        ctx.stroke();

        // Inner fill
        ctx.fillStyle = COLORS.bosses.cowboy.body;
        ctx.globalAlpha = this.shockwaveOpacity * 0.2;
        ctx.beginPath();
        ctx.arc(0, 0, this.shockwaveRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    // ---- Star helper (for spurs) ----

    _drawStar(ctx, cx, cy, radius, points) {
        const inner = radius * 0.4;
        ctx.beginPath();
        for (let i = 0; i < points * 2; i++) {
            const r = i % 2 === 0 ? radius : inner;
            const a = (Math.PI * i) / points - Math.PI / 2;
            const sx = cx + Math.cos(a) * r;
            const sy = cy + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
        }
        ctx.closePath();
        ctx.fill();
    }
}
