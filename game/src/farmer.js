// The farmer: the chaser. One job: hunt the turkey.
// States: CHASE (gains ground when the turkey dawdles), SEARCH (the
// turkey is hiding in a haystack — suspicion rises, then he finds it),
// CORNER (near the forest gate he sprints, desperate for one last grab).

import { VIEW, GROUND_Y, FARMER } from './config.js';

export function createFarmer() {
  const f = {
    gap: FARMER.startGap,
    state: 'chase',
    searchT: 0,
    suspicion: 0,
    runPhase: 0,
    shoutT: 0,
  };
  let x = 0;

  function farmerX(turkeyX) {
    return turkeyX - f.gap - 70;
  }

  return {
    state: f,
    reset() {
      f.gap = FARMER.startGap;
      f.state = 'chase';
      f.searchT = 0;
      f.suspicion = 0;
      f.runPhase = 0;
      f.shoutT = 0;
    },
    // Returns 'caught' when the gap closes, otherwise null.
    update(dt, turkey, timeScale) {
      const sdt = dt * timeScale;
      f.runPhase += sdt * 9;
      if (f.shoutT > 0) f.shoutT -= sdt;
      if (turkey.state.hidden) {
        // The farmer stops at the haystack and searches it.
        f.state = 'search';
        f.searchT += sdt;
        f.suspicion += sdt / FARMER.searchTime;
        if (f.suspicion >= 1) {
          f.state = 'chase';
          f.suspicion = 0;
          f.searchT = 0;
          return 'found';
        }
        return null;
      }
      f.state = 'chase';
      f.suspicion = Math.max(0, f.suspicion - sdt * 0.5);
      // The gap is a tug of war with the turkey's speed: sprinting pulls
      // away from the farmer, dawdling lets him close in.
      const speed = turkey.state.speed;
      // Narrowed dead zone (was >300 / <220): the default speed 254.5
      // used to sit in the neutral zone, so passive play was safe.
      // Now the farmer closes in unless the player sprints — but at
      // half rate in the middle band (220–260), so a first-time player
      // has ~18 s to learn the controls instead of ~9 s. Below 220
      // (dawdling / mud) the full chaseGain still applies.
      if (speed > 280) f.gap += FARMER.chaseLose * sdt;
      else if (speed < 220) f.gap -= FARMER.chaseGain * sdt;
      else if (speed < 260) f.gap -= FARMER.chaseGain * 0.5 * sdt;
      if (turkey.state.stumbling > 0) f.gap -= FARMER.stumbleGain * sdt * 0.5;
      if (f.gap > FARMER.maxGap) f.gap = FARMER.maxGap;
      if (f.gap <= FARMER.catchGap) return 'caught';
      return null;
    },
    gain(px) {
      f.gap = Math.max(FARMER.catchGap, f.gap - px);
    },
    lose(px) {
      f.gap = Math.min(FARMER.maxGap, f.gap + px);
    },
    corner() {
      // Final stretch: the farmer sprints.
      f.gap = Math.max(60, f.gap - 40);
    },
    shout() {
      f.shoutT = 1.2;
    },
    draw(ctx, turkeyX) {
      x = farmerX(turkeyX);
      if (x < -140) return; // still off-screen to the left
      const bob = Math.sin(f.runPhase) * 3;
      ctx.save();
      ctx.translate(x + 40, GROUND_Y + bob * 0.3);
      // Legs, mid-stride.
      const swing = Math.sin(f.runPhase) * 14;
      ctx.strokeStyle = '#3a2e22';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(-8, -52);
      ctx.lineTo(-8 + swing, 0);
      ctx.moveTo(8, -52);
      ctx.lineTo(8 - swing, 0);
      ctx.stroke();
      // Overalls.
      ctx.fillStyle = '#4a6fa5';
      ctx.fillRect(-20, -104, 40, 54);
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(-20, -104, 40, 14);
      // Shirt arms reaching forward.
      ctx.strokeStyle = '#c0392b';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(12, -96);
      ctx.lineTo(38, -78 + Math.sin(f.runPhase * 1.4) * 6);
      ctx.stroke();
      // Head with straw hat.
      ctx.fillStyle = '#e8b88a';
      ctx.beginPath();
      ctx.arc(0, -122, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d9a441';
      ctx.beginPath();
      ctx.ellipse(0, -134, 30, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-13, -152, 26, 18);
      // Angry eyes + moustache.
      ctx.fillStyle = '#222';
      ctx.fillRect(-10, -128, 7, 3);
      ctx.fillRect(3, -128, 7, 3);
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(-8, -114, 16, 4);
      // Pitchfork in the back hand.
      ctx.strokeStyle = '#8a6d3b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-30, -60);
      ctx.lineTo(-44, -150);
      ctx.stroke();
      ctx.strokeStyle = '#c0c0c0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-44, -150);
      ctx.lineTo(-52, -168);
      ctx.moveTo(-44, -150);
      ctx.lineTo(-44, -170);
      ctx.moveTo(-44, -150);
      ctx.lineTo(-36, -168);
      ctx.stroke();
      ctx.restore();
      // Shout bubble.
      if (f.shoutT > 0) {
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#222';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(x + 30, GROUND_Y - 210, 150, 44, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#222';
        ctx.font = 'bold 20px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Come back here!', x + 105, GROUND_Y - 182);
      }
      // Searching: question marks above his head.
      if (f.state === 'search') {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 30px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('?', x + 40, GROUND_Y - 190 - Math.sin(f.runPhase * 2) * 6);
        // Suspicion bar.
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(x - 10, GROUND_Y - 176, 100, 8);
        ctx.fillStyle = '#ffcf3f';
        ctx.fillRect(x - 10, GROUND_Y - 176, 100 * f.suspicion, 8);
      }
    },
  };
}
