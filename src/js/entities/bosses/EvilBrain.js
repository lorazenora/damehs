import Entity from '../Entity.js';
import COLORS from '../../art/Colors.js';

export default class EvilBrain extends Entity {
    constructor(x, y) {
        super(x, y, 100, 100);
        this.maxHp = 30;
        this.hp = 30;
        this.damage = 1;
        this.phase = 1;
        this.state = 'idle';
        this.attackPattern = 0;
        this.attackTimer = 0;
        this.attackCooldown = 1.8;
        this.babyMode = false;

        this.subtitle = 'SUPREME INTELLECT';

        // Floating hands
        this.hands = {
            left:  { x: -70, y: 20, targetX: 0, targetY: 0, floatPhase: 0 },
            right: { x:  70, y: 20, targetX: 0, targetY: 0, floatPhase: Math.PI }
        };

        // Active IQ projectiles in flight
        this.iqProjectiles = [];

        // Brain fold bezier curves (wrinkle lines)
        this.brainFolds = [];
        this._generateBrainFolds();

        // Branching vein lines
        this.veins = [];
        this._generateVeins();

        // Phase 2 golden cracks
        this.cracks = [];

        // Aura
        this.auraScale = 1.15;
        this.floatPhase = 0;

        // Phase 2 visual state
        this._irisColor = '#FFD700';
        this._veinOpacity = 0.4;
        this._auraPulseSpeed = 1;
        this._bgDarken = 0;

        // Attack-specific state
        this._mindCrushTimer = 0;
        this._mindCrushDuration = 1.5;
        this._mindCrushShrink = 1;

        this._neuronOrbs = [];
        this._neuronWave = 0;

        this._beamAngle = 0;
        this._beamTargetAngle = 0;
        this._beamTelegraph = 0;
        this._beamFiring = 0;
        this._beamDuration = 0.8;
        this._beamTelegraphDuration = 0.4;

        this._barrageIndex = 0;
        this._barrageTimer = 0;
        this._barrageValues = ['100', '150', '200', '300', '9999'];

        this._chargeTimer = 0;
        this._chargeHand = 'left';

        // Death animation
        this._dying = false;
        this._deathTimer = 0;
        this._deathDuration = 2.0;

        // Stunned
        this.stunTimer = 0;
        this.stunDuration = 0.2;
    }

    _generateBrainFolds() {
        const count = 6 + Math.floor(Math.random() * 3); // 6-8
        this.brainFolds = [];
        for (let i = 0; i < count; i++) {
            const startAngle = (i / count) * Math.PI * 2;
            const r1 = 15 + Math.random() * 20;
            const r2 = 20 + Math.random() * 25;
            this.brainFolds.push({
                sx: Math.cos(startAngle) * r1,
                sy: Math.sin(startAngle) * r1 * 0.8,
                cp1x: Math.cos(startAngle + 0.3) * r2 + (Math.random() - 0.5) * 10,
                cp1y: Math.sin(startAngle + 0.3) * r2 * 0.8 + (Math.random() - 0.5) * 8,
                cp2x: Math.cos(startAngle + 0.7) * r2 + (Math.random() - 0.5) * 10,
                cp2y: Math.sin(startAngle + 0.7) * r2 * 0.8 + (Math.random() - 0.5) * 8,
                ex: Math.cos(startAngle + 1.0) * r1,
                ey: Math.sin(startAngle + 1.0) * r1 * 0.8
            });
        }
    }

    _generateVeins() {
        const count = 4 + Math.floor(Math.random() * 3); // 4-6
        this.veins = [];
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
            const segments = [];
            let cx = 0, cy = 0;
            const segCount = 3 + Math.floor(Math.random() * 3);
            for (let s = 0; s < segCount; s++) {
                const step = 8 + Math.random() * 10;
                const a = angle + (Math.random() - 0.5) * 0.8;
                cx += Math.cos(a) * step;
                cy += Math.sin(a) * step * 0.8;
                segments.push({ x: cx, y: cy });
            }
            this.veins.push(segments);
        }
    }

    _generateCracks() {
        const count = 3 + Math.floor(Math.random() * 2); // 3-4
        this.cracks = [];
        for (let i = 0; i < count; i++) {
            const startAngle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
            const points = [{ x: 0, y: 0 }];
            let cx = 0, cy = 0;
            const segCount = 4 + Math.floor(Math.random() * 3);
            for (let s = 0; s < segCount; s++) {
                const step = 6 + Math.random() * 10;
                const jag = (Math.random() - 0.5) * 1.2;
                cx += Math.cos(startAngle + jag) * step;
                cy += Math.sin(startAngle + jag) * step * 0.8;
                points.push({ x: cx, y: cy });
            }
            this.cracks.push(points);
        }
    }

    _enterPhase2() {
        this.phase = 2;
        this._irisColor = '#FF0000';
        this._veinOpacity = 1.0;
        this._auraPulseSpeed = 2;
        this._bgDarken = 0.2;
        this._generateCracks();
    }

    update(dt, playerX, playerY) {
        super.update(dt);

        this.floatPhase += dt;
        this.hands.left.floatPhase += dt * 2;
        this.hands.right.floatPhase += dt * 2;

        // Vertical bob
        this.y += Math.sin(this.floatPhase * 2) * 0.15;

        // Hand sinusoidal float
        this.hands.left.y = 20 + Math.sin(this.hands.left.floatPhase) * 12;
        this.hands.right.y = 20 + Math.sin(this.hands.right.floatPhase) * 12;
        this.hands.left.x = -70 + Math.sin(this.hands.left.floatPhase * 0.7) * 5;
        this.hands.right.x = 70 + Math.sin(this.hands.right.floatPhase * 0.7) * 5;

        // Phase check
        if (this.phase === 1 && this.hp <= this.maxHp * 0.5) {
            this._enterPhase2();
        }

        // Update IQ projectiles
        for (let i = this.iqProjectiles.length - 1; i >= 0; i--) {
            const p = this.iqProjectiles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.rotation += Math.PI * dt; // 180 deg/s
            p.age += dt;

            // Update orbiting dots
            p.orbitAngle += dt * 4;

            // Update trail
            p.trail.unshift({ x: p.x, y: p.y });
            if (p.trail.length > 4) p.trail.pop();

            // Remove if off screen
            if (p.x < -100 || p.x > 1000 || p.y < -100 || p.y > 700) {
                this.iqProjectiles.splice(i, 1);
            }
        }

        // Update neuron orbs
        for (let i = this._neuronOrbs.length - 1; i >= 0; i--) {
            const orb = this._neuronOrbs[i];
            orb.x += orb.vx * dt;
            orb.y += orb.vy * dt;
            orb.vy += 60 * dt; // gravity curve downward
            orb.life -= dt;
            if (orb.life <= 0) this._neuronOrbs.splice(i, 1);
        }

        // Dying state
        if (this.state === 'dying') {
            this._deathTimer += dt;
            const t = Math.min(this._deathTimer / this._deathDuration, 1);
            this.opacity = 1 - t * t;
            this.scaleY = 1 - t * 0.4;
            this.scaleX = 1 + t * 0.3;
            this.shakeX = (Math.random() - 0.5) * (1 - t) * 16;
            this.shakeY = (Math.random() - 0.5) * (1 - t) * 8;
            if (t >= 1) {
                this.alive = false;
            }
            return;
        }

        // Stunned
        if (this.state === 'stunned') {
            this.stunTimer -= dt;
            this.shakeX = (Math.random() - 0.5) * 6;
            if (this.stunTimer <= 0) {
                this.state = 'idle';
                this.shakeX = 0;
            }
            return;
        }

        if (playerX === undefined) return;

        const dx = playerX - this.x;
        const dy = playerY - this.y;
        if (dx !== 0) this.facing = dx > 0 ? -1 : 1; // brain faces the player

        // State machine for attacks
        if (this.state === 'idle') {
            this.attackTimer += dt;
            if (this.attackTimer >= this.attackCooldown) {
                this._startNextAttack(playerX, playerY);
            }
        } else if (this.state === 'iq_charge') {
            this._updateIQCharge(dt, playerX, playerY);
        } else if (this.state === 'mind_crush') {
            this._updateMindCrush(dt);
        } else if (this.state === 'neuron_storm') {
            this._updateNeuronStorm(dt);
        } else if (this.state === 'psychic_beam') {
            this._updatePsychicBeam(dt, playerX, playerY);
        } else if (this.state === 'iq_barrage') {
            this._updateIQBarrage(dt, playerX, playerY);
        }
    }

    _startNextAttack(playerX, playerY) {
        const maxPattern = this.babyMode ? 3 : this.phase === 2 ? 5 : 4;
        const pattern = this.attackPattern % maxPattern;

        switch (pattern) {
            case 0: // IQ Projectile
                this.state = 'iq_charge';
                this._chargeTimer = 0;
                this._chargeHand = 'left';
                break;
            case 1: // Mind Crush
                this.state = 'mind_crush';
                this._mindCrushTimer = 0;
                this._mindCrushShrink = 1;
                break;
            case 2: // Neuron Storm
                this.state = 'neuron_storm';
                this._neuronWave = 0;
                this._neuronOrbs = [];
                this._neuronStormTimer = 0;
                break;
            case 3: // Psychic Beam
                this.state = 'psychic_beam';
                this._beamTelegraph = 0;
                this._beamFiring = 0;
                this._beamAngle = Math.atan2(playerY - this.y, playerX - this.x);
                this._beamTargetAngle = this._beamAngle;
                break;
            case 4: // IQ Barrage (phase 2 only)
                this.state = 'iq_barrage';
                this._barrageIndex = 0;
                this._barrageTimer = 0;
                break;
        }

        this.attackPattern++;
        this.attackTimer = 0;
    }

    // --- Attack: IQ Projectile ---
    _updateIQCharge(dt, playerX, playerY) {
        this._chargeTimer += dt;
        if (this._chargeTimer >= 0.3) {
            this._fireIQProjectile(this._chargeHand, playerX, playerY, 'IQ');
            this.state = 'idle';
        }
    }

    _fireIQProjectile(hand, targetX, targetY, text) {
        const h = this.hands[hand];
        const sx = this.x + h.x;
        const sy = this.y + h.y;
        const dx = targetX - sx;
        const dy = targetY - sy;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const speed = this.babyMode ? 1.8 : 2.5;
        const sizeMultiplier = text === '9999' ? 1.6 : 1;

        this.iqProjectiles.push({
            x: sx,
            y: sy,
            vx: (dx / dist) * speed,
            vy: (dy / dist) * speed,
            rotation: 0,
            orbitAngle: 0,
            trail: [],
            age: 0,
            text: text,
            size: sizeMultiplier,
            splitting: false,
            splitTimer: 0
        });
    }

    // --- Attack: Mind Crush ---
    _updateMindCrush(dt) {
        this._mindCrushTimer += dt;
        const t = this._mindCrushTimer / this._mindCrushDuration;
        this._mindCrushShrink = this.babyMode
            ? Math.max(0.45, 1 - t * 0.5)
            : Math.max(0.2, 1 - t * 0.8);

        // Hands clamp toward center
        this.hands.left.targetX = -70 + 50 * t;
        this.hands.right.targetX = 70 - 50 * t;

        if (this._mindCrushTimer >= this._mindCrushDuration) {
            this.hands.left.targetX = 0;
            this.hands.right.targetX = 0;
            this._mindCrushShrink = 1;
            this.state = 'idle';
        }
    }

    // --- Attack: Neuron Storm ---
    _updateNeuronStorm(dt) {
        this._neuronStormTimer += dt;

        // First wave at 0s
        if (this._neuronWave === 0 && this._neuronStormTimer >= 0.1) {
            this._spawnNeuronWave(0);
            this._neuronWave = 1;
        }
        // Second wave at 500ms, offset angles
        if (this._neuronWave === 1 && this._neuronStormTimer >= 0.6) {
            this._spawnNeuronWave(Math.PI / 8);
            this._neuronWave = 2;
        }

        if (this._neuronStormTimer >= 2.0) {
            this.state = 'idle';
        }
    }

    _spawnNeuronWave(angleOffset) {
        const count = this.babyMode ? 7 + Math.floor(Math.random() * 3) : 12 + Math.floor(Math.random() * 5); // 12-16
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2 + angleOffset;
            const speed = this.babyMode ? 85 + Math.random() * 35 : 120 + Math.random() * 60;
            this._neuronOrbs.push({
                x: this.x,
                y: this.y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 40,
                life: 1.5 + Math.random() * 0.5,
                radius: 5
            });
        }
    }

    // --- Attack: Psychic Beam ---
    _updatePsychicBeam(dt, playerX, playerY) {
        if (this._beamFiring <= 0) {
            // Telegraph phase
            this._beamTelegraph += dt;
            // Slowly aim toward player during telegraph
            const targetAngle = Math.atan2(playerY - this.y, playerX - this.x);
            this._beamAngle += (targetAngle - this._beamAngle) * 0.05;

            if (this._beamTelegraph >= this._beamTelegraphDuration) {
                this._beamFiring = this._beamDuration;
            }
        } else {
            // Firing phase - slowly track player
            this._beamFiring -= dt;
            const targetAngle = Math.atan2(playerY - this.y, playerX - this.x);
            this._beamAngle += (targetAngle - this._beamAngle) * 0.02;

            if (this._beamFiring <= 0) {
                this.state = 'idle';
            }
        }
    }

    // --- Attack: IQ Barrage (Phase 2) ---
    _updateIQBarrage(dt, playerX, playerY) {
        this._barrageTimer += dt;
        if (this._barrageTimer >= 0.15 && this._barrageIndex < this._barrageValues.length) {
            const hand = this._barrageIndex % 2 === 0 ? 'left' : 'right';
            this._fireIQProjectile(hand, playerX, playerY, this._barrageValues[this._barrageIndex]);
            this._barrageIndex++;
            this._barrageTimer = 0;
        }
        if (this._barrageIndex >= this._barrageValues.length) {
            this.state = 'idle';
        }
    }

    // ==============================
    // DRAWING
    // ==============================

    drawBody(ctx) {
        const c = COLORS.bosses.evilBrain;
        const t = this.animTimer;

        // --- 1. AURA ---
        this._drawAura(ctx, c, t);

        // --- 2. BRAIN STEM ---
        this._drawBrainStem(ctx, c);

        // --- 3. BRAIN BODY ---
        this._drawBrainBody(ctx, c, t);

        // --- 4. VEINS ---
        this._drawVeins(ctx, t);

        // --- 5. PHASE 2 CRACKS ---
        if (this.phase === 2) {
            this._drawCracks(ctx, t);
        }

        // --- 6. EYES ---
        this._drawEyes(ctx, c, t);

        // --- 7. MOUTH ---
        this._drawMouth(ctx, c);

        // --- 8. FLOATING HANDS ---
        this._drawHand(ctx, c, this.hands.left, -1);
        this._drawHand(ctx, c, this.hands.right, 1);

        // --- 9. IQ PROJECTILES ---
        this._drawIQProjectiles(ctx);

        // --- 10. NEURON ORBS ---
        this._drawNeuronOrbs(ctx);

        // --- 11. PSYCHIC BEAM ---
        if (this.state === 'psychic_beam') {
            this._drawPsychicBeam(ctx);
        }

        // --- 12. MIND CRUSH OVERLAY ---
        if (this.state === 'mind_crush') {
            this._drawMindCrushOverlay(ctx);
        }
    }

    _drawAura(ctx, c, t) {
        const pulseScale = 1.1 + 0.1 * Math.sin(t * 3 * this._auraPulseSpeed);
        ctx.save();
        ctx.scale(pulseScale, pulseScale);
        ctx.beginPath();
        ctx.ellipse(0, -5, 55, 45, 0, 0, Math.PI * 2);
        const auraGrad = ctx.createRadialGradient(0, -5, 20, 0, -5, 55);
        auraGrad.addColorStop(0, 'rgba(255, 20, 147, 0)');
        auraGrad.addColorStop(0.6, 'rgba(255, 20, 147, 0.08)');
        auraGrad.addColorStop(1, 'rgba(255, 20, 147, 0.19)');
        ctx.fillStyle = auraGrad;
        ctx.fill();
        ctx.restore();
    }

    _drawBrainStem(ctx, c) {
        ctx.fillStyle = c.dark; // #CC4466
        ctx.beginPath();
        ctx.moveTo(-7, 35);
        ctx.quadraticCurveTo(-8, 45, -5, 55);
        ctx.lineTo(5, 55);
        ctx.quadraticCurveTo(8, 45, 7, 35);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = c.outline;
        ctx.lineWidth = 1.5;
        ctx.stroke();
    }

    _drawBrainBody(ctx, c, t) {
        // Main brain ellipse
        ctx.beginPath();
        ctx.ellipse(0, -5, 50, 40, 0, 0, Math.PI * 2);

        // Radial gradient
        const brainGrad = ctx.createRadialGradient(0, -10, 5, 0, -5, 50);
        brainGrad.addColorStop(0, c.highlight); // #FF85A2
        brainGrad.addColorStop(1, c.dark);      // #CC4466
        ctx.fillStyle = brainGrad;
        ctx.fill();

        // Outline
        ctx.strokeStyle = c.outline; // #6B1A30
        ctx.lineWidth = 3.5;
        ctx.stroke();

        // Center split line (left/right hemisphere)
        ctx.beginPath();
        ctx.moveTo(0, -44);
        ctx.quadraticCurveTo(2, -5, 0, 34);
        ctx.strokeStyle = '#CC5577';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Brain fold lines
        ctx.strokeStyle = '#CC5577';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        for (const fold of this.brainFolds) {
            ctx.beginPath();
            ctx.moveTo(fold.sx, fold.sy - 5);
            ctx.bezierCurveTo(
                fold.cp1x, fold.cp1y - 5,
                fold.cp2x, fold.cp2y - 5,
                fold.ex, fold.ey - 5
            );
            ctx.stroke();
        }
    }

    _drawVeins(ctx, t) {
        const veinColor = COLORS.brainFortress.vein; // #8B0000
        const pulse = 0.5 + 0.5 * Math.sin(t * 4);
        const opacity = this._veinOpacity * (0.6 + 0.4 * pulse);

        ctx.save();
        ctx.globalAlpha = opacity;
        ctx.strokeStyle = veinColor;
        ctx.lineWidth = 1;
        ctx.lineCap = 'round';

        for (const vein of this.veins) {
            ctx.beginPath();
            ctx.moveTo(0, -5);
            for (const seg of vein) {
                ctx.lineTo(seg.x, seg.y - 5);
            }
            ctx.stroke();
        }
        ctx.restore();
    }

    _drawCracks(ctx, t) {
        const glow = 0.6 + 0.4 * Math.sin(t * 6);

        ctx.save();
        ctx.shadowColor = '#FFD700';
        ctx.shadowBlur = 12 * glow;
        ctx.strokeStyle = `rgba(255, 215, 0, ${0.7 + 0.3 * glow})`;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        for (const crack of this.cracks) {
            ctx.beginPath();
            ctx.moveTo(crack[0].x, crack[0].y - 5);
            for (let i = 1; i < crack.length; i++) {
                ctx.lineTo(crack[i].x, crack[i].y - 5);
            }
            ctx.stroke();
        }
        ctx.restore();
    }

    _drawEyes(ctx, c, t) {
        const eyeSpacing = 16;
        const eyeY = -12;

        for (let side = -1; side <= 1; side += 2) {
            const ex = side * eyeSpacing;

            // Eye white - oval
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.ellipse(ex, eyeY, 7, 8, 0, 0, Math.PI * 2);
            ctx.fill();

            // Iris - gold (or red in phase 2)
            ctx.save();
            ctx.shadowColor = '#FF0000';
            ctx.shadowBlur = 8;
            ctx.fillStyle = this._irisColor;
            ctx.beginPath();
            ctx.arc(ex, eyeY, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Slit pupil - vertical thin oval
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.ellipse(ex, eyeY, 1.5, 5, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    _drawMouth(ctx, c) {
        const mouthY = 12;
        const mouthW = 30;
        const mouthH = 10;

        // Mouth cavity - too-wide grin
        ctx.fillStyle = c.mouth; // #3A0A15
        ctx.beginPath();
        ctx.moveTo(-mouthW / 2, mouthY);
        ctx.quadraticCurveTo(-mouthW / 2 - 3, mouthY + mouthH / 2, -mouthW / 2, mouthY + mouthH);
        ctx.lineTo(mouthW / 2, mouthY + mouthH);
        ctx.quadraticCurveTo(mouthW / 2 + 3, mouthY + mouthH / 2, mouthW / 2, mouthY);
        ctx.closePath();
        ctx.fill();

        // Sharp triangular teeth
        const teethColor = COLORS.brainFortress.teeth; // #FFE0E0
        const teethCount = 9;
        const teethW = mouthW - 2;
        const startX = -teethW / 2;

        ctx.fillStyle = teethColor;

        // Top row teeth
        ctx.beginPath();
        ctx.moveTo(startX, mouthY + 1);
        for (let i = 0; i < teethCount; i++) {
            const tx = startX + (i + 0.5) * (teethW / teethCount);
            const nx = startX + (i + 1) * (teethW / teethCount);
            ctx.lineTo(tx, mouthY + 5);
            ctx.lineTo(nx, mouthY + 1);
        }
        ctx.closePath();
        ctx.fill();

        // Bottom row teeth
        ctx.beginPath();
        ctx.moveTo(startX, mouthY + mouthH - 1);
        for (let i = 0; i < teethCount; i++) {
            const tx = startX + (i + 0.5) * (teethW / teethCount);
            const nx = startX + (i + 1) * (teethW / teethCount);
            ctx.lineTo(tx, mouthY + mouthH - 5);
            ctx.lineTo(nx, mouthY + mouthH - 1);
        }
        ctx.closePath();
        ctx.fill();
    }

    _drawHand(ctx, c, hand, side) {
        const hx = hand.x + (hand.targetX || 0);
        const hy = hand.y;

        ctx.save();
        ctx.translate(hx, hy);

        // Charge glow if firing IQ
        if (this.state === 'iq_charge' || this.state === 'iq_barrage') {
            const chargeGlow = Math.min(this._chargeTimer / 0.3, 1);
            if (chargeGlow > 0) {
                ctx.save();
                ctx.shadowColor = '#FFD700';
                ctx.shadowBlur = 15 * chargeGlow;
                ctx.beginPath();
                ctx.arc(0, 0, 14, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 215, 0, ${chargeGlow * 0.3})`;
                ctx.fill();
                ctx.restore();
            }
        }

        // Palm - rounded rect
        const palmW = 20;
        const palmH = 18;
        ctx.fillStyle = c.dark; // #CC4466
        ctx.strokeStyle = c.outline; // #6B1A30
        ctx.lineWidth = 2;

        this._roundRect(ctx, -palmW / 2, -palmH / 2, palmW, palmH, 4);
        ctx.fill();
        ctx.stroke();

        // Fingers - 5 splayed fingers
        const fingerW = 5;
        const fingerH = 12;
        const fingerAngles = [-0.5, -0.25, 0, 0.25, 0.5];
        const fingerOffsets = [
            { x: -8, y: -palmH / 2 },
            { x: -4, y: -palmH / 2 - 2 },
            { x: 0,  y: -palmH / 2 - 3 },
            { x: 4,  y: -palmH / 2 - 2 },
            { x: 8,  y: -palmH / 2 }
        ];

        ctx.fillStyle = c.dark;
        ctx.strokeStyle = c.outline;
        ctx.lineWidth = 1.5;

        for (let i = 0; i < 5; i++) {
            ctx.save();
            ctx.translate(fingerOffsets[i].x, fingerOffsets[i].y);
            ctx.rotate(fingerAngles[i] * side);
            this._roundRect(ctx, -fingerW / 2, -fingerH, fingerW, fingerH, 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }

        ctx.restore();
    }

    _drawIQProjectiles(ctx) {
        for (const p of this.iqProjectiles) {
            // Trail ghost positions
            for (let i = 0; i < p.trail.length; i++) {
                const tr = p.trail[i];
                const alpha = (1 - (i + 1) / (p.trail.length + 1)) * 0.4;
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.translate(tr.x - this.x, tr.y - this.y);
                ctx.rotate(p.rotation - i * 0.3);
                ctx.font = `bold ${20 * p.size}px Bangers, cursive`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = '#FFD700';
                ctx.fillText(p.text, 0, 0);
                ctx.restore();
            }

            ctx.save();
            ctx.translate(p.x - this.x, p.y - this.y);
            ctx.rotate(p.rotation);

            // Glow
            ctx.shadowColor = '#FFD700';
            ctx.shadowBlur = 12;

            // Main text
            ctx.font = `bold ${20 * p.size}px Bangers, cursive`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            // Outline
            ctx.strokeStyle = '#B8860B';
            ctx.lineWidth = 3 * p.size;
            ctx.strokeText(p.text, 0, 0);

            // Fill
            ctx.fillStyle = '#FFD700';
            ctx.fillText(p.text, 0, 0);

            // Orbiting dots
            const orbitR = 10 * p.size;
            for (let d = 0; d < 2; d++) {
                const angle = p.orbitAngle + d * Math.PI;
                const dotX = Math.cos(angle) * orbitR;
                const dotY = Math.sin(angle) * orbitR;
                ctx.beginPath();
                ctx.arc(dotX, dotY, 2, 0, Math.PI * 2);
                ctx.fillStyle = '#FFD700';
                ctx.fill();
            }

            ctx.restore();
        }
    }

    _drawNeuronOrbs(ctx) {
        for (const orb of this._neuronOrbs) {
            const alpha = Math.min(orb.life * 2, 1);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(orb.x - this.x, orb.y - this.y);

            // Glow
            ctx.shadowColor = '#FF1493';
            ctx.shadowBlur = 8;

            ctx.beginPath();
            ctx.arc(0, 0, orb.radius, 0, Math.PI * 2);
            ctx.fillStyle = '#FF1493';
            ctx.fill();

            ctx.restore();
        }
    }

    _drawPsychicBeam(ctx) {
        const beamLen = 600;
        const cos = Math.cos(this._beamAngle);
        const sin = Math.sin(this._beamAngle);

        if (this._beamFiring > 0) {
            // Full beam
            const beamWidth = 20;
            const waveAmp = 3;
            const t = this.animTimer;

            ctx.save();
            ctx.shadowColor = '#FF1493';
            ctx.shadowBlur = 15;

            // Draw beam as thick line with wavy edges
            ctx.beginPath();
            const segments = 30;
            for (let i = 0; i <= segments; i++) {
                const frac = i / segments;
                const dist = frac * beamLen;
                const wave = Math.sin(frac * 20 + t * 15) * waveAmp;
                const perpX = -sin * (beamWidth / 2 + wave);
                const perpY = cos * (beamWidth / 2 + wave);
                const px = cos * dist + perpX;
                const py = sin * dist + perpY;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            for (let i = segments; i >= 0; i--) {
                const frac = i / segments;
                const dist = frac * beamLen;
                const wave = Math.sin(frac * 20 + t * 15 + 2) * waveAmp;
                const perpX = sin * (beamWidth / 2 + wave);
                const perpY = -cos * (beamWidth / 2 + wave);
                const px = cos * dist + perpX;
                const py = sin * dist + perpY;
                ctx.lineTo(px, py);
            }
            ctx.closePath();

            const beamGrad = ctx.createLinearGradient(0, 0, cos * beamLen, sin * beamLen);
            beamGrad.addColorStop(0, 'rgba(255, 20, 147, 0.9)');
            beamGrad.addColorStop(0.5, 'rgba(255, 20, 147, 0.7)');
            beamGrad.addColorStop(1, 'rgba(255, 20, 147, 0.2)');
            ctx.fillStyle = beamGrad;
            ctx.fill();

            // Core bright line
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(cos * beamLen, sin * beamLen);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
            ctx.lineWidth = 4;
            ctx.stroke();

            // Spark particles along beam
            for (let i = 0; i < 8; i++) {
                const d = Math.random() * beamLen;
                const spread = (Math.random() - 0.5) * beamWidth * 1.5;
                const sx = cos * d - sin * spread;
                const sy = sin * d + cos * spread;
                ctx.beginPath();
                ctx.arc(sx, sy, 1.5 + Math.random() * 2, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 255, 255, ${0.5 + Math.random() * 0.5})`;
                ctx.fill();
            }

            ctx.restore();
        } else {
            // Telegraph thin aim line
            ctx.save();
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(cos * beamLen, sin * beamLen);
            ctx.strokeStyle = 'rgba(255, 20, 147, 0.4)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
        }
    }

    _drawMindCrushOverlay(ctx) {
        const shrink = this._mindCrushShrink;
        const darkness = (1 - shrink) * 0.5;

        // Dark overlay pressing from edges (drawn relative to brain center)
        ctx.save();
        ctx.globalAlpha = darkness;
        ctx.fillStyle = '#000000';

        // Left wall
        ctx.fillRect(-300, -300, 300 - 150 * shrink, 600);
        // Right wall
        ctx.fillRect(150 * shrink, -300, 300, 600);
        // Top wall
        ctx.fillRect(-300, -300, 600, 300 - 150 * shrink);
        // Bottom wall
        ctx.fillRect(-300, 150 * shrink, 600, 300);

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

    // ==============================
    // OVERRIDES
    // ==============================

    draw(ctx) {
        // Background darken for phase 2
        if (this._bgDarken > 0) {
            ctx.save();
            ctx.globalAlpha = this._bgDarken;
            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
            ctx.restore();
        }

        super.draw(ctx);

        // Draw neuron orbs in world space (they move independently)
        if (this._neuronOrbs.length > 0) {
            ctx.save();
            for (const orb of this._neuronOrbs) {
                const alpha = Math.min(orb.life * 2, 1);
                ctx.globalAlpha = alpha;
                ctx.shadowColor = '#FF1493';
                ctx.shadowBlur = 8;
                ctx.beginPath();
                ctx.arc(orb.x, orb.y, orb.radius, 0, Math.PI * 2);
                ctx.fillStyle = '#FF1493';
                ctx.fill();
            }
            ctx.restore();
        }
    }

    takeDamage(amount) {
        if (this.state === 'dying') return;

        this.hp -= amount;
        super.takeDamage(amount);
        this.squash(0.2);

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
            x: this.x - 45,
            y: this.y - 40,
            w: 90,
            h: 80
        };
    }

    /**
     * Returns the list of active IQ projectiles for collision checking.
     */
    getProjectiles() {
        return this.iqProjectiles;
    }

    /**
     * Returns the list of active neuron orbs for collision checking.
     */
    getNeuronOrbs() {
        return this._neuronOrbs;
    }

    /**
     * Returns true if the psychic beam is actively firing.
     */
    isBeamActive() {
        return this.state === 'psychic_beam' && this._beamFiring > 0;
    }

    /**
     * Returns the beam geometry for collision checking.
     */
    getBeamLine() {
        if (!this.isBeamActive()) return null;
        return {
            x: this.x,
            y: this.y,
            angle: this._beamAngle,
            width: 20,
            length: 600
        };
    }

    /**
     * Returns the safe zone rect during Mind Crush for collision checking.
     */
    getMindCrushSafeZone() {
        if (this.state !== 'mind_crush') return null;
        const s = this._mindCrushShrink;
        return {
            x: this.x - 150 * s,
            y: this.y - 150 * s,
            w: 300 * s,
            h: 300 * s
        };
    }
}
