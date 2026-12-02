# Spooner Switch — a word game of tangled tongues

[![make.fun bounty](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/vora95/makefun-spooner-switch/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/vora95/makefun-spooner-switch/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Two words swapped their first sounds. **Swap them back.**

Spooner Switch is a small, complete word game built for the
[make.fun bounty "Build a Word Game People Want to Play"](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).
It runs in desktop Chrome from static files — no install, no network, no build step.

## The twist

A **spoonerism**: the first sounds of two words trade places and a new phrase appears.
The game shows you the muddled phrase and a clue to the real one — you type the phrase
back, sounds un-swapped.

- Muddle `SHAKE A TOWER` → answer `TAKE A SHOWER`
- Muddle `BELLY JEANS` → answer `JELLY BEANS`
- Muddle `FIGHT A LIAR` → answer `LIGHT A FIRE`

## How to play

1. **Read the muddle.** The phrase on the letter tiles has its first sounds swapped.
2. **Untangle it.** Type the real phrase the clue describes. You get 3 tries and
   45 seconds per round. After a wrong guess, each word is marked ✓ or ✗ so you can
   see exactly which sound is still tangled.
3. **Score big.** Up to 100 points per round (100 base, −25 per wrong guess, −15 per
   hint, plus up to 20 bonus points for speed). 8 rounds per game, 800 points max.
4. **Hint** reveals the first letter of every word you have not got right yet.
   Finish with a rank: Muddled Mind, Sound Swapper, Spooner Sleuth — or a perfect
   800 for Spooner Supreme.

Controls: type your answer and press **Enter** (or click **Check**), **Hint** for a
letter, **Next** to move on. Best score is kept in your browser.

## Run it

Serve `game/` with any static server and open `index.html`:

```sh
python3 -m http.server --directory game 8080
# open http://localhost:8080
```

Screenshot scenes (frozen, deterministic states for captures):

- `?shot=start` — title screen with the how-to-play panel
- `?shot=play` — round 3 of 8 mid-game, with feedback and a hint on screen
- `?shot=end` — results screen, 640/800, rank Spooner Sleuth, full recap

## Files

- `game/index.html` — the page
- `game/src/words.js` — the 24 spoonerism pairs (real phrase, muddle, clue)
- `game/src/config.js` — rounds, timer, scoring constants and rank titles
- `game/src/state.js` — state machine, guessing, hints, scoring, timer
- `game/src/input.js` — keyboard and button wiring
- `game/src/render.js` — the start, play and end screens
- `game/src/shots.js` — deterministic `?shot=` scenes
- `game/src/main.js` — boot, timer loop and tiny WebAudio beeps (no audio files)
- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output` and
  writes `dossier.json` with the vendored make.fun library
- `screenshots/` — 1-start.jpg (cover), 2-play.jpg, 3-end.jpg

## License

MIT — see [LICENSE](LICENSE).
