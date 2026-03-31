import Scene from './Scene.js';
import Player from '../entities/Player.js';
import BrainCell from '../entities/BrainCell.js';
import Backgrounds from '../art/Backgrounds.js';
import Health from '../systems/Health.js';
import Combat from '../systems/Combat.js';
import Effects from '../systems/Effects.js';
import COLORS from '../art/Colors.js';

/**
 * TutorialScene - The player learns movement and jump-on-head combat
 * before receiving arms/sword from the wizard.
 *
 * Three waves of brain cells teach the basics:
 *   Wave 1: 3 cells  (gentle introduction)
 *   Wave 2: 5 cells  (ramp up)
 *   Wave 3: 7 cells  (final challenge)
 *
 * No sword -- defeat enemies by jumping on them from above.
 * Side contact damages the player.
 */
export default class TutorialScene extends Scene {
    constructor(engine) {
        super(engine);

        this.player = null;
        this.health = null;
        this.combat = null;
        this.effects = null;

        this.waveEnemies = [];
        this.currentWave = 0;
        this.waveDefs = [3, 5, 7]; // enemies per wave

        this.tutorialStep = 0;
        this.showHint = true;
        this.hintText = '';
        this.hintTimer = 0;
        this.hintDuration = 3; // seconds each hint displays

        this.groundY = 450;
        this.completed = false;
        this.time = 0;

        // Small delay before spawning the first wave so the player can read the hint
        this.waveSpawnDelay = 0;
        this.gameOverQueued = false;
        this.gameOverTimer = 0;
    }

    // ------------------------------------------------------------------
    // Lifecycle
    // ------------------------------------------------------------------

    enter(data) {
        // Player starts pre-wizard: no arms, no sword
        this.player = new Player(100, this.groundY);
        this.player.hasArms = false;
        this.player.hasSword = false;
        this.player.grounded = true;
        this.player.setHatStyle(this.engine.equippedHat);
        this.player.setColorStyle(this.engine.equippedColor);
        this.player.setBabyMode(this.engine.gameMode === 'babyBuild');

        const hearts = this.engine.gameMode === 'oneLife' ? 1 : this.engine.gameMode === 'babyBuild' ? 8 : 5;
        this.health = new Health(hearts);
        this.combat = typeof Combat === 'function' ? new Combat() : null;
        this.effects = new Effects();

        this.waveEnemies = [];
        this.currentWave = 0;
        this.tutorialStep = 0;
        this.completed = false;
        this.time = 0;
        this.gameOverQueued = false;
        this.gameOverTimer = 0;

        // First hint
        this.showHint = true;
        this.hintText = 'Use A / D to move, SPACE to jump!';
        this.hintTimer = 0;

        // Delay first wave spawn so the player can read the movement hint
        this.waveSpawnDelay = 3;
    }

    exit() {
        this.waveEnemies = [];
    }

    // ------------------------------------------------------------------
    // Update
    // ------------------------------------------------------------------

    update(dt) {
        this.time += dt;
        const input = this.engine.input;

        // --- Hit-pause check (effects system may freeze the frame) ---
        if (this.effects.isHitPaused()) {
            this.effects.update(dt);
            return;
        }

        // --- Hint timer ---
        if (this.showHint) {
            this.hintTimer += dt;
            if (this.hintTimer >= this.hintDuration) {
                this._advanceHint();
            }
        }

        // --- Wave spawn delay ---
        if (this.waveSpawnDelay > 0) {
            this.waveSpawnDelay -= dt;
            if (this.waveSpawnDelay <= 0) {
                this._spawnWave();
            }
        }

        // --- Player update ---
        const playerInput = this.player.state === 'dead'
            ? { isDown: () => false, wasPressed: () => false }
            : input;
        this.player.update(dt, playerInput);

        // --- Gravity (scene-driven so ground level is authoritative) ---
        if (!this.player.grounded) {
            // Gravity already applied inside Player.update, but we enforce landing
            if (this.player.vy >= 0 && this.player.y >= this.groundY) {
                this.player.y = this.groundY;
                this.player.vy = 0;
                this.player.grounded = true;
                this.player.squash(0.15);
            }
        }

        // Keep player on screen (horizontal bounds)
        if (this.player.x < 20) this.player.x = 20;
        if (this.player.x > 780) this.player.x = 780;

        // --- Brain cell updates ---
        for (const cell of this.waveEnemies) {
            if (!cell.alive) continue;

            // Flying brain cells drift toward the player with a slight vertical bias
            // so they stay in stomping range instead of hugging the floor.
            const targetY = Math.max(135, this.player.y - 70);
            cell.homeToward(this.player.x, targetY, 0.45);
            cell.update(dt);

            // Keep brain cells within a wider offscreen envelope so they can
            // visibly fly in before joining the fight.
            if (cell.x < -140) cell.x = -140;
            if (cell.x > 940) cell.x = 940;
            if (cell.y < -140) cell.y = -140;
            if (cell.y > this.groundY - 10) cell.y = this.groundY - 10;
        }

        // --- Collision: player vs brain cells ---
        this._checkCombat();

        // --- Effects ---
        this.effects.update(dt);
        this.health.update(dt);

        // --- Check player death ---
        if (this.health.isDead() && this.player.state !== 'dead') {
            this.player.state = 'dead';
            this.player.deathTimer = 0;
            this.player.vx = 0;
            this.player.vy = 0;
            this.showHint = false;
            this.gameOverQueued = true;
            this.gameOverTimer = 1.2;
            this.effects.shake(8, 0.4);
            this.effects.flash('#FF0000', 0.4, 0.2);
        }

        if (this.gameOverQueued) {
            this.gameOverTimer -= dt;
            if (this.gameOverTimer <= 0) {
                this.gameOverQueued = false;
                this.engine.sceneManager.switchTo('gameOver');
            }
            return;
        }

        // --- Wave completion ---
        if (this.waveSpawnDelay <= 0 && this.waveEnemies.length > 0) {
            const allDead = this.waveEnemies.every(c => !c.alive);
            if (allDead) {
                this._onWaveCleared();
            }
        }

        // --- Tutorial complete transition ---
        if (this.completed) {
            // Brief pause then transition
            this.hintTimer += dt;
            if (this.hintTimer >= 2) {
                this.engine.sceneManager.switchTo('wizard');
            }
        }
    }

    // ------------------------------------------------------------------
    // Combat (jump-on-head only, no sword)
    // ------------------------------------------------------------------

    _checkCombat() {
        if (this.player.state === 'dead') return;

        const pH = this.player.getHitbox();

        for (const cell of this.waveEnemies) {
            if (!cell.alive || cell._dying) continue;

            const eH = cell.getHitbox();

            // Quick AABB overlap test
            if (!this._aabb(pH, eH)) continue;

            // Determine if the player is falling onto the enemy from above
            const playerBottom = pH.y + pH.h;
            const enemyTop = eH.y;
            const playerCenterY = pH.y + pH.h / 2;
            const enemyCenterY = eH.y + eH.h / 2;
            const isFallingOnTop =
                this.player.vy > 0 &&
                playerBottom > enemyTop &&
                playerBottom < enemyCenterY + 4 &&
                playerCenterY < enemyCenterY;

            if (isFallingOnTop) {
                // --- Stomp kill ---
                cell.die();
                this.effects.death(cell.x, cell.y, COLORS.brainCell.highlight, 12);
                this.effects.sparkles(cell.x, cell.y, COLORS.brainCell.highlight, 6);
                this.effects.spawnDamageNumber(cell.x, cell.y - 10, 'STOMP!', 'critical');
                this.effects.hitPause(0.04);
                this.effects.shake(4, 0.15);

                // Bounce the player upward after a stomp
                this.player.vy = -220;
                this.player.grounded = false;
                this.player.squash(0.2);
            } else {
                // --- Side / bottom contact = player takes damage ---
                if (this.player.invulnTimer <= 0 && this.player.state !== 'damaged') {
                    const damaged = this.health.takeDamage(1);
                    if (damaged) {
                        this.player.takeDamage(1);
                        this.effects.flash('#FF0000', 0.2, 0.1);
                        this.effects.shake(5, 0.2);
                        this.effects.impact(this.player.x, this.player.y, '#FF4444', 6);
                        this.effects.spawnDamageNumber(
                            this.player.x, this.player.y - 20, '1', 'player'
                        );
                    }
                }
            }
        }
    }

    _aabb(a, b) {
        return (
            a.x < b.x + b.w &&
            a.x + a.w > b.x &&
            a.y < b.y + b.h &&
            a.y + a.h > b.y
        );
    }

    // ------------------------------------------------------------------
    // Wave management
    // ------------------------------------------------------------------

    _spawnWave() {
        if (this.currentWave >= this.waveDefs.length) return;

        const count = this.waveDefs[this.currentWave];
        const airLaneBottom = this.groundY - 90;
        this.waveEnemies = BrainCell.spawnOffscreenGroup(count, {
            minX: 50,
            maxX: 750,
            minY: 90,
            maxY: airLaneBottom
        });
    }

    _onWaveCleared() {
        this.currentWave++;

        if (this.currentWave >= this.waveDefs.length) {
            // All waves beaten
            if (!this.completed) {
                this._unlockTutorialHat();
                this.completed = true;
                this.showHint = true;
                this.hintText = 'Tutorial complete! Top hat unlocked!';
                this.hintTimer = 0;
                this.player.state = 'victory';
            }
            return;
        }

        // Show inter-wave hint
        this.showHint = true;
        this.hintTimer = 0;

        if (this.currentWave === 1) {
            this.hintText = 'Nice! More incoming!';
        } else if (this.currentWave === 2) {
            this.hintText = "Last wave! You've got this!";
        }

        // Brief delay before the next wave spawns
        this.waveSpawnDelay = 2;
    }

    // ------------------------------------------------------------------
    // Tutorial hint flow
    // ------------------------------------------------------------------

    _unlockTutorialHat() {
        const hatStyle = 'topHat';
        let isNewUnlock = false;

        if (!Array.isArray(this.engine.unlockedHats)) {
            this.engine.unlockedHats = [];
        }

        if (!this.engine.unlockedHats.includes(hatStyle)) {
            this.engine.unlockedHats.push(hatStyle);
            isNewUnlock = true;
        }
        if (isNewUnlock) {
            this.engine.pendingUnlockToast = {
                type: 'hat',
                hatStyle,
                source: 'tutorial',
                duration: 10,
            };
        }
    }

    _advanceHint() {
        this.tutorialStep++;

        switch (this.tutorialStep) {
            case 1:
                // After the initial "use arrows" hint, show the stomp hint
                this.showHint = true;
                this.hintText = 'Stomp brain cells from above with SPACE!';
                this.hintTimer = 0;
                this.hintDuration = 3;
                break;
            default:
                // Hide hint until the next event sets one
                this.showHint = false;
                this.hintText = '';
                this.hintTimer = 0;
                break;
        }
    }

    // ------------------------------------------------------------------
    // Draw
    // ------------------------------------------------------------------

    draw(layers) {
        const { bg, particles, entities, fx, ui } = layers;

        // Clear all layers
        bg.clearRect(0, 0, 800, 600);
        particles.clearRect(0, 0, 800, 600);
        entities.clearRect(0, 0, 800, 600);
        fx.clearRect(0, 0, 800, 600);
        ui.clearRect(0, 0, 800, 600);

        // --- Background ---
        if (Backgrounds && typeof Backgrounds.drawTutorialArea === 'function') {
            Backgrounds.drawTutorialArea(bg, this.time);
        } else {
            this._drawFallbackBackground(bg);
        }

        // --- Entities ---
        entities.clearRect(0, 0, 800, 600);

        // Draw brain cells
        for (const cell of this.waveEnemies) {
            if (cell.alive || cell._dying) {
                cell.draw(entities);
            }
        }

        // Draw player
        if (this.player) {
            this.player.draw(entities);
        }

        // --- Effects (particles, damage numbers) ---
        fx.clearRect(0, 0, 800, 600);
        this.effects.draw(fx);
        this.effects.drawFlash(fx);

        // --- UI ---
        ui.clearRect(0, 0, 800, 600);

        // Health hearts
        this.health.draw(ui);

        // Tutorial hint text
        if (this.showHint && this.hintText) {
            this._drawHint(ui);
        }

        // Wave indicator
        if (this.currentWave < this.waveDefs.length && this.waveSpawnDelay <= 0) {
            this._drawWaveIndicator(ui);
        }
    }

    // ------------------------------------------------------------------
    // UI drawing helpers
    // ------------------------------------------------------------------

    _drawHint(ctx) {
        const pulse = 0.6 + Math.sin(this.time * 4) * 0.4; // 0.2 - 1.0 pulsing opacity
        const x = 400;
        const y = 80;

        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.font = '14px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Black outline
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 4;
        ctx.lineJoin = 'round';
        ctx.strokeText(this.hintText, x, y);

        // White fill
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(this.hintText, x, y);

        ctx.restore();
    }

    _drawWaveIndicator(ctx) {
        const text = `Wave ${this.currentWave + 1} / ${this.waveDefs.length}`;
        ctx.save();
        ctx.font = '10px "Press Start 2P", monospace';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.fillText(text, 790, 10);
        ctx.restore();
    }

    /**
     * Fallback background if Backgrounds module is not available yet.
     * Draws a simple tutorial-themed gradient with a floor.
     */
    _drawFallbackBackground(ctx) {
        // Gradient sky
        const grad = ctx.createLinearGradient(0, 0, 0, 600);
        grad.addColorStop(0, COLORS.tutorial.bgTop);
        grad.addColorStop(1, COLORS.tutorial.bgBottom);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 800, 600);

        // Subtle neural pattern lines
        ctx.save();
        ctx.strokeStyle = COLORS.tutorial.neural;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.2;
        for (let i = 0; i < 6; i++) {
            const baseX = 100 + i * 120;
            const wave = Math.sin(this.time * 0.5 + i) * 20;
            ctx.beginPath();
            ctx.moveTo(baseX + wave, 0);
            ctx.quadraticCurveTo(baseX - wave, 300, baseX + wave, 600);
            ctx.stroke();
        }
        ctx.restore();

        // Floor
        ctx.fillStyle = COLORS.tutorial.floor;
        ctx.fillRect(0, this.groundY + 25, 800, 600 - this.groundY - 25);

        // Floor edge highlight
        ctx.strokeStyle = COLORS.tutorial.glow;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.5 + Math.sin(this.time * 2) * 0.2;
        ctx.beginPath();
        ctx.moveTo(0, this.groundY + 25);
        ctx.lineTo(800, this.groundY + 25);
        ctx.stroke();
        ctx.globalAlpha = 1;
    }
}
