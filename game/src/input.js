// Spooner Switch input: keyboard and buttons, wired fresh after every render.
// Nothing here knows the rules — it only turns gestures into callbacks main.js owns.
export function onEnterKey(input, callback) {
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      callback();
    }
  });
}

export function onClick(element, callback) {
  if (!element) return;
  element.addEventListener('click', (event) => {
    event.preventDefault();
    callback();
  });
}

/**
 * Wire the play screen: Enter or Check submits, Hint reveals a letter,
 * Next moves on once the round is over. Returns the guess input element.
 */
export function wirePlayScreen(root, callbacks) {
  const input = root.querySelector('#guess-input');
  const check = root.querySelector('#check-btn');
  const hint = root.querySelector('#hint-btn');
  const next = root.querySelector('#next-btn');
  const submit = () => callbacks.onSubmit(input ? input.value : '');
  if (input) {
    onEnterKey(input, submit);
    input.focus();
  }
  onClick(check, submit);
  onClick(hint, () => callbacks.onHint());
  onClick(next, () => callbacks.onNext());
  return input;
}

/** Wire the start screen: Start begins a game (Enter is handled by main.js's single app-level key). */
export function wireStartScreen(root, callbacks) {
  const start = root.querySelector('#start-btn');
  onClick(start, () => callbacks.onStart());
}

/** Wire the end screen: Play Again deals a fresh game (Enter is handled by main.js's single app-level key). */
export function wireEndScreen(root, callbacks) {
  const again = root.querySelector('#again-btn');
  onClick(again, () => callbacks.onAgain());
}
