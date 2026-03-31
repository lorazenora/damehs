import Entity from './Entity.js';
import COLORS from '../art/Colors.js';

export default class BrainCell extends Entity {
    constructor(x, y) {
        const radius = 8 + Math.random() * 4;
        super(x, y, radius * 2, radius * 2);
        this.radius = radius;
        this.hp = 1;
        this.damage = 1;

        // Irregular blob shape: 8 vertices around a circle with +/-2px offset
        this.vertices = [];
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const offset = (Math.random() - 0.5) * 4; // +/-2px
            this.vertices.push({
                angle,
                dist: radius + offset
            });
        }

        // 3-4 wavy tendrils
        const tendrilCount = 3 + Math.floor(Math.random() * 2);
        this.tendrils = [];
        for (let i = 0; i < tendrilCount; i++) {
            this.tendrils.push({
                baseAngle: (i / tendrilCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.5,
                length: 8 + Math.random() * 4,
                phase: Math.random() * Math.PI * 2
            });
        }

        this.driftAngle = Math.random() * Math.PI * 2;
        this.driftSpeed = 0.5 + Math.random() * 0.5;
        this.pulsePhase = Math.random() * Math.PI * 2;
        this.flightSpeed = 58 + Math.random() * 28;
        this.turnSpeed = 1.8 + Math.random() * 1.2;
        this.flightOffsetX = 18 + Math.random() * 20;
        this.flightOffsetY = 10 + Math.random() * 16;
        this.homeStrength = 1;
        this.targetX = x;
        this.targetY = y;

        // Death animation state
        this._dying = false;
        this._deathTimer = 0;
        this._deathDuration = 0.1; // 100ms
        this._deathParticles = null;
    }

    update(dt) {
        // Handle death animation
        if (this._dying) {
            this._deathTimer += dt;
            const t = Math.min(this._deathTimer / this._deathDuration, 1);
            this.scaleX = 1 + t * 0.5;
            this.scaleY = 1 + t * 0.5;
            this.opacity = 1 - t;

            // Update particles
            if (this._deathParticles) {
                for (const p of this._deathParticles) {
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    p.life -= dt;
                }
            }

            if (t >= 1) {
                this.alive = false;
            }
            return;
        }

        // Lazy figure-8 drift layered on top of homing
        this.driftAngle += dt * 0.8;
        const fig8X = Math.sin(this.driftAngle) * this.driftSpeed * this.flightOffsetX;
        const fig8Y = Math.sin(this.driftAngle * 2) * this.driftSpeed * this.flightOffsetY;
        const dx = this.targetX + fig8X - this.x;
        const dy = this.targetY + fig8Y - this.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 0.001) {
            const desiredVx = (dx / dist) * this.flightSpeed * this.homeStrength;
            const desiredVy = (dy / dist) * this.flightSpeed * this.homeStrength;
            const steering = Math.min(1, dt * this.turnSpeed);
            this.vx += (desiredVx - this.vx) * steering;
            this.vy += (desiredVy - this.vy) * steering;
        } else {
            this.vx *= 0.92;
            this.vy *= 0.92;
        }

        super.update(dt);

        // Body pulse on 0.8s cycle
        this.pulsePhase += dt * (Math.PI * 2 / 0.8);
        const pulse = 1 + Math.sin(this.pulsePhase) * 0.05; // 0.95-1.05
        this.scaleX = pulse;
        this.scaleY = pulse;

        // Tendril oscillation
        for (const t of this.tendrils) {
            t.phase += dt * 3;
        }
    }

    /**
     * Nudge toward a player position (slight homing, not aggressive).
     */
    homeToward(targetX, targetY, strength = 0.3) {
        this.targetX = targetX;
        this.targetY = targetY;
        this.homeStrength = 0.7 + strength * 0.8;
    }

    drawBody(ctx) {
        // Draw tendrils first (behind the body)
        this._drawTendrils(ctx);

        // Draw irregular body blob using quadratic curves
        ctx.beginPath();
        const v0 = this.vertices[0];
        const vLast = this.vertices[this.vertices.length - 1];

        // Start at midpoint between last and first vertex
        const startX = (Math.cos(vLast.angle) * vLast.dist + Math.cos(v0.angle) * v0.dist) / 2;
        const startY = (Math.sin(vLast.angle) * vLast.dist + Math.sin(v0.angle) * v0.dist) / 2;
        ctx.moveTo(startX, startY);

        for (let i = 0; i < this.vertices.length; i++) {
            const curr = this.vertices[i];
            const next = this.vertices[(i + 1) % this.vertices.length];
            const cpX = Math.cos(curr.angle) * curr.dist;
            const cpY = Math.sin(curr.angle) * curr.dist;
            const midX = (cpX + Math.cos(next.angle) * next.dist) / 2;
            const midY = (cpY + Math.sin(next.angle) * next.dist) / 2;
            ctx.quadraticCurveTo(cpX, cpY, midX, midY);
        }

        ctx.closePath();

        // Radial gradient fill: center #E0AAFF to edge #C966E8
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, this.radius);
        grad.addColorStop(0, COLORS.brainCell.highlight); // #E0AAFF
        grad.addColorStop(1, COLORS.brainCell.body);      // #C966E8
        ctx.fillStyle = grad;
        ctx.fill();

        // Outline
        ctx.strokeStyle = COLORS.brainCell.outline; // #7B2D8E
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Two tiny dot eyes in upper third, close together (confused look)
        const eyeY = -this.radius * 0.3;
        const eyeSpacing = this.radius * 0.2;
        ctx.fillStyle = '#1A1A1A';
        ctx.beginPath();
        ctx.arc(-eyeSpacing, eyeY, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(eyeSpacing, eyeY, 2, 0, Math.PI * 2);
        ctx.fill();
    }

    _drawTendrils(ctx) {
        ctx.strokeStyle = COLORS.brainCell.body; // #C966E8
        ctx.lineWidth = 1;
        ctx.lineCap = 'round';

        for (const t of this.tendrils) {
            const baseX = Math.cos(t.baseAngle) * this.radius * 0.9;
            const baseY = Math.sin(t.baseAngle) * this.radius * 0.9;

            // Oscillating control point perpendicular to tendril direction
            const perpAngle = t.baseAngle + Math.PI / 2;
            const wobble = Math.sin(t.phase) * 4;
            const cpX = Math.cos(t.baseAngle) * (this.radius + t.length * 0.5) + Math.cos(perpAngle) * wobble;
            const cpY = Math.sin(t.baseAngle) * (this.radius + t.length * 0.5) + Math.sin(perpAngle) * wobble;

            const endX = Math.cos(t.baseAngle) * (this.radius + t.length);
            const endY = Math.sin(t.baseAngle) * (this.radius + t.length);

            ctx.beginPath();
            ctx.moveTo(baseX, baseY);
            ctx.quadraticCurveTo(cpX, cpY, endX, endY);
            ctx.stroke();
        }
    }

    die() {
        if (this._dying) return;
        this._dying = true;
        this._deathTimer = 0;

        // Spawn 4-6 pink particles drifting outward
        const particleCount = 4 + Math.floor(Math.random() * 3);
        this._deathParticles = [];
        for (let i = 0; i < particleCount; i++) {
            const angle = (i / particleCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
            const speed = 30 + Math.random() * 40;
            this._deathParticles.push({
                x: 0,
                y: 0,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 0.3 + Math.random() * 0.2
            });
        }
    }

    draw(ctx) {
        super.draw(ctx);

        // Draw death particles in world space
        if (this._deathParticles) {
            ctx.save();
            ctx.translate(this.x, this.y);
            ctx.fillStyle = COLORS.brainCell.highlight; // #E0AAFF
            for (const p of this._deathParticles) {
                if (p.life > 0) {
                    ctx.globalAlpha = Math.max(0, p.life * 3);
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            ctx.restore();
        }
    }

    /**
     * Spawn a group of BrainCells in a scattered cluster.
     * @param {number} count - Number of brain cells to create
     * @param {number} areaX - Center X of the spawn area
     * @param {number} areaY - Center Y of the spawn area
     * @param {number} spread - Radius of the spawn area
     * @returns {BrainCell[]}
     */
    static spawnGroup(count, areaX, areaY, spread) {
        const cells = [];
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = Math.random() * spread;
            const x = areaX + Math.cos(angle) * dist;
            const y = areaY + Math.sin(angle) * dist;
            cells.push(new BrainCell(x, y));
        }
        return cells;
    }

    static spawnOffscreenGroup(count, bounds, margin = 90) {
        const cells = [];
        const sides = ['left', 'right', 'top'];

        for (let i = 0; i < count; i++) {
            const side = sides[Math.floor(Math.random() * sides.length)];
            let x = 0;
            let y = 0;

            if (side === 'left') {
                x = bounds.minX - margin - Math.random() * margin;
                y = bounds.minY + Math.random() * (bounds.maxY - bounds.minY);
            } else if (side === 'right') {
                x = bounds.maxX + margin + Math.random() * margin;
                y = bounds.minY + Math.random() * (bounds.maxY - bounds.minY);
            } else {
                x = bounds.minX + Math.random() * (bounds.maxX - bounds.minX);
                y = bounds.minY - margin - Math.random() * margin;
            }

            cells.push(new BrainCell(x, y));
        }

        return cells;
    }
}
