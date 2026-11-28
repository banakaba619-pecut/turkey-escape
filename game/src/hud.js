// The HUD and the menus: title, pause, caught and escaped screens.
// One job: tell the player what is happening and what to do next.
// Scores glide with Ola so the numbers count up smoothly instead of
// snapping — the same library that glides the turkey's speed.

import { VIEW, GROUND_Y, RUN, POWERUPS } from './config.js';

export function createHud() {
  let olaScore = null;
  if (window.Ola) olaScore = new window.Ola({ score: 0 }, 300);
  let shownScore = 0;
  let best = 0;
  try {
    best = Number(localStorage.getItem('turkey-run-best') || 0);
  } catch (e) {
    best = 0;
  }

  function setScore(v) {
    if (olaScore) olaScore.set({ score: v });
    else shownScore = v;
  }
  function scoreNow() {
    if (olaScore) return Math.round(olaScore.get('score'));
    return Math.round(shownScore);
  }
  function saveBest(v) {
    if (v > best) {
      best = v;
      try {
        localStorage.setItem('turkey-run-best', String(v));
      } catch (e) {
        /* storage unavailable */
      }
    }
  }

  function bar(ctx, x, y, w, h, frac, fill, label) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h / 2);
    ctx.fill();
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, Math.max(0, frac))), h - 4, (h - 4) / 2);
    ctx.fill();
    if (label) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + w / 2, y + h - 6);
    }
  }

  function drawPlay(ctx, g) {
    // Top-left: score, combo, distance.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.roundRect(18, 16, 300, 96, 14);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(String(scoreNow()).padStart(6, '0'), 34, 56);
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(`DISTANCE ${Math.floor(g.distance)} m / ${RUN.goalDistance} m`, 34, 82);
    if (g.combo > 1) {
      ctx.fillStyle = '#ff9e5e';
      ctx.font = 'bold 20px sans-serif';
      ctx.fillText(`COMBO x${g.combo}`, 34, 104);
    }
    // Top-right: lives + stage.
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.roundRect(VIEW.w - 318, 16, 300, 96, 14);
    ctx.fill();
    ctx.font = '28px sans-serif';
    let hearts = '';
    for (let i = 0; i < RUN.lives; i++) hearts += i < g.lives ? '❤️' : '🖤';
    ctx.fillText(hearts, VIEW.w - 34, 56);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(g.stageName, VIEW.w - 34, 84);
    ctx.fillStyle = '#ffd94d';
    ctx.font = '15px sans-serif';
    ctx.fillText(g.stageSub, VIEW.w - 34, 104);
    // Farmer gap meter, bottom-left: how close is he?
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.roundRect(18, VIEW.h - 64, 340, 46, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('FARMER', 30, VIEW.h - 34);
    const frac = 1 - g.gap / 420;
    bar(ctx, 110, VIEW.h - 52, 220, 20, frac, frac > 0.75 ? '#ff3b30' : frac > 0.5 ? '#ff9e5e' : '#7fd4ff', null);
    if (frac > 0.75) {
      ctx.fillStyle = '#ff3b30';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText("HE'S RIGHT BEHIND YOU!", 110, VIEW.h - 58);
    }
    // Active power-ups, bottom-right.
    let px = VIEW.w - 30;
    ctx.textAlign = 'right';
    for (const [key, left] of Object.entries(g.effects)) {
      const def = POWERUPS[key];
      if (!def) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.roundRect(px - 190, VIEW.h - 64, 190, 46, 12);
      ctx.fill();
      ctx.fillStyle = def.color;
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(`${def.name}  ${left > 0 ? Math.ceil(left) + 's' : 'READY'}`, px - 14, VIEW.h - 34);
      px -= 200;
    }
    if (g.shield) {
      ctx.fillStyle = '#7fd4ff';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('⛨ Feather Shield ready', VIEW.w - 44, VIEW.h - 76);
    }
    // Hide hint.
    if (g.canHide) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Hold H to hide in the hay!', VIEW.w / 2, VIEW.h - 120);
    }
    // Controls reminder, faint.
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('↑ / Space jump ×2   ↓ slide   → sprint   H hide   P pause   M mute', VIEW.w / 2, VIEW.h - 14);
  }

  function panel(ctx, title, lines, accent) {
    ctx.fillStyle = 'rgba(20,12,8,0.72)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = '#fff8e7';
    ctx.beginPath();
    ctx.roundRect(VIEW.w / 2 - 360, 150, 720, 440, 22);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(VIEW.w / 2 - 360, 150, 720, 84, [22, 22, 0, 0]);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, VIEW.w / 2, 206);
    ctx.fillStyle = '#3a2e22';
    ctx.font = '22px sans-serif';
    lines.forEach((ln, i) => ctx.fillText(ln, VIEW.w / 2, 286 + i * 40));
  }

  function drawTitle(ctx, bestScore) {
    ctx.fillStyle = 'rgba(20,12,8,0.45)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 84px sans-serif';
    ctx.fillText('TURKEY RUN', VIEW.w / 2, 190);
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('One turkey. One hungry farmer. Zero Thanksgiving dinners.', VIEW.w / 2, 240);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText('Run 2,000 m from the farmyard to the forest gate.', VIEW.w / 2, 300);
    ctx.fillText('Jump the fences and ovens, dodge the carving knives,', VIEW.w / 2, 332);
    ctx.fillText('grab corn, hide in the hay — and never let the farmer catch you.', VIEW.w / 2, 364);
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('↑ / Space jump (twice!)    ↓ slide    → sprint    H hide in hay', VIEW.w / 2, 430);
    ctx.fillStyle = '#fff';
    ctx.font = '18px sans-serif';
    ctx.fillText('Power-ups: ★ Golden Corn  ⛨ Feather Shield  ◷ Gravy Slow-Mo', VIEW.w / 2, 470);
    ctx.fillText('◉ Pumpkin Pie  🧲 Corn Magnet  🌶 Chili Dash', VIEW.w / 2, 498);
    ctx.fillStyle = '#7fd4ff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Press ENTER or click to run!', VIEW.w / 2, 560);
    if (bestScore > 0) {
      ctx.fillStyle = '#fff';
      ctx.font = '20px sans-serif';
      ctx.fillText(`Best score: ${bestScore}`, VIEW.w / 2, 606);
    }
  }

  function drawCaught(ctx, g) {
    panel(ctx, 'CAUGHT!', [
      'The farmer got you — Thanksgiving dinner it is.',
      `Score ${g.score}   •   Distance ${Math.floor(g.distance)} m`,
      `Best score: ${g.best}   •   Best combo: x${g.bestCombo || 0}`,
      'Press R or ENTER to run again',
    ], '#c0392b');
  }

  function drawEscaped(ctx, g) {
    panel(ctx, 'ESCAPED!', [
      'You made it to the forest gate — no dinner tonight!',
      `Score ${g.score}   •   Distance ${Math.floor(g.distance)} m`,
      `Best score: ${g.best}   •   Best combo: x${g.bestCombo || 0}`,
      'Press R or ENTER to run again',
    ], '#4c8a4c');
  }

  function drawPaused(ctx) {
    ctx.fillStyle = 'rgba(20,12,8,0.6)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 56px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW.w / 2, VIEW.h / 2 - 10);
    ctx.font = '20px sans-serif';
    ctx.fillText('Press P to keep running', VIEW.w / 2, VIEW.h / 2 + 34);
  }

  return {
    setScore,
    scoreNow,
    saveBest,
    best: () => best,
    drawPlay,
    drawTitle,
    drawCaught,
    drawEscaped,
    drawPaused,
  };
}
