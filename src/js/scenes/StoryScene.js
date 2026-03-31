import Scene from './Scene.js';
import COLORS from '../art/Colors.js';
import Dialogue from '../systems/Dialogue.js';

const STORY_SCRIPTS = {
    'opening': [
        { speaker: '', text: 'In the peaceful valley of Blobton...' },
        { speaker: '', text: '...there lived the Damehs.' },
        { speaker: '', text: 'Small, round, and profoundly leggy.' },
        { speaker: '', text: 'They had no arms. No hands. Just vibes.' },
        { speaker: '', text: 'Life was good. Until...' },
        { speaker: '', text: 'MEGALON, the Evil Brain, declared war on Blobton!' },
        { speaker: 'Megalon', text: 'Your village is an insult to intelligence! I will DESTROY it!' },
        { speaker: 'Elder Blob', text: 'We need a hero! Someone brave! Someone strong!' },
        { speaker: 'Blip', text: '...did someone say lunch?' },
        { speaker: 'Elder Blob', text: 'Close enough. YOU will save us, Blip!' },
        { speaker: 'Blip', text: 'Wait, what?' }
    ],

    'preWizard': [
        { speaker: '', text: 'Blip ventured forth from Blobton, legs wobbling with determination.' },
        { speaker: '', text: 'After defeating the brain cells, a mysterious tower appeared...' },
        { speaker: 'Armsworth', text: 'HALT! I am Armsworth the Adequate!' },
        { speaker: 'Armsworth', text: 'I have waited my ENTIRE LIFE for someone like you!' },
        { speaker: 'Blip', text: 'Someone brave and heroic?' },
        { speaker: 'Armsworth', text: 'Someone with no arms.' },
        { speaker: 'Armsworth', text: 'You see, I know exactly ONE spell. Behold... ARM CONJURATION!' },
        { speaker: '', text: '\u2728 Blip received ARMS! \u2728' },
        { speaker: '', text: '\u2728 Blip received the ENCHANTED SWORD! \u2728' },
        { speaker: 'Blip', text: 'I... I can hold things now. This is the best day of my life.' },
        { speaker: 'Armsworth', text: 'Now go! Defeat Megalon\'s minions and save your village!' }
    ],

    'preBoss1': [
        { speaker: '', text: 'Deep in the goblin caves...' },
        { speaker: 'Goblin King', text: 'Who DARES enter my domain?!' },
        { speaker: 'Blip', text: 'I\'m Blip! I just got arms like five minutes ago!' },
        { speaker: 'Goblin King', text: '...I\'m going to pretend that made sense. PREPARE TO FIGHT!' }
    ],

    'postBoss1': [
        { speaker: '', text: 'The Goblin King has been defeated!' },
        { speaker: 'Blip', text: 'These arms are AMAZING. I can swing things AND wave!' }
    ],

    'preBoss2': [
        { speaker: '', text: 'The dusty desert stretched before Blip...' },
        { speaker: 'Cowboy', text: 'Well, well. A little blob wandered into the wrong town.' },
        { speaker: 'Blip', text: 'Nice hat! Is this a costume party?' },
        { speaker: 'Cowboy', text: 'This town ain\'t big enough for the both of us, partner.' }
    ],

    'postBoss2': [
        { speaker: '', text: 'The Cowboy has been defeated!' },
        { speaker: 'Blip', text: 'I wonder if I could pull off a cowboy hat...' }
    ],

    'preBoss3': [
        { speaker: '', text: 'Dark clouds gathered overhead...' },
        { speaker: 'Storm Cloud', text: '*RUMBLEEEE* YOU SHALL NOT PASS!' },
        { speaker: 'Blip', text: 'A talking cloud? That\'s a new one.' },
        { speaker: 'Storm Cloud', text: 'I AM THE FURY OF THE SKIES! PREPARE FOR THUNDER!' }
    ],

    'postBoss3': [
        { speaker: '', text: 'The storm has cleared!' },
        { speaker: 'Blip', text: 'Note to self: bring an umbrella next time.' }
    ],

    'preBoss4': [
        { speaker: '', text: 'A strange laboratory hummed with digital energy...' },
        { speaker: 'Computer Boss', text: 'SCANNING... THREAT LEVEL: PATHETICALLY LOW.' },
        { speaker: 'Blip', text: 'Hey! I have arms now, thank you very much!' },
        { speaker: 'Computer Boss', text: 'ERROR 404: MERCY NOT FOUND. INITIATING DELETION PROTOCOL.' }
    ],

    'postBoss4': [
        { speaker: '', text: 'The Computer has been shut down!' },
        { speaker: 'Blip', text: 'Have you tried turning yourself off and... never turning back on?' },
        { speaker: '', text: 'Only one challenge remains... Mount Cranium.' }
    ],

    'preFinalBoss': [
        { speaker: '', text: 'The fortress of Megalon loomed before Blip...' },
        { speaker: '', text: 'Walls of living brain tissue pulsed with dark energy.' },
        { speaker: 'Megalon', text: 'So. The armless blob got arms. How... quaint.' },
        { speaker: 'Blip', text: 'I\'m here to save Blobton, Megalon!' },
        { speaker: 'Megalon', text: 'Your village is a monument to stupidity. I will ERASE it from existence!' },
        { speaker: 'Megalon', text: 'My IQ is immeasurable. You cannot comprehend my power!' },
        { speaker: 'Blip', text: 'Maybe. But I\'ve got a magic sword and absolutely nothing to lose.' },
        { speaker: 'Megalon', text: 'Then PERISH, you magnificent little idiot!' }
    ],

    'ending': [
        { speaker: '', text: 'Megalon exploded in a burst of pure knowledge!' },
        { speaker: '', text: 'The dark energy lifted from the valley...' },
        { speaker: '', text: 'Blobton was saved!' },
        { speaker: 'Elder Blob', text: 'BLIP! You did it! You actually did it!' },
        { speaker: 'Blip', text: 'Was there ever any doubt?' },
        { speaker: 'Elder Blob', text: '...Yes. Enormous doubt.' },
        { speaker: 'Blip', text: 'Fair.' },
        { speaker: '', text: 'And so, Blip became the greatest hero Blobton had ever known.' },
        { speaker: '', text: 'A blob with legs, arms, and a very big sword.' },
        { speaker: '', text: 'THE END' },
        { speaker: '', text: 'Thanks for playing DAMEHS!' }
    ]
};

class StoryScene extends Scene {
    constructor(engine) {
        super(engine);
        this.dialogue = new Dialogue(engine);
        this.nextScene = null;
        this.background = null;
        this.time = 0;
        this.skipButton = null;
    }

    enter(data) {
        this.nextScene = data.nextScene || null;
        this.background = data.background || null;
        this.time = 0;
        this._mountSkipButton();

        const script = STORY_SCRIPTS[data.scriptKey];
        if (!script) {
            console.warn(`StoryScene: unknown script key "${data.scriptKey}"`);
            if (this.nextScene) {
                this.engine.sceneManager.switchTo(this.nextScene);
            }
            return;
        }

        this.dialogue.start(script, () => {
            if (this.nextScene) {
                this.engine.sceneManager.switchTo(this.nextScene);
            }
        });
    }

    exit() {
        this._removeSkipButton();
    }

    update(dt) {
        this.time += dt;
        this.dialogue.update(dt);
    }

    draw(layers) {
        // Clear all layers
        const W = 800, H = 600;
        layers.bg.clearRect(0, 0, W, H);
        layers.particles.clearRect(0, 0, W, H);
        layers.entities.clearRect(0, 0, W, H);
        layers.fx.clearRect(0, 0, W, H);
        layers.ui.clearRect(0, 0, W, H);

        if (this.background) {
            this.background(layers.bg, this.time);
        }

        this.dialogue.draw(layers.ui);
    }

    _skipScene() {
        if (this.nextScene) {
            this.engine.sceneManager.switchTo(this.nextScene);
        }
    }

    _mountSkipButton() {
        this._removeSkipButton();

        const container = document.getElementById('game-container');
        if (!container) return;

        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Skip';
        button.setAttribute('aria-label', 'Skip cutscene');
        button.style.cssText = [
            'position:absolute',
            'top:16px',
            'right:16px',
            'z-index:200',
            'padding:10px 14px',
            'border:2px solid #FFE082',
            'border-radius:999px',
            'background:rgba(24, 12, 48, 0.88)',
            'color:#FFF4C7',
            'font:12px "Press Start 2P", monospace',
            'cursor:pointer',
            'box-shadow:0 8px 24px rgba(0,0,0,0.28)'
        ].join(';');
        button.addEventListener('click', this._onSkipClick);

        this.skipButton = button;
        container.appendChild(button);
    }

    _removeSkipButton() {
        if (!this.skipButton) return;
        this.skipButton.removeEventListener('click', this._onSkipClick);
        this.skipButton.remove();
        this.skipButton = null;
    }

    _onSkipClick = () => {
        this._skipScene();
    };
}

export default StoryScene;
