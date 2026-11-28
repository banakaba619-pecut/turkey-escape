// Hazards and the ground to hide in. One job: spawn, move, draw and
// collide the things that can hurt the turkey — ovens, carving knives,
// fences, rolling pumpkins, mud — plus the haystacks to hide in.

import { VIEW, GROUND_Y } from './config.js';
import { pick, range, chance } from './random.js';

export function createObstacles(rng) {
  const list = [];

  function spawn(kind, x, speedMul) {
    const base = { kind, x, speedMul: speedMul || 1, passed: false, t: rng() * 10 };
    if (kind === 'fence') Object.assign(base, { w: 46, h: 78, y: GROUND_Y - 78 });
    if (kind === 'hay') Object.assign(base, { w: 120, h: 64, y: GROUND_Y - 64 });
    if (kind === 'oven') Object.assign(base, { w: 96, h: 118, y: GROUND_Y - 118 });
    if (kind === 'knife') Object.assign(base, { w: 90, h: 26, y: GROUND_Y - 210 - rng() * 120, vy: 0, spin: rng() * 6 });
    if (kind === 'pumpkin') Object.assign(base, { w: 64, h: 56, y: GROUND_Y - 56, roll: rng() * 6 });
    if (kind === 'mud') Object.assign(base, { w: 150, h: 16, y: GROUND_Y - 8 });
    if (kind === 'haystack') Object.assign(base, { w: 150, h: 110, y: GROUND_Y - 110, hide: true });
    list.push(base);
    return base;
  }

  function update(dt, speed, timeScale) {
    const sdt = dt * timeScale;
    for (let i = list.length - 1; i >= 0; i--) {
      const o = list[i];
      o.x -= speed * sdt * o.speedMul;
      o.t += sdt;
      if (o.kind === 'knife') {
        o.spin += sdt * 6;
        o.y += Math.sin(o.t * 3) * 26 * sdt;
      }
      if (o.kind === 'pumpkin') o.roll += sdt * 5;
      if (o.x < -220) list.splice(i, 1);
    }
  }

  function box(o) {
    if (o.kind === 'knife') return { x: o.x + 8, y: o.y + 4, w: o.w - 16, h: o.h - 8 };
    if (o.kind === 'mud') return { x: o.x + 6, y: o.y, w: o.w - 12, h: o.h };
    if (o.kind === 'haystack') return { x: o.x + 10, y: o.y + 10, w: o.w - 20, h: o.h - 10 };
    return { x: o.x + 6, y: o.y + 4, w: o.w - 12, h: o.h - 4 };
  }

  function draw(ctx) {
    for (const o of list) {
      if (o.kind === 'fence') {
        ctx.fillStyle = '#8a5a2b';
        ctx.fillRect(o.x, o.y + 10, 8, o.h - 10);
        ctx.fillRect(o.x + o.w - 8, o.y + 10, 8, o.h - 10);
        ctx.fillRect(o.x - 4, o.y + 22, o.w + 8, 10);
        ctx.fillRect(o.x - 4, o.y + 48, o.w + 8, 10);
      } else if (o.kind === 'hay') {
        ctx.fillStyle = '#d9a441';
        ctx.beginPath();
        ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b9822e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2 - 12, o.h / 2 - 10, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (o.kind === 'oven') {
        ctx.fillStyle = '#3d3d3d';
        ctx.fillRect(o.x, o.y, o.w, o.h);
        ctx.fillStyle = '#222';
        ctx.fillRect(o.x + 10, o.y + 14, o.w - 20, o.h - 26);
        const flick = 0.6 + Math.sin(o.t * 9) * 0.4;
        ctx.fillStyle = `rgba(255,${120 + Math.floor(80 * flick)},30,${0.75 + flick * 0.25})`;
        ctx.beginPath();
        ctx.moveTo(o.x + 22, o.y + o.h - 16);
        ctx.quadraticCurveTo(o.x + o.w / 2, o.y + 26 - flick * 18, o.x + o.w - 22, o.y + o.h - 16);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f5e9c9';
        ctx.font = 'bold 15px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('HOT!', o.x + o.w / 2, o.y - 10);
      } else if (o.kind === 'knife') {
        ctx.save();
        ctx.translate(o.x + o.w / 2, o.y + o.h / 2);
        ctx.rotate(Math.sin(o.spin) * 0.5);
        ctx.fillStyle = '#dfe6ea';
        ctx.beginPath();
        ctx.moveTo(-44, -6);
        ctx.lineTo(20, -9);
        ctx.lineTo(44, 0);
        ctx.lineTo(20, 9);
        ctx.lineTo(-44, 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#6b4423';
        ctx.fillRect(-44, -7, 16, 14);
        ctx.restore();
      } else if (o.kind === 'pumpkin') {
        ctx.save();
        ctx.translate(o.x + o.w / 2, o.y + o.h);
        ctx.rotate(o.roll);
        ctx.fillStyle = '#e8722a';
        ctx.beginPath();
        ctx.ellipse(0, -o.h / 2, o.w / 2, o.h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#222';
        ctx.beginPath();
        ctx.moveTo(-14, -o.h / 2 - 6);
        ctx.lineTo(-6, -o.h / 2 + 2);
        ctx.lineTo(-14, -o.h / 2 + 8);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(14, -o.h / 2 - 6);
        ctx.lineTo(6, -o.h / 2 + 2);
        ctx.lineTo(14, -o.h / 2 + 8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (o.kind === 'mud') {
        ctx.fillStyle = '#5d3a1a';
        ctx.beginPath();
        ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2 + 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7a4d24';
        ctx.beginPath();
        ctx.ellipse(o.x + o.w / 2 - 20, o.y + 2, 22, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (o.kind === 'haystack') {
        ctx.fillStyle = '#e0aa3e';
        ctx.beginPath();
        ctx.moveTo(o.x, o.y + o.h);
        ctx.quadraticCurveTo(o.x + o.w / 2, o.y - 30, o.x + o.w, o.y + o.h);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#b9822e';
        ctx.lineWidth = 3;
        for (let i = 1; i <= 3; i++) {
          ctx.beginPath();
          ctx.moveTo(o.x + (o.w / 4) * i, o.y + o.h - 8);
          ctx.quadraticCurveTo(o.x + (o.w / 4) * i + 6, o.y + 30, o.x + (o.w / 4) * i, o.y + 4);
          ctx.stroke();
        }
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 17px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('HIDE — hold H', o.x + o.w / 2, o.y - 12);
      }
    }
  }

  return {
    list,
    spawn,
    update,
    draw,
    box,
    clear() {
      list.length = 0;
    },
    // The nearest haystack the turkey can dive into.
    nearestHaystack(turkeyX) {
      for (const o of list) {
        if (o.kind === 'haystack' && Math.abs(o.x + o.w / 2 - turkeyX) < 120) return o;
      }
      return null;
    },
  };
}
