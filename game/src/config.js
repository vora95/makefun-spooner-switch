// Spooner Switch tuning: one small game, eight rounds, forty-five seconds a round.
export const ROUNDS_PER_GAME = 8;
export const ROUND_SECONDS = 45;
export const MAX_ATTEMPTS = 3;
export const BASE_POINTS = 100;
export const WRONG_GUESS_PENALTY = 25;
export const HINT_PENALTY = 15;
export const MAX_TIME_BONUS = 20;
export const REVEAL_PAUSE_MS = 1500;
export const BEST_SCORE_KEY = 'spooner-switch-best';

/** Rank titles for the end screen, by total score out of 800. */
export const RANKS = [
  { min: 800, title: 'Spooner Supreme', blurb: 'A perfect game — every sound swapped back!' },
  { min: 600, title: 'Spooner Sleuth', blurb: 'A sharp ear for tangled tongues.' },
  { min: 400, title: 'Sound Swapper', blurb: 'You untangle most muddles. Keep swapping!' },
  { min: 0, title: 'Muddled Mind', blurb: 'The sounds got the better of you this time.' },
];

/** Title for a total score. */
export function rankForScore(score) {
  for (const rank of RANKS) {
    if (score >= rank.min) return rank;
  }
  return RANKS[RANKS.length - 1];
}
