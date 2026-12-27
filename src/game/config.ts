/** Every gameplay and framing value to tune by playing. See ROADMAP.md. */
export const config = {
  simulation: {
    stepSeconds: 1 / 60,
    /** Longer frames are cut to this, so a slow frame can't trigger a burst of steps. */
    maxFrameSeconds: 0.1,
  },
  /**
   * The mountain is a cone around a vertical axis. These values together make it fill the full
   * height of the screen, with a wedge of sky on each side.
   */
  framing: {
    /** Radius of the cone at the skier's height. Larger leaves less sky on the sides. */
    mountainRadius: 28,
    /** Steepness of the flank, from the horizontal. */
    slopeDegrees: 55,
    /** Far away with a narrow field of view, to keep perspective distortion low. */
    cameraDistance: 65,
    cameraElevationDegrees: 15,
    cameraFovDegrees: 24,
  },
  world: {
    chunkSize: 16,
    pixelsPerUnit: 16,
  },
  input: {
    /** The cursor has no clear direction this close to the skier. */
    pointerDeadZonePixels: 24,
    stickDeadZone: 0.3,
  },
  skier: {
    maxSpeed: 10,
    acceleration: 7,
    braking: 16,
    /** Higher turns faster: about 63% of the turn is done after 1 / turnRate seconds. */
    turnRate: 9,
    crashSeconds: 1.5,
  },
  scoring: {
    comboWindowSeconds: 4,
    maxMultiplier: 5,
    events: {
      nearMiss: { points: 10, reliefSeconds: 3 },
      gate: { points: 25, reliefSeconds: 8 },
      jump: { points: 50, reliefSeconds: 15 },
      trick: { points: 100, reliefSeconds: 25 },
    },
  },
  yeti: {
    graceSeconds: 20,
    rampSeconds: 60,
    maxRiskPerSecond: 0.1,
    /** Relative to the skier's top speed. */
    speedRatio: 0.95,
    speedGrowthPerChase: 0.03,
    chaseSeconds: 10,
  },
} as const;
