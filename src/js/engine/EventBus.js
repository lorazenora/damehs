// Event name constants
export const PLAYER_HIT = 'player:hit';
export const PLAYER_DEATH = 'player:death';
export const PLAYER_ATTACK = 'player:attack';
export const BOSS_HIT = 'boss:hit';
export const BOSS_DEFEAT = 'boss:defeat';
export const HEALTH_CHANGE = 'health:change';
export const SCENE_CHANGE = 'scene:change';
export const DIALOGUE_START = 'dialogue:start';
export const DIALOGUE_END = 'dialogue:end';
export const WIZARD_POWER = 'wizard:power';
export const GAME_OVER = 'game:over';
export const VICTORY = 'victory';

class EventBus {
    constructor() {
        this.listeners = {};
    }

    on(event, callback) {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }
        this.listeners[event].push(callback);
    }

    off(event, callback) {
        if (!this.listeners[event]) return;
        this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
    }

    emit(event, data) {
        if (!this.listeners[event]) return;
        // Iterate over a copy in case a listener removes itself (e.g. once)
        const callbacks = [...this.listeners[event]];
        for (const callback of callbacks) {
            callback(data);
        }
    }

    once(event, callback) {
        const wrapper = (data) => {
            this.off(event, wrapper);
            callback(data);
        };
        this.on(event, wrapper);
    }
}

export default EventBus;
