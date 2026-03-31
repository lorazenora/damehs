import Entity from './Entity.js';
import COLORS from '../art/Colors.js';
import { Keys } from '../engine/InputManager.js';

const HURT_LINES = ['OW!', 'OWW!', 'RUDE!', 'MY BLOB!', 'BONK!', 'HEY!'];
const PLAYER_COLOR_THEMES = Object.freeze({
    blue:   { bodyFill: '#5B9BD5', bodyHighlight: '#8EC8F2', bodyShadow: '#3A6FA0' },
    yellow: { bodyFill: '#F2D15B', bodyHighlight: '#FFF0A8', bodyShadow: '#B1911E' },
    orange: { bodyFill: '#F28C3C', bodyHighlight: '#FFC27A', bodyShadow: '#B05A19' },
    white:  { bodyFill: '#E8EEF7', bodyHighlight: '#FFFFFF', bodyShadow: '#AAB7C7' },
    red:    { bodyFill: '#E35D6A', bodyHighlight: '#FF9CA7', bodyShadow: '#A83240' },
    pink:   { bodyFill: '#F38BCB', bodyHighlight: '#FFD0EC', bodyShadow: '#B75292' },
    purple: { bodyFill: '#9A72E8', bodyHighlight: '#C8AEFF', bodyShadow: '#6341A7' },
    green:  { bodyFill: '#5FCB83', bodyHighlight: '#A5F0BC', bodyShadow: '#2E8C53' },
});

export default class Player extends Entity {
    constructor(x, y) {
        super(x, y, 40, 50);

        // State flags
        this.hasArms = false;
        this.hasSword = false;
        this.hatStyle = null;
        this.colorStyle = 'blue';
        this.babyMode = false;
        this.state = 'idle'; // idle, walking, attacking, damaged, dead, victory

        // Attack
        this.attackTimer = 0;
        this.attackDuration = 0.35;
        this.attackHitbox = null;

        // Movement & physics
        this.walkCycle = 0;
        this.speed = 150;
        this.jumpVelocity = 520;
        this.speedMultiplier = 1;
        this.jumpMultiplier = 1;
        this.grounded = true;
        this.knockbackTimer = 0;
        this.groundY = y;

        // Animation
        this.deathTimer = 0;
        this.swordAngle = 0;
        this.swordParticles = this._initSwordParticles();
        this.idleBob = 0;

        // Arm-sprouting animation
        this.armSproutTimer = 0;
        this.armSproutDuration = 0.6;

        // Attack squash timing
        this.attackSquashTimer = 0;

        // Ghost rise for death
        this.ghostY = 0;
        this.ghostOpacity = 0;

        // Victory bounce
        this.victoryTimer = 0;

        // Invulnerability after damage
        this.invulnTimer = 0;
        this.hurtSpeechTimer = 0;
        this.hurtSpeechDuration = 0.9;
        this.hurtSpeechText = '';
    }

    // ----------------------------------------------------------------
    // Sword sparkle particles (4-6 orbiting diamond shapes)
    // ----------------------------------------------------------------

    _initSwordParticles() {
        const count = 4 + Math.floor(Math.random() * 3); // 4-6
        const particles = [];
        for (let i = 0; i < count; i++) {
            particles.push({
                angle: (Math.PI * 2 * i) / count,
                radius: 8 + Math.random() * 4,
                speed: 1.8 + Math.random() * 1.2,
                size: 2 + Math.random() * 1.5,
                brightness: 0.6 + Math.random() * 0.4,
            });
        }
        return particles;
    }

    // ----------------------------------------------------------------
    // Update
    // ----------------------------------------------------------------

    update(dt, input) {
        super.update(dt);

        // Invulnerability decay
        if (this.invulnTimer > 0) this.invulnTimer -= dt;
        if (this.hurtSpeechTimer > 0) this.hurtSpeechTimer -= dt;

        // Arm sprout animation
        if (this.armSproutTimer > 0) this.armSproutTimer -= dt;

        // --- Dead state ---
        if (this.state === 'dead') {
            this.deathTimer += dt;
            // Flatten body
            this.scaleY = Math.max(0, 1 - this.deathTimer * 2);
            // Ghost rises
            this.ghostY = Math.min(this.deathTimer * 60, 80);
            this.ghostOpacity = Math.max(0, 1 - this.deathTimer * 0.8);
            return;
        }

        // --- Victory state ---
        if (this.state === 'victory') {
            this.victoryTimer += dt;
            // Bouncing in place
            this.y = this.groundY - Math.abs(Math.sin(this.victoryTimer * 5)) * 20;
            return;
        }

        // --- Knockback ---
        if (this.knockbackTimer > 0) {
            this.knockbackTimer -= dt;
            if (this.knockbackTimer <= 0) {
                this.knockbackTimer = 0;
                if (this.state === 'damaged') this.state = 'idle';
            }
        }

        // --- Attack timer ---
        if (this.attackTimer > 0) {
            this.attackTimer -= dt;
            this.attackSquashTimer -= dt;
            if (this.attackTimer <= 0) {
                this.attackTimer = 0;
                this.attackHitbox = null;
                this.state = 'idle';
            }
        }

        // --- Input handling (skip if damaged/attacking) ---
        if (this.state !== 'damaged' && this.state !== 'attacking') {
            this.vx = 0;
            const moveSpeed = this.speed * this.speedMultiplier;

            // Horizontal movement
            if (input.isDown(Keys.LEFT)) {
                this.vx = -moveSpeed;
                this.facing = -1;
                this.state = 'walking';
            } else if (input.isDown(Keys.RIGHT)) {
                this.vx = moveSpeed;
                this.facing = 1;
                this.state = 'walking';
            } else if (this.attackTimer <= 0) {
                this.state = 'idle';
            }

            // Jump
            if (input.wasPressed(Keys.JUMP) && this.grounded) {
                this.vy = -(this.jumpVelocity * this.jumpMultiplier);
                this.grounded = false;
            }

            // Attack
            if (input.wasPressed(Keys.ATTACK) && this.hasArms && this.attackTimer <= 0) {
                this.state = 'attacking';
                this.attackTimer = this.attackDuration;
                this.attackSquashTimer = 0.1;
                this.swordAngle = 0;
                this.scaleX = 1.2;
                this.scaleY = 0.85;
            }
        }

        // --- Gravity ---
        if (!this.grounded) {
            this.vy += 600 * dt;
            // Only snap to ground while descending; otherwise jumps get canceled immediately.
            if (this.vy >= 0 && this.y >= this.groundY) {
                this.y = this.groundY;
                this.vy = 0;
                this.grounded = true;
                this.squash(0.15);
            }
        }

        // --- Walk cycle ---
        if (this.state === 'walking') {
            this.walkCycle += dt * 8;
        } else {
            this.walkCycle = 0;
        }

        // --- Idle bob ---
        this.idleBob = Math.sin(this.animTimer * (Math.PI * 2 / 1.5)) * 2;

        // --- Sword angle during attack ---
        if (this.state === 'attacking' && this.attackTimer > 0) {
            const progress = 1 - (this.attackTimer / this.attackDuration);
            // Swing 120 degrees over ~200ms portion of attack
            const swingProgress = Math.min(progress / (0.2 / this.attackDuration), 1);
            this.swordAngle = swingProgress * (Math.PI * 2 / 3); // 120 degrees

            // Update attack hitbox
            this.attackHitbox = this._computeAttackHitbox();
        }

        // --- Sword sparkle particles orbit ---
        for (const p of this.swordParticles) {
            p.angle += p.speed * dt;
        }
    }

    // ----------------------------------------------------------------
    // Drawing
    // ----------------------------------------------------------------

    drawBody(ctx) {
        const bob = this.state === 'idle' ? this.idleBob : 0;
        const tilt = this.state === 'walking' ? this.facing * Math.sin(this.walkCycle) * 0.04 : 0;

        ctx.save();
        ctx.rotate(tilt);

        // 1. Ground shadow
        this._drawShadow(ctx);

        // 2. Legs
        this._drawLegs(ctx, bob);

        // 3. Left arm (if has arms, drawn behind body)
        if (this.hasArms) this._drawArm(ctx, -1, bob);

        // 4. Body
        this._drawBlobBody(ctx, bob);
        if (this.babyMode) this._drawDiaper(ctx, bob);

        // 4.5 Hat progression cosmetic
        this._drawHat(ctx, bob);

        // 5. Right arm + sword (drawn in front of body)
        if (this.hasArms) this._drawArm(ctx, 1, bob);

        // 6. Sword (drawn on right arm)
        if (this.hasSword) this._drawSword(ctx, bob);

        // 7. Eyes
        this._drawEyes(ctx, bob);

        // 8. Mouth
        this._drawMouth(ctx, bob);
        if (this.babyMode && this.state !== 'dead') this._drawBinky(ctx, bob);

        // Ghost (death state)
        if (this.state === 'dead') this._drawGhost(ctx);

        ctx.restore();

        if (this.hurtSpeechTimer > 0 && this.hurtSpeechText) {
            this._drawHurtSpeech(ctx);
        }

        // Invulnerability flicker
        if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 20) % 2 === 0) {
            ctx.globalAlpha *= 0.4;
        }
    }

    // ---- Shadow ----

    _drawShadow(ctx) {
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.beginPath();
        ctx.ellipse(0, this.height / 2, 16, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // ---- Legs ----

    _drawLegs(ctx, bob) {
        const legW = 6;
        const legH = 16;
        const legSpacing = 8;
        const legY = 8 + bob;
        const walkOffset = Math.sin(this.walkCycle) * 4;

        const c = COLORS.player;

        for (let side = -1; side <= 1; side += 2) {
            const offsetX = side * legSpacing + (side === -1 ? -walkOffset : walkOffset);
            ctx.save();
            ctx.translate(offsetX, legY);

            // Leg body
            ctx.fillStyle = c.legs;
            ctx.strokeStyle = c.outline;
            ctx.lineWidth = 2;
            ctx.beginPath();
            this._roundRect(ctx, -legW / 2, 0, legW, legH, 3);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }
    }

    // ---- Arm ----

    _drawArm(ctx, side, bob) {
        // side: -1 = left, 1 = right
        const c = COLORS.player;

        // Arm sprout animation scale
        let armScale = 1;
        if (this.armSproutTimer > 0) {
            const progress = 1 - (this.armSproutTimer / this.armSproutDuration);
            armScale = Math.min(progress * 1.2, 1);
        }

        const armW = 6;
        const armH = 14;
        const armX = side * (this.width / 2 - 2);
        const armY = -4 + bob;
        const restAngle = side * 0.4; // angled outward at rest

        let angle = restAngle;
        // Right arm swings during attack
        if (side === 1 && this.state === 'attacking') {
            angle = restAngle - this.swordAngle * this.facing;
        }

        ctx.save();
        ctx.translate(armX, armY);
        ctx.rotate(angle);
        ctx.scale(armScale, armScale);

        ctx.fillStyle = c.legs; // Same tan skin color
        ctx.strokeStyle = c.outline;
        ctx.lineWidth = 2;
        ctx.beginPath();
        this._roundRect(ctx, -armW / 2, 0, armW, armH, 3);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
    }

    // ---- Blob Body ----

    _drawBlobBody(ctx, bob) {
        const c = this._getPlayerColors();
        const bw = this.width;  // 40
        const bh = 34;
        const by = -6 + bob;

        ctx.save();
        ctx.translate(0, by);

        // Radial gradient
        const grad = ctx.createRadialGradient(0, -2, 2, 0, 0, bw / 2);
        grad.addColorStop(0, c.bodyHighlight); // #8EC8F2
        grad.addColorStop(1, c.bodyFill);      // #5B9BD5

        ctx.fillStyle = grad;
        ctx.strokeStyle = c.outline;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, bw / 2, bh / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
    }

    _drawHat(ctx, bob) {
        if (!this.hatStyle) return;

        const hatY = -24 + bob;

        ctx.save();
        ctx.translate(0, hatY);

        switch (this.hatStyle) {
            case 'topHat':
                ctx.fillStyle = '#23202C';
                ctx.strokeStyle = '#08060D';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.ellipse(0, 6, 16, 4.5, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.fillRect(-10, -14, 20, 20);
                ctx.strokeRect(-10, -14, 20, 20);
                ctx.fillStyle = '#4AA3FF';
                ctx.fillRect(-10, -2, 20, 4);
                ctx.fillStyle = '#B9E4FF';
                ctx.fillRect(-7, -12, 14, 2);
                break;

            case 'goblinCrown':
                ctx.fillStyle = '#D4AF37';
                ctx.strokeStyle = '#7A5A00';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(-15, 3);
                ctx.lineTo(-10, -8);
                ctx.lineTo(-3, 0);
                ctx.lineTo(0, -11);
                ctx.lineTo(4, 0);
                ctx.lineTo(11, -8);
                ctx.lineTo(15, 3);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#FF5FA2';
                ctx.beginPath();
                ctx.arc(0, -2, 2.5, 0, Math.PI * 2);
                ctx.fill();
                break;

            case 'cowboyHat':
                ctx.fillStyle = '#7B4B27';
                ctx.strokeStyle = '#3F2412';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.ellipse(0, 4, 18, 5, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.fillRect(-11, -10, 22, 14);
                ctx.strokeRect(-11, -10, 22, 14);
                ctx.fillStyle = '#D94F30';
                ctx.fillRect(-11, -2, 22, 3);
                break;

            case 'stormSailor':
                ctx.fillStyle = '#F4D35E';
                ctx.strokeStyle = '#A37700';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(-14, 2);
                ctx.lineTo(14, 2);
                ctx.lineTo(9, -12);
                ctx.lineTo(-9, -12);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#4AA3FF';
                ctx.fillRect(-14, -1, 28, 3);
                break;

            case 'techVisor':
                ctx.fillStyle = '#1F2B3A';
                ctx.strokeStyle = '#87F5FF';
                ctx.lineWidth = 2;
                ctx.fillRect(-15, -7, 30, 8);
                ctx.strokeRect(-15, -7, 30, 8);
                ctx.fillStyle = '#87F5FF';
                ctx.fillRect(-10, -4, 20, 2);
                break;

            case 'megaCrown':
                ctx.fillStyle = '#C37BFF';
                ctx.strokeStyle = '#5B2D8E';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(-16, 3);
                ctx.lineTo(-11, -10);
                ctx.lineTo(-4, -1);
                ctx.lineTo(0, -14);
                ctx.lineTo(5, -1);
                ctx.lineTo(12, -10);
                ctx.lineTo(16, 3);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#FFE082';
                ctx.beginPath();
                ctx.arc(0, -4, 3, 0, Math.PI * 2);
                ctx.fill();
                break;

            default:
                break;
        }

        ctx.restore();
    }

    _drawDiaper(ctx, bob) {
        const diaperY = 9 + bob;

        ctx.save();
        ctx.translate(0, diaperY);

        ctx.fillStyle = '#F7FBFF';
        ctx.strokeStyle = '#9DB7CF';
        ctx.lineWidth = 2;
        ctx.beginPath();
        this._roundRect(ctx, -15, -2, 30, 15, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#BFE0FF';
        ctx.fillRect(-15, 2, 30, 4);
        ctx.fillStyle = '#DDEFFF';
        ctx.fillRect(-9, -2, 18, 3);

        ctx.restore();
    }

    _drawBinky(ctx, bob) {
        const pacifierY = 4 + bob;

        ctx.save();
        ctx.translate(0, pacifierY);

        ctx.strokeStyle = '#7A4C7F';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -2, 7, 0.2, Math.PI - 0.2);
        ctx.stroke();

        ctx.fillStyle = '#FF7FB2';
        ctx.strokeStyle = '#A93C74';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FFE4F0';
        ctx.beginPath();
        ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFB7D4';
        ctx.beginPath();
        ctx.ellipse(0, 6.5, 3, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    // ---- Sword ----

    _drawSword(ctx, bob) {
        const armX = this.facing * (this.width / 2 - 2);
        const armY = -4 + bob;
        const restAngle = 0.4;

        let angle = restAngle;
        if (this.state === 'attacking') {
            angle = restAngle - this.swordAngle * this.facing;
        }

        ctx.save();
        ctx.translate(armX, armY);
        ctx.rotate(angle);
        ctx.translate(0, -4); // top of arm

        // Handle (brown rect)
        ctx.fillStyle = '#8D6E43';
        ctx.fillRect(-2, -6, 4, 8);

        // Guard (gold rect)
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(-5, -8, 10, 3);

        // Blade (elongated triangle, silver, glowing)
        ctx.save();
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#FFD700';
        ctx.fillStyle = '#C0C0C0';
        ctx.beginPath();
        ctx.moveTo(0, -30);   // tip
        ctx.lineTo(-3, -8);   // base left
        ctx.lineTo(3, -8);    // base right
        ctx.closePath();
        ctx.fill();

        // Blade highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.beginPath();
        ctx.moveTo(0, -28);
        ctx.lineTo(-1, -8);
        ctx.lineTo(1, -8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Diamond sparkle particles orbiting the blade
        for (const p of this.swordParticles) {
            const px = Math.cos(p.angle) * p.radius;
            const py = -18 + Math.sin(p.angle) * p.radius;
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(p.angle * 2);
            ctx.fillStyle = `rgba(255, 215, 0, ${p.brightness})`;
            ctx.beginPath();
            // Diamond shape
            ctx.moveTo(0, -p.size);
            ctx.lineTo(p.size * 0.6, 0);
            ctx.lineTo(0, p.size);
            ctx.lineTo(-p.size * 0.6, 0);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        ctx.restore();
    }

    // ---- Eyes ----

    _drawEyes(ctx, bob) {
        const eyeY = -10 + bob;
        const eyeSpacing = 8;
        const emotion = this._getColorEmotion();

        for (let side = -1; side <= 1; side += 2) {
            const ex = side * eyeSpacing;

            ctx.save();
            ctx.translate(ex, eyeY);

            if (this.state === 'damaged') {
                // X eyes
                ctx.strokeStyle = COLORS.player.outline;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(-3, -3); ctx.lineTo(3, 3);
                ctx.moveTo(3, -3); ctx.lineTo(-3, 3);
                ctx.stroke();
            } else if (this.state === 'dead') {
                // Spiral pupils
                ctx.strokeStyle = COLORS.player.outline;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                for (let a = 0; a < Math.PI * 4; a += 0.2) {
                    const r = a * 0.5;
                    const sx = Math.cos(a + this.animTimer * 3) * r;
                    const sy = Math.sin(a + this.animTimer * 3) * r;
                    if (a === 0) ctx.moveTo(sx, sy);
                    else ctx.lineTo(sx, sy);
                }
                ctx.stroke();
            } else if (this.state === 'victory') {
                // ^^ eyes (upward arcs)
                ctx.strokeStyle = COLORS.player.outline;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(0, 1, 4, Math.PI, 0);
                ctx.stroke();
            } else if (this.state === 'attacking') {
                // Squinting eyes
                ctx.fillStyle = '#FFFFFF';
                ctx.beginPath();
                ctx.ellipse(0, 0, 6, 3, 0, 0, Math.PI * 2);
                ctx.fill();
                // Pupil
                ctx.fillStyle = COLORS.player.outline;
                ctx.beginPath();
                ctx.arc(side * 1 + this.facing * 1.5, 0, 2, 0, Math.PI * 2);
                ctx.fill();
            } else {
                if (emotion === 'bored') {
                    ctx.fillStyle = '#FFFFFF';
                    ctx.beginPath();
                    ctx.ellipse(0, 0, 6, 4.5, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = COLORS.player.outline;
                    ctx.beginPath();
                    ctx.arc(-side * 0.5, 1, 2.4, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.strokeStyle = COLORS.player.outline;
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.moveTo(-5, -1);
                    ctx.lineTo(5, -1);
                    ctx.stroke();
                } else if (emotion === 'scared') {
                    ctx.fillStyle = '#FFFFFF';
                    ctx.beginPath();
                    ctx.arc(0, 0, 7, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = COLORS.player.outline;
                    ctx.beginPath();
                    ctx.arc(-side * 1.2, 1.5, 2.2, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#FFFFFF';
                    ctx.beginPath();
                    ctx.arc(-side * 2.2, -1.5, 1.2, 0, Math.PI * 2);
                    ctx.fill();
                } else if (emotion === 'silly') {
                    ctx.fillStyle = '#FFFFFF';
                    ctx.beginPath();
                    ctx.arc(0, 0, 6, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = COLORS.player.outline;
                    ctx.beginPath();
                    ctx.arc(side * 1.6, side === -1 ? 1.6 : -0.6, 2.5, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#FFFFFF';
                    ctx.beginPath();
                    ctx.arc(side * 0.5, -1.2, 1.2, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    // Normal eyes
                    ctx.fillStyle = '#FFFFFF';
                    ctx.beginPath();
                    ctx.arc(0, 0, 6, 0, Math.PI * 2);
                    ctx.fill();

                    // Pupil (slightly cross-eyed: pupils look inward)
                    const pupilOffset = emotion === 'mad' ? 0 : -side * 1;
                    ctx.fillStyle = COLORS.player.outline;
                    ctx.beginPath();
                    ctx.arc(pupilOffset, 0.5, 3, 0, Math.PI * 2);
                    ctx.fill();

                    // Highlight
                    ctx.fillStyle = '#FFFFFF';
                    ctx.beginPath();
                    ctx.arc(pupilOffset - 1, -1, 1.5, 0, Math.PI * 2);
                    ctx.fill();

                    if (emotion === 'mad') {
                        ctx.strokeStyle = COLORS.player.outline;
                        ctx.lineWidth = 2.5;
                        ctx.beginPath();
                        if (side === -1) {
                            ctx.moveTo(-6, -1);
                            ctx.lineTo(5, -6);
                        } else {
                            ctx.moveTo(-5, -6);
                            ctx.lineTo(6, -1);
                        }
                        ctx.stroke();
                    }
                }
            }

            ctx.restore();
        }

        if (emotion === 'blushing' && this.state !== 'damaged' && this.state !== 'dead' && this.state !== 'attacking') {
            ctx.save();
            ctx.fillStyle = 'rgba(255, 112, 166, 0.55)';
            ctx.beginPath();
            ctx.ellipse(-13, -1 + bob, 5, 3, -0.2, 0, Math.PI * 2);
            ctx.ellipse(13, -1 + bob, 5, 3, 0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    // ---- Mouth ----

    _drawMouth(ctx, bob) {
        const my = 2 + bob;
        const emotion = this._getColorEmotion();

        ctx.save();
        ctx.translate(0, my);

        if (this.state === 'victory') {
            // Wide smile
            ctx.strokeStyle = COLORS.player.outline;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, -2, 6, 0.2, Math.PI - 0.2);
            ctx.stroke();
        } else if (this.state === 'attacking') {
            // Determined grin
            ctx.strokeStyle = COLORS.player.outline;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, -2, 4, 0.3, Math.PI - 0.3);
            ctx.stroke();
        } else if (this.state === 'damaged' || this.state === 'dead') {
            // Open frown
            ctx.strokeStyle = COLORS.player.outline;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 3, 3, Math.PI + 0.5, -0.5);
            ctx.stroke();
        } else if (this.hasArms) {
            if (emotion === 'scared') {
                ctx.fillStyle = COLORS.player.outline;
                ctx.beginPath();
                ctx.ellipse(0, 1, 3.5, 5, 0, 0, Math.PI * 2);
                ctx.fill();
            } else if (emotion === 'silly') {
                ctx.strokeStyle = COLORS.player.outline;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(-1, -1, 4.5, 0.2, Math.PI - 0.35);
                ctx.stroke();
                ctx.fillStyle = '#FF7AA8';
                ctx.beginPath();
                ctx.ellipse(3, 2, 1.8, 2.4, 0.2, 0, Math.PI * 2);
                ctx.fill();
            } else if (emotion === 'blushing') {
                ctx.strokeStyle = COLORS.player.outline;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(0, -0.5, 3.2, 0.45, Math.PI - 0.45);
                ctx.stroke();
            } else if (emotion === 'mad') {
                ctx.strokeStyle = COLORS.player.outline;
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.moveTo(-4.5, 3.5);
                ctx.lineTo(0, 1.2);
                ctx.lineTo(4.5, 3.5);
                ctx.stroke();
            } else if (emotion === 'bored') {
                ctx.strokeStyle = COLORS.player.outline;
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(-4, 1.5);
                ctx.lineTo(4, 1.5);
                ctx.stroke();
            } else if (emotion === 'smirking') {
                ctx.strokeStyle = COLORS.player.outline;
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.arc(-1, -0.5, 4.2, 0.2, Math.PI - 0.9);
                ctx.stroke();
            } else if (emotion === 'grinning') {
                ctx.strokeStyle = COLORS.player.outline;
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.arc(0, -0.5, 4.8, 0.2, Math.PI - 0.2);
                ctx.stroke();
            } else {
                // Post-wizard: determined smile (upward arc)
                ctx.strokeStyle = COLORS.player.outline;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.arc(0, -1, 3.5, 0.3, Math.PI - 0.3);
                ctx.stroke();
            }
        } else {
            // Pre-wizard: small "oh" oval
            if (emotion === 'bored') {
                ctx.strokeStyle = COLORS.player.outline;
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(-3.5, 1);
                ctx.lineTo(3.5, 1);
                ctx.stroke();
            } else if (emotion === 'mad') {
                ctx.strokeStyle = COLORS.player.outline;
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.moveTo(-4.2, 3.5);
                ctx.lineTo(0, 1.4);
                ctx.lineTo(4.2, 3.5);
                ctx.stroke();
            } else if (emotion === 'smirking') {
                ctx.strokeStyle = COLORS.player.outline;
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.arc(-1, 0, 3.8, 0.25, Math.PI - 0.95);
                ctx.stroke();
            } else if (emotion === 'grinning') {
                ctx.strokeStyle = COLORS.player.outline;
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.arc(0, -0.25, 4.2, 0.2, Math.PI - 0.2);
                ctx.stroke();
            } else {
                ctx.fillStyle = COLORS.player.outline;
                ctx.beginPath();
                ctx.ellipse(0, 0, 3, emotion === 'scared' ? 5 : 4, 0, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        ctx.restore();
    }

    // ---- Ghost (death animation) ----

    _drawGhost(ctx) {
        if (this.ghostOpacity <= 0) return;
        ctx.save();
        ctx.globalAlpha = this.ghostOpacity * 0.5;
        ctx.translate(0, -this.ghostY);

        // Translucent blob
        const grad = ctx.createRadialGradient(0, -6, 2, 0, -6, 18);
        grad.addColorStop(0, 'rgba(142, 200, 242, 0.6)');
        grad.addColorStop(1, 'rgba(91, 155, 213, 0.1)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, -6, 18, 15, 0, 0, Math.PI * 2);
        ctx.fill();

        // Ghost eyes
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.beginPath();
        ctx.arc(-6, -8, 3, 0, Math.PI * 2);
        ctx.arc(6, -8, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    _drawHurtSpeech(ctx) {
        const life = Math.max(0, this.hurtSpeechTimer / this.hurtSpeechDuration);
        const floatY = (1 - life) * 12;
        const bubbleX = 0;
        const bubbleY = -58 - floatY;
        const bubbleW = Math.max(56, this.hurtSpeechText.length * 14);
        const bubbleH = 26;
        const radius = 10;

        ctx.save();
        ctx.globalAlpha = Math.min(1, life * 1.2);
        ctx.translate(0, 0);

        // Bubble body
        ctx.fillStyle = '#FFF8E7';
        ctx.strokeStyle = '#1E3A5C';
        ctx.lineWidth = 2;
        ctx.beginPath();
        this._roundRect(ctx, bubbleX - bubbleW / 2, bubbleY - bubbleH / 2, bubbleW, bubbleH, radius);
        ctx.fill();
        ctx.stroke();

        // Bubble tail
        ctx.beginPath();
        ctx.moveTo(-8, bubbleY + bubbleH / 2 - 1);
        ctx.lineTo(-1, bubbleY + bubbleH / 2 + 10);
        ctx.lineTo(5, bubbleY + bubbleH / 2 - 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Text
        ctx.font = 'bold 12px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#FFF8E7';
        ctx.fillStyle = '#E63946';
        ctx.strokeText(this.hurtSpeechText, bubbleX, bubbleY + 1);
        ctx.fillText(this.hurtSpeechText, bubbleX, bubbleY);

        ctx.restore();
    }

    // ----------------------------------------------------------------
    // Public methods
    // ----------------------------------------------------------------

    /**
     * Called after the Wizard encounter. Triggers arm-sprouting animation
     * and enables sword combat.
     */
    grantArms() {
        this.hasArms = true;
        this.hasSword = true;
        this.armSproutTimer = this.armSproutDuration;
        this.swordParticles = this._initSwordParticles();
    }

    /**
     * Returns the active hitbox of the sword swing during an attack,
     * or null if not currently attacking.
     */
    getAttackHitbox() {
        if (this.state !== 'attacking' || this.attackTimer <= 0) return null;
        return this._computeAttackHitbox();
    }

    /**
     * Override takeDamage to handle invulnerability and knockback.
     */
    takeDamage(amount) {
        if (this.invulnTimer > 0 || this.state === 'dead') return;

        super.takeDamage(amount);
        this.state = 'damaged';
        this.knockbackTimer = 0.3;
        this.invulnTimer = 1.0;
        this.hurtSpeechTimer = this.hurtSpeechDuration;
        this.hurtSpeechText = HURT_LINES[Math.floor(Math.random() * HURT_LINES.length)];

        // Knockback away from facing direction
        this.vx = -this.facing * 120;
    }

    setHatStyle(style) {
        this.hatStyle = style || null;
    }

    setColorStyle(style) {
        this.colorStyle = PLAYER_COLOR_THEMES[style] ? style : 'blue';
    }

    setBabyMode(enabled) {
        this.babyMode = Boolean(enabled);
    }

    // ----------------------------------------------------------------
    // Helpers
    // ----------------------------------------------------------------

    _getPlayerColors() {
        return {
            ...COLORS.player,
            ...(PLAYER_COLOR_THEMES[this.colorStyle] || PLAYER_COLOR_THEMES.blue),
        };
    }

    _getColorEmotion() {
        const emotionMap = {
            green: 'scared',
            purple: 'silly',
            pink: 'blushing',
            red: 'mad',
            white: 'bored',
            orange: 'smirking',
            yellow: 'grinning',
        };

        return emotionMap[this.colorStyle] || 'normal';
    }

    _computeAttackHitbox() {
        const swordReach = 34;
        const hitW = 28;
        const hitH = 36;
        return {
            x: this.x + this.facing * swordReach - hitW / 2,
            y: this.y - 20,
            w: hitW,
            h: hitH,
        };
    }

    /**
     * Draw a rounded rectangle path (does not fill/stroke).
     */
    _roundRect(ctx, x, y, w, h, r) {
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
