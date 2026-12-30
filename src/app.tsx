import { useEffect } from "react";
import { connectAudio } from "./audio/game-audio";
import { GameCanvas } from "./render/game-canvas";
import { Screens } from "./screens/screens";

export default function App() {
  useEffect(connectAudio, []);
  return (
    <>
      <GameCanvas />
      <Screens />
    </>
  );
}
