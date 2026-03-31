import Scene from './Scene.js';
import Player from '../entities/Player.js';
import Goblin from '../entities/bosses/Goblin.js';
import Cowboy from '../entities/bosses/Cowboy.js';
import RainCloud from '../entities/bosses/RainCloud.js';
import Computer from '../entities/bosses/Computer.js';
import EvilBrain from '../entities/bosses/EvilBrain.js';
import Backgrounds from '../art/Backgrounds.js';
import Health from '../systems/Health.js';
import Combat from '../systems/Combat.js';
import Effects from '../systems/Effects.js';
import UI from '../art/UI.js';
import Transition from '../systems/Transition.js';
import COLORS from '../art/Colors.js';

class BossScene extends Scene {
    constructor(engine) {
        super(engine);

        this.data = null;
        this.player = null;
        this.boss = null;
        this.health = null;
        this.combat = null;
        this.effects = null;
        this.transition = null;

        this.phase = 'intro'; // intro, fight, bossDefeat, victory
        this.introTimer = 0;
        this.introDuration = 3.0;
        this.defeatTimer = 0;
        this.victoryTimer = 0;
        this.time = 0;
        this.groundY = 450;

        // Boss defeat animation state
        this.defeatFlashTimer = 0;
        this.defeatCracks = [];
        this.defeatFragments = [];
        this.defeatSparkles = [];
        this.defeatExplosionScale = 1;
        this.defeatFlashRadius = 0;
    }

    // ----------------------------------------------------------------
    // enter
    // ----------------------------------------------------------------

    enter(data) {
        this.data = data;
        this.time = 0;

        // Create player in post-wizard state
        this.player = new Player(100, this.groundY);
        this.player.hasArms = true;
        this.player.hasSword = true;
        this.player.setHatStyle(this.engine.equippedHat);
        this.player.setColorStyle(this.engine.equippedColor);
        this.player.setBabyMode(this.engine.gameMode === 'babyBuild');

        // Create boss based on bossId
        this.boss = this._createBoss(data.bossId);
        this._configureBossDifficulty();

        // Systems
        const hearts = this.engine.gameMode === 'oneLife' ? 1 : this.engine.gameMode === 'babyBuild' ? 8 : 5;
        this.health = new Health(hearts);
        this.combat = new Combat(this.engine);
        this.effects = new Effects();
        this.transition = new Transition();

        // Wire combat
        this.combat.setPlayer(this.player);
        this.combat.addEnemy(this.boss);

        // Phase
        this.phase = 'intro';
        this.introTimer = 0;
        this.defeatTimer = 0;
        this.victoryTimer = 0;

        // Reset defeat animation state
        this.defeatFlashTimer = 0;
        this.defeatCracks = [];
        this.defeatFragments = [];
        this.defeatSparkles = [];
        this.defeatExplosionScale = 1;
        this.defeatFlashRadius = 0;
    }

    // ----------------------------------------------------------------
    // Boss factory
    // ----------------------------------------------------------------

    _createBoss(bossId) {
        switch (bossId) {
            case 'goblin':    return new Goblin(600, 420);
            case 'cowboy':    return new Cowboy(600, 410);
            case 'rainCloud': return new RainCloud(500, 230);
            case 'computer':  return new Computer(600, 380);
            case 'evilBrain': return new EvilBrain(580, 250);
            default:
                console.warn(`BossScene: unknown bossId "${bossId}"`);
                return new Goblin(600, 420);
        }
    }

    _configureBossDifficulty() {
        if (!this.boss || this.engine.gameMode !== 'babyBuild') return;

        this.boss.babyMode = true;

        if (typeof this.boss.maxHp === 'number' && typeof this.boss.hp === 'number') {
            const easyHp = Math.max(4, Math.round(this.boss.maxHp * 0.6));
            this.boss.maxHp = easyHp;
            this.boss.hp = Math.min(this.boss.hp, easyHp);
        }

        if (typeof this.boss.attackCooldown === 'number') {
            this.boss.attackCooldown *= 1.65;
        }

        if (typeof this.boss.damage === 'number') {
            this.boss.damage = Math.max(1, Math.round(this.boss.damage));
        }

        if (this.data.bossId === 'rainCloud') {
            this.boss.maxFloodLevel = 120;
            this.boss.floodRiseSpeed = 78;
            this.boss.floodFallSpeed = 120;
        } else if (this.data.bossId === 'computer') {
            this.boss._bsodTimer = 0;
        } else if (this.data.bossId === 'evilBrain') {
            this.boss._beamDuration = 0.45;
            this.boss._beamTelegraphDuration = 0.7;
            this.boss._mindCrushDuration = 1.0;
        }
    }

    // ----------------------------------------------------------------
    // update
    // ----------------------------------------------------------------

    update(dt) {
        this.time += dt;

        // Transition overlay
        if (this.transition.isActive()) {
            this.transition.update(dt);
            return;
        }

        // Effects always tick (particles, shake, flash, damage numbers)
        this.effects.update(dt);

        // Hit pause: freeze gameplay but keep effects ticking
        if (this.effects.isHitPaused()) return;

        switch (this.phase) {
            case 'intro':
                this._updateIntro(dt);
                break;
            case 'fight':
                this._updateFight(dt);
                break;
            case 'bossDefeat':
                this._updateBossDefeat(dt);
                break;
            case 'victory':
                this._updateVictory(dt);
                break;
        }
    }

    _updateIntro(dt) {
        this.introTimer += dt;
        if (this.introTimer >= this.introDuration) {
            this.phase = 'fight';
        }
    }

    _updateFight(dt) {
        const input = this.engine.input;
        const floodState = this.data.bossId === 'rainCloud'
            ? this._prepareRainCloudArena()
            : null;

        // Player update
        this.player.update(dt, input);

        // Clamp player to arena bounds
        this.player.x = Math.max(20, Math.min(780, this.player.x));

        if (floodState) {
            this._resolveRainCloudRaft(floodState);
        }

        // Boss AI update
        if (this.boss && this.boss.alive) {
            this.boss.update(dt, this.player.x, this.player.y);
        }

        // Health system
        this.health.update(dt);

        // Combat: sword vs boss, boss contact vs player, projectiles
        this.combat.update(dt, this.effects, this.health);

        // Storm boss hazards are rendered by the boss itself, so we handle
        // their player damage here rather than through the generic projectile system.
        if (this.data.bossId === 'rainCloud') {
            this._updateRainCloudHazards();
        } else if (this.data.bossId === 'cowboy') {
            this._updateCowboyHazards();
        } else if (this.data.bossId === 'computer') {
            this._updateComputerHazards();
        }

        // Check boss death
        if (this.boss && !this.boss.alive) {
            this._startBossDefeat();
        }

        // Check player death
        if (this.health.isDead() && this.player.state !== 'dead') {
            this.player.state = 'dead';
            this.player.deathTimer = 0;
            this.player.vx = 0;
            this.player.vy = 0;
            this._scheduleGameOver();
        }
    }

    _startBossDefeat() {
        this._unlockBossHat();
        this.phase = 'bossDefeat';
        this.defeatTimer = 0;
        this.defeatFlashTimer = 0;
        this.defeatCracks = [];
        this.defeatFragments = [];
        this.defeatSparkles = [];
        this.defeatExplosionScale = 1;
        this.defeatFlashRadius = 0;

        // Play defeat sound
        if (this.engine.audio) {
            this.engine.audio.play('bossDefeat');
        }
    }

    _unlockBossHat() {
        const hatStyle = this._getBossHatStyle();
        if (!hatStyle) return;

        if (!Array.isArray(this.engine.unlockedHats)) {
            this.engine.unlockedHats = [];
        }

        if (!this.engine.unlockedHats.includes(hatStyle)) {
            this.engine.unlockedHats.push(hatStyle);
        }

        this.engine.equippedHat = hatStyle;
    }

    _getBossHatStyle() {
        switch (this.data.bossId) {
            case 'goblin':
                return 'goblinCrown';
            case 'cowboy':
                return 'cowboyHat';
            case 'rainCloud':
                return 'stormSailor';
            case 'computer':
                return 'techVisor';
            case 'evilBrain':
                return 'megaCrown';
            default:
                return null;
        }
    }

    _updateBossDefeat(dt) {
        this.defeatTimer += dt;
        this.player.update(dt, { isDown: () => false, wasPressed: () => false });

        const t = this.defeatTimer;

        // Phase 1 (0-0.5s): Boss flashes white
        if (t < 0.5) {
            this.defeatFlashTimer = t;
        }
        // Phase 2 (0.5-1.3s): Crack lines grow from center
        else if (t < 1.3) {
            if (this.defeatCracks.length === 0) {
                // Generate crack lines
                const crackCount = 8 + Math.floor(Math.random() * 4);
                for (let i = 0; i < crackCount; i++) {
                    const angle = (Math.PI * 2 * i) / crackCount + (Math.random() - 0.5) * 0.3;
                    this.defeatCracks.push({
                        angle,
                        maxLength: 30 + Math.random() * 40,
                        currentLength: 0
                    });
                }
            }
            const crackProgress = (t - 0.5) / 0.8;
            for (const crack of this.defeatCracks) {
                crack.currentLength = crack.maxLength * Math.min(crackProgress, 1);
            }
        }
        // Phase 3 (1.3-1.7s): Explosion - scale up, shatter, flash, sparkles
        else if (t < 1.7) {
            const expProgress = (t - 1.3) / 0.4;
            this.defeatExplosionScale = 1 + 0.5 * expProgress;
            this.defeatFlashRadius = expProgress * 200;

            // Spawn fragments and sparkles once
            if (this.defeatFragments.length === 0) {
                this._spawnDefeatFragments();
                this._spawnDefeatSparkles();
                this.effects.shake(12, 0.5);
                this.effects.flash('#FFFFFF', 0.8, 0.3);
            }
        }
        // Phase 4 (1.7-2.5s): Fragments arc down, fade
        else if (t < 2.5) {
            // Update fragments
            for (const frag of this.defeatFragments) {
                frag.x += frag.vx * dt;
                frag.y += frag.vy * dt;
                frag.vy += 400 * dt; // gravity
                frag.rotation += frag.rotSpeed * dt;
                frag.opacity = Math.max(0, frag.opacity - dt * 1.2);
            }
            // Update sparkles
            for (const sp of this.defeatSparkles) {
                sp.x += sp.vx * dt;
                sp.y += sp.vy * dt;
                sp.life -= dt;
            }
        }

        // Transition to victory after 2.5s
        if (t >= 2.5) {
            this.phase = 'victory';
            this.victoryTimer = 0;
            this.player.state = 'victory';
        }
    }

    _spawnDefeatFragments() {
        const bx = this.boss.x;
        const by = this.boss.y;
        const fragCount = 12 + Math.floor(Math.random() * 8);

        for (let i = 0; i < fragCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 100 + Math.random() * 200;
            this.defeatFragments.push({
                x: bx + (Math.random() - 0.5) * 30,
                y: by + (Math.random() - 0.5) * 30,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 100,
                size: 4 + Math.random() * 10,
                rotation: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 12,
                opacity: 1,
                color: this._getBossFragmentColor()
            });
        }
    }

    _spawnDefeatSparkles() {
        const bx = this.boss.x;
        const by = this.boss.y;
        const sparkleCount = 30 + Math.floor(Math.random() * 11);

        for (let i = 0; i < sparkleCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 40 + Math.random() * 120;
            this.defeatSparkles.push({
                x: bx + (Math.random() - 0.5) * 20,
                y: by + (Math.random() - 0.5) * 20,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 1.5 + Math.random() * 3,
                life: 0.5 + Math.random() * 0.8,
                color: '#FFD700'
            });
        }
    }

    _getBossFragmentColor() {
        const bossId = this.data.bossId;
        const bossColors = COLORS.bosses[bossId];
        if (!bossColors) return '#888888';

        const keys = Object.keys(bossColors);
        return bossColors[keys[Math.floor(Math.random() * keys.length)]];
    }

    _updateVictory(dt) {
        this.victoryTimer += dt;
        this.player.update(dt, { isDown: () => false, wasPressed: () => false });

        // After 2s, transition to next story scene
        if (this.victoryTimer >= 2.0 && !this.transition.isActive()) {
            this.transition.start('fade', 1.0,
                () => {
                    this.engine.sceneManager.switchTo(this.data.nextScene);
                },
                null
            );
        }
    }

    _scheduleGameOver() {
        // Wait a moment, then transition to game over
        setTimeout(() => {
            if (this.phase === 'fight' || this.player.state === 'dead') {
                this.transition.start('fade', 1.0,
                    () => {
                        this.engine.sceneManager.switchTo('gameOver');
                    },
                    null
                );
            }
        }, 1500);
    }

    _prepareRainCloudArena() {
        const floodState = this._getRainCloudFloodState();

        this.player.speedMultiplier = 1;
        this.player.jumpMultiplier = 1;
        this.player.groundY = this.groundY;

        if (!floodState) {
            return null;
        }

        const hitbox = this.player.getHitbox();
        const playerBottom = hitbox.y + hitbox.h;
        const playerCenterX = hitbox.x + hitbox.w / 2;
        const overRaft = this._isPlayerOverRaft(playerCenterX, floodState.raft);
        const submerged = playerBottom > floodState.surfaceY - 6;

        if (overRaft) {
            this.player.groundY = floodState.raft.standY;
        } else if (submerged) {
            this.player.speedMultiplier = 0.58;
            this.player.jumpMultiplier = 0.74;
        }

        floodState.overRaft = overRaft;
        floodState.submerged = submerged;
        return floodState;
    }

    _resolveRainCloudRaft(floodState) {
        if (!floodState) return;

        const overRaft = this._isPlayerOverRaft(this.player.x, floodState.raft);
        if (overRaft) {
            this.player.groundY = floodState.raft.standY;
            if (this.player.vy >= 0 && this.player.y >= floodState.raft.standY - 3) {
                this.player.y = floodState.raft.standY;
                this.player.vy = 0;
                this.player.grounded = true;
            }
            return;
        }

        if (this.player.grounded && this.player.y < this.groundY - 2) {
            this.player.grounded = false;
            this.player.groundY = this.groundY;
        }
    }

    _getRainCloudFloodState() {
        if (this.data.bossId !== 'rainCloud' || !this.boss || this.boss.floodLevel <= 0) {
            return null;
        }

        const surfaceY = 600 - this.boss.floodLevel;
        const amplitude = 8 + Math.min(12, this.boss.floodLevel * 0.04);
        const phase = this.boss.floodPhase;
        const raftVisible = this.boss.floodLevel > 28;
        const raftX = 190 + Math.sin(this.time * 0.65 + phase * 0.25) * 85;
        const raftSurfaceY = this._getRainCloudWaveSurfaceY(raftX, surfaceY, amplitude, phase);
        const raftTopY = raftSurfaceY - 12 + Math.sin(this.time * 2.8 + 0.4) * 2;
        const raft = raftVisible ? {
            x: raftX,
            y: raftTopY,
            w: 126,
            h: 18,
            standY: raftTopY - this.player.height / 2 + 2,
        } : null;

        return {
            surfaceY,
            amplitude,
            phase,
            raft,
        };
    }

    _getRainCloudWaveSurfaceY(x, surfaceY, amplitude, phase) {
        return surfaceY
            + Math.sin(x * 0.018 + phase) * amplitude
            + Math.sin(x * 0.041 + phase * 1.7) * amplitude * 0.45;
    }

    _isPlayerOverRaft(playerX, raft) {
        if (!raft) return false;
        return playerX >= raft.x - raft.w / 2 - 8 && playerX <= raft.x + raft.w / 2 + 8;
    }

    _updateRainCloudHazards() {
        if (!this.boss || this.health.invulnerable || this.player.invulnTimer > 0) return;

        const playerHitbox = this.player.getHitbox();
        const playerCenterX = playerHitbox.x + playerHitbox.w / 2;
        const playerCenterY = playerHitbox.y + playerHitbox.h / 2;

        // Lightning strikes damage along the visible bolt path, not just at a tiny impact point.
        if (this.boss.lightningBolt && (this.boss.lightningBolt.timer > 0 || this.boss.lightningFadeTimer > 0)) {
            const impactX = this.boss.lightningBolt.impactX;
            const impactY = this.boss.lightningBolt.impactY;
            const closeToImpact = Math.abs(playerCenterX - impactX) <= 48 && playerCenterY <= impactY + 24;
            const boltDistance = this._distanceToBolt(playerCenterX, playerCenterY, this.boss.lightningBolt.points);

            if (closeToImpact || boltDistance <= 24) {
                this._damagePlayerFromHazard(impactX, impactY, 'ZAP!', '#F0E68C');
                return;
            }
        }
    }

    _distanceToBolt(px, py, points) {
        let minDistance = Number.POSITIVE_INFINITY;

        for (let i = 0; i < points.length - 1; i++) {
            const a = points[i];
            const b = points[i + 1];
            const segmentDistance = this._distancePointToSegment(px, py, a.x, a.y, b.x, b.y);
            if (segmentDistance < minDistance) {
                minDistance = segmentDistance;
            }
        }

        return minDistance;
    }

    _distancePointToSegment(px, py, ax, ay, bx, by) {
        const abx = bx - ax;
        const aby = by - ay;
        const lengthSq = abx * abx + aby * aby;

        if (lengthSq === 0) {
            return Math.hypot(px - ax, py - ay);
        }

        let t = ((px - ax) * abx + (py - ay) * aby) / lengthSq;
        t = Math.max(0, Math.min(1, t));

        const closestX = ax + abx * t;
        const closestY = ay + aby * t;
        return Math.hypot(px - closestX, py - closestY);
    }

    _updateCowboyHazards() {
        if (!this.boss || this.health.invulnerable || this.player.invulnTimer > 0) return;
        if (!this.boss.getBullets || this.player.state === 'dead') return;

        const bullets = this.boss.getBullets();
        const playerHitbox = this.player.getHitbox();

        for (const bullet of bullets) {
            const radius = bullet.radius || 6;
            const bulletHitbox = {
                x: bullet.x - radius,
                y: bullet.y - radius,
                w: radius * 2,
                h: radius * 2,
            };

            const overlaps =
                playerHitbox.x < bulletHitbox.x + bulletHitbox.w &&
                playerHitbox.x + playerHitbox.w > bulletHitbox.x &&
                playerHitbox.y < bulletHitbox.y + bulletHitbox.h &&
                playerHitbox.y + playerHitbox.h > bulletHitbox.y;

            if (!overlaps) continue;

            bullet.life = 0;
            this._damagePlayerFromHazard(bullet.x, bullet.y, 'BANG!', '#FFA54F');

            if (this.effects) {
                this.effects.death(bullet.x, bullet.y, '#FFD27A', 8);
                this.effects.sparkles(bullet.x, bullet.y, '#FFB347', 10);
                this.effects.flash('#FFB347', 0.18, 0.08);
            }

            break;
        }
    }

    _damagePlayerFromHazard(sourceX, sourceY, label, color) {
        const took = this.health.takeDamage(1);
        if (!took) return;

        this.player.takeDamage(1);

        if (this.effects) {
            this.effects.shake(7, 0.22);
            this.effects.flash('#FF0000', 0.28, 0.1);
            this.effects.spawnDamageNumber(this.player.x, this.player.y - 30, label, 'player');
            this.effects.impact(this.player.x, this.player.y, color, 8);
        }

        if (this.engine.audio) {
            this.engine.audio.play('playerHit');
            if (label === 'ZAP!') {
                this.engine.audio.play('lightning');
            }
        }

        this.combat.knockback(this.player, sourceX, sourceY, 180);
    }

    _updateComputerHazards() {
        if (!this.boss || this.health.invulnerable || this.player.invulnTimer > 0) return;
        if (this.player.state === 'dead') return;

        const playerHitbox = this.player.getHitbox();
        const playerCenterX = playerHitbox.x + playerHitbox.w / 2;
        const playerCenterY = playerHitbox.y + playerHitbox.h / 2;

        if (Array.isArray(this.boss.viruses)) {
            for (const virus of this.boss.viruses) {
                const virusHitbox = {
                    x: virus.x - 6,
                    y: virus.y - 6,
                    w: 12,
                    h: 12,
                };

                if (!this.combat.checkCollision(playerHitbox, virusHitbox)) continue;

                virus.life = 0;
                this._damagePlayerFromHazard(virus.x, virus.y, 'VIRUS!', '#00FF41');
                return;
            }
        }

        const bsodHitbox = this.boss.getBSODHitbox ? this.boss.getBSODHitbox() : null;
        if (bsodHitbox && this.combat.checkCollision(playerHitbox, bsodHitbox)) {
            const zoneCenterX = bsodHitbox.x + bsodHitbox.w / 2;
            const zoneCenterY = bsodHitbox.y + bsodHitbox.h / 2;
            this._damagePlayerFromHazard(zoneCenterX, zoneCenterY, 'ERROR!', '#4FC3F7');
            return;
        }

        const cableSegment = this._getComputerCableSegment();
        if (cableSegment) {
            const cableDistance = this._distancePointToSegment(
                playerCenterX,
                playerCenterY,
                cableSegment.startX,
                cableSegment.startY,
                cableSegment.endX,
                cableSegment.endY
            );

            if (cableDistance <= 18) {
                this._damagePlayerFromHazard(cableSegment.endX, cableSegment.endY, 'WHAP!', '#B0BEC5');
                return;
            }
        }

        const beam = this.boss.dataBeam;
        if (beam && beam.active) {
            const beamStartX = this.boss.x;
            const beamStartY = this.boss.y - 10;
            const beamEndX = beamStartX + Math.cos(beam.angle) * beam.length;
            const beamEndY = beamStartY + Math.sin(beam.angle) * beam.length;
            const beamDistance = this._distancePointToSegment(
                playerCenterX,
                playerCenterY,
                beamStartX,
                beamStartY,
                beamEndX,
                beamEndY
            );

            if (beamDistance <= beam.width / 2 + 10) {
                this._damagePlayerFromHazard(beamStartX, beamStartY, 'ZAP!', '#00FF41');
            }
        }
    }

    _getComputerCableSegment() {
        if (!this.boss || this.boss._cableWhipArm < 0 || this.boss._cableWhipTimer <= 0) {
            return null;
        }

        const arm = this.boss._cableWhipArm;
        const startX = arm === 0 ? this.boss.x - 40 : this.boss.x + 40;
        const startY = this.boss.y - 20;
        const extension = this.boss.cableExtension[arm] || 0;
        const endX = startX + Math.cos(this.boss._cableWhipAngle) * extension;
        const endY = startY + Math.sin(this.boss._cableWhipAngle) * extension;

        return { startX, startY, endX, endY };
    }

    // ----------------------------------------------------------------
    // draw
    // ----------------------------------------------------------------

    draw(layers) {
        const { bg, particles, entities, fx, ui } = layers;

        // Clear all layers
        const cw = 800, ch = 600;
        bg.clearRect(0, 0, cw, ch);
        particles.clearRect(0, 0, cw, ch);
        entities.clearRect(0, 0, cw, ch);
        fx.clearRect(0, 0, cw, ch);
        ui.clearRect(0, 0, cw, ch);

        // Apply screen shake offset
        const shakeOffset = this.effects.getShakeOffset();

        // --- Background layer ---
        bg.save();
        if (this.data.backgroundFn) {
            this.data.backgroundFn(bg, this.time);
        }
        if (this.data.bossId === 'rainCloud') {
            this._drawRainCloudFlood(bg);
        }
        bg.restore();

        // --- Entity layer ---
        entities.save();
        entities.clearRect(0, 0, entities.canvas.width, entities.canvas.height);
        entities.translate(shakeOffset.x, shakeOffset.y);

        // Draw boss (if still visible)
        if (this.boss && this.phase !== 'victory') {
            if (this.phase === 'bossDefeat') {
                this._drawBossDefeat(entities);
            } else {
                this.boss.draw(entities);
            }
        }

        if (this.data.bossId === 'rainCloud') {
            this._drawRainCloudRaft(entities);
        }

        // Draw player
        this.player.draw(entities);

        entities.restore();

        // --- FX layer ---
        fx.save();
        fx.clearRect(0, 0, fx.canvas.width, fx.canvas.height);
        fx.translate(shakeOffset.x, shakeOffset.y);

        // Draw effects particles
        this.effects.draw(fx);

        // Draw projectiles
        for (const proj of this.combat.projectiles) {
            if (proj.alive && proj.draw) {
                proj.draw(fx);
            }
        }

        // Draw defeat fragments
        if (this.phase === 'bossDefeat' || this.phase === 'victory') {
            this._drawDefeatFragments(fx);
        }

        // Screen flash overlay
        this.effects.drawFlash(fx);

        fx.restore();

        // --- UI layer ---
        ui.save();
        ui.clearRect(0, 0, ui.canvas.width, ui.canvas.height);

        // Health hearts
        this.health.draw(ui);

        // Boss health bar (during fight and intro)
        if (this.boss && (this.phase === 'fight' || this.phase === 'intro')) {
            UI.drawBossHealthBar(ui, this.boss.hp, this.boss.maxHp, this.data.bossName);
        }

        // Intro banner
        if (this.phase === 'intro') {
            const progress = Math.min(this.introTimer / this.introDuration, 1);
            UI.drawBossIntroBanner(ui, this.data.bossName, this.data.bossSubtitle, progress);
        }

        // Victory text
        if (this.phase === 'victory') {
            this._drawVictoryText(ui);
        }

        // Transition overlay
        if (this.transition.isActive()) {
            this.transition.draw(ui);
        }

        ui.restore();
    }

    // ----------------------------------------------------------------
    // Rain cloud flood drawing
    // ----------------------------------------------------------------

    _drawRainCloudFlood(ctx) {
        const floodState = this._getRainCloudFloodState();
        if (!floodState) return;

        ctx.save();

        const waterGradient = ctx.createLinearGradient(0, floodState.surfaceY, 0, 600);
        waterGradient.addColorStop(0, 'rgba(134, 205, 255, 0.72)');
        waterGradient.addColorStop(0.3, 'rgba(72, 150, 220, 0.84)');
        waterGradient.addColorStop(1, 'rgba(34, 78, 132, 0.95)');

        ctx.beginPath();
        ctx.moveTo(0, 600);
        for (let x = 0; x <= 800; x += 16) {
            ctx.lineTo(
                x,
                this._getRainCloudWaveSurfaceY(x, floodState.surfaceY, floodState.amplitude, floodState.phase)
            );
        }
        ctx.lineTo(800, 600);
        ctx.closePath();
        ctx.fillStyle = waterGradient;
        ctx.fill();

        ctx.beginPath();
        for (let x = 0; x <= 800; x += 12) {
            const y = this._getRainCloudWaveSurfaceY(x, floodState.surfaceY, floodState.amplitude, floodState.phase);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = 'rgba(230, 247, 255, 0.75)';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.beginPath();
        for (let x = 0; x <= 800; x += 20) {
            const y = this._getRainCloudWaveSurfaceY(x, floodState.surfaceY + 12, floodState.amplitude * 0.6, floodState.phase * 1.15);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.restore();
    }

    _drawRainCloudRaft(ctx) {
        const floodState = this._getRainCloudFloodState();
        if (!floodState || !floodState.raft) return;

        const raft = floodState.raft;
        ctx.save();
        ctx.translate(raft.x, raft.y);

        ctx.fillStyle = '#6E4B2A';
        ctx.strokeStyle = '#3B2413';
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(-raft.w / 2 + 10, -raft.h / 2);
        ctx.lineTo(raft.w / 2 - 10, -raft.h / 2);
        ctx.quadraticCurveTo(raft.w / 2, -raft.h / 2, raft.w / 2, -raft.h / 2 + 10);
        ctx.lineTo(raft.w / 2, raft.h / 2 - 10);
        ctx.quadraticCurveTo(raft.w / 2, raft.h / 2, raft.w / 2 - 10, raft.h / 2);
        ctx.lineTo(-raft.w / 2 + 10, raft.h / 2);
        ctx.quadraticCurveTo(-raft.w / 2, raft.h / 2, -raft.w / 2, raft.h / 2 - 10);
        ctx.lineTo(-raft.w / 2, -raft.h / 2 + 10);
        ctx.quadraticCurveTo(-raft.w / 2, -raft.h / 2, -raft.w / 2 + 10, -raft.h / 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#8B6237';
        for (let i = -2; i <= 2; i++) {
            ctx.fillRect(i * 22 - 8, -raft.h / 2 + 3, 16, raft.h - 6);
        }

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-raft.w / 2 + 10, -raft.h / 2 + 4);
        ctx.lineTo(raft.w / 2 - 10, -raft.h / 2 + 4);
        ctx.stroke();

        ctx.restore();
    }

    // ----------------------------------------------------------------
    // Boss defeat drawing
    // ----------------------------------------------------------------

    _drawBossDefeat(ctx) {
        const t = this.defeatTimer;
        const bx = this.boss.x;
        const by = this.boss.y;

        ctx.save();

        // Flash white during first 500ms
        if (t < 0.5) {
            const flashAlpha = Math.sin((t / 0.5) * Math.PI * 4) * 0.5 + 0.5;
            this.boss.draw(ctx);

            // White flash overlay on boss
            ctx.save();
            ctx.globalAlpha = flashAlpha * 0.7;
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.ellipse(bx, by, this.boss.width * 0.8, this.boss.height * 0.8, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        // Crack lines phase
        else if (t < 1.3) {
            ctx.save();
            ctx.translate(bx, by);
            ctx.scale(this.defeatExplosionScale, this.defeatExplosionScale);
            ctx.translate(-bx, -by);
            this.boss.draw(ctx);
            ctx.restore();

            // Draw cracks
            ctx.save();
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2;
            ctx.shadowBlur = 6;
            ctx.shadowColor = '#FFD700';
            for (const crack of this.defeatCracks) {
                ctx.beginPath();
                ctx.moveTo(bx, by);
                ctx.lineTo(
                    bx + Math.cos(crack.angle) * crack.currentLength,
                    by + Math.sin(crack.angle) * crack.currentLength
                );
                ctx.stroke();
            }
            ctx.restore();
        }
        // Explosion phase
        else if (t < 1.7) {
            // Scale up boss
            ctx.save();
            ctx.translate(bx, by);
            ctx.scale(this.defeatExplosionScale, this.defeatExplosionScale);
            ctx.translate(-bx, -by);
            ctx.globalAlpha = Math.max(0, 1 - ((t - 1.3) / 0.4));
            this.boss.draw(ctx);
            ctx.restore();

            // Circular flash
            ctx.save();
            const flashProgress = (t - 1.3) / 0.4;
            ctx.globalAlpha = Math.max(0, 1 - flashProgress);
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(bx, by, this.defeatFlashRadius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        ctx.restore();
    }

    _drawDefeatFragments(ctx) {
        // Draw fragments
        for (const frag of this.defeatFragments) {
            if (frag.opacity <= 0) continue;
            ctx.save();
            ctx.globalAlpha = frag.opacity;
            ctx.translate(frag.x, frag.y);
            ctx.rotate(frag.rotation);
            ctx.fillStyle = frag.color;
            ctx.fillRect(-frag.size / 2, -frag.size / 2, frag.size, frag.size);
            ctx.restore();
        }

        // Draw sparkles
        for (const sp of this.defeatSparkles) {
            if (sp.life <= 0) continue;
            const alpha = Math.min(sp.life * 2, 1);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = sp.color;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    // ----------------------------------------------------------------
    // Victory text
    // ----------------------------------------------------------------

    _drawVictoryText(ctx) {
        const progress = Math.min(this.victoryTimer / 0.5, 1);
        const scale = 1 + 0.5 * (1 - progress);
        const alpha = progress;
        const cw = ctx.canvas.width;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(cw / 2, 200);
        ctx.scale(scale, scale);
        ctx.translate(-cw / 2, -200);

        ctx.font = '48px "Bangers"';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Outline
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 4;
        ctx.lineJoin = 'round';
        ctx.strokeText('VICTORY!', cw / 2, 200);

        // Fill gold
        ctx.fillStyle = '#FFD700';
        ctx.fillText('VICTORY!', cw / 2, 200);

        ctx.restore();
    }
}

export default BossScene;
