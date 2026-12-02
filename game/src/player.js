// The ember spirit: a small glowing orb the player steers with the mouse
// (it chases the cursor) or with WASD / arrow keys. A soft flame trail
// follows it; after a hit it blinks while invulnerable.
export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.r = 13;
    this.invuln = 0; // seconds of post-hit invulnerability left
    this.trail = []; // recent positions for the flame trail
    this.flicker = 0;
  }

  reset(x, y) {
    this.x = x; this.y = y;
    this.vx = 0; this.vy = 0;
    this.invuln = 0;
    this.trail = [];
  }

  update(input, dt, w, h) {
    const accel = 2600;
    const maxSpeed = 380;
    let ax = 0, ay = 0;
    if (input.keys.has('arrowleft') || input.keys.has('a')) ax -= 1;
    if (input.keys.has('arrowright') || input.keys.has('d')) ax += 1;
    if (input.keys.has('arrowup') || input.keys.has('w')) ay -= 1;
    if (input.keys.has('arrowdown') || input.keys.has('s')) ay += 1;

    if (ax !== 0 || ay !== 0) {
      // Keyboard steering: accelerate in the pressed direction.
      const len = Math.hypot(ax, ay);
      this.vx += (ax / len) * accel * dt;
      this.vy += (ay / len) * accel * dt;
      input.mouseActive = false;
    } else if (input.mouseActive) {
      // Mouse steering: spring toward the cursor, faster when far away.
      const dx = input.mouseX - this.x;
      const dy = input.mouseY - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        const pull = Math.min(1, dist / 90) * 1400;
        this.vx += (dx / dist) * pull * dt;
        this.vy += (dy / dist) * pull * dt;
      }
    }

    // Drag + speed cap.
    this.vx *= Math.pow(0.0015, dt);
    this.vy *= Math.pow(0.0015, dt);
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > maxSpeed) {
      this.vx = (this.vx / speed) * maxSpeed;
      this.vy = (this.vy / speed) * maxSpeed;
    }
    this.x = Math.max(this.r, Math.min(w - this.r, this.x + this.vx * dt));
    this.y = Math.max(this.r, Math.min(h - this.r, this.y + this.vy * dt));

    this.trail.unshift({ x: this.x, y: this.y });
    if (this.trail.length > 14) this.trail.pop();
    if (this.invuln > 0) this.invuln -= dt;
    this.flicker += dt;
  }

  draw(ctx) {
    // Flame trail, fading.
    for (let i = this.trail.length - 1; i >= 1; i--) {
      const p = this.trail[i];
      const alpha = (1 - i / this.trail.length) * 0.35;
      ctx.beginPath();
      ctx.arc(p.x, p.y, this.r * (1 - i / this.trail.length) * 0.7, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 140, 40, ${alpha})`;
      ctx.fill();
    }
    const blink = this.invuln > 0 && Math.floor(this.flicker * 14) % 2 === 0;
    if (blink) return; // blink while invulnerable

    // Glow halo.
    const glow = ctx.createRadialGradient(this.x, this.y, 2, this.x, this.y, 46);
    glow.addColorStop(0, 'rgba(255, 190, 80, 0.55)');
    glow.addColorStop(0.5, 'rgba(255, 120, 40, 0.18)');
    glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.beginPath();
    ctx.arc(this.x, this.y, 46, 0, Math.PI * 2);
    ctx.fillStyle = glow;
    ctx.fill();

    // Ember core.
    const core = ctx.createRadialGradient(this.x - 3, this.y - 4, 1, this.x, this.y, this.r);
    core.addColorStop(0, '#fff6d8');
    core.addColorStop(0.45, '#ffb347');
    core.addColorStop(1, '#ff6a00');
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    ctx.fillStyle = core;
    ctx.fill();

    // Two eyes, looking toward the velocity.
    const look = Math.min(3, Math.hypot(this.vx, this.vy) / 120);
    const ex = (this.vx / Math.max(1, Math.hypot(this.vx, this.vy))) * look || 0;
    const ey = (this.vy / Math.max(1, Math.hypot(this.vx, this.vy))) * look || 0;
    ctx.fillStyle = '#241505';
    ctx.beginPath(); ctx.arc(this.x - 4.5 + ex, this.y - 2 + ey, 2.1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(this.x + 4.5 + ex, this.y - 2 + ey, 2.1, 0, Math.PI * 2); ctx.fill();
  }
}
