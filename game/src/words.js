// Spooner Switch word data: every pair is a real spoonerism. `real` is the true phrase,
// `muddle` is the same phrase with the first sounds of two words swapped, and `clue`
// hints at the meaning of the real phrase. Both sides are genuine English words.
export const PAIRS = [
  // EASY — short, everyday phrases.
  { real: 'butterfly', muddle: 'flutter by', clue: 'An insect with pretty wings', level: 'easy' },
  { real: 'hot dog', muddle: 'dot hog', clue: 'A sausage in a bun', level: 'easy' },
  { real: 'top hat', muddle: 'hop tat', clue: 'A tall formal hat', level: 'easy' },
  { real: 'fast car', muddle: 'cast far', clue: 'A speedy vehicle', level: 'easy' },
  { real: 'black cat', muddle: 'clack bat', clue: 'A dark feline, said to bring luck', level: 'easy' },
  { real: 'cowboy', muddle: 'bow coy', clue: 'He rides a horse on the range', level: 'easy' },
  { real: 'moonlight', muddle: 'loon might', clue: 'Light from the moon', level: 'easy' },
  { real: 'sunflower', muddle: 'fun slower', clue: 'A tall yellow flower that follows the sun', level: 'easy' },
  { real: 'fireman', muddle: 'mire fan', clue: 'He puts out fires', level: 'easy' },
  { real: 'postman', muddle: 'most pan', clue: 'He delivers your letters', level: 'easy' },
  { real: 'doorbell', muddle: 'boor dell', clue: 'Ring it when you visit', level: 'easy' },
  { real: 'football', muddle: 'boot fall', clue: 'A game played with a ball and feet', level: 'easy' },
  // MEDIUM — longer phrases, trickier swaps.
  { real: 'jelly beans', muddle: 'belly jeans', clue: 'Small colourful sweets', level: 'medium' },
  { real: 'light a fire', muddle: 'fight a liar', clue: 'Strike a match and warm up', level: 'medium' },
  { real: 'save the whales', muddle: 'wave the sails', clue: 'Protect the ocean giants', level: 'medium' },
  { real: 'take a shower', muddle: 'shake a tower', clue: 'Get clean under running water', level: 'medium' },
  { real: 'a pack of lies', muddle: 'a lack of pies', clue: 'Nothing but untruths', level: 'medium' },
  { real: 'a blushing crow', muddle: 'a crushing blow', clue: 'A shy black bird', level: 'medium' },
  { real: 'a dear old Queen', muddle: 'a queer old Dean', clue: 'A beloved royal lady', level: 'medium' },
  { real: 'sons of toil', muddle: 'tons of soil', clue: 'Children of hard workers', level: 'medium' },
  { real: 'a well-oiled bicycle', muddle: 'a well-boiled icicle', clue: 'A smooth-running two-wheeler', level: 'medium' },
  { real: 'ease my tears', muddle: 'tease my ears', clue: 'Comfort me when I cry', level: 'medium' },
  { real: 'pouring with rain', muddle: 'roaring with pain', clue: 'It is coming down hard outside', level: 'medium' },
  { real: 'a cozy little nook', muddle: 'a nosy little cook', clue: 'A snug corner to curl up in', level: 'medium' },
];

/** Lower-case, collapse whitespace, and drop a leading "a " so "a pack of lies" matches "pack of lies". */
export function normalizeAnswer(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z' -]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^a\s+/, '');
}

/** Split a normalized phrase into its words. */
export function phraseWords(text) {
  const clean = normalizeAnswer(text);
  return clean === '' ? [] : clean.split(' ');
}

/**
 * Compare a guess against the real phrase word by word.
 * Returns { correct, wordOk } where wordOk[i] says whether guess word i matches real word i.
 */
export function compareGuess(guess, real) {
  const guessWords = phraseWords(guess);
  const realWords = phraseWords(real);
  const wordOk = realWords.map((word, index) => guessWords[index] === word);
  return { correct: guessWords.length === realWords.length && wordOk.every(Boolean), wordOk };
}

/** Fisher-Yates shuffle of a copy; `random` defaults to Math.random so tests can seed it. */
export function shuffledPairs(random = Math.random) {
  const copy = PAIRS.slice();
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const pick = Math.floor(random() * (index + 1));
    [copy[index], copy[pick]] = [copy[pick], copy[index]];
  }
  return copy;
}
