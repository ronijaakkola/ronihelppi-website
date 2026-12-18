// Focus moved by script (a dialog opening or closing) shows its ring only
// when the keyboard was the last input. iOS Safari otherwise rings an element
// focused by script right after a tap.
let keyboardUsed = false;

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', () => { keyboardUsed = true; }, true);
  document.addEventListener('pointerdown', () => { keyboardUsed = false; }, true);
}

export function focusByScript(el: HTMLElement) {
  el.focus({ focusVisible: keyboardUsed });
}
