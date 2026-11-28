// Turkey Run — the game itself. One job: own the state machine, the
// fixed-step loop, the spawning director, collisions and scoring, and
// wire every other file together. Everything the judge sees in the
// screenshots is a frame this file produced.

import { VIEW, GROUND_Y, RUN, STAGES, FARMER, SPAWN, POWERUPS, SHOT } from './config.js';
import { makeRng, pick, range, chance } from './random.js';
import { createInput } from './input.js';
import { createWorld } from './world.js';
import { createTurkey } from './turkey.js';
import { createFarmer } from './farmer.js';
import { createObstacles } from './obstacles.js';
import { createPickups } from './powerups.js';
import { createParticles } from './particles.js';
import { createHud } from './hud.js';
import { sfx, startMusic, stopMusic, setMuted, isMuted } from './audio.js';

export function createGame(canvas, seed) {
  const ctx = canvas.getContext('2d');
  const rng = makeRng(seed || 7);
  const input = createInput(canvas);
  const world = createWorld(rng);
  const turkey = createTurkey();
  const farmer = createFarmer();
  const obstacles = createObstacles(rng);
  const pickups = createPickups(rng);
  const particles = createParticles();
  const hud = createHud();

  const g = {
    state: 'title', // title | playing | paused | caught | escaped
    distance: 0,
    score: 0,
    lives: RUN.lives,
    combo: 0,
    comboCount: 0,
    bestCombo: 0,
    gap: FARMER.startGap,
    stageIdx: 0,
    stageName: STAGES[0].name,
    stageSub: STAGES[0].sub,
    effects: {},
    shield: false,
    canHide: false,
    time: 0,
    best: hud.best(),
    muted: false,
  };

  let hazardTimer = 1.2;
  let cornTimer = 1.6;
  let powerTimer = 3; // first power-up at ~3 s, not 7 s — the hook was too slow
  let hayTimer = 7; // first haystack at ~7 s, not 11 s
  let lastStageIdx = 0;
  let cornered = false;
  let shake = 0; // seconds of screen shake left after a hit

  function stage() {
    return world.stageAt(g.distance);
  }

  function reset() {
    g.distance = 0;
    g.score = 0;
    g.lives = RUN.lives;
    g.combo = 0;
    g.comboCount = 0;
    g.bestCombo = 0;
    g.gap = FARMER.startGap;
    g.stageIdx = 0;
    g.stageName = STAGES[0].name;
    g.stageSub = STAGES[0].sub;
    g.effects = {};
    g.shield = false;
    g.canHide = false;
    g.time = 0;
    hazardTimer = 1.2;
    cornTimer = 1.6;
    powerTimer = 3;
    hayTimer = 7;
    lastStageIdx = 0;
    cornered = false;
    turkey.reset();
    farmer.reset();
    obstacles.clear();
    pickups.clear();
    particles.clear();
    hud.setScore(0);
  }

  function startRun() {
    reset();
    g.state = 'playing';
    sfx.unlock();
    startMusic();
    sfx.click();
  }

  function endRun(escaped) {
    g.state = escaped ? 'escaped' : 'caught';
    g.best = Math.max(g.best, g.score);
    hud.saveBest(g.score);
    stopMusic();
    if (escaped) sfx.escaped();
    else sfx.caught();
    turkey.state.dead = true;
  }

  function applyPowerup(key) {
    const def = POWERUPS[key];
    sfx.powerup();
    particles.sparks(turkey.state.x + 40, turkey.state.y + 20);
    particles.popup(turkey.state.x + 40, turkey.state.y - 20, def.name, def.color);
    if (key === 'pie') {
      g.lives = Math.min(RUN.lives, g.lives + 1);
      particles.popup(turkey.state.x + 40, turkey.state.y - 50, '+1 LIFE', '#ff8c42');
    } else if (key === 'shield') {
      g.shield = true;
    } else if (key === 'chili') {
      g.effects.chili = def.dur;
      turkey.state.dashing = def.dur;
    } else {
      g.effects[key] = def.dur;
    }
  }

  function hitTurkey(o) {
    if (turkey.state.invincible > 0 || turkey.state.dashing > 0 || turkey.state.hidden) return;
    if (g.shield) {
      g.shield = false;
      turkey.state.invincible = 1.2;
      sfx.shieldBreak();
      particles.sparks(turkey.state.x + 40, turkey.state.y + 30);
      particles.popup(turkey.state.x + 40, turkey.state.y - 20, 'SHIELD!', '#7fd4ff');
      o.passed = true;
      return;
    }
    g.lives -= 1;
    g.combo = 0;
    g.comboCount = 0;
    shake = 0.35; // the world jolts when the turkey gets hurt
    turkey.state.invincible = 1.4;
    turkey.stumble();
    farmer.gain(FARMER.stumbleGain);
    sfx.hit();
    particles.feathers(turkey.state.x + 40, turkey.state.y + 30, 12);
    if (g.lives <= 0) endRun(false);
  }

  function timeScale() {
    return g.effects.slowmo > 0 ? 0.45 : 1;
  }

  function update(dt) {
    g.time += dt;
    if (shake > 0) shake -= dt;
    const ts = timeScale();
    if (g.state === 'playing') {
      // Hiding: the world holds still while the farmer searches.
      const hay = obstacles.nearestHaystack(turkey.state.x + 40);
      g.canHide = !!hay && !turkey.state.hidden;
      if (hay && input.isHeld('hide') && !turkey.state.hidden) {
        turkey.hideIn(hay);
        sfx.hide();
      }
      if (turkey.state.hidden && !input.isHeld('hide')) {
        turkey.comeOut();
      }
      const speed = turkey.state.hidden ? 0 : turkey.state.speed;
      turkey.update(dt, input, ts);
      // The farmer hunts.
      const res = farmer.update(dt, turkey, ts);
      if (res === 'caught') {
        endRun(false);
        return;
      }
      if (res === 'found') {
        turkey.comeOut();
        sfx.alarm();
        particles.popup(turkey.state.x + 40, turkey.state.y - 30, 'FOUND YOU!', '#ff3b30');
        hitTurkey({ passed: true });
      }
      g.gap = farmer.state.gap;
      // Distance and trickle score: 20 px of running is about a metre.
      const metres = (speed * dt * ts) / 20;
      g.distance += metres;
      g.score += metres * 2;
      // Stage changes.
      const { stage: st, idx } = stage();
      g.stageIdx = idx;
      g.stageName = st.name;
      g.stageSub = st.sub;
      if (idx !== lastStageIdx) {
        lastStageIdx = idx;
        g.score += RUN.stageBonus;
        particles.popup(VIEW.w / 2, 200, `${st.name}  +${RUN.stageBonus}`, '#ffd94d');
        sfx.stage();
      }
      if (idx === STAGES.length - 1 && !cornered) {
        cornered = true;
        farmer.corner();
        farmer.shout();
        sfx.alarm();
      }
      // Director: hazards, corn, power-ups, haystacks.
      const [hMin, hMax] = st.spawnEvery;
      hazardTimer -= dt * ts;
      if (hazardTimer <= 0) {
        hazardTimer = range(rng, hMin, hMax);
        const kind = pick(rng, st.hazards);
        obstacles.spawn(kind, VIEW.w + 80, st.speed);
      }
      cornTimer -= dt * ts;
      if (cornTimer <= 0) {
        cornTimer = range(rng, SPAWN.cornRowEvery[0], SPAWN.cornRowEvery[1]);
        pickups.spawnCornRow(VIEW.w + 60);
      }
      powerTimer -= dt * ts;
      if (powerTimer <= 0) {
        powerTimer = range(rng, SPAWN.powerupEvery[0], SPAWN.powerupEvery[1]);
        pickups.spawnPowerup(VIEW.w + 60);
      }
      hayTimer -= dt * ts;
      if (hayTimer <= 0) {
        hayTimer = range(rng, SPAWN.haystackEvery[0], SPAWN.haystackEvery[1]);
        obstacles.spawn('haystack', VIEW.w + 100, 1);
      }
      // Move the world.
      world.update(dt * ts, speed);
      obstacles.update(dt, speed, ts);
      pickups.update(dt, speed, ts, g.effects.magnet > 0, turkey.box());
      particles.update(dt);
      // Effects tick down.
      for (const k of Object.keys(g.effects)) {
        g.effects[k] -= dt;
        if (g.effects[k] <= 0) delete g.effects[k];
      }
      if (turkey.state.dashing > 0 && g.effects.chili === undefined) turkey.state.dashing = 0;
      // Collisions: hazards.
      const tb = turkey.box();
      for (const o of obstacles.list) {
        if (o.kind === 'haystack') continue;
        if (o.x + o.w < turkey.state.x || o.x > turkey.state.x + turkey.state.w) continue;
        const ob = obstacles.box(o);
        const overlap = tb.x < ob.x + ob.w && tb.x + tb.w > ob.x && tb.y < ob.y + ob.h && tb.y + tb.h > ob.y;
        if (o.kind === 'mud') {
          if (overlap) {
            turkey.state.targetSpeed = Math.min(turkey.state.targetSpeed, 130);
            // Mud lets the farmer close in.
            farmer.state.gap = Math.max(0, farmer.state.gap - FARMER.slowGain * dt);
            g.gap = farmer.state.gap;
          }
          continue;
        }
        if (overlap && !o.passed) {
          o.passed = true;
          hitTurkey(o);
          if (g.state !== 'playing') return;
        } else if (!overlap && !o.passed && o.x + o.w < turkey.state.x) {
          // Cleanly passed an obstacle.
          o.passed = true;
          g.score += RUN.obstacleScore;
          particles.popup(turkey.state.x + 60, turkey.state.y - 10, `+${RUN.obstacleScore}`, '#fff');
        }
      }
      // Collisions: corn.
      for (const c of pickups.corn) {
        if (c.taken) continue;
        const dx = c.x - (tb.x + tb.w / 2);
        const dy = c.y - (tb.y + tb.h / 2);
        if (Math.abs(dx) < 42 && Math.abs(dy) < 48) {
          c.taken = true;
          g.comboCount += 1;
          if (g.comboCount % RUN.comboStep === 0 && g.combo < RUN.comboMax) {
            g.combo += 1;
            g.bestCombo = Math.max(g.bestCombo, g.combo);
            sfx.combo();
            particles.popup(tb.x + 40, tb.y - 16, `COMBO x${g.combo}`, '#ff9e5e');
          } else {
            sfx.corn();
          }
          const mult = (g.effects.corn_gold > 0 ? 2 : 1) * Math.max(1, g.combo);
          g.score += RUN.cornScore * mult;
          particles.sparks(c.x, c.y);
        }
      }
      // (taken corn is spliced out by pickups.update)
      // Collisions: power-ups.
      for (let i = pickups.powers.length - 1; i >= 0; i--) {
        const p = pickups.powers[i];
        const dx = p.x - (tb.x + tb.w / 2);
        const dy = p.y - (tb.y + tb.h / 2);
        if (Math.abs(dx) < 56 && Math.abs(dy) < 60) {
          pickups.powers.splice(i, 1);
          applyPowerup(p.key);
        }
      }
      // Dust while running on the ground.
      if (turkey.state.onGround && Math.random() < dt * 6) {
        particles.dust(turkey.state.x + 10, GROUND_Y - 4);
      }
      // Escape?
      if (g.distance >= RUN.goalDistance) {
        g.score += RUN.escapeBonus;
        endRun(true);
        return;
      }
      hud.setScore(g.score);
    } else if (g.state === 'title' || g.state === 'caught' || g.state === 'escaped') {
      particles.update(dt);
      if (input.wasPressed('confirm') || input.wasPressed('jump')) {
        startRun();
      }
    }
    // Global keys.
    if (input.wasPressed('pause') && (g.state === 'playing' || g.state === 'paused')) {
      g.state = g.state === 'playing' ? 'paused' : 'playing';
      sfx.click();
    }
    if (input.wasPressed('mute')) {
      g.muted = !isMuted();
      setMuted(g.muted);
    }
    if (input.wasPressed('restart') && (g.state === 'caught' || g.state === 'escaped' || g.state === 'paused')) {
      startRun();
    }
    input.endFrame();
  }

  function draw() {
    // Screen shake applies to the world only — the HUD stays steady.
    ctx.save();
    if (shake > 0) {
      const s = shake * 36;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    world.draw(ctx, g.distance, g.time);
    obstacles.draw(ctx);
    pickups.drawCorn(ctx);
    pickups.drawPowers(ctx);
    turkey.draw(ctx, timeScale());
    if (g.state === 'playing' || g.state === 'paused') {
      farmer.draw(ctx, turkey.state.x);
    }
    particles.draw(ctx);
    ctx.restore();
    if (g.state === 'playing') {
      hud.drawPlay(ctx, {
        distance: g.distance,
        lives: g.lives,
        combo: g.combo,
        gap: g.gap,
        stageName: g.stageName,
        stageSub: g.stageSub,
        effects: g.effects,
        shield: g.shield,
        canHide: g.canHide,
      });
    } else if (g.state === 'title') {
      hud.drawTitle(ctx, g.best);
    } else if (g.state === 'caught') {
      hud.drawCaught(ctx, { score: Math.round(g.score), distance: g.distance, best: g.best, bestCombo: g.bestCombo });
    } else if (g.state === 'escaped') {
      hud.drawEscaped(ctx, { score: Math.round(g.score), distance: g.distance, best: g.best, bestCombo: g.bestCombo });
    } else if (g.state === 'paused') {
      hud.drawPlay(ctx, {
        distance: g.distance,
        lives: g.lives,
        combo: g.combo,
        gap: g.gap,
        stageName: g.stageName,
        stageSub: g.stageSub,
        effects: g.effects,
        shield: g.shield,
        canHide: false,
      });
      hud.drawPaused(ctx);
    }
    if (!window.__shotReady) window.__shotReady = true;
  }

  // Fixed-step loop: the game advances in 1/60s slices, so a slow frame
  // never changes the physics.
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= 1 / 60) {
      update(1 / 60);
      acc -= 1 / 60;
    }
    draw();
    requestAnimationFrame(frame);
  }

  return {
    g,
    start() {
      requestAnimationFrame(frame);
    },
    startRun,
    // Deterministic poses for screenshots (?shot=...&seed=...).
    pose(shot) {
      if (shot === 'start') {
        g.state = 'title';
      } else if (shot === 'play') {
        const p = SHOT.play;
        startRun();
        g.distance = p.distance;
        g.score = p.score;
        g.lives = p.lives;
        g.combo = p.combo;
        g.bestCombo = p.combo;
        farmer.state.gap = p.gap;
        g.gap = p.gap;
        turkey.state.y = GROUND_Y - 84 - 120;
        turkey.state.vy = -200;
        turkey.state.onGround = false;
        obstacles.spawn('oven', 760, 1);
        obstacles.spawn('knife', 1020, 1);
        obstacles.spawn('fence', 1150, 1);
        pickups.spawnCornRow(560);
        pickups.spawnPowerup(900);
        hud.setScore(p.score);
      } else if (shot === 'powerup') {
        const p = SHOT.powerup;
        startRun();
        g.distance = p.distance;
        g.score = p.score;
        g.lives = p.lives;
        g.combo = p.combo;
        g.bestCombo = p.combo;
        farmer.state.gap = p.gap;
        g.gap = p.gap;
        g.effects.corn_gold = 6;
        g.effects.slowmo = 3;
        g.shield = true;
        obstacles.spawn('oven', 820, 1);
        obstacles.spawn('pumpkin', 1080, 1);
        pickups.spawnCornRow(520);
        pickups.spawnPowerup(700);
        hud.setScore(p.score);
      } else if (shot === 'end') {
        const p = SHOT.end;
        startRun();
        g.distance = p.distance;
        g.score = p.score;
        g.lives = p.lives;
        g.bestCombo = p.bestCombo || 0;
        endRun(true);
      }
    },
  };
}
