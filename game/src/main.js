// Entry point for ASHCLOCK: wires DOM rendering, keyboard/mouse controls, audio, ?shot= staging, and window.__game.
import { createAudioEngine } from './audio.js';
import { getDailySeedNumber } from './config.js';
import { createGameEngine } from './engine.js';
import { renderApp } from './render.js';
import { normalizeSeed, randomSeedNumber } from './seed.js';
import { stageShot } from './shots.js';

const rootEl = document.getElementById('app');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = params.get('seed');

const initialSeed = seedParam ? normalizeSeed(seedParam) : getDailySeedNumber();
const isDaily = !seedParam;
const engine = createGameEngine(initialSeed, isDaily);
const audio = createAudioEngine();

if (shotName) {
  stageShot(shotName, engine);
}

function render() {
  renderApp(rootEl, engine.getSnapshot(), audio.isMuted());
}

function playFeedbackSound(result) {
  if (!result) return;
  if (result.type === 'invalid' || result.type === 'rule_missed') audio.playInvalid();
  else if (result.type === 'cursed') audio.playCurseBell();
  else if (result.type === 'rewound') audio.playRewind();
  else if (result.type === 'hour_cleared') {
    if (result.unlockedCheckpoint) audio.playCheckpoint();
    else audio.playSafe();
  } else if (result.type === 'safe') audio.playSafe();
  else if (result.type === 'victory' || result.type === 'defeat') audio.playDawn();
}

function handleAction(action) {
  let result = null;
  if (action === 'start-play') result = engine.startPlay();
  else if (action === 'open-rules') result = engine.openRules();
  else if (action === 'close-rules') result = engine.closeRules();
  else if (action === 'submit-word') result = engine.submitWord();
  else if (action === 'clear-draft') result = engine.clearDraft();
  else if (action === 'complete-rewind') result = engine.completeRewind();
  else if (action === 'replay-seed') result = engine.reset(engine.getSnapshot().seed, engine.getSnapshot().isDaily);
  else if (action === 'daily-seed') result = engine.reset(getDailySeedNumber(), true);
  else if (action === 'random-seed') result = engine.reset(randomSeedNumber(), false);
  else if (action === 'toggle-mute') {
    audio.toggleMute();
  }
  playFeedbackSound(result);
  render();
}

rootEl.addEventListener('click', (event) => {
  const keyBtn = event.target.closest('[data-key]');
  if (keyBtn) {
    const key = keyBtn.dataset.key;
    if (key === 'ENTER') {
      playFeedbackSound(engine.submitWord());
    } else if (key === 'BACK') {
      audio.playTap();
      engine.backspace();
    } else {
      audio.playTap();
      engine.typeLetter(key);
    }
    render();
    return;
  }

  const actionBtn = event.target.closest('[data-action]');
  if (actionBtn) {
    handleAction(actionBtn.dataset.action);
  }
});

window.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const snap = engine.getSnapshot();
  const key = event.key;

  if (key === 'Escape') {
    event.preventDefault();
    if (snap.screen === 'rules') engine.closeRules();
    else if (snap.screen === 'play') engine.openRules();
    render();
    return;
  }

  if (snap.screen === 'rules') {
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      handleAction('start-play');
    }
    return;
  }

  if (snap.screen === 'rewind') {
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      handleAction('complete-rewind');
    }
    return;
  }

  if (snap.screen !== 'play') return;

  if (/^[a-zA-Z]$/.test(key)) {
    event.preventDefault();
    audio.playTap();
    engine.typeLetter(key);
    render();
  } else if (key === 'Backspace') {
    event.preventDefault();
    audio.playTap();
    engine.backspace();
    render();
  } else if (key === 'Enter') {
    event.preventDefault();
    playFeedbackSound(engine.submitWord());
    render();
  }
});

// Expose live state and helpers for automated playtesting.
window.__game = {
  getState: () => engine.getSnapshot(),
  submitWord: (word) => {
    const res = engine.submitWord(word);
    render();
    return res;
  },
  completeRewind: () => {
    const res = engine.completeRewind();
    render();
    return res;
  },
  startPlay: () => {
    const res = engine.startPlay();
    render();
    return res;
  },
  reset: (seed, daily = false) => {
    const res = engine.reset(seed, daily);
    render();
    return res;
  },
  stageShot: (name) => {
    stageShot(name, engine);
    render();
  },
};

render();
