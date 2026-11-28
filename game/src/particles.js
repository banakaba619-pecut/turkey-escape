// Particles: feathers, dust, sparks and score popups. One job: make
// things feel alive when something happens.

export function createParticles() {
  const list = [];

  function burst(x, y, opts) {
    const n = opts.n || 12;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (opts.speed || 160) * (0.4 + Math.random() * 0.8);
      list.push({
        x,
        y,
        vx: Math.cos(a) * sp + (opts.vx || 0),
        vy: Math.sin(a) * sp - (opts.up || 60),
        life: (opts.life || 0.7) * (0.6 + Math.random() * 0.7),
        maxLife: opts.life || 0.7,
        size: (opts.size || 6) * (0.6 + Math.random() * 0.8),
        color: opts.color || '#fff',
        grav: opts.grav ?? 500,
        shape: opts.shape || 'dot',
      });
    }
  }

  function feathers(x, y, n = 10) {
    burst(x, y, { n, color: '#a0622d', speed: 120, up: 140, life: 1.1, size: 8, shape: 'feather', grav: 160 });
    burst(x, y, { n: n / 2, color: '#c98a4b', speed: 90, up: 120, life: 1.0, size: 6, shape: 'feather', grav: 140 });
  }

  function dust(x, y) {
    burst(x, y, { n: 5, color: '#d9c39a', speed: 60, up: 20, life: 0.5, size: 7, grav: 60 });
  }

  function sparks(x, y) {
    burst(x, y, { n: 14, color: '#ffd700', speed: 220, up: 80, life: 0.6, size: 5, grav: 300 });
  }

  function popup(x, y, text, color = '#fff') {
    list.push({ x, y, vx: 0, vy: -46, life: 1.0, maxLife: 1.0, size: 20, color, grav: 0, shape: 'text', text });
  }

  function update(dt) {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.life -= dt;
      if (p.life <= 0) {
        list.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.grav * dt;
      if (p.shape === 'feather') {
        p.vx *= 1 - 1.4 * dt;
        p.vy = Math.min(p.vy, 90);
      }
    }
  }

  function draw(ctx) {
    for (const p of list) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      if (p.shape === 'text') {
        // Dark pill behind the text: popups like "Pumpkin Patch +250"
        // used to vanish against white clouds / bright sky.
        ctx.font = `bold ${p.size}px sans-serif`;
        ctx.textAlign = 'center';
        const w = ctx.measureText(p.text).width;
        const padX = 12;
        const padY = 7;
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.beginPath();
        ctx.roundRect(p.x - w / 2 - padX, p.y - p.size - padY, w + padX * 2, p.size + padY * 2, 10);
        ctx.fill();
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
      } else if (p.shape === 'feather') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.size, p.size * 0.55, p.vx * 0.01, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  return { burst, feathers, dust, sparks, popup, update, draw, clear: () => { list.length = 0; } };
}
