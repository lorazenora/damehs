/**
 * Base Scene class for DAMEHS.
 * All game scenes should extend this class and override methods as needed.
 */
export default class Scene {
  /**
   * @param {object} engine - Reference to the game engine.
   */
  constructor(engine) {
    this.engine = engine;
  }

  /**
   * Called when this scene becomes the active scene.
   * @param {*} data - Optional data passed from the previous scene or switchTo call.
   */
  enter(data) {}

  /**
   * Called when leaving this scene (before the next scene's enter).
   */
  exit() {}

  /**
   * Update game logic for this scene.
   * @param {number} dt - Delta time in seconds since the last frame.
   */
  update(dt) {}

  /**
   * Render this scene.
   * @param {{ bg: CanvasRenderingContext2D, particles: CanvasRenderingContext2D, entities: CanvasRenderingContext2D, fx: CanvasRenderingContext2D, ui: CanvasRenderingContext2D }} layers - Named canvas rendering contexts.
   */
  draw(layers) {}
}
