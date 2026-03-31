/**
 * AudioManager - Procedural sound effect engine using Web Audio API
 * All sounds are synthesized on the fly using oscillators and noise generators.
 */
class AudioManager {
    constructor() {
        this.context = null;
        this.masterGain = null;
        this.volume = 0.82;
        this.initialized = false;
        this.currentMusic = null;
        this.currentMusicCleanup = null;
    }

    /**
     * Lazily initialize AudioContext on first user interaction
     * to comply with browser autoplay policies.
     */
    ensureContext() {
        if (!this.context) {
            this.context = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.context.createGain();
            this.masterGain.gain.value = this.volume;
            this.masterGain.connect(this.context.destination);
            this.initialized = true;
        }
        if (this.context.state === 'suspended') {
            this.context.resume();
        }
    }

    /**
     * Set master volume (0 to 1).
     */
    setVolume(value) {
        this.volume = Math.max(0, Math.min(1, value));
        if (this.masterGain) {
            this.masterGain.gain.value = this.volume;
        }
    }

    /**
     * Create a white noise buffer source.
     */
    _createNoise(duration) {
        const sampleRate = this.context.sampleRate;
        const length = sampleRate * duration;
        const buffer = this.context.createBuffer(1, length, sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        const source = this.context.createBufferSource();
        source.buffer = buffer;
        return source;
    }

    /**
     * Play a named sound effect.
     */
    play(soundName) {
        this.ensureContext();
        const now = this.context.currentTime;

        const handler = this._sounds[soundName];
        if (handler) {
            handler.call(this, now);
        }
    }

    playMusic(trackName) {
        this.ensureContext();
        if (this.currentMusic === trackName) return;

        this.stopMusic(0.2);

        const handler = this._musicTracks[trackName];
        if (!handler) return;

        this.currentMusic = trackName;
        this.currentMusicCleanup = handler.call(this, this.context.currentTime);
    }

    stopMusic(fadeDuration = 0.35) {
        if (!this.currentMusicCleanup) {
            this.currentMusic = null;
            return;
        }

        const cleanup = this.currentMusicCleanup;
        this.currentMusic = null;
        this.currentMusicCleanup = null;
        cleanup(Math.max(0.05, fadeDuration));
    }

    get _sounds() {
        return {
            // Short impact sound: square wave, quick pitch drop 400->100hz, 100ms
            hit: (now) => {
                const osc = this.context.createOscillator();
                const gain = this.context.createGain();
                osc.type = 'square';
                osc.frequency.setValueAtTime(400, now);
                osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
                gain.gain.setValueAtTime(0.4, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
                osc.connect(gain);
                gain.connect(this.masterGain);
                osc.start(now);
                osc.stop(now + 0.1);
            },

            // Ouch sound: triangle wave, pitch 300->200, 150ms
            playerHit: (now) => {
                const osc = this.context.createOscillator();
                const gain = this.context.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(300, now);
                osc.frequency.exponentialRampToValueAtTime(200, now + 0.15);
                gain.gain.setValueAtTime(0.4, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
                osc.connect(gain);
                gain.connect(this.masterGain);
                osc.start(now);
                osc.stop(now + 0.15);
            },

            // Whoosh: noise burst filtered, 100ms
            swordSwing: (now) => {
                const noise = this._createNoise(0.1);
                const filter = this.context.createBiquadFilter();
                const gain = this.context.createGain();
                filter.type = 'bandpass';
                filter.frequency.setValueAtTime(1000, now);
                filter.frequency.exponentialRampToValueAtTime(3000, now + 0.1);
                filter.Q.value = 1.5;
                gain.gain.setValueAtTime(0.3, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
                noise.connect(filter);
                filter.connect(gain);
                gain.connect(this.masterGain);
                noise.start(now);
                noise.stop(now + 0.1);
            },

            // Metallic clash: sawtooth 800hz + square 1200hz, short decay
            swordHit: (now) => {
                const osc1 = this.context.createOscillator();
                const osc2 = this.context.createOscillator();
                const gain = this.context.createGain();
                osc1.type = 'sawtooth';
                osc1.frequency.value = 800;
                osc2.type = 'square';
                osc2.frequency.value = 1200;
                gain.gain.setValueAtTime(0.3, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
                osc1.connect(gain);
                osc2.connect(gain);
                gain.connect(this.masterGain);
                osc1.start(now);
                osc2.start(now);
                osc1.stop(now + 0.08);
                osc2.stop(now + 0.08);
            },

            // Epic explosion: noise + low sine sweep, 500ms
            bossDefeat: (now) => {
                // Noise explosion layer
                const noise = this._createNoise(0.5);
                const noiseGain = this.context.createGain();
                const noiseFilter = this.context.createBiquadFilter();
                noiseFilter.type = 'lowpass';
                noiseFilter.frequency.setValueAtTime(4000, now);
                noiseFilter.frequency.exponentialRampToValueAtTime(200, now + 0.5);
                noiseGain.gain.setValueAtTime(0.5, now);
                noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
                noise.connect(noiseFilter);
                noiseFilter.connect(noiseGain);
                noiseGain.connect(this.masterGain);
                noise.start(now);
                noise.stop(now + 0.5);

                // Low sine sweep layer
                const osc = this.context.createOscillator();
                const oscGain = this.context.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(150, now);
                osc.frequency.exponentialRampToValueAtTime(30, now + 0.5);
                oscGain.gain.setValueAtTime(0.5, now);
                oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
                osc.connect(oscGain);
                oscGain.connect(this.masterGain);
                osc.start(now);
                osc.stop(now + 0.5);
            },

            // Sparkle up: sine wave, pitch sweep 400->800, 200ms
            heal: (now) => {
                const osc = this.context.createOscillator();
                const gain = this.context.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(400, now);
                osc.frequency.exponentialRampToValueAtTime(800, now + 0.2);
                gain.gain.setValueAtTime(0.3, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
                osc.connect(gain);
                gain.connect(this.masterGain);
                osc.start(now);
                osc.stop(now + 0.2);
            },

            // Blip: square wave 600hz, 50ms
            menuSelect: (now) => {
                const osc = this.context.createOscillator();
                const gain = this.context.createGain();
                osc.type = 'square';
                osc.frequency.value = 600;
                gain.gain.setValueAtTime(0.2, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
                osc.connect(gain);
                gain.connect(this.masterGain);
                osc.start(now);
                osc.stop(now + 0.05);
            },

            // Higher blip: square 800hz, 80ms
            menuConfirm: (now) => {
                const osc = this.context.createOscillator();
                const gain = this.context.createGain();
                osc.type = 'square';
                osc.frequency.value = 800;
                gain.gain.setValueAtTime(0.2, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
                osc.connect(gain);
                gain.connect(this.masterGain);
                osc.start(now);
                osc.stop(now + 0.08);
            },

            // Typewriter tick: tiny noise burst, 20ms
            dialogue: (now) => {
                const noise = this._createNoise(0.02);
                const filter = this.context.createBiquadFilter();
                const gain = this.context.createGain();
                filter.type = 'highpass';
                filter.frequency.value = 2000;
                gain.gain.setValueAtTime(0.15, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
                noise.connect(filter);
                filter.connect(gain);
                gain.connect(this.masterGain);
                noise.start(now);
                noise.stop(now + 0.02);
            },

            // Magical shimmer: sine wave with vibrato, 600ms
            wizardMagic: (now) => {
                const osc = this.context.createOscillator();
                const vibrato = this.context.createOscillator();
                const vibratoGain = this.context.createGain();
                const gain = this.context.createGain();

                osc.type = 'sine';
                osc.frequency.setValueAtTime(500, now);
                osc.frequency.exponentialRampToValueAtTime(900, now + 0.6);

                // Vibrato: LFO modulating the main oscillator frequency
                vibrato.type = 'sine';
                vibrato.frequency.value = 12;
                vibratoGain.gain.value = 30;
                vibrato.connect(vibratoGain);
                vibratoGain.connect(osc.frequency);

                gain.gain.setValueAtTime(0.3, now);
                gain.gain.setValueAtTime(0.3, now + 0.3);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

                osc.connect(gain);
                gain.connect(this.masterGain);
                vibrato.start(now);
                osc.start(now);
                osc.stop(now + 0.6);
                vibrato.stop(now + 0.6);
            },

            // Thunder crack: noise with bandpass filter sweep, 400ms
            lightning: (now) => {
                const noise = this._createNoise(0.4);
                const filter = this.context.createBiquadFilter();
                const gain = this.context.createGain();
                filter.type = 'bandpass';
                filter.frequency.setValueAtTime(5000, now);
                filter.frequency.exponentialRampToValueAtTime(100, now + 0.4);
                filter.Q.value = 2;
                gain.gain.setValueAtTime(0.5, now);
                gain.gain.setValueAtTime(0.5, now + 0.05);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
                noise.connect(filter);
                filter.connect(gain);
                gain.connect(this.masterGain);
                noise.start(now);
                noise.stop(now + 0.4);
            },

            // Weird brain zap: sine 200->600 with tremolo, 300ms
            iqProjectile: (now) => {
                const osc = this.context.createOscillator();
                const tremolo = this.context.createOscillator();
                const tremoloGain = this.context.createGain();
                const gain = this.context.createGain();

                osc.type = 'sine';
                osc.frequency.setValueAtTime(200, now);
                osc.frequency.exponentialRampToValueAtTime(600, now + 0.3);

                // Tremolo: LFO modulating amplitude
                tremolo.type = 'sine';
                tremolo.frequency.value = 20;
                tremoloGain.gain.value = 0.15;
                tremolo.connect(tremoloGain);
                tremoloGain.connect(gain.gain);

                gain.gain.setValueAtTime(0.3, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

                osc.connect(gain);
                gain.connect(this.masterGain);
                tremolo.start(now);
                osc.start(now);
                osc.stop(now + 0.3);
                tremolo.stop(now + 0.3);
            },

            // Sad descending: triangle 400->100, 800ms
            death: (now) => {
                const osc = this.context.createOscillator();
                const gain = this.context.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(400, now);
                osc.frequency.exponentialRampToValueAtTime(100, now + 0.8);
                gain.gain.setValueAtTime(0.4, now);
                gain.gain.setValueAtTime(0.4, now + 0.4);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
                osc.connect(gain);
                gain.connect(this.masterGain);
                osc.start(now);
                osc.stop(now + 0.8);
            },

            // Triumphant fanfare: sequence of sine notes C E G C5, each 200ms
            victory: (now) => {
                // C4=261.63, E4=329.63, G4=392.00, C5=523.25
                const notes = [261.63, 329.63, 392.00, 523.25];
                notes.forEach((freq, i) => {
                    const osc = this.context.createOscillator();
                    const gain = this.context.createGain();
                    const start = now + i * 0.2;
                    osc.type = 'sine';
                    osc.frequency.value = freq;
                    gain.gain.setValueAtTime(0.3, start);
                    gain.gain.setValueAtTime(0.3, start + 0.15);
                    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
                    osc.connect(gain);
                    gain.connect(this.masterGain);
                    osc.start(start);
                    osc.stop(start + 0.2);
                });
            },

            // Heart break: square 500->200, 200ms
            heartLoss: (now) => {
                const osc = this.context.createOscillator();
                const gain = this.context.createGain();
                osc.type = 'square';
                osc.frequency.setValueAtTime(500, now);
                osc.frequency.exponentialRampToValueAtTime(200, now + 0.2);
                gain.gain.setValueAtTime(0.3, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
                osc.connect(gain);
                gain.connect(this.masterGain);
                osc.start(now);
                osc.stop(now + 0.2);
            },
        };
    }

    get _musicTracks() {
        return {
            menu: (now) => {
                const nodes = [];
                const createPad = (type, frequency, gainValue) => {
                    const osc = this.context.createOscillator();
                    const gain = this.context.createGain();
                    osc.type = type;
                    osc.frequency.setValueAtTime(frequency, now);
                    gain.gain.setValueAtTime(gainValue, now);
                    osc.connect(gain);
                    gain.connect(this.masterGain);
                    osc.start(now);
                    nodes.push({ osc, gain });
                    return { osc, gain };
                };

                const pad1 = createPad('sine', 392.0, 0.022);
                const pad2 = createPad('sine', 523.25, 0.016);
                const pad3 = createPad('triangle', 659.25, 0.01);

                const wobble = this.context.createOscillator();
                const wobbleGain = this.context.createGain();
                wobble.type = 'sine';
                wobble.frequency.value = 0.08;
                wobbleGain.gain.value = 3;
                wobble.connect(wobbleGain);
                wobbleGain.connect(pad1.osc.frequency);
                wobbleGain.connect(pad2.osc.frequency);
                wobbleGain.connect(pad3.osc.frequency);
                wobble.start(now);
                nodes.push({ osc: wobble, gain: null });

                const shimmer = () => {
                    const start = this.context.currentTime + 0.02;
                    const notes = [
                        523.25, 659.25, 783.99, 880.0,
                        783.99, 659.25, 587.33, 659.25,
                        698.46, 783.99, 659.25, 523.25
                    ];
                    notes.forEach((freq, index) => {
                        const osc = this.context.createOscillator();
                        const gain = this.context.createGain();
                        const noteStart = start + index * 0.48;
                        osc.type = index % 2 === 0 ? 'sine' : 'triangle';
                        osc.frequency.setValueAtTime(freq, noteStart);
                        gain.gain.setValueAtTime(0.0001, noteStart);
                        gain.gain.exponentialRampToValueAtTime(0.05, noteStart + 0.09);
                        gain.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.42);
                        osc.connect(gain);
                        gain.connect(this.masterGain);
                        osc.start(noteStart);
                        osc.stop(noteStart + 0.42);
                    });
                };

                shimmer();
                const intervalId = window.setInterval(shimmer, 6200);

                return (fadeDuration = 0.35) => {
                    window.clearInterval(intervalId);
                    const stopTime = this.context.currentTime + fadeDuration;
                    nodes.forEach(({ osc, gain }) => {
                        if (gain) {
                            const currentGain = Math.max(gain.gain.value, 0.0001);
                            gain.gain.cancelScheduledValues(this.context.currentTime);
                            gain.gain.setValueAtTime(currentGain, this.context.currentTime);
                            gain.gain.exponentialRampToValueAtTime(0.0001, stopTime);
                        }
                        osc.stop(stopTime);
                    });
                };
            },
        };
    }
}

export default AudioManager;
