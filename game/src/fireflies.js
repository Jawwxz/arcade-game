// Fireflies: the points. They drift with a lazy sine wander and glow.
// A golden firefly is worth 5x and only ever spawns close to a moth —
// the risk-reward heart of the game. A firefly drifting near a moth is
// "brave" and worth double, shown with a white ring.
export class Fireflies {
  constructor(rng, w, h) {
    this.rng = rng;
    this.w = w; this.h = h;
    this.list = [];
    this.time = 0;
  }

  clear() {
    this.list = [];
  }

  spawn(count, moths, goldenChance) {
    for (let i = 0; i < count; i++) {
      const golden = this.rng.next() < goldenChance;
      let x, y;
      if (golden && moths.length > 0) {
        // Golden fireflies hug a moth: the reward sits next to the danger.
        const m = moths[Math.floor(this.rng.next() * moths.length)];
        x = m.x + this.rng.range(-70, 70);
        y = m.y + this.rng.range(-70, 70);
      } else {
        x = this.rng.range(50, this.w - 50);
        y = this.rng.range(70, this.h - 50);
      }
      this.list.push({
        x: Math.max(24, Math.min(this.w - 24, x)),
        y: Math.max(56, Math.min(this.h - 24, y)),
        baseX: 0, baseY: 0,
        phase: this.rng.range(0, Math.PI * 2),
        speed: this.rng.range(0.4, 1.1),
        golden,
        r: golden ? 8 : 6,
        born: this.time,
      });
      const f = this.list[this.list.length - 1];
      f.baseX = f.x; f.baseY = f.y;
    }
  }

  update(dt) {
    this.time += dt;
    for (const f of this.list) {
      f.x = f.baseX + Math.sin(this.time * f.speed + f.phase) * 26;
      f.y = f.baseY + Math.cos(this.time * f.speed * 0.8 + f.phase) * 20;
    }
  }

  // Fireflies within this distance of any moth are brave (double points).
  isBrave(f, moths) {
    for (const m of moths) {
      if (Math.hypot(f.x - m.x, f.y - m.y) < 140) return true;
    }
    return false;
  }

  // Returns the fireflies collected by a circle at (x, y) with radius r.
  collectAt(x, y, r, moths) {
    const got = [];
    this.list = this.list.filter((f) => {
      if (Math.hypot(f.x - x, f.y - y) < r + f.r + 4) {
        got.push({ ...f, brave: this.isBrave(f, moths) });
        return false;
      }
      return true;
    });
    return got;
  }

  draw(ctx, moths) {
    for (const f of this.list) {
      const pulse = 0.65 + 0.35 * Math.sin(this.time * 3 * f.speed + f.phase);
      const brave = this.isBrave(f, moths);
      const color = f.golden ? '255, 200, 60' : '190, 255, 120';
      const glowR = f.golden ? 30 : 20;
      const glow = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, glowR);
      glow.addColorStop(0, `rgba(${color}, ${0.5 * pulse})`);
      glow.addColorStop(1, `rgba(${color}, 0)`);
      ctx.beginPath();
      ctx.arc(f.x, f.y, glowR, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * (0.8 + 0.2 * pulse), 0, Math.PI * 2);
      ctx.fillStyle = f.golden ? '#ffd94d' : '#d8ff9e';
      ctx.fill();
      if (brave) {
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r + 6, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }
}
