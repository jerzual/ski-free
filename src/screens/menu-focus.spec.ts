import { beforeEach, expect, it, vi } from "vitest";
import { adjustMenuFocus, confirmMenu, moveMenuFocus } from "./menu-focus";

const focused = () => document.activeElement?.id;

beforeEach(() => {
  document.body.innerHTML = `
    <button id="pause"></button>
    <section data-menu><button id="a"></button><input id="seed" /><button id="b"></button></section>`;
});

it("loops through the buttons of the menu, and only those", () => {
  const visited = [1, 1, 1, -1].map((move) => {
    moveMenuFocus(move);
    return focused();
  });
  expect(visited).toEqual(["a", "b", "a", "b"]);
});

it("presses the focused button, or the first one", () => {
  const onClick = vi.fn((event: Event) => (event.target as Element).id);
  document.body.onclick = onClick;
  document.getElementById("pause")!.focus();
  confirmMenu();
  moveMenuFocus(-1);
  moveMenuFocus(1);
  confirmMenu();
  expect(onClick.mock.results.map(({ value }) => value)).toEqual(["a", "b"]);
});

it("does nothing without a menu", () => {
  document.body.innerHTML = "";
  moveMenuFocus(1);
  confirmMenu();
});

it("adjusts sliders, and tells the page", () => {
  document.body.innerHTML = `
    <section data-menu><input id="level" type="range" step="10" value="90" /><button></button></section>`;
  const values: string[] = [];
  document.body.oninput = (event) => values.push((event.target as HTMLInputElement).value);
  adjustMenuFocus(-1);
  moveMenuFocus(1);
  expect(focused()).toBe("level");
  for (const change of [1, 1, -1]) adjustMenuFocus(change);
  // The second step up was already at the end.
  expect(values).toEqual(["100", "90"]);
});
