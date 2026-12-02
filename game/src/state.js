// Spooner Switch state machine: screens, rounds, scoring, hints and the round timer.
// Pure logic — no DOM here, so the same rules drive the live game and the screenshot scenes.
import {
  BASE_POINTS,
  BEST_SCORE_KEY,
  HINT_PENALTY,
  MAX_ATTEMPTS,
  MAX_TIME_BONUS,
  ROUNDS_PER_GAME,
  ROUND_SECONDS,
  WRONG_GUESS_PENALTY,
  rankForScore,
} from './config.js';
import { compareGuess, phraseWords, shuffledPairs } from './words.js';

export const SCREEN_START = 'start';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

/** A fresh round for one pair: guesses, hints and points tracked per round. */
export function newRound(pair) {
  return {
    pair,
    attempts: 0,
    hints: 0,
    status: 'playing', // 'playing' | 'solved' | 'revealed'
    points: 0,
    guesses: [], // { text, wordOk } per wrong guess, newest last
    hintText: '',
  };
}

/** A fresh game state holding `roundPairs` in play order. */
export function newGameState(roundPairs, best = 0) {
  return {
    screen: SCREEN_PLAY,
    rounds: roundPairs.map(newRound),
    roundIndex: 0,
    score: 0,
    streak: 0,
    timeLeft: ROUND_SECONDS,
    best,
  };
}

/** Start screen state (no game in progress yet). */
export function newStartState(best = 0) {
  return {
    screen: SCREEN_START,
    rounds: [],
    roundIndex: 0,
    score: 0,
    streak: 0,
    timeLeft: ROUND_SECONDS,
    best,
  };
}

/** The round currently being played. */
export function currentRound(state) {
  return state.rounds[state.roundIndex];
}

/** Points for solving now: base, minus penalties, plus the time bonus (seconds left, capped) — never more than 100 a round, so a perfect game is 800. */
export function pointsForSolve(round, timeLeft) {
  const earned = BASE_POINTS
    - WRONG_GUESS_PENALTY * round.attempts
    - HINT_PENALTY * round.hints
    + Math.min(timeLeft, MAX_TIME_BONUS);
  return Math.min(BASE_POINTS, Math.max(0, earned));
}

/**
 * Judge one guess. Returns 'correct', 'wrong', 'revealed' (third wrong guess ends the round),
 * 'empty' (nothing typed) or 'done' (round already over).
 */
export function submitGuess(state, rawText) {
  const round = currentRound(state);
  if (!round || round.status !== 'playing') return { outcome: 'done' };
  if (phraseWords(rawText).length === 0) return { outcome: 'empty' };
  const { correct, wordOk } = compareGuess(rawText, round.pair.real);
  if (correct) {
    round.status = 'solved';
    round.points = pointsForSolve(round, state.timeLeft);
    state.score += round.points;
    state.streak += 1;
    return { outcome: 'correct', wordOk, points: round.points };
  }
  round.attempts += 1;
  round.guesses.push({ text: rawText.trim(), wordOk });
  if (round.attempts >= MAX_ATTEMPTS) {
    round.status = 'revealed';
    round.points = 0;
    state.streak = 0;
    return { outcome: 'revealed', wordOk };
  }
  return { outcome: 'wrong', wordOk };
}

/**
 * Reveal the first letter of every word the player has not guessed right yet.
 * Each hint costs points; a hint after the round is over does nothing.
 */
export function useHint(state) {
  const round = currentRound(state);
  if (!round || round.status !== 'playing') return null;
  const realWords = phraseWords(round.pair.real);
  const lastGuess = round.guesses.length > 0 ? round.guesses[round.guesses.length - 1] : null;
  const parts = realWords.map((word, index) => {
    const known = lastGuess && lastGuess.wordOk[index];
    return known ? `Word ${index + 1} is "${word}"` : `Word ${index + 1} starts with ${word[0].toUpperCase()}…`;
  });
  round.hints += 1;
  round.hintText = parts.join(' · ');
  return round.hintText;
}

/** One second of the round timer. Returns 'timeout' when the round runs out of time. */
export function tickSecond(state) {
  if (state.screen !== SCREEN_PLAY) return null;
  const round = currentRound(state);
  if (!round || round.status !== 'playing') return null;
  state.timeLeft -= 1;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    round.status = 'revealed';
    round.points = 0;
    state.streak = 0;
    return 'timeout';
  }
  return null;
}

/**
 * Move on after a round ends: next round, or the end screen when the last round is done.
 * Returns true when the game is over.
 */
export function advanceRound(state) {
  if (state.roundIndex + 1 >= state.rounds.length) {
    state.screen = SCREEN_END;
    if (state.score > state.best) state.best = state.score;
    return true;
  }
  state.roundIndex += 1;
  state.timeLeft = ROUND_SECONDS;
  return false;
}

/** Rank title and blurb for the final score. */
export function finalRank(state) {
  return rankForScore(state.score);
}

/** Best score saved in the browser, 0 when none was ever saved. */
export function loadBestScore() {
  try {
    return Number(window.localStorage.getItem(BEST_SCORE_KEY)) || 0;
  } catch {
    return 0;
  }
}

/** Persist the best score (best effort — private mode may refuse storage). */
export function saveBestScore(score) {
  try {
    window.localStorage.setItem(BEST_SCORE_KEY, String(score));
  } catch {
    // Storage unavailable: the game still plays, the best score just is not kept.
  }
}

/** Deal a new game: 8 pairs drawn at random from the full list. */
export function dealGame(best = 0) {
  return newGameState(shuffledPairs().slice(0, ROUNDS_PER_GAME), best);
}
