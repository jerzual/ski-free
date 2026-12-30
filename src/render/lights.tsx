import { palette } from "./palette";

/** Shared by the game and the model viewer. */
export function Lights() {
  return (
    <>
      <hemisphereLight args={[palette.skyLight, palette.groundLight, 1.2]} />
      {/* From the left, so that the right flank falls into shade and shows the volume. */}
      <directionalLight position={[-6, 4.5, 6.6]} intensity={2} />
    </>
  );
}
