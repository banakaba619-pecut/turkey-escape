// The world the turkey runs through: sky, sun/moon, parallax hills,
// barn, fences, trees and the ground itself. One job: draw the place.
// Stages change the palette as the run crosses farmyard, pumpkin patch,
// kitchen and forest gate.

import { VIEW, GROUND_Y, STAGES } from './config.js';

export function createWorld(rng) {
  // Pre-scattered scenery so the parallax never looks empty.
  const hills = [];
  for (let i = 0; i < 14; i++) hills.push({ x: i * 320 + rng() * 160, r: 180 + rng() * 160 });
  const trees = [];
  for (let i = 0; i < 26; i++) trees.push({ x: i * 260 + rng() * 180, h: 90 + rng() * 70, kind: i % 3 });
  const clouds = [];
  for (let i = 0; i < 8; i++) clouds.push({ x: rng() * 2000, y: 50 + rng() * 130, s: 0.7 + rng() * 0.9, v: 8 + rng() * 14 });
  const pumpkins = [];
  for (let i = 0; i < 20; i++) pumpkins.push({ x: i * 420 + rng() * 240, s: 0.8 + rng() * 0.7 });

  let scroll = 0;

  function stageAt(distance) {
    let stage = STAGES[0];
    let idx = 0;
    for (let i = 0; i < STAGES.length; i++) {
      if (distance >= STAGES[i].from) {
        stage = STAGES[i];
        idx = i;
      }
    }
    return { stage, idx };
  }

  function drawSky(ctx, stage, t) {
    const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    g.addColorStop(0, stage.sky[0]);
    g.addColorStop(1, stage.sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW.w, GROUND_Y + 2);
    // Sun or moon, drifting slowly with the run.
    const sx = 1050 - (scroll * 0.02) % 300;
    const sy = 110;
    ctx.fillStyle = stage.idx === 2 ? '#f5f0dc' : '#fff3b0';
    ctx.beginPath();
    ctx.arc(sx, sy, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,243,176,0.25)';
    ctx.beginPath();
    ctx.arc(sx, sy, 62, 0, Math.PI * 2);
    ctx.fill();
    // Clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const c of clouds) {
      const cx = ((c.x - scroll * 0.05 - t * c.v) % 2200 + 2200) % 2200 - 400;
      ctx.beginPath();
      ctx.ellipse(cx, c.y, 70 * c.s, 22 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 44 * c.s, c.y + 6, 46 * c.s, 17 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHills(ctx, stage) {
    ctx.fillStyle = stage.idx === 2 ? '#2e2138' : '#9dbb6a';
    for (const h of hills) {
      const hx = ((h.x - scroll * 0.15) % 2600 + 2600) % 2600 - 300;
      ctx.beginPath();
      ctx.arc(hx, GROUND_Y + 40, h.r, Math.PI, 0);
      ctx.fill();
    }
  }

  function drawMid(ctx, stage, distance) {
    // Barn on the farmyard, kitchen house at night, trees everywhere.
    const bx = 900 - scroll * 0.35;
    if (distance < 900) {
      ctx.fillStyle = '#a63d2f';
      ctx.fillRect(bx, GROUND_Y - 190, 220, 190);
      ctx.fillStyle = '#7c2d22';
      ctx.beginPath();
      ctx.moveTo(bx - 14, GROUND_Y - 190);
      ctx.lineTo(bx + 110, GROUND_Y - 270);
      ctx.lineTo(bx + 234, GROUND_Y - 190);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(bx + 80, GROUND_Y - 120, 60, 70);
      ctx.strokeStyle = '#7c2d22';
      ctx.lineWidth = 4;
      ctx.strokeRect(bx + 80, GROUND_Y - 120, 60, 70);
    }
    if (distance >= 1600 && distance < 2400) {
      ctx.fillStyle = '#5d3a2a';
      ctx.fillRect(bx + 300, GROUND_Y - 150, 180, 150);
      ctx.fillStyle = '#ffd27f';
      ctx.fillRect(bx + 330, GROUND_Y - 120, 34, 40);
      ctx.fillRect(bx + 410, GROUND_Y - 120, 34, 40);
      ctx.fillStyle = '#3a241a';
      ctx.beginPath();
      ctx.moveTo(bx + 290, GROUND_Y - 150);
      ctx.lineTo(bx + 390, GROUND_Y - 210);
      ctx.lineTo(bx + 490, GROUND_Y - 150);
      ctx.closePath();
      ctx.fill();
    }
    // Trees.
    for (const tr of trees) {
      const tx = ((tr.x - scroll * 0.3) % 3400 + 3400) % 3400 - 300;
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(tx, GROUND_Y - tr.h * 0.55, 14, tr.h * 0.55);
      ctx.fillStyle = tr.kind === 0 ? '#c96a2e' : tr.kind === 1 ? '#d98a2e' : '#8a6b2f';
      ctx.beginPath();
      ctx.arc(tx + 7, GROUND_Y - tr.h * 0.75, tr.h * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    // Pumpkins scattered on the ground in the patch and later.
    if (distance >= 700) {
      ctx.fillStyle = '#e8722a';
      for (const p of pumpkins) {
        const px = ((p.x - scroll * 0.6) % 3600 + 3600) % 3600 - 300;
        ctx.beginPath();
        ctx.ellipse(px, GROUND_Y - 12 * p.s, 26 * p.s, 20 * p.s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6b4423';
        ctx.fillRect(px - 2, GROUND_Y - 34 * p.s, 5, 12);
        ctx.fillStyle = '#e8722a';
      }
    }
  }

  function drawGround(ctx, stage, distance) {
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, GROUND_Y, VIEW.w, VIEW.h - GROUND_Y);
    ctx.fillStyle = stage.grass;
    ctx.fillRect(0, GROUND_Y, VIEW.w, 14);
    // Grass tufts scrolling by.
    ctx.strokeStyle = stage.grass;
    ctx.lineWidth = 3;
    const off = scroll % 90;
    for (let x = -off; x < VIEW.w; x += 90) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y + 2);
      ctx.lineTo(x + 6, GROUND_Y - 12);
      ctx.moveTo(x + 12, GROUND_Y + 2);
      ctx.lineTo(x + 16, GROUND_Y - 10);
      ctx.stroke();
    }
    // Distance markers: a little sign every 250 m.
    const signAt = Math.floor(distance / 250) * 250;
    const signX = VIEW.w - 140 - ((distance % 250) / 250) * (VIEW.w + 300);
    if (distance > 100 && signX > -80 && signX < VIEW.w) {
      ctx.fillStyle = '#f5e9c9';
      ctx.fillRect(signX, GROUND_Y - 96, 84, 52);
      ctx.fillStyle = '#6b4423';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${signAt} m`, signX + 42, GROUND_Y - 64);
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(signX + 38, GROUND_Y - 44, 8, 44);
    }
  }

  return {
    update(dt, speed) {
      scroll += speed * dt;
    },
    draw(ctx, distance, t) {
      const { stage } = stageAt(distance);
      drawSky(ctx, stage, t);
      drawHills(ctx, stage);
      drawMid(ctx, stage, distance);
      drawGround(ctx, stage, distance);
    },
    stageAt,
  };
}
