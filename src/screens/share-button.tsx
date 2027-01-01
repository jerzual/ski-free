import { useState } from "react";
import { Button } from "../ui";
import { type ShareResult, shareScore } from "./share";

const SHARE_LABELS: Record<ShareResult, string> = {
  shared: "Shared!",
  copied: "Copied, now paste it!",
  cancelled: "Share",
  failed: "Could not share",
};

/** Its label tells what happened. */
export function ShareButton({ score }: { score: number }) {
  const [result, setResult] = useState<ShareResult>("cancelled");
  return (
    <Button onClick={async () => setResult(await shareScore(score))}>
      <span aria-live="polite">{SHARE_LABELS[result]}</span>
    </Button>
  );
}
