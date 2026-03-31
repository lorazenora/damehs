/**
 * DAMEHS — Main Entry Point
 * Wires all engine subsystems, registers every scene, defines the complete
 * game flow from title screen through victory, and starts the engine.
 */

// Engine
import Engine from './engine/Engine.js';
import SceneManager from './engine/SceneManager.js';
import InputManager from './engine/InputManager.js';
import AudioManager from './engine/AudioManager.js';
import EventBus from './engine/EventBus.js';

// Scenes
import TitleScene from './scenes/TitleScene.js';
import GameModeScene from './scenes/GameModeScene.js';
import BossRushScene from './scenes/BossRushScene.js';
import CreditsScene from './scenes/CreditsScene.js';
import CustomizeScene from './scenes/CustomizeScene.js';
import StoryScene from './scenes/StoryScene.js';
import TutorialScene from './scenes/TutorialScene.js';
import WizardScene from './scenes/WizardScene.js';
import BossScene from './scenes/BossScene.js';
import VictoryScene from './scenes/VictoryScene.js';
import GameOverScene from './scenes/GameOverScene.js';

// Art
import Backgrounds from './art/Backgrounds.js';

const SAVE_KEY = 'damehs-progress-v1';
const SAVEABLE_SCENES = new Set([
    'storyIntro',
    'tutorial',
    'wizard',
    'storyPreBoss1',
    'boss1',
    'storyPostBoss1',
    'storyPreBoss2',
    'boss2',
    'storyPostBoss2',
    'storyPreBoss3',
    'boss3',
    'storyPostBoss3',
    'storyPreBoss4',
    'boss4',
    'storyPostBoss4',
    'storyPreFinalBoss',
    'boss5',
    'storyEnding',
    'victory',
]);

function loadSavedProgress() {
    try {
        const raw = window.localStorage.getItem(SAVE_KEY);
        if (!raw) return null;

        const parsed = JSON.parse(raw);
        if (!parsed || parsed.version !== 1) return null;
        return parsed;
    } catch (error) {
        console.warn('[DAMEHS] Failed to load saved progress:', error);
        return null;
    }
}

function persistProgress(engine) {
    try {
        const payload = {
            version: 1,
            checkpointScene: engine.savedCheckpointScene || null,
            gameMode: engine.gameMode || 'normal',
            unlockedHats: Array.isArray(engine.unlockedHats) ? engine.unlockedHats : [],
            equippedHat: engine.equippedHat ?? null,
            equippedColor: engine.equippedColor || 'blue',
            pendingUnlockToast: engine.pendingUnlockToast || null,
        };

        window.localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
        engine.hasProgressSave = Boolean(payload.checkpointScene);
    } catch (error) {
        console.warn('[DAMEHS] Failed to save progress:', error);
    }
}

/* ================================================================== */
/*  Boot                                                               */
/* ================================================================== */

// Start game after fonts load, or after 3 seconds (whichever comes first)
function boot() {
    if (window.__DAMEHS_BOOTED) return;
    window.__DAMEHS_BOOTED = true;
    console.log('[DAMEHS] Booting game...');

    try {
    // ── 1. Core engine ──────────────────────────────────────────────
    const engine = new Engine();
    const savedProgress = loadSavedProgress();

    engine.gameMode = savedProgress?.gameMode || 'normal';
    engine.unlockedHats = Array.isArray(savedProgress?.unlockedHats) ? savedProgress.unlockedHats : [];
    engine.equippedHat = savedProgress?.equippedHat ?? null;
    engine.equippedColor = savedProgress?.equippedColor || 'blue';
    engine.pendingUnlockToast = savedProgress?.pendingUnlockToast || null;
    engine.savedCheckpointScene = SAVEABLE_SCENES.has(savedProgress?.checkpointScene)
        ? savedProgress.checkpointScene
        : null;
    engine.hasProgressSave = Boolean(engine.savedCheckpointScene);

    // ── 2. Subsystems ───────────────────────────────────────────────
    const input  = new InputManager();
    const audio  = new AudioManager();
    const events = new EventBus();

    // ── 3. Scene manager (needs engine reference) ───────────────────
    const sceneManager = new SceneManager(engine);

    // ── 4. Wire subsystems into engine ──────────────────────────────
    engine.setSubsystems({ sceneManager, input, audio, events });

    // ── 5. Register all scenes ──────────────────────────────────────

    // Title
    sceneManager.register('title', new TitleScene(engine));
    sceneManager.register('gameMode', new GameModeScene(engine));
    sceneManager.register('bossRush', new BossRushScene(engine));
    sceneManager.register('credits', new CreditsScene(engine));
    sceneManager.register('customize', new CustomizeScene(engine));

    // Story: opening
    sceneManager.register('storyIntro', new StoryScene(engine));

    // Tutorial (armless combat)
    sceneManager.register('tutorial', new TutorialScene(engine));

    // Wizard (arm-giving ceremony)
    sceneManager.register('wizard', new WizardScene(engine));

    // Pre-boss story beats
    sceneManager.register('storyPreBoss1', new StoryScene(engine));
    sceneManager.register('storyPreBoss2', new StoryScene(engine));
    sceneManager.register('storyPreBoss3', new StoryScene(engine));
    sceneManager.register('storyPreBoss4', new StoryScene(engine));
    sceneManager.register('storyPreFinalBoss', new StoryScene(engine));

    // Boss encounters
    sceneManager.register('boss1', new BossScene(engine));
    sceneManager.register('boss2', new BossScene(engine));
    sceneManager.register('boss3', new BossScene(engine));
    sceneManager.register('boss4', new BossScene(engine));
    sceneManager.register('boss5', new BossScene(engine));

    // Post-boss story beats
    sceneManager.register('storyPostBoss1', new StoryScene(engine));
    sceneManager.register('storyPostBoss2', new StoryScene(engine));
    sceneManager.register('storyPostBoss3', new StoryScene(engine));
    sceneManager.register('storyPostBoss4', new StoryScene(engine));

    // Story: ending
    sceneManager.register('storyEnding', new StoryScene(engine));

    // Victory & Game Over
    sceneManager.register('victory', new VictoryScene(engine));
    sceneManager.register('gameOver', new GameOverScene(engine));

    // ── 6. Game flow — scene transition wiring ──────────────────────
    //
    //  title -> storyIntro -> tutorial -> wizard
    //    -> storyPreBoss1 -> boss1 -> storyPostBoss1
    //    -> storyPreBoss2 -> boss2 -> storyPostBoss2
    //    -> storyPreBoss3 -> boss3 -> storyPostBoss3
    //    -> storyPreBoss4 -> boss4 -> storyPostBoss4
    //    -> storyPreFinalBoss -> boss5 -> storyEnding -> victory
    //
    //  Any boss can lead to gameOver on player death.
    //  gameOver offers retry (back to the boss that killed you).

    // Helper: transition that passes data to the next scene's enter()
    function flowTo(fromScene, toScene, enterData) {
        sceneManager.onTransition(fromScene, toScene, () => {
            // enterData is merged into whatever switchTo already passes
        });
        // The actual data is passed at switchTo time; we configure scenes
        // so each one knows where to go next via its enter() data.
    }

    // ── 7. Configure story scene enter-data ─────────────────────────
    //
    // StoryScene.enter(data) expects:
    //   { scriptKey, nextScene, background? }
    //
    // We use onTransition callbacks to inject the right data at each hop.

    const storyFlow = [
        { from: 'title',       to: 'storyIntro',        data: { scriptKey: 'opening',       nextScene: 'tutorial',          background: Backgrounds.drawVillage } },
        { from: 'gameMode',    to: 'storyIntro',        data: { scriptKey: 'opening',       nextScene: 'tutorial',          background: Backgrounds.drawVillage } },
        { from: 'tutorial',    to: 'wizard',             data: null },
        { from: 'wizard',      to: 'storyPreBoss1',     data: { scriptKey: 'preBoss1',      nextScene: 'boss1',             background: Backgrounds.drawGoblinLair } },
        { from: 'boss1',       to: 'storyPostBoss1',    data: { scriptKey: 'postBoss1',     nextScene: 'storyPreBoss2',     background: Backgrounds.drawGoblinLair } },
        { from: 'storyPostBoss1', to: 'storyPreBoss2',  data: { scriptKey: 'preBoss2',      nextScene: 'boss2',             background: Backgrounds.drawCowboyDesert } },
        { from: 'boss2',       to: 'storyPostBoss2',    data: { scriptKey: 'postBoss2',     nextScene: 'storyPreBoss3',     background: Backgrounds.drawCowboyDesert } },
        { from: 'storyPostBoss2', to: 'storyPreBoss3',  data: { scriptKey: 'preBoss3',      nextScene: 'boss3',             background: Backgrounds.drawStormZone } },
        { from: 'boss3',       to: 'storyPostBoss3',    data: { scriptKey: 'postBoss3',     nextScene: 'storyPreBoss4',     background: Backgrounds.drawStormZone } },
        { from: 'storyPostBoss3', to: 'storyPreBoss4',  data: { scriptKey: 'preBoss4',      nextScene: 'boss4',             background: Backgrounds.drawTechLab } },
        { from: 'boss4',       to: 'storyPostBoss4',    data: { scriptKey: 'postBoss4',     nextScene: 'storyPreFinalBoss', background: Backgrounds.drawTechLab } },
        { from: 'storyPostBoss4', to: 'storyPreFinalBoss', data: { scriptKey: 'preFinalBoss', nextScene: 'boss5',           background: Backgrounds.drawBrainFortress } },
        { from: 'boss5',       to: 'storyEnding',       data: { scriptKey: 'ending',        nextScene: 'victory',           background: Backgrounds.drawVillage } },
    ];

    // Wire each story-scene transition so switchTo passes the right data
    for (const { from, to, data } of storyFlow) {
        if (data) {
            sceneManager.onTransition(from, to, () => {
                // The scene's enter() is called by SceneManager.switchTo with
                // whatever data was passed. We override switchTo calls from the
                // originating scenes to inject the correct story/flow data.
            });
        }
    }

    // ── 8. Configure boss scenes ────────────────────────────────────
    const bossConfigs = {
        boss1: {
            bossId: 'goblin',
            bossName: 'Goblin King',
            bossSubtitle: 'THE GOBLIN KING',
            backgroundFn: Backgrounds.drawGoblinLair,
            nextScene: 'storyPostBoss1',
        },
        boss2: {
            bossId: 'cowboy',
            bossName: 'The Cowboy',
            bossSubtitle: 'FASTEST DRAW IN THE BLOB-WEST',
            backgroundFn: Backgrounds.drawCowboyDesert,
            nextScene: 'storyPostBoss2',
        },
        boss3: {
            bossId: 'rainCloud',
            bossName: 'Storm Cloud',
            bossSubtitle: 'THUNDEROUS FURY',
            backgroundFn: Backgrounds.drawStormZone,
            nextScene: 'storyPostBoss3',
        },
        boss4: {
            bossId: 'computer',
            bossName: 'The Computer',
            bossSubtitle: 'SYSTEM OVERRIDE',
            backgroundFn: Backgrounds.drawTechLab,
            nextScene: 'storyPostBoss4',
        },
        boss5: {
            bossId: 'evilBrain',
            bossName: 'MEGALON',
            bossSubtitle: 'SUPREME INTELLECT',
            backgroundFn: Backgrounds.drawBrainFortress,
            nextScene: 'storyEnding',
        },
    };

    // ── 9. Master switchScene helper ────────────────────────────────
    //
    // Wraps sceneManager.switchTo so every scene gets the data it needs
    // based on the game-flow configuration above.  Scenes call
    // engine.sceneManager.switchTo(name) and this helper enriches the
    // call with the proper enter-data.

    const originalSwitchTo = sceneManager.switchTo.bind(sceneManager);

    sceneManager.switchTo = function (name, extraData) {
        let data = extraData || {};

        // Inject story-scene flow data
        const storyEntry =
            storyFlow.find((s) => s.to === name && s.from === sceneManager.currentName) ||
            storyFlow.find((s) => s.to === name);
        if (storyEntry && storyEntry.data) {
            data = { ...storyEntry.data, ...data };
        }

        // Inject boss-scene config data
        if (bossConfigs[name]) {
            data = { ...bossConfigs[name], ...data };
        }

        // Game-over: remember which boss to retry
        if (name === 'gameOver') {
            data.retryScene = sceneManager.currentName;
        }

        // Retry from game-over: re-enter the boss with its config
        if (data.retryScene && bossConfigs[data.retryScene]) {
            // Will be used by GameOverScene when the player chooses "retry"
        }

        const menuScenes = new Set(['title', 'gameMode', 'bossRush', 'credits']);
        if (engine.audio) {
            if (menuScenes.has(name)) {
                engine.audio.playMusic('menu');
            } else {
                engine.audio.stopMusic(0.25);
            }
        }

        if (SAVEABLE_SCENES.has(name)) {
            engine.savedCheckpointScene = name;
        }

        originalSwitchTo(name, data);
        persistProgress(engine);
    };

    // ── 10. Game-over / retry flow ──────────────────────────────────
    //
    // When a boss scene detects player death it should call:
    //   engine.sceneManager.switchTo('gameOver')
    //
    // GameOverScene receives { retryScene } and on "retry" calls:
    //   engine.sceneManager.switchTo(retryScene)
    //
    // which re-injects the boss config automatically.

    // ── 11. Audio autoplay-policy unlock ────────────────────────────
    const unlockAudio = () => {
        audio.ensureContext();
    };
    window.addEventListener('click', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
    window.addEventListener('pagehide', () => persistProgress(engine));
    window.addEventListener('beforeunload', () => persistProgress(engine));

    // ── 12. Hide loading screen, show game ──────────────────────────
    const loadingEl = document.getElementById('loading-screen');
    if (loadingEl) {
        loadingEl.style.display = 'none';
    }

    const gameContainer = document.getElementById('game-container');
    if (gameContainer) {
        gameContainer.style.display = 'block';
    }

    // ── 13. Kick off ────────────────────────────────────────────────
    sceneManager.switchTo('title');
    engine.start();
    persistProgress(engine);

    // Expose for debugging in dev console
    if (typeof window !== 'undefined') {
        window.__DAMEHS = { engine, sceneManager, input, audio, events };
    }

    console.log('[DAMEHS] Game started successfully!');

    } catch (err) {
        console.error('[DAMEHS] Boot failed:', err);
        // Show error on screen
        const errDiv = document.createElement('div');
        errDiv.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);color:#E63946;font-family:monospace;font-size:16px;text-align:center;z-index:9999;background:#1A0A2E;padding:40px;border:2px solid #E63946;border-radius:12px;max-width:80%';
        errDiv.innerHTML = '<h2>DAMEHS Boot Error</h2><pre style="color:#FFD700;margin-top:16px;text-align:left;white-space:pre-wrap">' + err.message + '\n\n' + err.stack + '</pre>';
        document.body.appendChild(errDiv);
    }
}

// Boot on fonts ready OR after timeout (whichever first)
document.fonts.ready.then(boot).catch(boot);
setTimeout(boot, 3000);
