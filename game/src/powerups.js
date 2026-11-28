// Corn to collect and the six power-ups. One job: spawn them, draw them,
// and apply what they do when the turkey grabs one.

import { VIEW, GROUND_Y, POWERUPS } from './config.js';
import { weighted, range } from './random.js';

export function createPickups(rng) {
  const corn = [];
  const powers = [];

  function spawnCornRow(x) {
    const n = 4 + Math.floor(rng() * 3);
    const y = GROUND_Y - 90 - rng() * 130;
    for (let i = 0; i < n; i++) {
      corn.push({ x: x + i * 44, y, taken: false, bob: rng() * 6 });
    }
  }

  function spawnPowerup(x) {
    const entries = Object.entries(POWERUPS).map(([key, def]) => ({ key, weight: def.weight }));
    const key = weighted(rng, entries);
    powers.push({ key, x, y: GROUND_Y - 150 - rng() * 160, t: rng() * 6 });
  }

  function update(dt, speed, timeScale, magnetOn, turkeyBox) {
    const sdt = dt * timeScale;
    for (let i = corn.length - 1; i >= 0; i--) {
      const c = corn[i];
      c.bob += sdt * 4;
      c.x -= speed * sdt;
      if (magnetOn) {
        const dx = turkeyBox.x + turkeyBox.w / 2 - c.x;
        const dy = turkeyBox.y + turkeyBox.h / 2 - c.y;
        const d = Math.hypot(dx, dy);
        if (d < 320 && d > 1) {
          c.x += (dx / d) * 420 * sdt;
          c.y += (dy / d) * 420 * sdt;
        }
      }
      if (c.taken || c.x < -40) corn.splice(i, 1);
    }
    for (let i = powers.length - 1; i >= 0; i--) {
      const p = powers[i];
      p.t += sdt;
      p.x -= speed * sdt;
      if (p.x < -60) powers.splice(i, 1);
    }
  }

  function drawCorn(ctx) {
    for (const c of corn) {
      const y = c.y + Math.sin(c.bob) * 4;
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.ellipse(c.x, y, 11, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8a91c';
      ctx.beginPath();
      ctx.ellipse(c.x, y, 6, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPowers(ctx) {
    for (const p of powers) {
      const def = POWERUPS[p.key];
      const y = p.y + Math.sin(p.t * 3) * 8;
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.arc(p.x, y, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(p.x, y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      const glyph = { corn_gold: '★', shield: '⛨', slowmo: '◷', pie: '◉', magnet: '🧲', chili: '🌶' }[p.key] || '?';
      ctx.fillText(glyph, p.x, y + 8);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText(def.name, p.x, y + 44);
    }
  }

  return {
    corn,
    powers,
    spawnCornRow,
    spawnPowerup,
    update,
    drawCorn,
    drawPowers,
    clear() {
      corn.length = 0;
      powers.length = 0;
    },
  };
}
