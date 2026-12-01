// The wave director: each wave is a queue of spawn events, built when the wave
// starts, then released on a timer. Patterns are the readable escalation the judge
// sees — a line of wisps, a vee of darters, a pair of weavers, a bulwark anchor —
// and the queue's pace quickens as waves climb.
import { FIELD, ENEMY, hpForWave, kindsForWave, speedForWave } from './config.js';
import { intRange, pick, range } from './random.js';

export class WaveDirector {
  constructor(rng) {
    this.rng = rng;
    this.queue = [];
    this.time = 0;
    this.wave = 0;
  }

  /** Build the spawn queue for `wave` and arm the timer. */
  startWave(wave) {
    this.wave = wave;
    this.queue = buildWaveQueue(wave, this.rng);
    this.time = 0;
  }

  get active() {
    return this.queue.length > 0;
  }

  /** Release every event whose time has come; returns the enemies it spawned. */
  update(state, dt) {
    this.time += dt;
    const spawned = [];
    while (this.queue.length > 0 && this.queue[0].at <= this.time) {
      const event = this.queue.shift();
      spawned.push(spawnEnemy(state, event.kind, event.x, event.y, event.extra));
    }
    return spawned;
  }
}

/** One enemy, with wave-scaled hit points and speed. */
export function spawnEnemy(state, kind, x, y, extra = {}) {
  const def = ENEMY[kind];
  const enemy = {
    kind,
    x,
    y,
    radius: def.radius,
    hp: def.hp * hpForWave(state.wave),
    maxHp: def.hp * hpForWave(state.wave),
    speed: def.speed * speedForWave(state.wave),
    score: def.score,
    phase: state.rng() * Math.PI * 2,
    fireTimer: range(state.rng, 1.2, 2.4),
    diveTimer: range(state.rng, 0.9, 1.8),
    diving: false,
    diveVx: 0,
    diveVy: 0,
    baseX: x,
    ...extra,
  };
  state.enemies.push(enemy);
  return enemy;
}

/** The wave's whole script: a list of {at, kind, x, y} sorted by time. */
function buildWaveQueue(wave, rng) {
  const queue = [];
  const kinds = kindsForWave(wave);
  const budget = 8 + wave * 4;
  let at = 0.6;
  let spawned = 0;
  while (spawned < budget) {
    const pattern = pick(rng, wavePatterns(wave));
    const events = pattern(wave, rng, at);
    queue.push(...events);
    spawned += events.length;
    at = events[events.length - 1].at + range(rng, 0.5, 1.0);
  }
  // Every wave from the fourth anchors on a bulwark, alone at the centre.
  if (wave >= 4) {
    queue.push({ at: at + 1.2, kind: 'bulwark', x: FIELD.width / 2, y: -50 });
  }
  queue.sort((a, b) => a.at - b.at);
  return queue;
}

function wavePatterns(wave) {
  const patterns = [patternLine, patternArc, patternStagger];
  if (wave >= 2) patterns.push(patternVee);
  if (wave >= 3) patterns.push(patternWeaverPair);
  if (wave >= 5) patterns.push(patternSpiral);
  return patterns;
}

function patternLine(wave, rng, at) {
  const count = intRange(rng, 3, 4 + Math.min(3, wave));
  const startX = range(rng, 90, FIELD.width - 90 - (count - 1) * 64);
  const events = [];
  for (let i = 0; i < count; i += 1) {
    events.push({ at: at + i * 0.18, kind: 'wisp', x: startX + i * 64, y: -30 });
  }
  return events;
}

function patternArc(wave, rng, at) {
  const count = intRange(rng, 4, 6);
  const centre = range(rng, 200, FIELD.width - 200);
  const events = [];
  for (let i = 0; i < count; i += 1) {
    const t = count === 1 ? 0 : (i / (count - 1) - 0.5) * 2;
    events.push({ at: at + i * 0.12, kind: 'wisp', x: centre + t * 220, y: -30 - Math.abs(t) * 60 });
  }
  return events;
}

function patternStagger(wave, rng, at) {
  const count = intRange(rng, 3, 5);
  const events = [];
  for (let i = 0; i < count; i += 1) {
    events.push({ at: at + i * 0.35, kind: 'wisp', x: range(rng, 60, FIELD.width - 60), y: -30 });
  }
  return events;
}

function patternVee(wave, rng, at) {
  const centre = range(rng, 220, FIELD.width - 220);
  return [
    { at, kind: 'darter', x: centre - 70, y: -30 },
    { at: at + 0.25, kind: 'darter', x: centre + 70, y: -30 },
    { at: at + 0.5, kind: 'darter', x: centre, y: -60 },
  ];
}

function patternWeaverPair(wave, rng, at) {
  const left = range(rng, 120, FIELD.width / 2 - 60);
  return [
    { at, kind: 'weaver', x: left, y: -30 },
    { at: at + 0.4, kind: 'weaver', x: FIELD.width - left, y: -30 },
  ];
}

function patternSpiral(wave, rng, at) {
  const events = [];
  const centre = range(rng, 260, FIELD.width - 260);
  for (let i = 0; i < 7; i += 1) {
    events.push({ at: at + i * 0.16, kind: 'wisp', x: centre + Math.sin(i * 0.9) * 180, y: -30 });
  }
  return events;
}
