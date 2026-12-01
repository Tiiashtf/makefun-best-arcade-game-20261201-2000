// Every sprite is drawn from canvas paths — no image files, no borrowed art.
// Each function draws one thing at (x, y) with the game's own palette; `t` is the
// running clock so wings flap, cores pulse and spinners turn.

function glowCircle(ctx, x, y, radius, color, alpha) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/** The player: Lumen, a lantern-moth. Wings flap with `t`, body tilts with `tilt`. */
export function drawLanternMoth(ctx, x, y, t, tilt, invulnerable) {
  const flap = Math.sin(t * 14) * 0.55;
  const blink = invulnerable && Math.floor(t * 12) % 2 === 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt * 0.18);
  if (blink) ctx.globalAlpha = 0.35;
  glowCircle(ctx, 0, 0, 34, 'rgba(125,249,255,0.35)', 1);
  // Wings.
  ctx.fillStyle = '#4cc9f0';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.rotate(-0.5 - flap * 0.5);
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.quadraticCurveTo(20, -18, 30, -6);
    ctx.quadraticCurveTo(22, 8, 2, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = '#e8fdff';
  ctx.beginPath();
  ctx.ellipse(0, 0, 6, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Lantern belly: the warm light the moth carries.
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(0, 6, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Antennae.
  ctx.strokeStyle = '#7df9ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-3, -12);
  ctx.quadraticCurveTo(-8, -20, -12, -22);
  ctx.moveTo(3, -12);
  ctx.quadraticCurveTo(8, -20, 12, -22);
  ctx.stroke();
  ctx.restore();
}

/** A wisp: a jagged little flame with two ember eyes, drifting down. */
export function drawWisp(ctx, x, y, radius, t) {
  const wobble = Math.sin(t * 6 + x * 0.05) * 2;
  ctx.save();
  ctx.translate(x + wobble, y);
  glowCircle(ctx, 0, 0, radius * 1.8, 'rgba(255,93,143,0.30)', 1);
  ctx.fillStyle = '#ff5d8f';
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.quadraticCurveTo(radius, -radius * 0.4, radius * 0.8, radius * 0.5);
  ctx.quadraticCurveTo(radius * 0.3, radius, 0, radius * 0.7);
  ctx.quadraticCurveTo(-radius * 0.3, radius, -radius * 0.8, radius * 0.5);
  ctx.quadraticCurveTo(-radius, -radius * 0.4, 0, -radius);
  ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(-4.5, -2, 2.2, 0, Math.PI * 2);
  ctx.arc(4.5, -2, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A darter: a sharp arrowhead that telegraphs, then dives at the player. */
export function drawDarter(ctx, x, y, angle, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const pulse = 1 + Math.sin(t * 10) * 0.08;
  ctx.scale(pulse, pulse);
  glowCircle(ctx, 0, 0, 30, 'rgba(199,125,255,0.30)', 1);
  ctx.fillStyle = '#c77dff';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f1e4ff';
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-6, -5);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-6, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A weaver: a spinning three-armed spinner that fires slow orbs. */
export function drawWeaver(ctx, x, y, radius, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 2.2);
  glowCircle(ctx, 0, 0, radius * 1.9, 'rgba(255,140,66,0.28)', 1);
  ctx.fillStyle = '#ff8c42';
  for (let i = 0; i < 3; i += 1) {
    ctx.rotate((Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(radius, -6);
    ctx.lineTo(radius + 6, 0);
    ctx.lineTo(radius, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A bulwark: a big spiked ring with a burning core; slow, armoured, generous. */
export function drawBulwark(ctx, x, y, radius, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 0.5);
  glowCircle(ctx, 0, 0, radius * 1.7, 'rgba(239,71,111,0.30)', 1);
  ctx.fillStyle = '#ef476f';
  ctx.beginPath();
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2;
    const outer = i % 2 === 0 ? radius : radius * 0.72;
    const px = Math.cos(angle) * outer;
    const py = Math.sin(angle) * outer;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a0d1e';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.52, 0, Math.PI * 2);
  ctx.fill();
  const corePulse = radius * (0.3 + Math.sin(t * 5) * 0.05);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(0, 0, corePulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A spark: the gold pickup everything drops. Four points, warm glow, slow spin. */
export function drawSpark(ctx, x, y, t) {
  const pulse = 1 + Math.sin(t * 8 + x) * 0.15;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 2 + y * 0.01) * 0.3);
  ctx.scale(pulse, pulse);
  glowCircle(ctx, 0, 0, 20, 'rgba(255,207,63,0.4)', 1);
  ctx.fillStyle = '#ffcf3f';
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(3, -3);
  ctx.lineTo(9, 0);
  ctx.lineTo(3, 3);
  ctx.lineTo(0, 9);
  ctx.lineTo(-3, 3);
  ctx.lineTo(-9, 0);
  ctx.lineTo(-3, -3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A player ember-bullet: a short bright streak, always travelling up. */
export function drawEmberBullet(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  glowCircle(ctx, 0, 0, 12, 'rgba(255,209,102,0.5)', 1);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.ellipse(0, 0, 3, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff8e0';
  ctx.beginPath();
  ctx.ellipse(0, -2, 1.5, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** An enemy orb: a pulsing magenta shot the weavers and bulwarks throw. */
export function drawOrb(ctx, x, y, t) {
  const pulse = 1 + Math.sin(t * 9) * 0.12;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  glowCircle(ctx, 0, 0, 18, 'rgba(255,77,109,0.4)', 1);
  ctx.fillStyle = '#ff4d6d';
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffb3c1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** One lantern icon for the lives counter: lit while the life is held, dim after. */
export function drawLanternIcon(ctx, x, y, lit, t) {
  ctx.save();
  ctx.translate(x, y);
  if (lit) glowCircle(ctx, 0, 0, 14, 'rgba(255,209,102,0.45)', 1);
  ctx.strokeStyle = lit ? '#ffd166' : '#4a5578';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -8);
  ctx.lineTo(6, -8);
  ctx.lineTo(8, 8);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  ctx.stroke();
  if (lit) {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5 + Math.sin(t * 6 + x) * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(-3, -8);
  ctx.lineTo(3, -8);
  ctx.stroke();
  ctx.restore();
}
