import Entity from '../Entity.js';
import COLORS from '../../art/Colors.js';

export default class Goblin extends Entity {
    constructor(x, y) {
        super(x, y, 50, 65);
        this.maxHp = 8;
        this.hp = 8;
        this.damage = 1;
        this.state = 'idle'; // idle, attacking, charging, stunned, dying
        this.attackTimer = 0;
        this.attackCooldown = 2.0;
        this.babyMode = false;
        this.chargeSpeed = 250;
        this.clubAngle = 0;
        this.earWiggle = 0;

        this.subtitle = 'THE GOBLIN KING';

        // AI internals
        this.attackPattern = 0;    // 0 = club swing, 1 = charge
        this.walkSpeed = 60;
        this.stunTimer = 0;
        this.stunDuration = 0.3;

        // Club swing timing
        this.swingPhase = 0;       // 0 = idle, 1 = windup, 2 = swing
        this.swingTimer = 0;
        this.swingWindup = 0.4;
        this.swingDuration = 0.2;

        // Charge state
        this.chargeTimer = 0;
        this.chargeDuration = 1.0;
        this.chargeTilt = 0;

        // Death animation
        this._dying = false;
        this._deathTimer = 0;
        this._deathDuration = 1.0;

        // Leg animation
        this.legCycle = 0;

        // Dust particles for charge
        this.dustParticles = [];

        // Impact lines for club hit
        this.impactLines = [];
    }

    update(dt, playerX, playerY) {
        super.update(dt);

        this.earWiggle = Math.sin(this.animTimer * 4) * 0.1;
        this.legCycle += dt;

        // Update dust particles
        for (let i = this.dustParticles.length - 1; i >= 0; i--) {
            const p = this.dustParticles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt;
            if (p.life <= 0) this.dustParticles.splice(i, 1);
        }

        // Update impact lines
        for (let i = this.impactLines.length - 1; i >= 0; i--) {
            this.impactLines[i].life -= dt;
            if (this.impactLines[i].life <= 0) this.impactLines.splice(i, 1);
        }

        // Dying state
        if (this.state === 'dying') {
            this._deathTimer += dt;
            const t = Math.min(this._deathTimer / this._deathDuration, 1);
            this.opacity = 1 - t;
            this.scaleY = 1 - t * 0.5;
            this.shakeX = (Math.random() - 0.5) * (1 - t) * 10;
            if (t >= 1) {
                this.alive = false;
            }
            return;
        }

        // Stunned state
        if (this.state === 'stunned') {
            this.stunTimer -= dt;
            this.shakeX = (Math.random() - 0.5) * 4;
            if (this.stunTimer <= 0) {
                this.state = 'idle';
                this.shakeX = 0;
            }
            return;
        }

        if (playerX === undefined) return;

        const dx = playerX - this.x;
        const dy = playerY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        // Face the player
        if (dx !== 0) this.facing = dx > 0 ? 1 : -1;

        // Attacking - club swing
        if (this.state === 'attacking') {
            this.swingTimer += dt;

            if (this.swingPhase === 1) {
                // Wind-up: pull club back
                this.clubAngle = -Math.PI * 0.6 * Math.min(this.swingTimer / this.swingWindup, 1);
                if (this.swingTimer >= this.swingWindup) {
                    this.swingPhase = 2;
                    this.swingTimer = 0;
                }
            } else if (this.swingPhase === 2) {
                // Forward swing arc
                const t = Math.min(this.swingTimer / this.swingDuration, 1);
                this.clubAngle = -Math.PI * 0.6 + Math.PI * 1.2 * t;
                if (t >= 1) {
                    // Swing complete - spawn impact lines
                    this._spawnImpactLines();
                    this.clubAngle = 0;
                    this.swingPhase = 0;
                    this.state = 'idle';
                    this.attackTimer = 0;
                }
            }
            return;
        }

        // Charging
        if (this.state === 'charging') {
            this.chargeTimer += dt;
            this.chargeTilt = 0.3;
            this.legCycle += dt * 3; // rapid leg cycle

            // Move toward player at charge speed
            if (dist > 0) {
                this.vx = (dx / dist) * this.chargeSpeed;
                this.vy = (dy / dist) * this.chargeSpeed * 0.3;
            }

            // Spawn dust behind
            if (Math.random() < 0.4) {
                this.dustParticles.push({
                    x: this.x - this.facing * 15,
                    y: this.y + 25,
                    vx: -this.facing * (30 + Math.random() * 40),
                    vy: -(10 + Math.random() * 20),
                    life: 0.3 + Math.random() * 0.2
                });
            }

            if (this.chargeTimer >= this.chargeDuration) {
                this.state = 'idle';
                this.chargeTilt = 0;
                this.vx = 0;
                this.vy = 0;
                this.attackTimer = 0;
            }
            return;
        }

        // Idle - walk toward player and handle attack cooldown
        this.attackTimer += dt;
        this.chargeTilt *= 0.9;

        // Walk toward player slowly
        const moveSpeed = this.babyMode ? this.walkSpeed * 0.75 : this.walkSpeed;
        if (dist > 40) {
            this.vx = (dx / dist) * moveSpeed;
            this.vy = (dy / dist) * moveSpeed * 0.3;
        } else {
            this.vx *= 0.9;
            this.vy *= 0.9;
        }

        // Attack when cooldown is ready
        if (this.attackTimer >= this.attackCooldown) {
            const useCharge = !this.babyMode && this.attackPattern === 1;
            if (!useCharge) {
                // Club swing
                this.state = 'attacking';
                this.swingPhase = 1;
                this.swingTimer = 0;
                this.clubAngle = 0;
            } else {
                // Charge
                this.state = 'charging';
                this.chargeTimer = 0;
            }
            this.attackPattern = this.babyMode ? 0 : (this.attackPattern + 1) % 2;
        }
    }

    _spawnImpactLines() {
        for (let i = 0; i < 5; i++) {
            const angle = (Math.random() - 0.5) * Math.PI * 0.8 + this.facing * 0.3;
            this.impactLines.push({
                x: this.x + this.facing * 30,
                y: this.y - 5,
                angle,
                length: 10 + Math.random() * 15,
                life: 0.15
            });
        }
    }

    drawBody(ctx) {
        const c = COLORS.bosses.goblin;
        const f = this.facing;

        ctx.save();
        ctx.scale(f, 1);
        ctx.rotate(this.chargeTilt * f);

        // --- 1. LEGS ---
        const legSwing = Math.sin(this.legCycle * 6) * 4;
        // Left leg
        ctx.fillStyle = c.body;
        ctx.fillRect(-12, 22, 8, 10);
        // Left foot
        this._roundRect(ctx, -14, 30 + legSwing * 0.5, 10, 5, 2);
        ctx.fillStyle = c.body;
        ctx.fill();
        // Right leg
        ctx.fillStyle = c.body;
        ctx.fillRect(4, 22, 8, 10);
        // Right foot
        this._roundRect(ctx, 2, 30 - legSwing * 0.5, 10, 5, 2);
        ctx.fillStyle = c.body;
        ctx.fill();

        // --- 2. BODY (pear-shaped) ---
        ctx.beginPath();
        ctx.moveTo(0, -30); // top center
        // Left side bezier - wider at hips
        ctx.bezierCurveTo(-12, -28, -22, -10, -24, 5);
        ctx.bezierCurveTo(-25, 15, -20, 25, 0, 25);
        // Right side bezier
        ctx.bezierCurveTo(20, 25, 25, 15, 24, 5);
        ctx.bezierCurveTo(22, -10, 12, -28, 0, -30);
        ctx.closePath();

        // Gradient fill
        const bodyGrad = ctx.createLinearGradient(-15, -30, 15, 25);
        bodyGrad.addColorStop(0, c.light);   // #7DB356
        bodyGrad.addColorStop(1, c.body);    // #5A8C3C
        ctx.fillStyle = bodyGrad;
        ctx.fill();
        ctx.strokeStyle = c.outline;          // #2D4A1E
        ctx.lineWidth = 3;
        ctx.stroke();

        // --- 3. ARM (non-club, left side in local space) ---
        ctx.fillStyle = c.body;
        ctx.save();
        ctx.translate(-22, -5);
        ctx.rotate(-0.2);
        ctx.fillRect(-5, 0, 5, 18);
        ctx.restore();

        // --- 4. CLUB ARM (right side in local space) ---
        ctx.save();
        ctx.translate(22, -5);
        ctx.rotate(this.clubAngle);

        // Arm
        ctx.fillStyle = c.body;
        ctx.fillRect(0, 0, 5, 18);

        // Club handle
        ctx.fillStyle = '#6D4C2A';
        ctx.fillRect(0, 16, 8, 30);
        ctx.strokeStyle = '#3E2B18';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(0, 16, 8, 30);

        // Club knobby end
        ctx.beginPath();
        ctx.arc(4, 48, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#6D4C2A';
        ctx.fill();
        ctx.strokeStyle = '#3E2B18';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.restore();

        // --- 5. EARS ---
        // Left ear
        ctx.save();
        ctx.translate(-18, -22);
        ctx.rotate(-Math.PI / 9 + this.earWiggle); // droop ~20deg
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-12, -5);
        ctx.lineTo(-4, 5);
        ctx.closePath();
        ctx.fillStyle = c.body;
        ctx.fill();
        // Inner ear
        ctx.beginPath();
        ctx.moveTo(-1, 0);
        ctx.lineTo(-9, -3);
        ctx.lineTo(-4, 3);
        ctx.closePath();
        ctx.fillStyle = c.ear;   // #8BC34A
        ctx.fill();
        ctx.restore();

        // Right ear
        ctx.save();
        ctx.translate(18, -22);
        ctx.rotate(Math.PI / 9 - this.earWiggle);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(12, -5);
        ctx.lineTo(4, 5);
        ctx.closePath();
        ctx.fillStyle = c.body;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(1, 0);
        ctx.lineTo(9, -3);
        ctx.lineTo(4, 3);
        ctx.closePath();
        ctx.fillStyle = c.ear;
        ctx.fill();
        ctx.restore();

        // --- 6. EYES ---
        // Left eye (15% larger = mismatched)
        const leftEyeW = 9;
        const leftEyeH = 11;
        const rightEyeW = 8;
        const rightEyeH = 9;
        const eyeY = -18;

        // Left eye white
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(-8, eyeY, leftEyeW / 2, leftEyeH / 2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Right eye white
        ctx.beginPath();
        ctx.ellipse(8, eyeY, rightEyeW / 2, rightEyeH / 2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Left iris
        ctx.fillStyle = '#CDDC39';
        ctx.beginPath();
        ctx.arc(-8, eyeY, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Right iris
        ctx.beginPath();
        ctx.arc(8, eyeY, 3, 0, Math.PI * 2);
        ctx.fill();

        // Left pupil
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(-8, eyeY, 1.8, 0, Math.PI * 2);
        ctx.fill();

        // Right pupil
        ctx.beginPath();
        ctx.arc(8, eyeY, 1.5, 0, Math.PI * 2);
        ctx.fill();

        // --- 7. EYEBROWS ---
        ctx.strokeStyle = c.outline; // #2D4A1E
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';

        // Left eyebrow - angled down toward center (angry)
        ctx.beginPath();
        ctx.moveTo(-14, eyeY - 9);
        ctx.lineTo(-4, eyeY - 6);
        ctx.stroke();

        // Right eyebrow
        ctx.beginPath();
        ctx.moveTo(14, eyeY - 9);
        ctx.lineTo(4, eyeY - 6);
        ctx.stroke();

        // --- 8. MOUTH ---
        const mouthY = -6;
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.ellipse(0, mouthY, 12, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Zigzag teeth
        ctx.fillStyle = c.teeth; // #E8E8A0
        ctx.beginPath();
        const teethCount = 6;
        const teethWidth = 20;
        const teethStartX = -teethWidth / 2;
        ctx.moveTo(teethStartX, mouthY - 2);
        for (let i = 0; i < teethCount; i++) {
            const tx = teethStartX + (i + 0.5) * (teethWidth / teethCount);
            const ty = mouthY + 2;
            const nx = teethStartX + (i + 1) * (teethWidth / teethCount);
            ctx.lineTo(tx, ty);
            ctx.lineTo(nx, mouthY - 2);
        }
        ctx.closePath();
        ctx.fill();

        // --- 9. NOSE ---
        ctx.fillStyle = '#4A7A2E';
        ctx.beginPath();
        ctx.arc(0, -12, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore(); // undo facing scale + charge tilt
    }

    _roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.arcTo(x + w, y, x + w, y + r, r);
        ctx.lineTo(x + w, y + h - r);
        ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
        ctx.lineTo(x + r, y + h);
        ctx.arcTo(x, y + h, x, y + h - r, r);
        ctx.lineTo(x, y + r);
        ctx.arcTo(x, y, x + r, y, r);
        ctx.closePath();
    }

    draw(ctx) {
        super.draw(ctx);

        // Draw dust particles in world space
        if (this.dustParticles.length > 0) {
            ctx.save();
            ctx.fillStyle = '#C8B89A';
            for (const p of this.dustParticles) {
                if (p.life > 0) {
                    ctx.globalAlpha = Math.min(p.life * 4, 0.6);
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            ctx.restore();
        }

        // Draw impact lines in world space
        if (this.impactLines.length > 0) {
            ctx.save();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            for (const line of this.impactLines) {
                if (line.life > 0) {
                    ctx.globalAlpha = Math.min(line.life * 8, 1.0);
                    ctx.beginPath();
                    ctx.moveTo(line.x, line.y);
                    ctx.lineTo(
                        line.x + Math.cos(line.angle) * line.length,
                        line.y + Math.sin(line.angle) * line.length
                    );
                    ctx.stroke();
                }
            }
            ctx.restore();
        }
    }

    takeDamage(amount) {
        if (this.state === 'dying') return;

        this.hp -= amount;
        super.takeDamage(amount);
        this.squash(0.3);

        // Knockback away from damage source
        this.vx = -this.facing * 120;

        if (this.hp <= 0) {
            this.hp = 0;
            this.state = 'dying';
            this._dying = true;
            this._deathTimer = 0;
            this.vx = 0;
            this.vy = 0;
        } else {
            this.state = 'stunned';
            this.stunTimer = this.stunDuration;
        }
    }

    getHitbox() {
        return {
            x: this.x - 20,
            y: this.y - 28,
            w: 40,
            h: 56
        };
    }

    /**
     * Returns true if the club swing is in the active damage frame.
     */
    isSwingActive() {
        return this.state === 'attacking' && this.swingPhase === 2;
    }
}
