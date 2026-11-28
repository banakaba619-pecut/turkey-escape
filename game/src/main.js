// Turkey Run — boot. One job: start the canvas, build the game, and
// honour the ?shot= pose used for screenshots.

import { createGame } from './game.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

const game = createGame(canvas, seed);
window.__turkey = game; // debug handle for playtests
if (shot) {
  // Pose the game for a screenshot, then let it run a few frames.
  game.pose(shot);
  // Keep the pose still for the shot: freeze the world by pausing the
  // loop's updates is complex, so instead the shot tool waits for
  // __shotReady and captures quickly; poses are chosen to read well
  // even a few frames in.
}
game.start();
