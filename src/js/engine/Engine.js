/**
 * DAMEHS Core Game Engine
 * Manages the game loop, canvas layers, viewport scaling, and subsystem references.
 */

const CANVAS_IDS = ['bg-canvas', 'particle-canvas', 'entity-canvas', 'fx-canvas', 'ui-canvas'];
const LAYER_KEYS = ['bg', 'particles', 'entities', 'fx', 'ui'];
const MAX_DT = 50; // ms — clamp to prevent spiral of death

class Engine {
    static WIDTH = 800;
    static HEIGHT = 600;

    constructor() {
        // Resolve canvases and their 2D contexts
        this.layers = {};
        CANVAS_IDS.forEach((id, i) => {
            const canvas = document.getElementById(id);
            if (!canvas) {
                throw new Error(`Canvas element not found: #${id}`);
            }
            canvas.width = Engine.WIDTH;
            canvas.height = Engine.HEIGHT;
            this.layers[LAYER_KEYS[i]] = canvas.getContext('2d');
        });

        // Subsystem references (assigned via setSubsystems or individually)
        this.sceneManager = null;
        this.input = null;
        this.audio = null;
        this.events = null;

        // Loop state
        this._running = false;
        this._paused = false;
        this._rafId = null;
        this._lastTime = 0;

        // FPS tracking
        this.fps = 0;
        this._frameCount = 0;
        this._fpsAccumulator = 0;

        // Viewport scaling
        this._container = document.getElementById('game-container');
        this._onResize = this._handleResize.bind(this);
        window.addEventListener('resize', this._onResize);
        this._handleResize();
    }

    /* ------------------------------------------------------------------ */
    /*  Subsystem wiring                                                  */
    /* ------------------------------------------------------------------ */

    /**
     * Convenience method to wire up all subsystems at once.
     */
    setSubsystems({ sceneManager, input, audio, events } = {}) {
        if (sceneManager !== undefined) this.sceneManager = sceneManager;
        if (input !== undefined) this.input = input;
        if (audio !== undefined) this.audio = audio;
        if (events !== undefined) this.events = events;
    }

    /* ------------------------------------------------------------------ */
    /*  Game loop                                                         */
    /* ------------------------------------------------------------------ */

    start() {
        if (this._running) return;
        this._running = true;
        this._paused = false;
        this._lastTime = performance.now();
        this._rafId = requestAnimationFrame(this._tick.bind(this));
    }

    stop() {
        this._running = false;
        this._paused = false;
        if (this._rafId !== null) {
            cancelAnimationFrame(this._rafId);
            this._rafId = null;
        }
    }

    pause() {
        if (!this._running) return;
        this._paused = true;
    }

    resume() {
        if (!this._running || !this._paused) return;
        this._paused = false;
        this._lastTime = performance.now(); // avoid large dt spike after unpause
    }

    /** @private */
    _tick(now) {
        if (!this._running) return;
        this._rafId = requestAnimationFrame(this._tick.bind(this));

        // Delta time in seconds, clamped
        let dtMs = now - this._lastTime;
        if (dtMs > MAX_DT) dtMs = MAX_DT;
        this._lastTime = now;
        const dt = dtMs / 1000;

        // FPS counter
        this._frameCount++;
        this._fpsAccumulator += dtMs;
        if (this._fpsAccumulator >= 1000) {
            this.fps = this._frameCount;
            this._frameCount = 0;
            this._fpsAccumulator -= 1000;
        }

        if (this._paused) return;

        // Promote input press buffer before scene update
        if (this.input && this.input.update) {
            this.input.update();
        }

        // Update
        if (this.sceneManager && this.sceneManager.update) {
            this.sceneManager.update(dt);
        }

        // Draw
        if (this.sceneManager && this.sceneManager.draw) {
            this.sceneManager.draw(this.layers);
        }
    }

    /* ------------------------------------------------------------------ */
    /*  Viewport scaling                                                  */
    /* ------------------------------------------------------------------ */

    /** @private */
    _handleResize() {
        if (!this._container) return;

        const windowW = window.innerWidth;
        const windowH = window.innerHeight;
        const scale = Math.min(windowW / Engine.WIDTH, windowH / Engine.HEIGHT);

        this._container.style.transformOrigin = '0 0';
        this._container.style.transform = `scale(${scale})`;
        this._container.style.width = `${Engine.WIDTH}px`;
        this._container.style.height = `${Engine.HEIGHT}px`;

        // Center the container if there is leftover space
        const scaledW = Engine.WIDTH * scale;
        const scaledH = Engine.HEIGHT * scale;
        this._container.style.marginLeft = `${(windowW - scaledW) / 2}px`;
        this._container.style.marginTop = `${(windowH - scaledH) / 2}px`;
    }

    /* ------------------------------------------------------------------ */
    /*  Cleanup                                                           */
    /* ------------------------------------------------------------------ */

    destroy() {
        this.stop();
        window.removeEventListener('resize', this._onResize);
    }
}

export default Engine;
