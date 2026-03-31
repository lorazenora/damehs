// Combat.js - Combat system for DAMEHS
// Handles all combat interactions: sword hits, enemy contact, projectiles

import Entity from '../entities/Entity.js';

const HIT_COOLDOWN_MS = 300; // prevent same collision triggering multiple times
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const CRIT_CHANCE = 0.10; // 10% critical hit chance
const KNOCKBACK_FORCE = 180;
const PLAYER_KNOCKBACK_FORCE = 200;

class Combat {
    constructor(engine) {
        this.engine = engine;
        this.player = null;
        this.enemies = [];
        this.projectiles = [];
        this.hitCooldowns = new Map();
    }

    // ----------------------------------------------------------------
    // Setup
    // ----------------------------------------------------------------

    setPlayer(player) {
        this.player = player;
    }

    addEnemy(enemy) {
        this.enemies.push(enemy);
    }

    clearEnemies() {
        this.enemies.length = 0;
    }

    addProjectile(projectile) {
        this.projectiles.push(projectile);
    }

    // ----------------------------------------------------------------
    // Main combat loop
    // ----------------------------------------------------------------

    update(dt, effects, health) {
        // Purge expired cooldowns
        const now = performance.now();
        for (const [key, expiry] of this.hitCooldowns) {
            if (now > expiry) this.hitCooldowns.delete(key);
        }

        // 1. Update all projectiles
        this._updateProjectiles(dt);

        if (!this.player || !this.player.alive) return;

        // 2. Player sword vs enemies
        this._checkSwordVsEnemies(effects, now);

        // 3. Enemy contact vs player
        this._checkEnemyContactVsPlayer(effects, health, now);

        // 4. Enemy-owned projectiles vs player
        this._checkProjectilesVsPlayer(effects, health, now);

        // 5. Player-owned projectiles vs enemies
        this._checkProjectilesVsEnemies(effects, now);

        // 6. Clean up dead projectiles
        this._cleanupProjectiles();
    }

    // ----------------------------------------------------------------
    // Step 1: Update projectiles
    // ----------------------------------------------------------------

    _updateProjectiles(dt) {
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const p = this.projectiles[i];

            if (p.update) {
                p.update(dt);
            } else {
                p.x += p.vx * dt;
                p.y += p.vy * dt;
            }

            // Remove if out of bounds
            const margin = (p.radius || 10) + 20;
            if (p.x < -margin || p.x > CANVAS_WIDTH + margin ||
                p.y < -margin || p.y > CANVAS_HEIGHT + margin) {
                p.alive = false;
            }
        }
    }

    // ----------------------------------------------------------------
    // Step 2: Sword vs enemies
    // ----------------------------------------------------------------

    _checkSwordVsEnemies(effects, now) {
        if (!this.player.hasSword) return;

        const swordHitbox = this.player.getAttackHitbox();
        if (!swordHitbox) return;

        for (const enemy of this.enemies) {
            if (!enemy.alive || enemy.state === 'dying') continue;

            const enemyHitbox = enemy.getHitbox();
            if (!this.checkCollision(swordHitbox, enemyHitbox)) continue;

            // Cooldown key: prevent repeated hits from same swing
            const cooldownKey = `sword_${enemy.constructor.name}_${enemy.x | 0}`;
            if (this.hitCooldowns.has(cooldownKey)) continue;
            this.hitCooldowns.set(cooldownKey, now + HIT_COOLDOWN_MS);

            // Determine damage
            const isCrit = Math.random() < CRIT_CHANCE;
            const damage = isCrit ? 2 : 1;

            // Deal damage to enemy
            enemy.takeDamage(damage);

            // Effects
            const hitX = (swordHitbox.x + swordHitbox.w / 2 + enemyHitbox.x + enemyHitbox.w / 2) / 2;
            const hitY = (swordHitbox.y + swordHitbox.h / 2 + enemyHitbox.y + enemyHitbox.h / 2) / 2;

            if (effects) {
                if (isCrit) {
                    effects.shake(8, 0.25);
                    effects.hitPause(0.08);
                    effects.flash('#FFFFFF', 0.4, 0.08);
                    effects.spawnDamageNumber(hitX, hitY, damage, 'critical');
                    effects.impact(hitX, hitY, '#FFA500', 10);
                } else {
                    effects.shake(4, 0.15);
                    effects.hitPause(0.05);
                    effects.spawnDamageNumber(hitX, hitY, damage, 'normal');
                    effects.impact(hitX, hitY, '#FFFFFF', 6);
                }

                this.spawnHitEffect(hitX, hitY, effects);
            }

            // Sound
            if (this.engine.audio) {
                this.engine.audio.play('swordHit');
            }
        }
    }

    // ----------------------------------------------------------------
    // Step 3: Enemy contact vs player
    // ----------------------------------------------------------------

    _checkEnemyContactVsPlayer(effects, health, now) {
        if (!health || health.invulnerable) return;
        if (this.player.invulnTimer > 0 || this.player.state === 'dead') return;

        const playerHitbox = this.player.getHitbox();

        for (const enemy of this.enemies) {
            if (!enemy.alive || enemy.state === 'dying') continue;

            const enemyHitbox = enemy.getHitbox();
            if (!this.checkCollision(playerHitbox, enemyHitbox)) continue;

            // Cooldown key
            const cooldownKey = `contact_${enemy.constructor.name}`;
            if (this.hitCooldowns.has(cooldownKey)) continue;
            this.hitCooldowns.set(cooldownKey, now + HIT_COOLDOWN_MS);

            const damage = enemy.damage || 1;
            const took = health.takeDamage(damage);
            if (!took) continue;

            // Player visual feedback
            this.player.takeDamage(damage);

            // Effects
            if (effects) {
                effects.shake(6, 0.2);
                effects.flash('#FF0000', 0.3, 0.1);
                effects.spawnDamageNumber(this.player.x, this.player.y - 30, damage, 'player');
            }

            // Sound
            if (this.engine.audio) {
                this.engine.audio.play('playerHit');
            }

            // Knockback player away from enemy
            this.knockback(this.player, enemy.x, enemy.y, PLAYER_KNOCKBACK_FORCE);
        }
    }

    // ----------------------------------------------------------------
    // Step 4: Enemy projectiles vs player
    // ----------------------------------------------------------------

    _checkProjectilesVsPlayer(effects, health, now) {
        if (!health || health.invulnerable) return;
        if (this.player.invulnTimer > 0 || this.player.state === 'dead') return;

        const playerHitbox = this.player.getHitbox();

        for (const proj of this.projectiles) {
            if (!proj.alive || proj.owner === 'player') continue;

            const projHitbox = this._getProjectileHitbox(proj);
            if (!this.checkCollision(playerHitbox, projHitbox)) continue;

            // Cooldown key
            const cooldownKey = `proj_player_${proj.x | 0}_${proj.y | 0}`;
            if (this.hitCooldowns.has(cooldownKey)) continue;
            this.hitCooldowns.set(cooldownKey, now + HIT_COOLDOWN_MS);

            const damage = proj.damage || 1;
            const took = health.takeDamage(damage);
            if (!took) {
                continue;
            }

            // Kill the projectile
            proj.alive = false;

            // Player visual feedback
            this.player.takeDamage(damage);

            // Effects
            if (effects) {
                effects.shake(6, 0.2);
                effects.flash('#FF0000', 0.3, 0.1);
                effects.spawnDamageNumber(this.player.x, this.player.y - 30, damage, 'player');
                effects.impact(proj.x, proj.y, '#FF4444', 6);
            }

            // Sound
            if (this.engine.audio) {
                this.engine.audio.play('playerHit');
            }

            // Knockback player away from projectile origin
            this.knockback(this.player, proj.x, proj.y, PLAYER_KNOCKBACK_FORCE);
        }
    }

    // ----------------------------------------------------------------
    // Step 5: Player projectiles vs enemies
    // ----------------------------------------------------------------

    _checkProjectilesVsEnemies(effects, now) {
        for (const proj of this.projectiles) {
            if (!proj.alive || proj.owner !== 'player') continue;

            const projHitbox = this._getProjectileHitbox(proj);

            for (const enemy of this.enemies) {
                if (!enemy.alive || enemy.state === 'dying') continue;

                const enemyHitbox = enemy.getHitbox();
                if (!this.checkCollision(projHitbox, enemyHitbox)) continue;

                const cooldownKey = `proj_enemy_${proj.x | 0}_${proj.y | 0}`;
                if (this.hitCooldowns.has(cooldownKey)) continue;
                this.hitCooldowns.set(cooldownKey, now + HIT_COOLDOWN_MS);

                const damage = proj.damage || 1;
                enemy.takeDamage(damage);
                proj.alive = false;

                // Effects
                if (effects) {
                    effects.shake(3, 0.1);
                    effects.spawnDamageNumber(proj.x, proj.y - 10, damage, 'normal');
                    effects.impact(proj.x, proj.y, '#FFFFFF', 4);
                }

                if (this.engine.audio) {
                    this.engine.audio.play('swordHit');
                }

                break; // One projectile hits one enemy
            }
        }
    }

    // ----------------------------------------------------------------
    // Step 6: Cleanup dead projectiles
    // ----------------------------------------------------------------

    _cleanupProjectiles() {
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            if (!this.projectiles[i].alive) {
                this.projectiles.splice(i, 1);
            }
        }
    }

    // ----------------------------------------------------------------
    // Collision detection (AABB)
    // ----------------------------------------------------------------

    checkCollision(a, b) {
        return (
            a.x < b.x + b.w &&
            a.x + a.w > b.x &&
            a.y < b.y + b.h &&
            a.y + a.h > b.y
        );
    }

    // ----------------------------------------------------------------
    // Knockback
    // ----------------------------------------------------------------

    knockback(entity, fromX, fromY, force) {
        const dx = entity.x - fromX;
        const dy = entity.y - fromY;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;

        entity.vx = (dx / dist) * force;
        entity.vy = (dy / dist) * force * 0.5;

        if (entity.knockbackTimer !== undefined) {
            entity.knockbackTimer = 0.3;
        }
        if (entity.state !== undefined && entity.state !== 'dead') {
            entity.state = 'damaged';
        }
    }

    // ----------------------------------------------------------------
    // Visual hit effect
    // ----------------------------------------------------------------

    spawnHitEffect(x, y, effects) {
        if (!effects) return;

        // White flash lines radiating from impact
        const lineCount = 4 + Math.floor(Math.random() * 3);
        for (let i = 0; i < lineCount; i++) {
            const angle = (Math.PI * 2 * i) / lineCount + (Math.random() - 0.5) * 0.4;
            const speed = 80 + Math.random() * 60;
            effects.spawn({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 0.12 + Math.random() * 0.08,
                size: 1.5 + Math.random() * 1.5,
                color: '#FFFFFF',
                type: 'square',
                rotation: angle,
                rotSpeed: 0,
                gravity: 0
            });
        }

        // Impact sparkles
        effects.sparkles(x, y, '#FFD700', 4);
    }

    // ----------------------------------------------------------------
    // Projectile factory helpers
    // ----------------------------------------------------------------

    createBullet(x, y, vx, vy, damage, owner) {
        const bullet = {
            x,
            y,
            vx,
            vy,
            damage: damage || 1,
            owner: owner || 'enemy',
            radius: 4,
            alive: true,
            update(dt) {
                this.x += this.vx * dt;
                this.y += this.vy * dt;
            },
            draw(ctx) {
                if (!this.alive) return;
                ctx.save();
                ctx.fillStyle = this.owner === 'player' ? '#FFD700' : '#FF4444';
                ctx.shadowBlur = 6;
                ctx.shadowColor = this.owner === 'player' ? '#FFD700' : '#FF0000';
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        };
        return bullet;
    }

    createIQProjectile(x, y, targetX, targetY, damage) {
        const dx = targetX - x;
        const dy = targetY - y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const speed = 160;

        const iqTexts = ['IQ', '200IQ', 'BRAIN', '9000IQ', 'THINK', 'BIG BRAIN'];
        const text = iqTexts[Math.floor(Math.random() * iqTexts.length)];

        const projectile = {
            x,
            y,
            vx: (dx / dist) * speed,
            vy: (dy / dist) * speed,
            damage: damage || 1,
            owner: 'enemy',
            radius: 12,
            alive: true,
            text,
            wobble: 0,
            update(dt) {
                this.wobble += dt * 8;
                this.x += this.vx * dt;
                this.y += this.vy * dt + Math.sin(this.wobble) * 0.8;
            },
            draw(ctx) {
                if (!this.alive) return;
                ctx.save();
                ctx.translate(this.x, this.y);
                ctx.rotate(Math.sin(this.wobble * 0.5) * 0.2);

                // Glow
                ctx.shadowBlur = 10;
                ctx.shadowColor = '#FF00FF';

                // Background circle
                ctx.fillStyle = 'rgba(128, 0, 128, 0.6)';
                ctx.beginPath();
                ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
                ctx.fill();

                // Text
                ctx.font = 'bold 10px Bangers, cursive';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = '#FFFFFF';
                ctx.strokeStyle = '#440044';
                ctx.lineWidth = 2;
                ctx.strokeText(this.text, 0, 0);
                ctx.fillText(this.text, 0, 0);

                ctx.restore();
            }
        };
        return projectile;
    }

    // ----------------------------------------------------------------
    // Helpers
    // ----------------------------------------------------------------

    _getProjectileHitbox(proj) {
        const r = proj.radius || 6;
        return {
            x: proj.x - r,
            y: proj.y - r,
            w: r * 2,
            h: r * 2
        };
    }
}

export default Combat;
