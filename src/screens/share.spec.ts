import { afterEach, expect, it, vi } from "vitest";
import { shareScore, shareText, shareUrl } from "./share";

function stubNavigator(share: unknown, writeText: unknown) {
  vi.stubGlobal("navigator", { share, clipboard: { writeText } });
}
afterEach(() => vi.unstubAllGlobals());

it("links to the game alone", () => {
  const url = shareUrl("https://example.com/ski-free/?seed=old&stats#top");
  expect(url).toBe("https://example.com/ski-free/");
});

it("uses the share menu of the device", async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  const copy = vi.fn();
  stubNavigator(share, copy);
  expect(await shareScore(120)).toBe("shared");
  expect(share.mock.calls[0]![0]).toMatchObject({ text: shareText(120) });
  expect(copy).not.toHaveBeenCalled();
});

it("copies nothing when the player changes their mind", async () => {
  const copy = vi.fn();
  stubNavigator(vi.fn().mockRejectedValue(new DOMException("", "AbortError")), copy);
  expect(await shareScore(120)).toBe("cancelled");
  expect(copy).not.toHaveBeenCalled();
});

it("copies the message without a share menu, or when it is refused", async () => {
  const copy = vi.fn().mockResolvedValue(undefined);
  for (const share of [
    undefined,
    vi.fn().mockRejectedValue(new DOMException("", "NotAllowedError")),
  ]) {
    stubNavigator(share, copy);
    expect(await shareScore(120)).toBe("copied");
  }
  expect(copy.mock.calls[0]![0]).toContain(shareText(120));
  stubNavigator(undefined, vi.fn().mockRejectedValue(new Error()));
  expect(await shareScore(120)).toBe("failed");
});
