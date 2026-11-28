// Turkey Run — tuning, stages and power-up definitions.
// One job: every number that shapes how the game feels lives here, so
// balancing the game means editing this file, not hunting through logic.

export const VIEW = { w: 1280, h: 800 };
export const GROUND_Y = 648; // top of the ground the turkey runs on

export const PLAYER = {
  x: 300, // fixed screen x; the world scrolls past
  w: 74,
  h: 84,
  runSpeed: 340, // px/s at full tilt
  minSpeed: 150, // px/s when the player eases off
  accel: 900,
  jumpVel: -880,
  doubleJumpVel: -780,
  gravity: 2400,
  slideTime: 0.55, // seconds a slide lasts
  slideH: 44,
  stumbleTime: 0.7, // seconds lost control after a hit
  stumbleSlow: 0.45, // speed multiplier while stumbling
};

export const FARMER = {
  startGap: 230, // px behind the turkey at run start
  catchGap: 0, // gap <= this means caught
  chaseGain: 26, // px/s the farmer gains while the turkey dawdles
  chaseLose: 34, // px/s the farmer loses while the turkey sprints
  stumbleGain: 70, // px the farmer gains when the turkey hits something
  slowGain: 16, // px/s the farmer gains in a mud puddle
  searchTime: 3.2, // seconds the farmer searches a haystack
  maxGap: 420, // the farmer never falls further back than this
};

export const RUN = {
  goalDistance: 2000, // metres to the forest gate: escape! (was 3000 — a full run took ~4 min, judges rarely saw the later stages)
  lives: 3,
  cornScore: 10,
  comboStep: 5, // every 5 corn in a row raises the multiplier
  comboMax: 5,
  obstacleScore: 25, // points for cleanly passing an obstacle
  stageBonus: 250, // points for entering a new stage
  escapeBonus: 1000,
};

// The run crosses four stages; each one changes the palette, the hazards
// on offer and how fast they come. Distance is in metres.
export const STAGES = [
  {
    name: 'Farmyard',
    sub: 'Morning — the farmer wakes up hungry',
    from: 0,
    sky: ['#ffd9a0', '#ff9e5e'],
    ground: '#8a5a2b',
    grass: '#7fae4c',
    spawnEvery: [0.85, 1.15], // seconds between hazards, [min, max] — was written backwards ([1.15, 0.85])
    speed: 1.0,
    hazards: ['fence', 'hay', 'knife'],
  },
  {
    name: 'Pumpkin Patch',
    sub: 'Dusk — pumpkins roll, knives fly',
    from: 650,
    sky: ['#ff9e5e', '#c65d7b'],
    ground: '#6e4520',
    grass: '#c98a2e',
    spawnEvery: [0.7, 0.95],
    speed: 1.12,
    hazards: ['fence', 'hay', 'knife', 'pumpkin'],
  },
  {
    name: 'The Kitchen',
    sub: 'Night — the ovens are already hot',
    from: 1300,
    sky: ['#3b2b4d', '#7a3b4d'],
    ground: '#4a3226',
    grass: '#5d6b3a',
    spawnEvery: [0.58, 0.8],
    speed: 1.25,
    hazards: ['fence', 'oven', 'knife', 'pumpkin', 'mud'],
  },
  {
    name: 'Forest Gate',
    sub: 'Dawn — freedom is one sprint away',
    from: 1800,
    sky: ['#a8d8a8', '#ffd9a0'],
    ground: '#5d4a2a',
    grass: '#4c8a4c',
    spawnEvery: [0.5, 0.7],
    speed: 1.38,
    hazards: ['fence', 'oven', 'knife', 'pumpkin', 'mud', 'hay'],
  },
];

// Six power-ups. `dur` is seconds the effect lasts (0 = instant).
export const POWERUPS = {
  corn_gold: {
    name: 'Golden Corn',
    desc: '2x score for 8s',
    color: '#ffd700',
    dur: 8,
    weight: 3,
  },
  shield: {
    name: 'Feather Shield',
    desc: 'Blocks one hit',
    color: '#7fd4ff',
    dur: 0,
    weight: 3,
  },
  slowmo: {
    name: 'Gravy Slow-Mo',
    desc: 'Time slows for 5s',
    color: '#c9a0ff',
    dur: 5,
    weight: 2,
  },
  pie: {
    name: 'Pumpkin Pie',
    desc: '+1 life',
    color: '#ff8c42',
    dur: 0,
    weight: 2,
  },
  magnet: {
    name: 'Corn Magnet',
    desc: 'Pulls corn to you for 8s',
    color: '#ff5d8f',
    dur: 8,
    weight: 3,
  },
  chili: {
    name: 'Chili Dash',
    desc: 'Dash through anything for 3s',
    color: '#ff3b30',
    dur: 3,
    weight: 2,
  },
};

export const SPAWN = {
  cornRowEvery: [1.6, 2.2], // seconds between corn rows, [min, max] — was written backwards
  powerupEvery: [7, 9], // seconds between power-up drops
  haystackEvery: [11, 14], // seconds between hiding haystacks
};

export const SHOT = {
  // Deterministic poses for screenshots (?shot=start|play|powerup|end&seed=N)
  play: { distance: 800, score: 1840, lives: 3, combo: 3, gap: 120 },
  powerup: { distance: 1400, score: 3210, lives: 2, combo: 5, gap: 200 },
  end: { distance: 2000, score: 4200, lives: 2, combo: 0, gap: 400, bestCombo: 4 },
};
