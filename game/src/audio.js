// Procedural sound: every effect is synthesised with WebAudio, so the
// game ships no audio files and plays offline. One job: make noise.

let ctx = null;
let muted = false;
let musicTimer = null;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise(dur, vol = 0.12, lowpass = 1200, delay = 0) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = lowpass;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(f);
  f.connect(g);
  g.connect(c.destination);
  src.start(t0);
}

export const sfx = {
  unlock() {
    ac();
  },
  jump() {
    tone(320, 0.16, 'square', 0.08, 640);
  },
  doubleJump() {
    tone(420, 0.14, 'square', 0.08, 880);
    tone(640, 0.1, 'sine', 0.06, 990, 0.05);
  },
  slide() {
    noise(0.18, 0.1, 900);
  },
  corn() {
    tone(880, 0.09, 'sine', 0.12, 1320);
  },
  combo() {
    tone(660, 0.08, 'triangle', 0.12, 990);
    tone(990, 0.1, 'triangle', 0.12, 1320, 0.06);
  },
  powerup() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'triangle', 0.12, null, i * 0.07));
  },
  hit() {
    tone(140, 0.25, 'sawtooth', 0.2, 60);
    noise(0.2, 0.18, 700);
  },
  shieldBreak() {
    tone(1200, 0.12, 'sine', 0.12, 300);
    noise(0.15, 0.1, 3000);
  },
  alarm() {
    tone(740, 0.12, 'square', 0.09, 740);
    tone(740, 0.12, 'square', 0.09, 740, 0.16);
  },
  caught() {
    [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sawtooth', 0.14, null, i * 0.18));
  },
  escaped() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.28, 'triangle', 0.14, null, i * 0.11));
  },
  click() {
    tone(700, 0.06, 'sine', 0.1, 900);
  },
  stage() {
    tone(523, 0.12, 'triangle', 0.1);
    tone(784, 0.2, 'triangle', 0.1, null, 0.1);
  },
  hide() {
    noise(0.3, 0.08, 500);
  },
};

// A tiny plucky bass loop while running. Started on play, stopped on end.
export function startMusic() {
  if (muted || musicTimer) return;
  const notes = [110, 0, 131, 0, 98, 0, 147, 0];
  let i = 0;
  musicTimer = setInterval(() => {
    if (muted) return;
    const f = notes[i % notes.length];
    if (f) tone(f, 0.22, 'triangle', 0.05);
    i++;
  }, 210);
}

export function stopMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}

export function setMuted(m) {
  muted = m;
  if (m) stopMusic();
}

export function isMuted() {
  return muted;
}
