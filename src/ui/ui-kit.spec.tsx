import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Button, Logo, ScorePanel, ScorePopup, YetiMeter } from ".";

/** Everything a kit file may import: React and its own neighbours. */
const ALLOWED_IMPORT = /^(react|\.|\.\/[^/]+|\.\/fonts\/.+)$/;
/** Game screens still living in this folder, until they are rebuilt with the kit. */
const GAME_SCREENS = ["./hud.tsx", "./menus.tsx", "./store.ts", "./ui.tsx"];

describe("UI kit", () => {
  it("does not depend on the rest of the code", () => {
    const sources = import.meta.glob<string>(["./*.{ts,tsx}", "!./*.spec.tsx"], {
      query: "?raw",
      import: "default",
      eager: true,
    });
    const kit = Object.entries(sources).filter(([path]) => !GAME_SCREENS.includes(path));
    expect(kit.length).toBeGreaterThan(10);
    for (const [path, source] of kit) {
      for (const [, specifier] of source.matchAll(/(?:from|import)\s+"([^"]+)"/g)) {
        expect(specifier, path).toMatch(ALLOWED_IMPORT);
        expect(
          GAME_SCREENS.map((screen) => screen.replace(/\.tsx?$/, "")),
          path,
        ).not.toContain(specifier);
      }
    }
  });

  it("never submits a form by accident", () => {
    expect(renderToStaticMarkup(<Button>Go</Button>)).toContain('type="button"');
  });

  it("keeps the yeti meter within its bounds", () => {
    expect(renderToStaticMarkup(<YetiMeter value={3} />)).toContain('aria-valuenow="100"');
    expect(renderToStaticMarkup(<YetiMeter value={-1} />)).toContain('aria-valuenow="0"');
  });

  it("only shows a multiplier that multiplies", () => {
    expect(renderToStaticMarkup(<ScorePanel score={5} distance={9} />)).not.toContain("×");
    expect(renderToStaticMarkup(<ScorePanel score={5} distance={9} multiplier={2} />)).toContain(
      "×2",
    );
  });

  it("pops points up where they were scored", () => {
    const html = renderToStaticMarkup(<ScorePopup points={200} x={30} y={40} />);
    expect(html).toContain("left:30px;top:40px");
    expect(html.replace(/<[^>]+>/g, "")).toBe("+200");
  });

  it("keeps the logo readable by screen readers", () => {
    expect(renderToStaticMarkup(<Logo text="Ski Free" />)).toContain('aria-label="Ski Free"');
  });
});
