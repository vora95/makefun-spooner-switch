// Spooner Switch rendering: every screen as DOM, built from state alone.
// The start screen teaches the twist, the play screen shows the muddle, the clue,
// the feedback and the timer, and the end screen shows the score, the rank and the recap.
import { ROUND_SECONDS } from './config.js';
import { SCREEN_END, SCREEN_PLAY, SCREEN_START, currentRound, finalRank } from './state.js';
import { phraseWords } from './words.js';

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** One word as a row of letter tiles. */
function tileWord(word) {
  const tiles = [...word].map((letter) => `<span class="tile">${escapeHtml(letter)}</span>`).join('');
  return `<span class="tile-word">${tiles}</span>`;
}

/** A whole phrase as tile words, upper-cased like a puzzle board. */
function tilePhrase(phrase) {
  return phrase
    .toUpperCase()
    .split(' ')
    .filter((word) => word !== '')
    .map(tileWord)
    .join('');
}

function headerBar(state) {
  const round = currentRound(state);
  const total = state.rounds.length;
  return `<header class="topbar">
    <div class="topbar-item">ROUND <strong>${state.roundIndex + 1} / ${total}</strong></div>
    <div class="topbar-item">SCORE <strong>${state.score}</strong></div>
    <div class="topbar-item">STREAK <strong>${state.streak} 🔥</strong></div>
  </header>`;
}

function timerBar(state) {
  const pct = Math.max(0, Math.round((state.timeLeft / ROUND_SECONDS) * 100));
  const low = state.timeLeft <= 10 ? ' low' : '';
  return `<div class="timer${low}" role="timer" aria-label="${state.timeLeft} seconds left">
    <div class="timer-fill" id="timer-fill" style="width:${pct}%"></div>
    <span class="timer-text" id="timer-text">${state.timeLeft}s</span>
  </div>`;
}

function feedbackHtml(round) {
  if (round.guesses.length === 0 && round.hintText === '') return '';
  const last = round.guesses[round.guesses.length - 1];
  let out = '';
  if (last) {
    const words = phraseWords(last.text);
    const chips = words.map((word, index) => {
      const ok = last.wordOk[index];
      return `<span class="chip ${ok ? 'chip-ok' : 'chip-bad'}">${escapeHtml(word)} ${ok ? '✓' : '✗'}</span>`;
    }).join('');
    const rightCount = last.wordOk.filter(Boolean).length;
    const total = last.wordOk.length;
    const message = rightCount === 0
      ? 'No word right yet — swap both first sounds back!'
      : rightCount === total
        ? 'So close — check the word count!'
        : `${rightCount} of ${total} words right — the other sound still needs swapping.`;
    out += `<div class="feedback"><div class="chips">${chips}</div><p class="feedback-msg">${message}</p></div>`;
  }
  if (round.hintText !== '') {
    out += `<p class="hint-line">💡 Hint: ${escapeHtml(round.hintText)}</p>`;
  }
  return out;
}

function roundEndHtml(round) {
  if (round.status === 'solved') {
    return `<div class="round-end solved">🎉 Correct! <strong>${escapeHtml(round.pair.real)}</strong> — +${round.points} points</div>
    <button id="next-btn" class="btn btn-primary">Next round →</button>`;
  }
  if (round.status === 'revealed') {
    return `<div class="round-end revealed">⏰ The answer was <strong>${escapeHtml(round.pair.real)}</strong> — 0 points this round.</div>
    <button id="next-btn" class="btn btn-primary">Next round →</button>`;
  }
  return '';
}

function renderStart(root, state) {
  root.innerHTML = `<section class="screen start-screen">
    <p class="kicker">A WORD GAME OF TANGLED TONGUES</p>
    <h1 class="title">SPOONER<br>SWITCH</h1>
    <p class="tagline">Two words swapped their first sounds. <strong>Swap them back.</strong></p>
    <div class="howto">
      <h2>HOW TO PLAY</h2>
      <ol>
        <li><strong>Read the muddle.</strong> The phrase on the tiles has its first sounds swapped.</li>
        <li><strong>Untangle it.</strong> Type the real phrase the clue describes — 3 tries, 45 seconds a round.</li>
        <li><strong>Score big.</strong> Up to 100 points a round — minus 25 per wrong guess and 15 per hint, plus up to 20 for speed.</li>
      </ol>
      <div class="example">
        <span class="example-label">EXAMPLE</span>
        <span class="example-muddle">SHAKE A TOWER</span>
        <span class="example-arrow">→</span>
        <span class="example-real">TAKE A SHOWER</span>
      </div>
      <p class="controls">⌨️ Type your answer + Enter &nbsp;·&nbsp; 🖱️ Click Check, Hint or Next &nbsp;·&nbsp; 8 rounds per game</p>
    </div>
    <button id="start-btn" class="btn btn-primary btn-big">▶ Start swapping</button>
    <p class="best">${state.best > 0 ? `Best score: <strong>${state.best} / 800</strong>` : 'No best score yet — be the first Spooner Supreme!'}</p>
  </section>`;
}

function renderPlay(root, state) {
  const round = currentRound(state);
  const pair = round.pair;
  const attemptsLeft = 3 - round.attempts;
  const dots = [0, 1, 2].map((index) => `<span class="dot ${index < attemptsLeft ? 'dot-left' : 'dot-used'}">${index < attemptsLeft ? '●' : '○'}</span>`).join('');
  const playing = round.status === 'playing';
  root.innerHTML = `<section class="screen play-screen">
    ${headerBar(state)}
    ${timerBar(state)}
    <p class="clue-label">CLUE</p>
    <p class="clue">${escapeHtml(pair.clue)}</p>
    <div class="muddle" aria-label="Muddled phrase">${tilePhrase(pair.muddle)}</div>
    <p class="muddle-caption">↑ the muddled phrase — swap the first sounds back</p>
    <div class="guess-row">
      <input id="guess-input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"
        placeholder="Type the real phrase…" ${playing ? '' : 'disabled'} aria-label="Your answer">
      <button id="check-btn" class="btn btn-primary" ${playing ? '' : 'disabled'}>Check ✓</button>
      <button id="hint-btn" class="btn btn-ghost" ${playing ? '' : 'disabled'}>Hint 💡 (−15)</button>
    </div>
    <p class="attempts">Tries left: ${dots} &nbsp;·&nbsp; Wrong guess −25 &nbsp;·&nbsp; Hint −15</p>
    ${feedbackHtml(round)}
    ${roundEndHtml(round)}
  </section>`;
}

function renderEnd(root, state) {
  const rank = finalRank(state);
  const rows = state.rounds.map((round, index) => {
    const mark = round.status === 'solved' ? '✓' : '✗';
    const cls = round.status === 'solved' ? 'row-solved' : 'row-missed';
    return `<tr class="${cls}">
      <td>${index + 1}</td>
      <td>${escapeHtml(round.pair.muddle.toUpperCase())}</td>
      <td>→</td>
      <td>${escapeHtml(round.pair.real)}</td>
      <td>${mark} ${round.points}</td>
    </tr>`;
  }).join('');
  root.innerHTML = `<section class="screen end-screen">
    <p class="kicker">GAME OVER — 8 ROUNDS DONE</p>
    <h1 class="title title-small">SPOONER SWITCH</h1>
    <p class="final-score">TOTAL SCORE <strong>${state.score} / 800</strong></p>
    <p class="rank">🏆 ${rank.title}</p>
    <p class="rank-blurb">${rank.blurb}</p>
    <table class="recap">
      <thead><tr><th>#</th><th>Muddle</th><th></th><th>Answer</th><th>Points</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <button id="again-btn" class="btn btn-primary btn-big">↻ Play again</button>
    <p class="best">${state.best > 0 ? `Best score: <strong>${state.best} / 800</strong>` : ''}</p>
  </section>`;
}

/** Render the whole screen for the current state. */
export function renderApp(root, state) {
  if (state.screen === SCREEN_START) renderStart(root, state);
  else if (state.screen === SCREEN_PLAY) renderPlay(root, state);
  else if (state.screen === SCREEN_END) renderEnd(root, state);
}

/** Update only the timer bar and number, so the guess input never loses focus. */
export function updateTimer(state) {
  const fill = document.getElementById('timer-fill');
  const text = document.getElementById('timer-text');
  if (fill) fill.style.width = `${Math.max(0, Math.round((state.timeLeft / ROUND_SECONDS) * 100))}%`;
  if (text) text.textContent = `${state.timeLeft}s`;
  const timer = document.querySelector('.timer');
  if (timer) timer.classList.toggle('low', state.timeLeft <= 10);
}
