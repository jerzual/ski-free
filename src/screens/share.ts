/** The address of the game alone, without the seed or any other option. */
export function shareUrl(page: string): string {
  const { origin, pathname } = new URL(page);
  return origin + pathname;
}

export const shareText = (score: number) =>
  `I scored ${score} in SkiFree 3D before the yeti got me. Can you beat it?`;

export type ShareResult = "shared" | "copied" | "cancelled" | "failed";

/** Opens the share menu of the device, or copies the message where there is none. */
export async function shareScore(score: number): Promise<ShareResult> {
  const text = shareText(score);
  const url = shareUrl(window.location.href);
  try {
    if (navigator.share) {
      await navigator.share({ title: "SkiFree 3D", text, url });
      return "shared";
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
    // Refused, for instance after a press on a gamepad: copying may still work.
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`);
    return "copied";
  } catch {
    return "failed";
  }
}
