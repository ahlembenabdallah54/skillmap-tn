// The controller of his gestures: one word for a situation, the same everywhere.
// live: gesture of the 3D model (scene/mappy3d.js). pose: image used when there is no 3D.
export const MOODS = {
  idle: { live: "idle", pose: "welcome" },
  welcome: { live: "hello", pose: "welcome" },
  goodbye: { live: "hello", pose: "welcome" },
  listen: { live: "listen", pose: "welcome" },
  joy: { live: "joy", pose: "welcome" },
  scan: { live: "think", pose: "analyzing" },
  travel: { live: "explain", pose: "guiding" },
  explain: { live: "explain", pose: "guiding" },
  encourage: { live: "idle", pose: "guiding" },
  think: { live: "think", pose: "thinking", dots: true },
  celebrate: { live: "cheer", pose: "celebrating", sparkles: true },
  sorry: { live: "sad", pose: "concerned" },
};
