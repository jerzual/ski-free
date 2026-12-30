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
    /** The mountain slowly swells during a run, up to this radius: more slope, less sky. */
    maxMountainRadius: 35,
    /** About 63% of the growth is done after this distance. */
    growthDistance: 1000,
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
    /** Chance for each 4 x 4 cell to hold an object, at the start and at full difficulty. */
    startDensity: 0.25,
    maxDensity: 0.55,
    maxDensityDistance: 1500,
    /** Smallest distance between two objects: always leaves a way through. */
    minSpacing: 3,
    startClearRadius: 9,
    /** No tree this far below a ramp, where the skier lands without much control. */
    landingLength: 16,
    landingHalfWidth: 2.5,
  },
  input: {
    /** The cursor has no clear direction this close to the skier. */
    pointerDeadZonePixels: 24,
    stickDeadZone: 0.3,
    /** How far to push the stick to move in a menu. */
    menuStickThreshold: 0.5,
    menuRepeatDelaySeconds: 0.45,
    menuRepeatSeconds: 0.15,
  },
  skier: {
    maxSpeed: 10,
    acceleration: 7,
    braking: 16,
    /**
     * Skiing straight down slowly builds up extra speed. All of it at 0 degrees, and less and less
     * up to `tuckDegrees` on both sides.
     */
    tuckExtraSpeed: 2.5,
    tuckAcceleration: 0.8,
    tuckDegrees: 20,
    /** Higher turns faster: about 63% of the turn is done after 1 / turnRate seconds. */
    turnRate: 9,
    crashSeconds: 1.5,
    invulnerableSeconds: 1,
    gravity: 14,
    jumpVelocity: 4.5,
    /** At full speed. Slower skiers get less height. */
    rampVelocity: 8,
    bumpVelocity: 2.2,
    bumpSpeedLoss: 0.15,
    /** Below this speed, ramps and bumps do nothing. */
    minLaunchSpeed: 3,
    /** How well the skier turns in the air, compared to the ground. */
    airControl: 0.15,
    /** Landing before the end of a trick is a crash. */
    trickSeconds: 0.6,
  },
  scoring: {
    comboWindowSeconds: 4,
    maxMultiplier: 5,
    /** A near miss is passing this close to touching an obstacle, at this speed or more. */
    nearMissDistance: 0.4,
    nearMissMinSpeed: 6,
    events: {
      nearMiss: { points: 10, reliefSeconds: 1 },
      /** Flying over a rock or a stump. */
      hop: { points: 20, reliefSeconds: 2 },
      gate: { points: 25, reliefSeconds: 4 },
      jump: { points: 50, reliefSeconds: 6 },
      trick: { points: 100, reliefSeconds: 10 },
    },
  },
  yeti: {
    graceSeconds: 20,
    rampSeconds: 60,
    maxRiskPerSecond: 0.1,
    /** Hunger grows twice as fast after this long, three times after twice as long, and so on. */
    impatienceSeconds: 120,
    /** Relative to the skier's `maxSpeed`, without the extra speed of going straight down. */
    speedRatio: 0.95,
    speedGrowthPerChase: 0.05,
    /** The yeti then gives up as soon as it is off the screen, and never before. */
    minChaseSeconds: 10,
    /** Just above the top of the screen. It appears there, and is lost beyond. */
    spawnDistance: 18,
    catchDistance: 0.9,
    eatSeconds: 3.6,
  },
} as const;
