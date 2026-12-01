// The bootstrap: one canvas, one loop. Live play runs on requestAnimationFrame with
// the keyboard and mouse; ?shot=start|play|surge|end stages one deterministic scene
// instead and renders it once, so screenshots are real frames of the game's own code.
import { FIELD, STEP } from './config.js';
import { World, EVENT_OVER } from './world.js';
import { drawScene } from './render.js';
import { stageShot } from './shots.js';
import { AudioEngine } from './audio.js';
import { Input } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '20261201');
const BEST_KEY = 'emberline-best';

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY) || '0') || 0;
  } catch {
    return 0;
  }
}

function saveBest(best) {
  try {
    window.localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // A private window refuses storage; the best score simply does not persist.
  }
}

const world = new World(seed, loadBest());
const audio = new AudioEngine();
world.audio = audio;

function resizeCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.width = Math.floor(FIELD.width * scale * window.devicePixelRatio);
  canvas.height = Math.floor(FIELD.height * scale * window.devicePixelRatio);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
  ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

/** The input snapshot one step reads: field coordinates, never CSS pixels. */
function readInput(input) {
  const move = input.moveVector();
  const scaleX = FIELD.width / canvas.getBoundingClientRect().width;
  const scaleY = FIELD.height / canvas.getBoundingClientRect().height;
  const mouseActive = input.mouse.inside && performance.now() - input.mouse.movedAt < 1500;
  return {
    mx: move.x,
    my: move.y,
    fire: input.fireHeld(),
    surge: input.surgePressed(),
    mouseX: input.mouse.x * scaleX,
    mouseY: input.mouse.y * scaleY,
    mouseActive,
  };
}

function announceStatus() {
  if (!statusLine) return;
  if (world.screen === 'title') statusLine.textContent = 'EMBERLINE. Press Enter to begin.';
  else if (world.screen === 'over') statusLine.textContent = `Game over. Final score ${world.score}.`;
  else statusLine.textContent = `Score ${world.score}, wave ${world.wave}, ${world.lives} lanterns left.`;
}

if (shotName) {
  // Screenshot mode: no audio, no loop — one staged frame, then a flag for the camera.
  const staged = stageShot(shotName, world);
  world.best = Math.max(world.best, staged.best);
  drawScene(ctx, world);
  announceStatus();
  document.title = 'shot-ready';
  window.__emberline = { world, screen: staged.screen, score: world.score };
} else {
  const input = new Input(canvas);
  input.onFirstGesture = () => audio.ensure();
  let last = performance.now();
  let accumulator = 0;

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (input.consumePressed('KeyM')) audio.setMuted(!audio.muted);
    if (input.consumePressed('KeyP') && world.screen === 'play') {
      world.paused = !world.paused;
    }
    if (!world.paused) {
      accumulator += dt;
      let guard = 0;
      while (accumulator >= STEP && guard < 5) {
        const snapshot = readInput(input);
        const events = world.step(STEP, snapshot);
        accumulator -= STEP;
        guard += 1;
        if (events & EVENT_OVER) saveBest(world.best);
      }
      if (guard === 5) accumulator = 0;
    }
    if (world.screen === 'title' && (input.startPressed() || input.mouse.down)) {
      audio.ensure();
      world.startGame();
      audio.startMusic();
    } else if (world.screen === 'over' && input.startPressed()) {
      audio.ensure();
      world.startGame();
    }
    input.endFrame();
    drawScene(ctx, world);
    announceStatus();
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);
  window.__emberline = { world };
}
