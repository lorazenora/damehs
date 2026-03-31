/**
 * SceneManager for DAMEHS.
 * Manages scene registration, transitions, and delegation of update/draw calls.
 */
export default class SceneManager {
  /**
   * @param {object} engine - Reference to the game engine (provides input, audio, events, etc.).
   */
  constructor(engine) {
    this.engine = engine;
    /** @type {Map<string, import('../scenes/Scene').default>} */
    this.scenes = new Map();
    /** @type {string|null} */
    this.currentName = null;
    /** @type {import('../scenes/Scene').default|null} */
    this.currentScene = null;
    /** @type {Map<string, function>} Keyed by "from->to" */
    this._transitionCallbacks = new Map();
  }

  /**
   * Register a scene under a given name.
   * The engine reference is passed to the scene so it can access engine.input, engine.audio, etc.
   * @param {string} name - Unique name for the scene.
   * @param {import('../scenes/Scene').default} scene - A Scene instance.
   * @returns {this} For chaining.
   */
  register(name, scene) {
    scene.engine = this.engine;
    this.scenes.set(name, scene);
    return this;
  }

  /**
   * Transition from the current scene to the named scene.
   * Calls current.exit(), fires any registered transition callback, then calls next.enter(data).
   * @param {string} name - Name of the scene to switch to.
   * @param {*} [data] - Optional data to pass to the next scene's enter() method.
   */
  switchTo(name, data) {
    const next = this.scenes.get(name);
    if (!next) {
      throw new Error(`SceneManager: no scene registered as "${name}"`);
    }

    const fromName = this.currentName;

    if (this.currentScene) {
      this.currentScene.exit();
    }

    // Fire transition callback if one was registered for this pair
    const key = `${fromName}->${name}`;
    const callback = this._transitionCallbacks.get(key);
    if (callback) {
      callback(fromName, name);
    }

    this.currentName = name;
    this.currentScene = next;
    this.currentScene.enter(data);
  }

  /**
   * Delegate update to the current active scene.
   * @param {number} dt - Delta time in seconds.
   */
  update(dt) {
    if (this.currentScene) {
      this.currentScene.update(dt);
    }
  }

  /**
   * Delegate draw to the current active scene.
   * @param {{ bg: CanvasRenderingContext2D, particles: CanvasRenderingContext2D, entities: CanvasRenderingContext2D, fx: CanvasRenderingContext2D, ui: CanvasRenderingContext2D }} layers
   */
  draw(layers) {
    if (this.currentScene) {
      this.currentScene.draw(layers);
    }
  }

  /**
   * Register a callback to fire during a specific scene transition.
   * @param {string} fromName - Name of the scene being left (or null for initial).
   * @param {string} toName - Name of the scene being entered.
   * @param {function(string, string): void} callback - Called with (fromName, toName) during the transition.
   * @returns {this} For chaining.
   */
  onTransition(fromName, toName, callback) {
    const key = `${fromName}->${toName}`;
    this._transitionCallbacks.set(key, callback);
    return this;
  }
}
