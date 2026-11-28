// The turkey: Tomi. One job: how the player moves, jumps, slides, hides
// and looks. Physics live here; the game loop only asks it to update and
// draw, and reads its bounding box for collisions.

import { VIEW, GROUND_Y, PLAYER } from './config.js';
import { sfx } from './audio.js';

export function createTurkey() {
  const t = {
    x: PLAYER.x,
    y: GROUND_Y - PLAYER.h,
    vy: 0,
    w: PLAYER.w,
    h: PLAYER.h,
    speed: PLAYER.minSpeed,
    targetSpeed: PLAYER.minSpeed,
    onGround: true,
    jumps: 0,
    sliding: 0,
    stumbling: 0,
    hidden: false,
    hideTarget: null,
    invincible: 0,
    dashing: 0,
    runPhase: 0,
    facing: 1,
    dead: false,
  };

  // Speed is glided with Ola (vendored) so it never snaps: the turkey
  // eases into a sprint and eases out of a stumble.
  let olaSpeed = null;
  if (window.Ola) {
    olaSpeed = new window.Ola({ speed: PLAYER.minSpeed }, 320);
  }

  function speedNow() {
    if (olaSpeed) return olaSpeed.get('speed');
    return t.speed;
  }

  return {
    state: t,
    reset() {
      t.y = GROUND_Y - PLAYER.h;
      t.vy = 0;
      t.speed = PLAYER.minSpeed;
      t.targetSpeed = PLAYER.minSpeed;
      t.onGround = true;
      t.jumps = 0;
      t.sliding = 0;
      t.stumbling = 0;
      t.hidden = false;
      t.hideTarget = null;
      t.invincible = 0;
      t.dashing = 0;
      t.runPhase = 0;
      t.dead = false;
      if (olaSpeed) olaSpeed.set({ speed: PLAYER.minSpeed });
    },
    update(dt, input, timeScale) {
      if (t.dead) return;
      const sdt = dt * timeScale;
      // Speed target: hold Right to sprint, Left to ease off.
      if (t.stumbling > 0) {
        t.stumbling -= sdt;
        t.targetSpeed = PLAYER.minSpeed * PLAYER.stumbleSlow;
      } else if (input.isHeld('fast')) {
        t.targetSpeed = PLAYER.runSpeed;
      } else if (input.isHeld('slow')) {
        t.targetSpeed = PLAYER.minSpeed * 0.7;
      } else {
        t.targetSpeed = PLAYER.minSpeed + (PLAYER.runSpeed - PLAYER.minSpeed) * 0.55;
      }
      if (t.dashing > 0) {
        t.dashing -= sdt;
        t.targetSpeed = PLAYER.runSpeed * 1.5;
      }
      if (olaSpeed) {
        olaSpeed.set({ speed: t.targetSpeed });
        t.speed = speedNow();
      } else {
        t.speed += (t.targetSpeed - t.speed) * Math.min(1, 6 * sdt);
      }
      // Jump / double jump.
      if (input.wasPressed('jump') && !t.hidden) {
        if (t.onGround) {
          t.vy = PLAYER.jumpVel;
          t.onGround = false;
          t.jumps = 1;
          sfx.jump();
        } else if (t.jumps < 2) {
          t.vy = PLAYER.doubleJumpVel;
          t.jumps = 2;
          sfx.doubleJump();
        }
      }
      // Slide.
      if (input.wasPressed('slide') && t.onGround && t.sliding <= 0) {
        t.sliding = PLAYER.slideTime;
        sfx.slide();
      }
      if (t.sliding > 0) t.sliding -= sdt;
      // Gravity.
      t.vy += PLAYER.gravity * sdt;
      t.y += t.vy * sdt;
      if (t.y >= GROUND_Y - t.h) {
        t.y = GROUND_Y - t.h;
        t.vy = 0;
        t.onGround = true;
        t.jumps = 0;
      }
      if (t.invincible > 0) t.invincible -= sdt;
      t.runPhase += (t.speed / 60) * sdt * (t.onGround ? 1 : 0.3);
    },
    box() {
      const h = t.sliding > 0 ? PLAYER.slideH : PLAYER.h;
      return { x: t.x + 8, y: t.y + (PLAYER.h - h), w: t.w - 16, h };
    },
    stumble() {
      t.stumbling = PLAYER.stumbleTime;
      t.vy = -260;
      t.onGround = false;
    },
    hideIn(haystack) {
      t.hidden = true;
      t.hideTarget = haystack;
    },
    comeOut() {
      t.hidden = false;
      t.hideTarget = null;
    },
    draw(ctx, timeScale) {
      if (t.hidden) return; // tucked inside the haystack
      const bob = t.onGround ? Math.sin(t.runPhase * 6) * 3 : 0;
      const slide = t.sliding > 0;
      const blink = t.invincible > 0 && Math.floor(performance.now() / 90) % 2 === 0;
      ctx.save();
      ctx.translate(t.x + t.w / 2, t.y + t.h + bob * 0.4);
      if (blink) ctx.globalAlpha = 0.45;
      if (slide) ctx.scale(1.25, 0.55);
      // Tail feathers.
      ctx.fillStyle = '#8a5a2b';
      for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.rotate(i * 0.32);
        ctx.beginPath();
        ctx.ellipse(-26, -46, 10, 26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Body.
      ctx.fillStyle = '#a0622d';
      ctx.beginPath();
      ctx.ellipse(0, -42, 30, 40, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c98a4b';
      ctx.beginPath();
      ctx.ellipse(0, -30, 22, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      // Wing.
      const flap = t.onGround ? Math.sin(t.runPhase * 10) * 6 : -14;
      ctx.fillStyle = '#7c4a22';
      ctx.beginPath();
      ctx.ellipse(-8, -44 + flap, 16, 22, -0.4, 0, Math.PI * 2);
      ctx.fill();
      // Head.
      ctx.fillStyle = '#a0622d';
      ctx.beginPath();
      ctx.arc(24, -78, 17, 0, Math.PI * 2);
      ctx.fill();
      // Beak.
      ctx.fillStyle = '#f5a623';
      ctx.beginPath();
      ctx.moveTo(38, -80);
      ctx.lineTo(54, -74);
      ctx.lineTo(38, -68);
      ctx.closePath();
      ctx.fill();
      // Wattle.
      ctx.fillStyle = '#d94f3d';
      ctx.beginPath();
      ctx.ellipse(40, -64, 5, 9, 0.3, 0, Math.PI * 2);
      ctx.fill();
      // Eye.
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(28, -84, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.beginPath();
      ctx.arc(30, -84, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // Legs.
      const legSwing = t.onGround ? Math.sin(t.runPhase * 10) * 10 : 6;
      ctx.strokeStyle = '#f5a623';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-8, -6);
      ctx.lineTo(-8 + legSwing, 0);
      ctx.moveTo(10, -6);
      ctx.lineTo(10 - legSwing, 0);
      ctx.stroke();
      ctx.restore();
      // Dash trail.
      if (t.dashing > 0) {
        ctx.fillStyle = 'rgba(255,59,48,0.35)';
        ctx.beginPath();
        ctx.ellipse(t.x + 10, t.y + t.h / 2, 46, 22, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  };
}
