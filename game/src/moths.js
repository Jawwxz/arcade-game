// Shadow moths: the threat. They drift toward the ember spirit, wings
// beating, and a touch costs a life. They never spawn on top of the player
// and they wobble, so their path stays readable — every death has a clear
// reason, and a careful keeper can always slip away.
export class Moths {
  constructor(rng, w, h) {
    this.rng = rng;
    this.w = w; this.h = h;
    this.list = [];
    this.time = 0;
  }

  clear() {
    this.list = [];
  }

  spawn(count, player, speed) {
    for (let i = 0; i < count; i++) {
      let x, y, tries = 0;
      do {
        x = this.rng.range(40, this.w - 40);
        y = this.rng.range(60, this.h - 40);
        tries++;
      } while (tries < 12 && Math.hypot(x - player.x, y - player.y) < 220);
      this.list.push({
        x, y,
        vx: 0, vy: 0,
        speed: speed * this.rng.range(0.85, 1.15),
        wing: this.rng.range(0, Math.PI * 2),
        wobble: this.rng.range(0, Math.PI * 2),
        r: 15,
      });
    }
  }

  update(dt, player) {
    this.time += dt;
    for (const m of this.list) {
      // Seek the player, with a sideways wobble so the path is readable.
      const dx = player.x - m.x;
      const dy = player.y - m.y;
      const dist = Math.hypot(dx, dy) || 1;
      const wob = Math.sin(this.time * 2.2 + m.wobble) * 0.55;
      const px = -dy / dist, py = dx / dist; // perpendicular
      const tx = (dx / dist + px * wob) * m.speed;
      const ty = (dy / dist + py * wob) * m.speed;
      m.vx += (tx - m.vx) * Math.min(1, dt * 2.2);
      m.vy += (ty - m.vy) * Math.min(1, dt * 2.2);
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.x = Math.max(18, Math.min(this.w - 18, m.x));
      m.y = Math.max(56, Math.min(this.h - 18, m.y));
      m.wing += dt * 11;
    }
  }

  draw(ctx) {
    for (const m of this.list) {
      const flap = Math.sin(m.wing) * 0.55;
      const ang = Math.atan2(m.vy, m.vx);
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(ang);
      // Wings.
      ctx.fillStyle = '#4a2d6b';
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.rotate(side * (0.5 + flap * 0.45));
        ctx.beginPath();
        ctx.ellipse(side * 2, -11, 13, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Body.
      ctx.fillStyle = '#2a1740';
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Glowing eyes.
      ctx.fillStyle = '#ff5d7a';
      ctx.beginPath(); ctx.arc(9, -2.5, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(9, 2.5, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
}
