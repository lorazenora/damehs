// Effects.js - Visual effects system for DAMEHS
// Manages particles, screen shake, flash, damage numbers, and hit pause

const MAX_PARTICLES = 200;

function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeOutElastic(t) {
    if (t === 0 || t === 1) return t;
    const c4 = (2 * Math.PI) / 3;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
}

class Effects {
    constructor() {
        // Particle pool
        this.particles = [];
        this.activeParticleCount = 0;
        for (let i = 0; i < MAX_PARTICLES; i++) {
            this.particles.push({
                active: false,
                x: 0, y: 0,
                vx: 0, vy: 0,
                life: 0, maxLife: 0,
                size: 0,
                color: '#FFFFFF',
                type: 'circle',
                rotation: 0,
                rotSpeed: 0,
                gravity: 0
            });
        }

        // Screen shake state
        this.shakeIntensity = 0;
        this.shakeDuration = 0;
        this.shakeTimer = 0;

        // Screen flash state
        this.flashColor = '#FFFFFF';
        this.flashOpacity = 0;
        this.flashDuration = 0;
        this.flashTimer = 0;

        // Damage numbers
        this.damageNumbers = [];

        // Hit pause state
        this.hitPauseTimer = 0;
    }

    // --- Particle System ---

    spawn(config) {
        let particle = null;
        for (let i = 0; i < MAX_PARTICLES; i++) {
            if (!this.particles[i].active) {
                particle = this.particles[i];
                break;
            }
        }
        if (!particle) return null;

        particle.active = true;
        particle.x = config.x || 0;
        particle.y = config.y || 0;
        particle.vx = config.vx || 0;
        particle.vy = config.vy || 0;
        particle.life = config.life || 1;
        particle.maxLife = config.life || 1;
        particle.size = config.size || 3;
        particle.color = config.color || '#FFFFFF';
        particle.type = config.type || 'circle';
        particle.rotation = config.rotation || 0;
        particle.rotSpeed = config.rotSpeed || 0;
        particle.gravity = config.gravity || 0;
        particle.text = config.text || '';

        this.activeParticleCount++;
        return particle;
    }

    sparkles(x, y, color = '#FFD700', count = 8) {
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
            const speed = 20 + Math.random() * 40;
            this.spawn({
                x: x + (Math.random() - 0.5) * 8,
                y: y + (Math.random() - 0.5) * 8,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 0.4 + Math.random() * 0.4,
                size: 2 + Math.random() * 3,
                color,
                type: 'star',
                rotation: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 8,
                gravity: -20
            });
        }
    }

    impact(x, y, color = '#FFFFFF', count = 6) {
        for (let i = 0; i < count; i++) {
            const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
            const speed = 60 + Math.random() * 80;
            this.spawn({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 0.2 + Math.random() * 0.2,
                size: 2 + Math.random() * 2,
                color,
                type: Math.random() > 0.5 ? 'circle' : 'square',
                rotation: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 10,
                gravity: 0
            });
        }
    }

    trail(x, y, color = '#FFFFFF') {
        this.spawn({
            x: x + (Math.random() - 0.5) * 4,
            y: y + (Math.random() - 0.5) * 4,
            vx: (Math.random() - 0.5) * 10,
            vy: (Math.random() - 0.5) * 10,
            life: 0.2 + Math.random() * 0.15,
            size: 1.5 + Math.random() * 2,
            color,
            type: 'circle',
            rotation: 0,
            rotSpeed: 0,
            gravity: 0
        });
    }

    death(x, y, color = '#FFFFFF', count = 15) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 30 + Math.random() * 100;
            const types = ['circle', 'square', 'diamond', 'star'];
            this.spawn({
                x: x + (Math.random() - 0.5) * 10,
                y: y + (Math.random() - 0.5) * 10,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 0.5 + Math.random() * 0.6,
                size: 2 + Math.random() * 5,
                color,
                type: types[Math.floor(Math.random() * types.length)],
                rotation: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 12,
                gravity: 80
            });
        }
    }

    heal(x, y, count = 5) {
        for (let i = 0; i < count; i++) {
            this.spawn({
                x: x + (Math.random() - 0.5) * 16,
                y: y + (Math.random() - 0.5) * 8,
                vx: (Math.random() - 0.5) * 15,
                vy: -(30 + Math.random() * 30),
                life: 0.6 + Math.random() * 0.4,
                size: 2 + Math.random() * 2,
                color: '#44FF44',
                type: 'star',
                rotation: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 6,
                gravity: -10
            });
        }
    }

    // --- Screen Shake ---

    shake(intensity = 5, duration = 0.3) {
        // Allow stronger shakes to override weaker ones
        if (intensity >= this.shakeIntensity) {
            this.shakeIntensity = intensity;
            this.shakeDuration = duration;
            this.shakeTimer = duration;
        }
    }

    getShakeOffset() {
        if (this.shakeTimer <= 0) return { x: 0, y: 0 };
        const progress = this.shakeTimer / this.shakeDuration;
        const currentIntensity = this.shakeIntensity * progress;
        return {
            x: (Math.random() - 0.5) * 2 * currentIntensity,
            y: (Math.random() - 0.5) * 2 * currentIntensity
        };
    }

    // --- Screen Flash ---

    flash(color = '#FFFFFF', opacity = 0.3, duration = 0.1) {
        this.flashColor = color;
        this.flashOpacity = opacity;
        this.flashDuration = duration;
        this.flashTimer = duration;
    }

    // --- Damage Numbers ---

    spawnDamageNumber(x, y, text, type = 'normal') {
        const styles = {
            normal:   { color: '#FFFFFF', fontSize: 16, scale: 1.0 },
            player:   { color: '#FF4444', fontSize: 16, scale: 1.0 },
            critical: { color: '#FFA500', fontSize: 22, scale: 1.3 },
            heal:     { color: '#44FF44', fontSize: 16, scale: 1.0 }
        };
        const style = styles[type] || styles.normal;

        this.damageNumbers.push({
            x: x + (Math.random() - 0.5) * 10,
            y,
            text: String(text),
            color: style.color,
            fontSize: style.fontSize,
            scale: style.scale,
            life: 0.8,
            maxLife: 0.8,
            driftX: (Math.random() - 0.5) * 30
        });
    }

    // --- Hit Pause ---

    hitPause(duration = 0.05) {
        this.hitPauseTimer = Math.max(this.hitPauseTimer, duration);
    }

    isHitPaused() {
        return this.hitPauseTimer > 0;
    }

    // --- Update ---

    update(dt) {
        // Hit pause - consume timer and signal freeze
        if (this.hitPauseTimer > 0) {
            this.hitPauseTimer -= dt;
            if (this.hitPauseTimer < 0) this.hitPauseTimer = 0;
            // During hit pause, don't update anything else
            return;
        }

        // Update particles
        this.activeParticleCount = 0;
        for (let i = 0; i < MAX_PARTICLES; i++) {
            const p = this.particles[i];
            if (!p.active) continue;

            p.life -= dt;
            if (p.life <= 0) {
                p.active = false;
                continue;
            }

            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += p.gravity * dt;
            p.rotation += p.rotSpeed * dt;

            // Friction / drag
            p.vx *= 0.98;
            p.vy *= 0.98;

            this.activeParticleCount++;
        }

        // Update screen shake
        if (this.shakeTimer > 0) {
            this.shakeTimer -= dt;
            if (this.shakeTimer <= 0) {
                this.shakeTimer = 0;
                this.shakeIntensity = 0;
            }
        }

        // Update screen flash
        if (this.flashTimer > 0) {
            this.flashTimer -= dt;
            if (this.flashTimer < 0) this.flashTimer = 0;
        }

        // Update damage numbers
        for (let i = this.damageNumbers.length - 1; i >= 0; i--) {
            const dn = this.damageNumbers[i];
            dn.life -= dt;
            if (dn.life <= 0) {
                this.damageNumbers.splice(i, 1);
                continue;
            }
            // Float up 30px over 800ms
            const floatSpeed = 30 / dn.maxLife;
            dn.y -= floatSpeed * dt;
            dn.x += dn.driftX * dt;
            // Slow down drift
            dn.driftX *= 0.95;
        }
    }

    // --- Draw ---

    draw(ctx) {
        // Draw particles
        for (let i = 0; i < MAX_PARTICLES; i++) {
            const p = this.particles[i];
            if (!p.active) continue;

            const lifeRatio = p.life / p.maxLife;
            const alpha = lifeRatio;
            const size = p.size * easeOutBack(Math.min(1, (1 - lifeRatio) * 4 + 0.5));

            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotation);

            ctx.fillStyle = p.color;

            switch (p.type) {
                case 'circle':
                    ctx.beginPath();
                    ctx.arc(0, 0, size, 0, Math.PI * 2);
                    ctx.fill();
                    break;

                case 'square':
                    ctx.fillRect(-size, -size, size * 2, size * 2);
                    break;

                case 'diamond':
                    ctx.beginPath();
                    ctx.moveTo(0, -size);
                    ctx.lineTo(size, 0);
                    ctx.lineTo(0, size);
                    ctx.lineTo(-size, 0);
                    ctx.closePath();
                    ctx.fill();
                    break;

                case 'star': {
                    const spikes = 4;
                    const outerRadius = size;
                    const innerRadius = size * 0.4;
                    ctx.beginPath();
                    for (let s = 0; s < spikes * 2; s++) {
                        const radius = s % 2 === 0 ? outerRadius : innerRadius;
                        const angle = (s * Math.PI) / spikes - Math.PI / 2;
                        const sx = Math.cos(angle) * radius;
                        const sy = Math.sin(angle) * radius;
                        if (s === 0) ctx.moveTo(sx, sy);
                        else ctx.lineTo(sx, sy);
                    }
                    ctx.closePath();
                    ctx.fill();
                    break;
                }

                case 'text':
                    ctx.font = `${Math.round(size * 4)}px Bangers, cursive`;
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.strokeStyle = '#000000';
                    ctx.lineWidth = 2;
                    ctx.strokeText(p.text || '*', 0, 0);
                    ctx.fillText(p.text || '*', 0, 0);
                    break;
            }

            ctx.restore();
        }

        // Draw damage numbers
        for (let i = 0; i < this.damageNumbers.length; i++) {
            const dn = this.damageNumbers[i];
            const lifeRatio = dn.life / dn.maxLife;

            // Scale: pop in with easeOutElastic, then hold
            const entryT = Math.min(1, (1 - lifeRatio) * 5);
            const scale = dn.scale * easeOutElastic(entryT);

            // Fade out in the last 30% of life
            const alpha = lifeRatio < 0.3 ? lifeRatio / 0.3 : 1;

            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.translate(dn.x, dn.y);
            ctx.scale(scale, scale);

            ctx.font = `${dn.fontSize}px Bangers, cursive`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            // Black outline
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 3;
            ctx.lineJoin = 'round';
            ctx.strokeText(dn.text, 0, 0);

            // Fill
            ctx.fillStyle = dn.color;
            ctx.fillText(dn.text, 0, 0);

            ctx.restore();
        }
    }

    // --- Draw Flash (separate for UI layer) ---

    drawFlash(ctx) {
        if (this.flashTimer <= 0) return;

        const progress = this.flashTimer / this.flashDuration;
        const alpha = this.flashOpacity * progress;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.flashColor;
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.restore();
    }
}

export default Effects;
