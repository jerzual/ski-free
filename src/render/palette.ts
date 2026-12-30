/** Colours of the 3D world: softer than the UI on purpose, so that the UI and characters stand out. */
export const palette = {
  skyTop: "#86aed6",
  skyBottom: "#f4e1e4",

  snow: "#f5f7fc",
  snowShade: "#e3e8f6",
  snowSpeck: "#b4bfd8",
  shadow: "#5b6b8c",
  outline: "#1b1330",
  track: "#8d9cc4",

  /** Ambient light, tinted so that shaded snow turns lavender instead of grey. */
  skyLight: "#dde2ff",
  groundLight: "#b9bfe6",

  /** Distant ranges, from the farthest to the nearest: they fade into the sky with distance. */
  ranges: [
    { lit: "#c3c9e4", shaded: "#aeb6d8", snowLit: "#f4f1fa", snowShaded: "#d3d7ee" },
    { lit: "#a2b0d2", shaded: "#8b9ac2", snowLit: "#e9edf8", snowShaded: "#c0cae6" },
    { lit: "#7f98b0", shaded: "#6b839f", snowLit: "#d7e1ee", snowShaded: "#aebdd4" },
  ],

  /** Clothes of the other people on the slope: the main colours of the UI, from `theme.css`. */
  outfits: ["#ff4fa3", "#1fd6c8", "#ffdc1f", "#7b3ff2", "#d81e3a"],
} as const;
