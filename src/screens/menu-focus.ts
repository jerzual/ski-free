/** Buttons only: a gamepad can't type in the seed field, which is optional. */
function menuButtons(): HTMLButtonElement[] {
  return [...document.querySelectorAll<HTMLButtonElement>("[data-menu] button:not(:disabled)")];
}

/** Moves the focus through the buttons of the open menu, in a loop. */
export function moveMenuFocus(move: number): void {
  const buttons = menuButtons();
  if (buttons.length === 0) return;
  const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
  const next = current < 0 ? 0 : (current + move + buttons.length) % buttons.length;
  buttons[next]!.focus();
}

/** Presses the focused button of the open menu, or its first one. */
export function confirmMenu(): void {
  const buttons = menuButtons();
  const focused = buttons.find((button) => button === document.activeElement);
  (focused ?? buttons[0])?.click();
}
