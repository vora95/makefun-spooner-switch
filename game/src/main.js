// Spooner Switch boot: read ?shot=, render the screen, wire the buttons and run the timer.
// Live play ticks once a second; screenshot scenes (?shot=start|play|end) are frozen.
import { REVEAL_PAUSE_MS, ROUND_SECONDS } from './config.js';
import { wireEndScreen, wirePlayScreen, wireStartScreen } from './input.js';
import { renderApp, updateTimer } from './render.js';
import { stageShot } from './shots.js';
import {
  SCREEN_END,
  SCREEN_PLAY,
  SCREEN_START,
  advanceRound,
  currentRound,
  dealGame,
  loadBestScore,
  newStartState,
  saveBestScore,
  submitGuess,
  tickSecond,
  useHint,
} from './state.js';

const app = document.getElementById('app');
let state = newStartState(loadBestScore());
let timerId = null;
let revealId = null;
let audio = null;

/** Tiny beeps from an oscillator — no audio files, no network. Created on first gesture. */
function playTone(freq, ms, when = 0) {
  try {
    audio = audio ?? new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.12, audio.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + when + ms / 1000);
    osc.connect(gain).connect(audio.destination);
    osc.start(audio.currentTime + when);
    osc.stop(audio.currentTime + when + ms / 1000);
  } catch {
    // Sound is garnish: silence never stops the game.
  }
}

function playCorrect() {
  playTone(660, 120);
  playTone(880, 180, 0.12);
}

function playWrong() {
  playTone(180, 220);
}

function stopTimer() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
  if (revealId !== null) {
    clearTimeout(revealId);
    revealId = null;
  }
}

function startTimer() {
  stopTimer();
  timerId = setInterval(() => {
    if (tickSecond(state) === 'timeout') {
      playWrong();
      render();
      scheduleAdvance();
      return;
    }
    updateTimer(state);
  }, 1000);
}

/** After a round ends, move on by itself — the Next button does the same, sooner. */
function scheduleAdvance() {
  stopTimer();
  revealId = setTimeout(() => {
    revealId = null;
    advance();
  }, REVEAL_PAUSE_MS);
}

function advance() {
  stopTimer();
  const over = advanceRound(state);
  if (over) {
    saveBestScore(state.best);
  } else {
    state.timeLeft = ROUND_SECONDS;
    startTimer();
  }
  render();
}

function handleSubmit(text) {
  const result = submitGuess(state, text);
  if (result.outcome === 'empty') return;
  if (result.outcome === 'correct') {
    playCorrect();
    render();
    scheduleAdvance();
    return;
  }
  if (result.outcome === 'revealed') {
    playWrong();
    render();
    scheduleAdvance();
    return;
  }
  if (result.outcome === 'wrong') {
    playWrong();
    render();
  }
}

function startGame() {
  stopTimer();
  state = dealGame(loadBestScore());
  playTone(520, 90);
  startTimer();
  render();
}

function render() {
  renderApp(app, state);
  if (state.screen === SCREEN_START) {
    wireStartScreen(app, { onStart: startGame });
  } else if (state.screen === SCREEN_PLAY) {
    wirePlayScreen(app, {
      onSubmit: handleSubmit,
      onHint: () => {
        if (useHint(state) !== null) {
          playTone(440, 90);
          render();
        }
      },
      onNext: () => {
        if (currentRound(state).status !== 'playing') advance();
      },
    });
  } else if (state.screen === SCREEN_END) {
    wireEndScreen(app, {
      onAgain: () => {
        state = dealGame(loadBestScore());
        startTimer();
        render();
      },
    });
  }
}

// One app-level Enter key, installed once at boot: start on the title screen,
// play again on the end screen. (Per-render listeners on the #app container
// would pile up across renders and restart the game mid-round.)
app.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;
  if (event.target instanceof HTMLButtonElement) return; // the button's own click handles it
  if (state.screen === SCREEN_START) startGame();
  else if (state.screen === SCREEN_END) {
    state = dealGame(loadBestScore());
    startTimer();
    render();
  }
});

/** Screenshot scenes render frozen — no timer, no auto-advance, same pixels every run. */
function bootShot(name) {
  state = stageShot(name);
  render();
}

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) bootShot(shot);
else render();
