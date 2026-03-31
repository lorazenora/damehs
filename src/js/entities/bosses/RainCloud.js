import Entity from '../Entity.js';
import COLORS from '../../art/Colors.js';

export default class RainCloud extends Entity {
    constructor(x, y) {
        super(x, y, 100, 60);
        this.maxHp = 16;
        this.hp = 16;
        this.damage = 1;
        this.state = 'idle';
        this.attackPattern = 0;
        this.attackTimer = 0;
        this.attackCooldown = 2.0;
        this.babyMode = false;
        this.rainDrops = [];
        this.lightningBolt = null;
        this.driftPhase = 0;
        this.floodLevel = 0;
        this.maxFloodLevel = 170;
        this.floodRiseSpeed = 105;
        this.floodFallSpeed = 140;

        this.subtitle = 'THUNDEROUS FURY';

        // Cloud circle definitions for the composite shape
        this.cloudCircles = [
            { cx: 0, cy: 0, r: 30 },       // Center
            { cx: -28, cy: 5, r: 22 },      // Left
            { cx: 28, cy: 5, r: 22 },       // Right
            { cx: -15, cy: -15, r: 20 },    // Upper-left
            { cx: 15, cy: -15, r: 20 },     // Upper-right
        ];

        // Lightning telegraph state
        this.telegraphTimer = 0;
        this.telegraphFlashes = 0;
        this.telegraphTarget = 0;

        // Thunder burst state
        this.shockwaveRadius = 0;
        this.shockwaveActive = false;
        this.screenShakeTimer = 0;

        // Flood rain state
        this.floodActive = false;
        this.floodPhase = 0;

        // Wind push state
        this.windActive = false;
        this.windDirection = 1;
        this.windLines = [];

        // Lightning fade
        this.lightningFadeTimer = 0;
        this.screenFlash = false;

        // Initialize rain drops
        this._initRainDrops();
    }

    _initRainDrops() {
        const count = 8 + Math.floor(Math.random() * 5); // 8-12
        for (let i = 0; i < count; i++) {
            this.rainDrops.push(this._createRainDrop());
        }
    }

    _createRainDrop() {
        return {
            x: (Math.random() - 0.5) * 80,
            y: 15 + Math.random() * 10,
            speed: 120 + Math.random() * 80,
            length: 8,
        };
    }

    _generateLightningBolt(startX, startY, targetX) {
        const segments = 6 + Math.floor(Math.random() * 3); // 6-8
        const points = [{ x: startX, y: startY }];
        let cx = startX;
        let cy = startY;

        for (let i = 0; i < segments; i++) {
            const progress = (i + 1) / segments;
            const desiredX = startX + (targetX - startX) * progress;
            const hOffset = (Math.random() * 2 - 1) * (12 + Math.random() * 10);
            cx = desiredX + hOffset;
            cy += 30 + Math.random() * 20;
            points.push({ x: cx, y: cy });
        }

        const impactY = 470;
        points[points.length - 1] = {
            x: targetX,
            y: impactY,
        };

        // 1-2 branch bolts
        const branchCount = 1 + Math.floor(Math.random() * 2);
        const branches = [];
        for (let b = 0; b < branchCount; b++) {
            const branchStart = 1 + Math.floor(Math.random() * (points.length - 2));
            const branchPts = [{ x: points[branchStart].x, y: points[branchStart].y }];
            const branchSegs = 2 + Math.floor(Math.random() * 2);
            let bx = points[branchStart].x;
            let by = points[branchStart].y;
            for (let s = 0; s < branchSegs; s++) {
                bx += (Math.random() * 2 - 1) * 20;
                by += 20 + Math.random() * 15;
                branchPts.push({ x: bx, y: by });
            }
            branches.push(branchPts);
        }

        return {
            points,
            branches,
            impactX: targetX,
            impactY,
            timer: 0.15, // 150ms duration
        };
    }

    update(dt, playerX, playerY) {
        super.update(dt);

        // Store player position for attack targeting
        if (playerX !== undefined) {
            this._playerX = playerX;
            this._playerY = playerY;
        }

        // Sinusoidal drift in upper third of screen
        this.driftPhase += dt;
        this.x += Math.cos(this.driftPhase * Math.PI * 2 / 4) * 60 * dt * 0.5;

        // Update rain drops
        const rainMultiplier = this.floodActive ? 4 : 1;
        for (let i = 0; i < this.rainDrops.length; i++) {
            const drop = this.rainDrops[i];
            drop.y += drop.speed * rainMultiplier * dt;
            if (drop.y > 300) {
                this.rainDrops[i] = this._createRainDrop();
            }
        }

        // Maintain 8-12 rain drops (flood adds more temporarily)
        if (this.floodActive && this.rainDrops.length < 48) {
            for (let i = 0; i < 3; i++) {
                this.rainDrops.push(this._createRainDrop());
            }
        } else if (!this.floodActive && this.rainDrops.length > 12) {
            this.rainDrops.length = 12;
        }

        // Lightning fade
        if (this.lightningFadeTimer > 0) {
            this.lightningFadeTimer -= dt;
            if (this.lightningFadeTimer <= 0) {
                this.lightningFadeTimer = 0;
                this.lightningBolt = null;
            }
        }

        // Active lightning bolt countdown
        if (this.lightningBolt && this.lightningFadeTimer <= 0) {
            this.lightningBolt.timer -= dt;
            if (this.lightningBolt.timer <= 0) {
                this.lightningFadeTimer = 0.1; // 100ms fade
            }
        }

        // Telegraph flicker
        if (this.telegraphTimer > 0) {
            this.telegraphTimer -= dt;
            if (this.telegraphTimer <= 0) {
                // Telegraph done, fire the bolt
                this.lightningBolt = this._generateLightningBolt(
                    this.x, this.y + 20, this.telegraphTarget
                );
                this.screenFlash = true;
                this.telegraphTimer = 0;
            }
        }

        // Shockwave expansion
        if (this.shockwaveActive) {
            this.shockwaveRadius += 300 * dt;
            if (this.shockwaveRadius > 400) {
                this.shockwaveActive = false;
                this.shockwaveRadius = 0;
            }
        }

        // Screen shake decay
        if (this.screenShakeTimer > 0) {
            this.screenShakeTimer -= dt;
            if (this.screenShakeTimer < 0) this.screenShakeTimer = 0;
        }

        // Flood level
        if (this.floodActive) {
            this.floodPhase += dt * 3;
            if (this.floodLevel < this.maxFloodLevel) {
                this.floodLevel += this.floodRiseSpeed * dt;
                if (this.floodLevel > this.maxFloodLevel) this.floodLevel = this.maxFloodLevel;
            }
        } else {
            if (this.floodLevel > 0) {
                this.floodLevel -= this.floodFallSpeed * dt;
                if (this.floodLevel < 0) this.floodLevel = 0;
            }
        }

        // Wind lines update
        if (this.windActive) {
            for (let i = this.windLines.length - 1; i >= 0; i--) {
                this.windLines[i].x += this.windDirection * 600 * dt;
                if (Math.abs(this.windLines[i].x) > 500) {
                    this.windLines.splice(i, 1);
                }
            }
            if (this.windLines.length < 15 && Math.random() < 0.3) {
                this.windLines.push({
                    x: this.windDirection > 0 ? -250 : 250,
                    y: Math.random() * 400,
                    len: 30 + Math.random() * 50,
                });
            }
        }

        // Attack timer
        this.attackTimer += dt;
        if (this.attackTimer >= this.attackCooldown && this.state === 'idle') {
            this._executeAttack();
            this.attackTimer = 0;
        }

        // Screen flash lasts 1 frame only
        if (this.screenFlash) {
            this.screenFlash = false;
        }
    }

    _executeAttack() {
        const patterns = this.babyMode
            ? ['lightning', 'flood']
            : ['lightning', 'thunder', 'flood', 'wind'];
        const pattern = patterns[this.attackPattern % patterns.length];

        switch (pattern) {
            case 'lightning':
                this.telegraphTimer = 0.4; // 400ms telegraph
                this.telegraphFlashes = 3 + Math.floor(Math.random() * 2); // 3-4 flashes
                this.telegraphTarget = (this._playerX !== undefined ? this._playerX : this.x) + (Math.random() - 0.5) * 60;
                this.state = 'lightning';
                setTimeout(() => { this.state = 'idle'; }, 700);
                break;

            case 'thunder':
                this.screenShakeTimer = 0.3; // 300ms shake
                this.shockwaveActive = true;
                this.shockwaveRadius = 0;
                this.state = 'thunder';
                setTimeout(() => { this.state = 'idle'; }, 600);
                break;

            case 'flood':
                this.floodActive = true;
                this.state = 'flood';
                setTimeout(() => {
                    this.floodActive = false;
                    this.state = 'idle';
                }, this.babyMode ? 2600 : 4200);
                break;

            case 'wind':
                this.windActive = true;
                this.windDirection = Math.random() > 0.5 ? 1 : -1;
                this.windLines = [];
                this.state = 'wind';
                setTimeout(() => {
                    this.windActive = false;
                    this.windLines = [];
                    this.state = 'idle';
                }, 2000);
                break;
        }
        this.attackPattern++;
    }

    takeDamage(amount) {
        super.takeDamage(amount);
        this.hp -= amount;
        if (this.hp <= 0) {
            this.hp = 0;
            this.alive = false;
        }
    }

    drawBody(ctx) {
        const c = COLORS.bosses.rainCloud;

        // --- Screen flash (10% white overlay for 1 frame) ---
        if (this.screenFlash) {
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
            ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
            ctx.restore();
        }

        // --- Screen shake offset ---
        if (this.screenShakeTimer > 0) {
            ctx.save();
            ctx.translate(
                (Math.random() - 0.5) * 8,
                (Math.random() - 0.5) * 8
            );
        }

        // --- Rain drops ---
        const rainColor = COLORS.stormZone.rain;
        ctx.globalAlpha = 0.6;
        ctx.strokeStyle = rainColor;
        ctx.lineWidth = 2;
        for (const drop of this.rainDrops) {
            ctx.beginPath();
            ctx.moveTo(drop.x, drop.y);
            ctx.lineTo(drop.x, drop.y + drop.length);
            ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // --- Wind speed lines ---
        if (this.windActive) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
            ctx.lineWidth = 1.5;
            for (const line of this.windLines) {
                ctx.beginPath();
                ctx.moveTo(line.x, line.y);
                ctx.lineTo(line.x + line.len * this.windDirection, line.y);
                ctx.stroke();
            }
        }

        // --- Shockwave ring ---
        if (this.shockwaveActive) {
            const alpha = Math.max(0, 0.3 * (1 - this.shockwaveRadius / 400));
            ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, this.shockwaveRadius, 0, Math.PI * 2);
            ctx.stroke();
        }

        // --- Lightning telegraph flicker ---
        if (this.telegraphTimer > 0) {
            const flickerOn = Math.sin(this.telegraphTimer * 30) > 0;
            if (flickerOn) {
                const tx = this.telegraphTarget - this.x;
                ctx.strokeStyle = COLORS.stormZone.lightningGlow;
                ctx.lineWidth = 1;
                ctx.globalAlpha = 0.5;
                ctx.beginPath();
                ctx.moveTo(0, 20);
                ctx.lineTo(tx, 350);
                ctx.stroke();
                ctx.globalAlpha = 1;
            }
        }

        // --- Active lightning bolt ---
        if (this.lightningBolt) {
            const bolt = this.lightningBolt;
            let boltAlpha = 1;
            if (this.lightningFadeTimer > 0) {
                boltAlpha = this.lightningFadeTimer / 0.1;
            }

            ctx.save();
            ctx.globalAlpha = boltAlpha;

            // Draw bolt relative to cloud position
            const drawBoltPath = (points) => {
                ctx.beginPath();
                ctx.moveTo(points[0].x - this.x, points[0].y - this.y);
                for (let i = 1; i < points.length; i++) {
                    ctx.lineTo(points[i].x - this.x, points[i].y - this.y);
                }
            };

            // Outer glow
            ctx.save();
            ctx.shadowColor = COLORS.stormZone.lightningGlow;
            ctx.shadowBlur = 20;
            ctx.strokeStyle = COLORS.stormZone.lightningGlow;
            ctx.lineWidth = 8;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            drawBoltPath(bolt.points);
            ctx.stroke();

            // Branch bolts with glow
            for (const branch of bolt.branches) {
                ctx.lineWidth = 5;
                drawBoltPath(branch);
                ctx.stroke();
            }
            ctx.restore();

            // Core white
            ctx.strokeStyle = COLORS.stormZone.lightningCore;
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            drawBoltPath(bolt.points);
            ctx.stroke();

            // Branch cores
            for (const branch of bolt.branches) {
                ctx.lineWidth = 1.5;
                drawBoltPath(branch);
                ctx.stroke();
            }

            // Ground impact circle
            const impactLocalX = bolt.impactX - this.x;
            const impactLocalY = bolt.impactY - this.y;
            ctx.save();
            ctx.shadowColor = COLORS.stormZone.lightningGlow;
            ctx.shadowBlur = 20;
            ctx.fillStyle = `rgba(240, 230, 140, ${0.5 * boltAlpha})`;
            ctx.beginPath();
            ctx.arc(impactLocalX, impactLocalY, 15, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.restore();
        }

        // --- Cloud body (5 overlapping circles) ---
        // Darker underside first
        ctx.fillStyle = '#37474F';
        for (const circle of this.cloudCircles) {
            if (circle.cy >= 0) {
                ctx.beginPath();
                ctx.arc(circle.cx, circle.cy + 5, circle.r, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // Main cloud fill
        ctx.fillStyle = c.body;
        for (const circle of this.cloudCircles) {
            ctx.beginPath();
            ctx.arc(circle.cx, circle.cy, circle.r, 0, Math.PI * 2);
            ctx.fill();
        }

        // Highlight on top portion
        ctx.fillStyle = c.highlight;
        for (const circle of this.cloudCircles) {
            ctx.beginPath();
            ctx.arc(circle.cx, circle.cy - circle.r * 0.3, circle.r * 0.7, 0, Math.PI * 2);
            ctx.fill();
        }

        // Composite outline
        ctx.strokeStyle = c.outline;
        ctx.lineWidth = 3;
        for (const circle of this.cloudCircles) {
            ctx.beginPath();
            ctx.arc(circle.cx, circle.cy, circle.r, 0, Math.PI * 2);
            ctx.stroke();
        }

        // --- Angry eyes ---
        const eyeOffsetX = 12;
        const eyeY = -4;

        // White of eyes
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-eyeOffsetX, eyeY, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(eyeOffsetX, eyeY, 8, 0, Math.PI * 2);
        ctx.fill();

        // Red irises
        ctx.fillStyle = c.eyes;
        ctx.beginPath();
        ctx.arc(-eyeOffsetX, eyeY, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(eyeOffsetX, eyeY, 5, 0, Math.PI * 2);
        ctx.fill();

        // Black pupils
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(-eyeOffsetX, eyeY, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(eyeOffsetX, eyeY, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Thick angry eyebrows angled downward
        ctx.strokeStyle = c.outline;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';

        // Left eyebrow: angled down toward center
        ctx.beginPath();
        ctx.moveTo(-eyeOffsetX - 8, eyeY - 12);
        ctx.lineTo(-eyeOffsetX + 4, eyeY - 6);
        ctx.stroke();

        // Right eyebrow: angled down toward center
        ctx.beginPath();
        ctx.moveTo(eyeOffsetX + 8, eyeY - 12);
        ctx.lineTo(eyeOffsetX - 4, eyeY - 6);
        ctx.stroke();

        // --- Lightning-bolt-shaped zigzag mouth ---
        const mouthY = 10;
        const mouthPoints = [
            { x: -12, y: mouthY },
            { x: -5, y: mouthY + 5 },
            { x: 0, y: mouthY - 2 },
            { x: 5, y: mouthY + 5 },
            { x: 12, y: mouthY },
        ];

        // Fill area below zigzag
        ctx.fillStyle = '#1A1A1A';
        ctx.beginPath();
        ctx.moveTo(mouthPoints[0].x, mouthPoints[0].y);
        for (let i = 1; i < mouthPoints.length; i++) {
            ctx.lineTo(mouthPoints[i].x, mouthPoints[i].y);
        }
        ctx.lineTo(mouthPoints[mouthPoints.length - 1].x, mouthY + 12);
        ctx.lineTo(mouthPoints[0].x, mouthY + 12);
        ctx.closePath();
        ctx.fill();

        // Zigzag mouth outline
        ctx.strokeStyle = c.outline;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mouthPoints[0].x, mouthPoints[0].y);
        for (let i = 1; i < mouthPoints.length; i++) {
            ctx.lineTo(mouthPoints[i].x, mouthPoints[i].y);
        }
        ctx.stroke();

        // End screen shake offset
        if (this.screenShakeTimer > 0) {
            ctx.restore();
        }
    }
}
