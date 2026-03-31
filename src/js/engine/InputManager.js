/**
 * InputManager - Tracks keyboard input for the DAMEHS game engine.
 * Provides current-frame press detection (rising edge) and held-key state.
 */

const Keys = Object.freeze({
    LEFT:    'move:left',
    RIGHT:   'move:right',
    UP:      'menu:up',
    DOWN:    'menu:down',
    JUMP:    'move:jump',
    ATTACK:  'combat:attack',
    CONFIRM: 'ui:confirm',
    PAUSE:   'ui:pause',
});

const KEY_BINDINGS = Object.freeze({
    [Keys.LEFT]: ['ArrowLeft', 'a', 'A', 'KeyA'],
    [Keys.RIGHT]: ['ArrowRight', 'd', 'D', 'KeyD'],
    [Keys.UP]: ['ArrowUp', 'w', 'W', 'KeyW'],
    [Keys.DOWN]: ['ArrowDown', 's', 'S', 'KeyS'],
    [Keys.JUMP]: [' ', 'Space', 'Spacebar', 'KeyW', 'ArrowUp'],
    [Keys.ATTACK]: ['f', 'F', 'KeyF', 'Enter', 'NumpadEnter'],
    [Keys.CONFIRM]: ['Enter', 'NumpadEnter'],
    [Keys.PAUSE]: ['Escape'],
});

const GAME_KEYS = new Set(
    Object.values(KEY_BINDINGS).flat()
);

class InputManager {
    constructor() {
        /** Keys currently held down */
        this._held = new Set();

        /** Keys pressed this frame (rising edge) */
        this._justPressed = new Set();

        /** Keys that arrived since the last update() call (buffer) */
        this._pressedBuffer = new Set();

        this._onKeyDown = this._onKeyDown.bind(this);
        this._onKeyUp = this._onKeyUp.bind(this);

        window.addEventListener('keydown', this._onKeyDown);
        window.addEventListener('keyup', this._onKeyUp);
    }

    // ---- event handlers ----

    _onKeyDown(e) {
        const tokens = this._getEventTokens(e);
        if (tokens.some((token) => GAME_KEYS.has(token))) {
            e.preventDefault();
        }

        const isNewPress = tokens.every((token) => !this._held.has(token));
        if (isNewPress) {
            tokens.forEach((token) => this._pressedBuffer.add(token));
        }
        tokens.forEach((token) => this._held.add(token));
    }

    _onKeyUp(e) {
        const tokens = this._getEventTokens(e);
        if (tokens.some((token) => GAME_KEYS.has(token))) {
            e.preventDefault();
        }

        tokens.forEach((token) => this._held.delete(token));
    }

    // ---- public API ----

    /**
     * Returns true if the key is currently held down.
     * @param {string} key - A KeyboardEvent.key value (use Keys constants).
     */
    isDown(key) {
        const bindings = KEY_BINDINGS[key] || [key];
        return bindings.some((binding) => this._held.has(binding));
    }

    /**
     * Returns true if the key was first pressed this frame (rising edge).
     * @param {string} key - A KeyboardEvent.key value (use Keys constants).
     */
    wasPressed(key) {
        const bindings = KEY_BINDINGS[key] || [key];
        return bindings.some((binding) => this._justPressed.has(binding));
    }

    /**
     * Call once per frame to promote the press buffer and reset the
     * previous frame's just-pressed set.
     */
    update() {
        this._justPressed = this._pressedBuffer;
        this._pressedBuffer = new Set();
    }

    /**
     * Remove all event listeners. Call when the game shuts down.
     */
    destroy() {
        window.removeEventListener('keydown', this._onKeyDown);
        window.removeEventListener('keyup', this._onKeyUp);
        this._held.clear();
        this._justPressed.clear();
        this._pressedBuffer.clear();
    }

    _getEventTokens(e) {
        return [...new Set([e.key, e.code].filter(Boolean))];
    }
}

export { Keys };
export default InputManager;
