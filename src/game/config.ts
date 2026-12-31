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
    /** Must be longer than the longest slide. */
    crashSeconds: 1.9,
    /** Share of the speed kept when crashing. The skier then slides to a stop. */
    crashSpeedKept: 0.65,
    slideBraking: 5.5,
    /** How much the skier bounces off to the side of what they hit, in radians. */
    crashDeflection: 0.3,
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
  /** The other people on the slope, and a dog. */
  npcs: {
    /** They are forgotten this far from the skier, off the screen. */
    despawnDistance: 24,
    despawnHalfWidth: 40,
    /** Slow and all over the place. Appears below the screen, for the skier to catch up with. */
    beginner: {
      /** Distance of the skier from which they may appear. */
      startDistance: 500,
      speed: 3.5,
      minTurnDegrees: 0,
      maxTurnDegrees: 75,
      turnRate: 4,
      /** Shortest and longest time before another direction. */
      turnSeconds: [0.5, 1.6],
      /** Number of directions looked at, to pick the clearest: 1 is blind. */
      foresight: 1,
      tumbleSeconds: 2,
      /** Average time before another one appears, and how many at once. */
      averageSeconds: 5,
      limit: 2,
      /** How many during a whole run. */
      runLimit: Infinity,
      /** A skier above this height passes over them. */
      height: 1.2,
      /** From the skier: positive is downhill. */
      spawnOffset: 17,
      spawnHalfWidth: 10,
    },
    /** Much faster than the skier. Comes from behind. */
    snowboarder: {
      startDistance: 1000,
      speed: 17,
      minTurnDegrees: 0,
      maxTurnDegrees: 45,
      turnRate: 7,
      turnSeconds: [0.35, 0.9],
      foresight: 4,
      tumbleSeconds: 0.8,
      averageSeconds: 9,
      limit: 1,
      runLimit: Infinity,
      height: 1.2,
      spawnOffset: -18,
      spawnHalfWidth: 7,
    },
    /** A rare sight, once per run at most. Wanders across the slope, and stops to bark. */
    dog: {
      startDistance: 1500,
      speed: 1.6,
      minTurnDegrees: 70,
      maxTurnDegrees: 88,
      turnRate: 6,
      turnSeconds: [1.5, 3.5],
      foresight: 4,
      tumbleSeconds: 2,
      averageSeconds: 240,
      limit: 1,
      runLimit: 1,
      /** Low enough for the jump button. */
      height: 0.5,
      spawnOffset: 17,
      spawnHalfWidth: 6,
    },
    /** The dog barks at a skier this close. */
    barkDistance: 7,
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
    eatSeconds: 5.2,
    /** During the meal: the head, the body, the legs, then the skis. */
    biteSeconds: [1.4, 1.9, 2.4, 2.85],
    /** During the meal, once the skier is swallowed. */
    burpSeconds: 3.7,
  },
  audio: {
    /** Notes are scheduled this long in advance, so that a slow frame can't delay them. */
    lookaheadSeconds: 0.2,
    timerSeconds: 0.025,
    /** Extra notes are dropped. */
    maxVoices: 48,
    /** Defaults of the options screen, in percent. */
    playerLevels: { global: 80, music: 70, effects: 100 },
    levels: {
      music: 1.3,
      drums: 1.1,
      bass: 0.26,
      bassHarmonics: 0.24,
      pad: 0.06,
      stab: 0.1,
      hoover: 0.13,
      drone: 0.12,
      echo: 0.35,
      reverb: 0.5,
      effects: 2.5,
      effectsReverb: 0.35,
    },
    /** The riff of a chase gets louder as the yeti gets closer. The rest of the music doesn't change. */
    chase: {
      /** Level when the yeti appears, or is further away. */
      farLevel: 0.4,
      /** The riff is at its loudest from this distance. */
      closeDistance: 4,
    },
    /** How far each kick pushes the bass and the pads down, and how fast they come back. */
    pumping: { depth: 0.45, recoverySeconds: 0.09 },
  },
} as const;
