/** No text field: a gamepad can't type in the seed field, which is optional. */
const CONTROLS = ["button:not(:disabled)", "input[type=range]"]
  .map((selector) => `[data-menu] ${selector}`)
  .join();

type Control = HTMLButtonElement | HTMLInputElement;

const menuControls = (): Control[] => [...document.querySelectorAll<Control>(CONTROLS)];
const focusedControl = () => menuControls().find((control) => control === document.activeElement);

/** Moves the focus through the buttons and sliders of the open menu, in a loop. */
export function moveMenuFocus(move: number): void {
  const controls = menuControls();
  if (controls.length === 0) return;
  const current = controls.indexOf(document.activeElement as Control);
  const next = current < 0 ? 0 : (current + move + controls.length) % controls.length;
  controls[next]!.focus();
}

/** Moves the focused slider by one step, if there is one. */
export function adjustMenuFocus(change: number): void {
  const control = focusedControl();
  if (!(control instanceof HTMLInputElement)) return;
  const previous = control.value;
  if (change > 0) control.stepUp();
  else control.stepDown();
  // Like the mouse and the keyboard do.
  if (control.value !== previous) control.dispatchEvent(new Event("input", { bubbles: true }));
}

/** Presses the focused button of the open menu, or its first one. Does nothing on a slider. */
export function confirmMenu(): void {
  const control =
    focusedControl() ?? menuControls().find((other) => other instanceof HTMLButtonElement);
  if (control instanceof HTMLButtonElement) control.click();
}
