import Entity from '../Entity.js';
import COLORS from '../../art/Colors.js';

export default class Computer extends Entity {
    constructor(x, y) {
        super(x, y, 80, 94);
        this.maxHp = 20;
        this.hp = 20;
        this.damage = 1;
        this.state = 'idle';
        this.attackPattern = 0;
        this.attackTimer = 0;
        this.attackCooldown = 2.0;
        this.babyMode = false;
        this.viruses = [];
        this.bsodZone = null;
        this.dataBeam = null;
        this.scanLineY = 0;
        this.glitchTimer = 0;
        this.cableExtension = [0, 0];

        this.subtitle = 'SYSTEM OVERRIDE';

        // Internal timers
        this._glitchInterval = 2 + Math.random();
        this._glitchFrames = 0;
        this._glitchOffsetX = 0;
        this._floatPhase = Math.random() * Math.PI * 2;
        this._baseY = y;
        this._playerRef = null;

        // Cable whip state
        this._cableWhipArm = -1;
        this._cableWhipAngle = 0;
        this._cableWhipTimer = 0;

        // Data beam state
        this._dataBeamAngle = 0;
        this._dataBeamTimer = 0;
        this._dataScrollOffset = 0;

        // BSOD state
        this._bsodTimer = 0;
        this._bsodFlicker = 0;
    }

    update(dt, playerX, playerY) {
        super.update(dt);

        if (playerX !== undefined) {
            this._playerRef = { x: playerX, y: playerY };
        }

        // Float bob
        this._floatPhase += dt * 2;
        this.y = this._baseY + Math.sin(this._floatPhase) * 4;

        // Scrolling scanline
        this.scanLineY = (this.scanLineY + dt * 60) % 48;

        // Glitch effect
        this.glitchTimer += dt;
        if (this._glitchFrames > 0) {
            this._glitchFrames--;
            this._glitchOffsetX = (Math.random() - 0.5) * (6 + Math.random() * 4);
            if (this._glitchFrames <= 0) {
                this._glitchOffsetX = 0;
            }
        } else if (this.glitchTimer >= this._glitchInterval) {
            this.glitchTimer = 0;
            this._glitchInterval = 2 + Math.random();
            this._glitchFrames = 1 + Math.floor(Math.random() * 2);
        }

        // Attack cycle
        this.attackTimer += dt;
        if (this.state === 'idle' && this.attackTimer >= this.attackCooldown) {
            this._startAttack();
        }

        this._updateAttacks(dt);
    }

    _startAttack() {
        const patterns = this.babyMode
            ? ['virus', 'cableWhip']
            : ['virus', 'bsod', 'cableWhip', 'dataStream'];
        const pattern = patterns[this.attackPattern % patterns.length];
        this.attackPattern++;
        this.attackTimer = 0;
        this.state = pattern;

        switch (pattern) {
            case 'virus':
                this._spawnViruses();
                break;
            case 'bsod':
                this._startBSOD();
                break;
            case 'cableWhip':
                this._startCableWhip();
                break;
            case 'dataStream':
                this._startDataStream();
                break;
        }
    }

    _spawnViruses() {
        const baseAngle = this._playerRef
            ? Math.atan2(this._playerRef.y - this.y, this._playerRef.x - this.x)
            : -Math.PI / 2;
        const spread = Math.PI / 6;
        const offsets = this.babyMode ? [-0.5, 0.5] : [-1, 0, 1];
        for (const offset of offsets) {
            const angle = baseAngle + offset * spread;
            this.viruses.push({
                x: this.x,
                y: this.y - 10,
                vx: Math.cos(angle) * (this.babyMode ? 2.1 : 3),
                vy: Math.sin(angle) * (this.babyMode ? 2.1 : 3),
                life: 3.0,
                rotation: 0
            });
        }
    }

    _startBSOD() {
        this._bsodTimer = 2.0;
        this._bsodFlicker = 0;
        this.bsodZone = {
            x: this.x - 120,
            y: this.y - 80,
            w: 240,
            h: 160,
            active: true
        };
    }

    _startCableWhip() {
        this._cableWhipArm = this._playerRef && this._playerRef.x < this.x ? 0 : 1;
        this._cableWhipTimer = 0.8;
        this._cableWhipAngle = this._cableWhipArm === 0 ? Math.PI : 0;
        this.cableExtension[this._cableWhipArm] = 18;
    }

    _startDataStream() {
        this._dataBeamTimer = 1.5;
        this._dataScrollOffset = 0;
        if (this._playerRef) {
            this._dataBeamAngle = Math.atan2(
                this._playerRef.y - this.y,
                this._playerRef.x - this.x
            );
        } else {
            this._dataBeamAngle = Math.PI / 2;
        }
        this.dataBeam = {
            angle: this._dataBeamAngle,
            width: this.babyMode ? 22 : 30,
            length: this.babyMode ? 150 : 200,
            active: true
        };
    }

    _updateAttacks(dt) {
        // Update viruses
        for (let i = this.viruses.length - 1; i >= 0; i--) {
            const v = this.viruses[i];
            v.x += v.vx;
            v.y += v.vy;
            v.life -= dt;
            v.rotation += dt * 4;
            if (v.life <= 0) {
                this.viruses.splice(i, 1);
            }
        }
        if (this.state === 'virus' && this.viruses.length === 0) {
            this.state = 'idle';
        }

        // Update BSOD
        if (this.bsodZone && this.bsodZone.active) {
            this._bsodTimer -= dt;
            this._bsodFlicker += dt * 20;
            if (this._bsodTimer <= 0) {
                this.bsodZone.active = false;
                this.bsodZone = null;
                if (this.state === 'bsod') this.state = 'idle';
            }
        }

        // Update cable whip
        if (this._cableWhipTimer > 0) {
            this._cableWhipTimer -= dt;
            const arm = this._cableWhipArm;
            const progress = 1 - (this._cableWhipTimer / 0.8);
            const maxExtension = this.babyMode ? 58 : 80;
            if (progress < 0.4) {
                this.cableExtension[arm] = 18 + (maxExtension - 18) * (progress / 0.4);
            } else {
                this.cableExtension[arm] = maxExtension - (maxExtension - 18) * ((progress - 0.4) / 0.6);
            }
            // Sweeping arc
            const sweepRange = Math.PI * 0.6;
            const dir = arm === 0 ? -1 : 1;
            this._cableWhipAngle = (arm === 0 ? Math.PI : 0) + Math.sin(progress * Math.PI) * sweepRange * dir;

            if (this._cableWhipTimer <= 0) {
                this.cableExtension[arm] = 0;
                this._cableWhipArm = -1;
                if (this.state === 'cableWhip') this.state = 'idle';
            }
        }

        // Update data stream
        if (this.dataBeam && this.dataBeam.active) {
            this._dataBeamTimer -= dt;
            this._dataScrollOffset += dt * 120;
            // Slowly track player
            if (this._playerRef) {
                const targetAngle = Math.atan2(
                    this._playerRef.y - this.y,
                    this._playerRef.x - this.x
                );
                let diff = targetAngle - this.dataBeam.angle;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                this.dataBeam.angle += diff * dt * 0.8;
            }
            if (this._dataBeamTimer <= 0) {
                this.dataBeam.active = false;
                this.dataBeam = null;
                if (this.state === 'dataStream') this.state = 'idle';
            }
        }
    }

    drawBody(ctx) {
        const glitchX = this._glitchOffsetX;

        // 1. Hover disc
        ctx.save();
        ctx.shadowColor = COLORS.bosses.computer.hover;
        ctx.shadowBlur = 10;
        ctx.fillStyle = COLORS.bosses.computer.hover;
        ctx.beginPath();
        ctx.ellipse(0, 40, 30, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 2. Stand (trapezoid)
        ctx.fillStyle = '#90A4AE';
        ctx.beginPath();
        ctx.moveTo(-20, 34);
        ctx.lineTo(20, 34);
        ctx.lineTo(30, 34 - 12);
        ctx.lineTo(-30, 34 - 12);
        ctx.closePath();
        ctx.fill();

        // 3. Keyboard
        ctx.fillStyle = '#78909C';
        ctx.fillRect(-35, 22 - 12, 70, 12);
        // Key grid
        ctx.fillStyle = '#90A4AE';
        for (let row = 0; row < 2; row++) {
            for (let col = 0; col < 10; col++) {
                ctx.fillRect(-33 + col * 7, 11 + row * 6, 5, 4);
            }
        }

        // Apply glitch offset for monitor and above
        ctx.save();
        ctx.translate(glitchX, 0);

        // 4. Monitor casing (rounded rect)
        this._roundRect(ctx, -40, -47, 80, 70, 8);
        ctx.fillStyle = COLORS.bosses.computer.casing;
        ctx.fill();
        ctx.strokeStyle = COLORS.techLab.metalDark;
        ctx.lineWidth = 3;
        ctx.stroke();

        // 5. Screen
        this._roundRect(ctx, -32, -41, 64, 48, 4);
        ctx.fillStyle = COLORS.bosses.computer.screen;
        ctx.fill();

        // Scanlines
        ctx.save();
        ctx.clip();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        for (let sy = -41; sy < 7; sy += 3) {
            ctx.fillRect(-32, sy, 64, 1);
        }
        // Scrolling scanline
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.fillRect(-32, -41 + this.scanLineY, 64, 2);

        // 6. Pixel face on screen
        const pupilOffsetX = this._playerRef
            ? Math.sign(this._playerRef.x - this.x) * 2
            : 0;
        const pupilOffsetY = this._playerRef
            ? Math.sign(this._playerRef.y - this.y) * 2
            : 0;

        // Eyes (8x8 green squares)
        ctx.fillStyle = COLORS.bosses.computer.face;
        ctx.fillRect(-16, -32, 8, 8);
        ctx.fillRect(8, -32, 8, 8);

        // Pupils (4x4 dark)
        ctx.fillStyle = '#003300';
        ctx.fillRect(-14 + pupilOffsetX, -30 + pupilOffsetY, 4, 4);
        ctx.fillRect(10 + pupilOffsetX, -30 + pupilOffsetY, 4, 4);

        // Pixel eyebrows (angled)
        ctx.fillStyle = COLORS.bosses.computer.face;
        ctx.fillRect(-18, -36, 4, 2);
        ctx.fillRect(-14, -38, 4, 2);
        ctx.fillRect(-10, -36, 4, 2);
        ctx.fillRect(8, -36, 4, 2);
        ctx.fillRect(12, -38, 4, 2);
        ctx.fillRect(16, -36, 4, 2);

        // Zigzag mouth (red)
        ctx.fillStyle = COLORS.bosses.computer.error;
        const mouthY = -18;
        ctx.fillRect(-10, mouthY, 4, 2);
        ctx.fillRect(-6, mouthY + 2, 4, 2);
        ctx.fillRect(-2, mouthY, 4, 2);
        ctx.fillRect(2, mouthY + 2, 4, 2);
        ctx.fillRect(6, mouthY, 4, 2);

        ctx.restore(); // unclip screen

        // Glitch color channel separation
        if (this._glitchFrames > 0) {
            ctx.save();
            ctx.globalAlpha = 0.3;
            ctx.globalCompositeOperation = 'screen';
            // Red channel shift
            ctx.fillStyle = '#FF0000';
            ctx.fillRect(-16 - 2, -32, 8, 8);
            ctx.fillRect(8 - 2, -32, 8, 8);
            // Cyan channel shift
            ctx.fillStyle = '#00FFFF';
            ctx.fillRect(-16 + 2, -32, 8, 8);
            ctx.fillRect(8 + 2, -32, 8, 8);
            ctx.restore();
        }

        ctx.restore(); // undo glitch translate

        // 7. Cable arms
        this._drawCableArm(ctx, -40, -20, -1, 0);
        this._drawCableArm(ctx, 40, -20, 1, 1);

        // 8. Active attacks
        this._drawViruses(ctx);
        this._drawBSOD(ctx);
        this._drawDataBeam(ctx);
    }

    _drawCableArm(ctx, startX, startY, dir, armIndex) {
        const extension = this.cableExtension[armIndex] || 18;
        const isWhipping = this._cableWhipArm === armIndex && this._cableWhipTimer > 0;

        let endX, endY;
        if (isWhipping) {
            endX = startX + Math.cos(this._cableWhipAngle) * extension;
            endY = startY + Math.sin(this._cableWhipAngle) * extension;
        } else {
            endX = startX + dir * extension;
            endY = startY + Math.sin(this.animTimer * 2 + armIndex) * 4;
        }

        // Cable
        ctx.strokeStyle = '#1A1A1A';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(startX, startY);

        // Wave pattern during whip
        if (isWhipping) {
            const midX = (startX + endX) / 2;
            const midY = (startY + endY) / 2;
            const perpX = -(endY - startY);
            const perpY = endX - startX;
            const len = Math.sqrt(perpX * perpX + perpY * perpY) || 1;
            const wave = Math.sin(this.animTimer * 15) * 8;
            ctx.quadraticCurveTo(
                midX + (perpX / len) * wave,
                midY + (perpY / len) * wave,
                endX, endY
            );
        } else {
            const midX = (startX + endX) / 2;
            const midY = startY + 8;
            ctx.quadraticCurveTo(midX, midY, endX, endY);
        }
        ctx.stroke();

        // Plug hand (8x12 rect with 2 prongs)
        ctx.fillStyle = '#1A1A1A';
        ctx.fillRect(endX - 4, endY - 6, 8, 12);
        // Prongs
        ctx.fillStyle = '#90A4AE';
        ctx.fillRect(endX - 2, endY + 6, 2, 4);
        ctx.fillRect(endX + 1, endY + 6, 2, 4);
    }

    _drawViruses(ctx) {
        for (const v of this.viruses) {
            ctx.save();
            ctx.translate(v.x - this.x, v.y - this.y);
            ctx.rotate(v.rotation);
            ctx.fillStyle = COLORS.bosses.computer.face;
            // Skull shape (simplified pixel art 12px)
            ctx.fillRect(-4, -6, 8, 8);
            ctx.fillRect(-6, -4, 12, 4);
            // Eyes
            ctx.fillStyle = COLORS.bosses.computer.screen;
            ctx.fillRect(-3, -4, 2, 2);
            ctx.fillRect(1, -4, 2, 2);
            // Crossbones
            ctx.strokeStyle = COLORS.bosses.computer.face;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(-5, 3);
            ctx.lineTo(5, 7);
            ctx.moveTo(5, 3);
            ctx.lineTo(-5, 7);
            ctx.stroke();
            ctx.restore();
        }
    }

    _drawBSOD(ctx) {
        if (!this.bsodZone || !this.bsodZone.active) return;

        ctx.save();
        const zone = this.bsodZone;
        const localX = zone.x - this.x;
        const localY = zone.y - this.y;

        // Blue zone
        ctx.fillStyle = 'rgba(0, 0, 170, 0.35)';
        ctx.fillRect(localX, localY, zone.w, zone.h);

        // Flickering edge
        const flicker = Math.sin(this._bsodFlicker) * 0.15 + 0.5;
        ctx.strokeStyle = `rgba(0, 120, 255, ${flicker})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(localX, localY, zone.w, zone.h);

        // "FATAL ERROR" text
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('FATAL ERROR', localX + zone.w / 2, localY + zone.h / 2 - 8);
        ctx.font = '7px monospace';
        ctx.fillText('A problem has been detected', localX + zone.w / 2, localY + zone.h / 2 + 6);

        ctx.restore();
    }

    _drawDataBeam(ctx) {
        if (!this.dataBeam || !this.dataBeam.active) return;

        ctx.save();
        const beam = this.dataBeam;
        const cos = Math.cos(beam.angle);
        const sin = Math.sin(beam.angle);

        // Draw beam as rotated rectangle filled with scrolling 1s and 0s
        ctx.translate(0, -10);
        ctx.rotate(beam.angle);

        // Beam background
        ctx.fillStyle = 'rgba(0, 255, 65, 0.15)';
        ctx.fillRect(0, -beam.width / 2, beam.length, beam.width);

        // Scrolling binary text
        ctx.fillStyle = COLORS.bosses.computer.face;
        ctx.font = '8px monospace';
        ctx.textBaseline = 'middle';
        const scroll = this._dataScrollOffset % 12;
        for (let row = -1; row <= 1; row++) {
            for (let col = -1; col < beam.length / 12 + 1; col++) {
                const char = (col + row) % 2 === 0 ? '1' : '0';
                const xPos = col * 12 - scroll;
                if (xPos >= -12 && xPos <= beam.length) {
                    ctx.fillText(char, xPos, row * 10);
                }
            }
        }

        // Beam edge glow
        ctx.strokeStyle = 'rgba(0, 255, 65, 0.4)';
        ctx.lineWidth = 1;
        ctx.strokeRect(0, -beam.width / 2, beam.length, beam.width);

        ctx.restore();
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

    takeDamage(amount) {
        super.takeDamage(amount);
        this.hp -= amount;
        if (this.hp <= 0) {
            this.hp = 0;
            this.alive = false;
        }
    }

    getVirusHitboxes() {
        return this.viruses.map(v => ({
            x: v.x - 6,
            y: v.y - 6,
            w: 12,
            h: 12,
            damage: this.damage
        }));
    }

    getBSODHitbox() {
        if (!this.bsodZone || !this.bsodZone.active) return null;
        return {
            x: this.bsodZone.x,
            y: this.bsodZone.y,
            w: this.bsodZone.w,
            h: this.bsodZone.h,
            damage: this.damage
        };
    }

    getDataBeamHitbox() {
        if (!this.dataBeam || !this.dataBeam.active) return null;
        const beam = this.dataBeam;
        const cos = Math.cos(beam.angle);
        const sin = Math.sin(beam.angle);
        // Approximate with AABB of beam endpoint
        const endX = this.x + cos * beam.length;
        const endY = (this.y - 10) + sin * beam.length;
        const minX = Math.min(this.x, endX) - beam.width / 2;
        const minY = Math.min(this.y - 10, endY) - beam.width / 2;
        const maxX = Math.max(this.x, endX) + beam.width / 2;
        const maxY = Math.max(this.y - 10, endY) + beam.width / 2;
        return {
            x: minX,
            y: minY,
            w: maxX - minX,
            h: maxY - minY,
            damage: this.damage
        };
    }

    getCableWhipHitbox() {
        if (this._cableWhipArm < 0 || this._cableWhipTimer <= 0) return null;
        const arm = this._cableWhipArm;
        const startX = arm === 0 ? this.x - 40 : this.x + 40;
        const startY = this.y - 20;
        const ext = this.cableExtension[arm];
        const endX = startX + Math.cos(this._cableWhipAngle) * ext;
        const endY = startY + Math.sin(this._cableWhipAngle) * ext;
        const minX = Math.min(startX, endX) - 6;
        const minY = Math.min(startY, endY) - 6;
        return {
            x: minX,
            y: minY,
            w: Math.abs(endX - startX) + 12,
            h: Math.abs(endY - startY) + 12,
            damage: this.damage
        };
    }
}
