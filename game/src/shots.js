// Deterministic screenshot scenes behind ?shot=start|play|end.
// Each scene builds the real game state (same state machine, same renderer as live play),
// frozen at one readable moment — no timer runs, no randomness, so every capture matches.
import { SCREEN_END } from './state.js';
import { PAIRS } from './words.js';
import { newGameState, newStartState, submitGuess, useHint } from './state.js';

function pairByReal(real) {
  return PAIRS.find((pair) => pair.real === real);
}

/** The start scene: title, tagline and the full how-to-play panel. */
function stageStart() {
  return newStartState(0);
}

/**
 * The play scene: round 3 of 8, score 200 from two perfect rounds, one wrong guess
 * already made ("jelly peas": word 1 right, word 2 wrong) and a hint on screen.
 */
function stagePlay() {
  const order = [
    'butterfly', 'hot dog', 'jelly beans', 'light a fire',
    'save the whales', 'take a shower', 'a pack of lies', 'a blushing crow',
  ].map(pairByReal);
  const state = newGameState(order, 0);
  // Rounds 1 and 2: solved perfectly, 100 points each.
  state.rounds[0].status = 'solved';
  state.rounds[0].points = 100;
  state.rounds[1].status = 'solved';
  state.rounds[1].points = 100;
  state.score = 200;
  state.streak = 2;
  state.roundIndex = 2;
  state.timeLeft = 32;
  submitGuess(state, 'jelly peas');
  useHint(state);
  return state;
}

/** The end scene: 640 of 800 points, rank "Spooner Sleuth", full 8-round recap. */
function stageEnd() {
  const order = [
    'butterfly', 'hot dog', 'top hat', 'fast car',
    'black cat', 'cowboy', 'moonlight', 'sunflower',
  ].map(pairByReal);
  const points = [100, 100, 80, 90, 60, 70, 60, 80];
  const state = newGameState(order, 640);
  state.rounds.forEach((round, index) => {
    round.status = 'solved';
    round.points = points[index];
  });
  state.score = 640;
  state.streak = 3;
  state.screen = SCREEN_END;
  return state;
}

/** Build the frozen state for a screenshot name (start, play or end; anything else is start). */
export function stageShot(name) {
  if (name === 'play') return stagePlay();
  if (name === 'end') return stageEnd();
  return stageStart();
}
