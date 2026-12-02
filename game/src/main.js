// Emberlight — a firefly keeper arcade game.
// You are a little ember spirit in a dark garden. Gather fireflies to
// score; golden ones near the shadow moths are worth five times as much,
// and any firefly brave enough to drift near a moth pays double. A moth's
// touch costs a life. Clear the wave quota to climb to the next wave —
// each one brings more moths, faster, and richer fireflies.
import { Player } from './player.js';
import { Fireflies } from './fireflies.js';
import { Moths } from './moths.js';
import { Sfx } from './audio.js';
import { makeRng, timeSeed } from './rng.js';
import { setupShot } from './shots.js';

export const W = 960;
export const H = 640;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  W, H,
  state: 'title', // title | play | over
  paused: false,
  score: 0,
  best: 0,
  lives: 3,
  wave: 1,
  combo: 0,
  comboTimer: 0,
  quotaGot: 0,
  quotaNeed: 12,
  shake: 0,
  waveBanner: 0,
  waveBannerText: '',
  time: 0,
  player: null,
  fireflies: null,
  moths: null,
  sfx: new Sfx(),
  rng: makeRng(timeSeed()),
  stars: [],
  floaters: [], // little score popups
};

// Best score survives a session when the browser allows it.
try {
  game.best = Number(localStorage.getItem('emberlight-best') || 0) || 0;
} catch {
  game.best = 0;
}
function saveBest() {
  try { localStorage.setItem('emberlight-best', String(game.best)); } catch { /* private mode */ }
}

// ---- background: fixed stars and grass silhouettes, drawn once per frame ----
const bgRng = makeRng(20261202);
for (let i = 0; i < 90; i++) {
  game.stars.push({
    x: bgRng.range(0, W), y: bgRng.range(0, H * 0.55),
    r: bgRng.range(0.6, 1.8), tw: bgRng.range(0, Math.PI * 2),
  });
}
const grass = [];
for (let x = 8; x < W; x += 14) {
  grass.push({ x, h: bgRng.range(10, 34), lean: bgRng.range(-8, 8) });
}

// ---- input ----
const input = {
  keys: new Set(),
  mouseX: W / 2, mouseY: H / 2,
  mouseActive: false,
};
function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * W,
    y: ((e.clientY - rect.top) / rect.height) * H,
  };
}
canvas.addEventListener('mousemove', (e) => {
  const p = canvasPos(e);
  input.mouseX = p.x; input.mouseY = p.y;
  input.mouseActive = true;
});
canvas.addEventListener('mousedown', (e) => {
  const p = canvasPos(e);
  input.mouseX = p.x; input.mouseY = p.y;
  input.mouseActive = true;
  pressAction();
});
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  input.keys.add(k);
  if (k === 'enter' || k === ' ') pressAction();
  if (k === 'r' && game.state === 'over') startGame();
  if (k === 'p' && game.state === 'play') game.paused = !game.paused;
  if (k === 'm') game.sfx.toggleMute();
});
window.addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));

function pressAction() {
  game.sfx.ensure();
  if (game.state === 'title') startGame();
  else if (game.state === 'over') startGame();
}

// ---- game flow ----
function startGame() {
  game.state = 'play';
  game.paused = false;
  game.score = 0;
  game.lives = 3;
  game.wave = 1;
  game.combo = 0;
  game.comboTimer = 0;
  game.quotaGot = 0;
  game.quotaNeed = 12;
  game.shake = 0;
  game.floaters = [];
  game.player.reset(W / 2, H / 2 + 60);
  game.fireflies.clear();
  game.moths.clear();
  game.moths.spawn(2, game.player, 62);
  game.fireflies.spawn(9, game.moths.list, 0.08);
  showWaveBanner(1);
}

function showWaveBanner(n) {
  game.waveBanner = 2.2;
  game.waveBannerText = `WAVE ${n}`;
  game.sfx.wave();
}

function nextWave() {
  game.wave++;
  game.quotaGot = 0;
  game.quotaNeed = 12 + (game.wave - 1) * 2;
  game.moths.spawn(1 + Math.floor(game.wave / 2), game.player, 62 + game.wave * 9);
  game.fireflies.spawn(9, game.moths.list, 0.08 + game.wave * 0.015);
  showWaveBanner(game.wave);
}

function addFloater(x, y, text, color) {
  game.floaters.push({ x, y, text, color, life: 1 });
}

function collectFireflies() {
  const got = game.fireflies.collectAt(game.player.x, game.player.y, game.player.r, game.moths.list);
  for (const f of got) {
    game.combo = game.comboTimer > 0 ? Math.min(game.combo + 1, 8) : 1;
    game.comboTimer = 2.5;
    const mult = Math.min(game.combo, 5);
    let pts = 10 * mult;
    if (f.golden) pts = 50 * mult;
    else if (f.brave) pts *= 2;
    game.score += pts;
    game.quotaGot++;
    addFloater(f.x, f.y - 12, `+${pts}`, f.golden ? '#ffd94d' : '#d8ff9e');
    if (f.golden) game.sfx.golden();
    else game.sfx.collect(game.combo);
  }
  if (game.quotaGot >= game.quotaNeed) nextWave();
}

function hitByMoth() {
  if (game.player.invuln > 0) return;
  game.lives--;
  game.combo = 0;
  game.comboTimer = 0;
  game.shake = 0.35;
  game.sfx.hit();
  if (game.lives <= 0) {
    game.state = 'over';
    if (game.score > game.best) {
      game.best = game.score;
      saveBest();
    }
    game.sfx.gameover();
  } else {
    game.player.invuln = 2;
  }
}

// ---- update ----
function update(dt) {
  game.time += dt;
  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) game.combo = 0;
  }
  if (game.waveBanner > 0) game.waveBanner -= dt;
  if (game.shake > 0) game.shake -= dt;
  for (const fl of game.floaters) {
    fl.y -= 34 * dt;
    fl.life -= dt * 0.9;
  }
  game.floaters = game.floaters.filter((fl) => fl.life > 0);

  game.player.update(input, dt, W, H);
  game.fireflies.update(dt);
  game.moths.update(dt, game.player);
  collectFireflies();

  for (const m of game.moths.list) {
    if (Math.hypot(m.x - game.player.x, m.y - game.player.y) < m.r + game.player.r - 3) {
      hitByMoth();
      break;
    }
  }
  // Keep the garden stocked: never fewer than 6 fireflies on the field.
  if (game.fireflies.list.length < 6) {
    game.fireflies.spawn(6 - game.fireflies.list.length, game.moths.list, 0.08);
  }
}

// ---- drawing ----
function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0a0e24');
  g.addColorStop(0.6, '#0d1230');
  g.addColorStop(1, '#0a1a1a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Twinkling stars.
  for (const s of game.stars) {
    const a = 0.25 + 0.3 * Math.sin(game.time * 1.5 + s.tw);
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(200, 220, 255, ${Math.max(0.05, a)})`;
    ctx.fill();
  }
  // Grass silhouettes along the bottom.
  ctx.strokeStyle = 'rgba(40, 90, 70, 0.55)';
  ctx.lineWidth = 2;
  for (const b of grass) {
    ctx.beginPath();
    ctx.moveTo(b.x, H);
    ctx.quadraticCurveTo(b.x + b.lean, H - b.h * 0.6, b.x + b.lean * 1.6, H - b.h);
    ctx.stroke();
  }
}

function drawHud() {
  // Top bar.
  ctx.fillStyle = 'rgba(5, 8, 20, 0.55)';
  ctx.fillRect(0, 0, W, 52);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.beginPath(); ctx.moveTo(0, 52.5); ctx.lineTo(W, 52.5); ctx.stroke();

  // Lives (hearts) top-left.
  for (let i = 0; i < 3; i++) {
    const x = 30 + i * 30, y = 26;
    ctx.beginPath();
    ctx.fillStyle = i < game.lives ? '#ff5d7a' : 'rgba(255, 93, 122, 0.22)';
    ctx.arc(x - 5, y - 2, 6, 0, Math.PI * 2);
    ctx.arc(x + 5, y - 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 10, y);
    ctx.lineTo(x, y + 11);
    ctx.lineTo(x + 10, y);
    ctx.closePath();
    ctx.fill();
  }

  // Score top-center.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`SCORE  ${game.score.toLocaleString('en-US')}`, W / 2, 33);
  if (game.combo > 1) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`COMBO x${Math.min(game.combo, 5)}`, W / 2, 52 - 4);
  }

  // Wave top-right + quota.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9fd8ff';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`WAVE ${game.wave}`, W - 24, 30);
  ctx.fillStyle = '#7fa8c9';
  ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`${game.quotaGot}/${game.quotaNeed} fireflies`, W - 24, 48 - 4);
  ctx.textAlign = 'left';
}

function drawFloaters() {
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  for (const fl of game.floaters) {
    ctx.fillStyle = fl.color;
    ctx.globalAlpha = Math.max(0, fl.life);
    ctx.fillText(fl.text, fl.x, fl.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawTitle() {
  ctx.fillStyle = 'rgba(5, 8, 20, 0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('EMBERLIGHT', W / 2, 240);
  ctx.fillStyle = '#d8ff9e';
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('a firefly keeper arcade game', W / 2, 276);
  ctx.fillStyle = '#e8ecff';
  ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Gather fireflies. Golden ones near the moths pay 5x.', W / 2, 340);
  ctx.fillText('A white ring means double — a moth is close by.', W / 2, 366);
  ctx.fillText('One touch from a shadow moth costs a life. You have 3.', W / 2, 392);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('CLICK or press ENTER to start', W / 2, 460);
  if (game.best > 0) {
    ctx.fillStyle = '#9fd8ff';
    ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`BEST  ${game.best.toLocaleString('en-US')}`, W / 2, 496);
  }
  ctx.textAlign = 'left';
}

function drawGameOver() {
  ctx.fillStyle = 'rgba(5, 8, 20, 0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d7a';
  ctx.font = 'bold 58px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('GAME OVER', W / 2, 250);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`FINAL SCORE  ${game.score.toLocaleString('en-US')}`, W / 2, 316);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = '19px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`WAVE ${game.wave}  ·  BEST ${game.best.toLocaleString('en-US')}`, W / 2, 352);
  ctx.fillStyle = '#e8ecff';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press R or CLICK to play again', W / 2, 420);
  ctx.textAlign = 'left';
}

function drawWaveBanner() {
  if (game.waveBanner <= 0) return;
  const a = Math.min(1, game.waveBanner);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(game.waveBannerText, W / 2, H / 2 - 60);
  ctx.restore();
  ctx.textAlign = 'left';
}

function render() {
  ctx.save();
  if (game.shake > 0) {
    const s = game.shake * 22;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground();
  game.fireflies.draw(ctx, game.moths.list);
  game.moths.draw(ctx);
  game.player.draw(ctx);
  drawFloaters();
  drawHud();
  drawWaveBanner();
  if (game.state === 'title') drawTitle();
  if (game.state === 'over') drawGameOver();
  if (game.paused && game.state === 'play') {
    ctx.fillStyle = 'rgba(5, 8, 20, 0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8ecff';
    ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PAUSED', W / 2, H / 2);
    ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Press P to resume', W / 2, H / 2 + 34);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

// ---- boot ----
game.player = new Player(W / 2, H / 2 + 60);
game.fireflies = new Fireflies(game.rng, W, H);
game.moths = new Moths(game.rng, W, H);
game.fireflies.spawn(9, [], 0);
game.moths.spawn(2, game.player, 55);

// Screenshot mode: a fixed scene, one frame, frozen.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  setupShot(game, shot, Number(params.get('seed') || 1));
  game.time = 1.7; // let the glows settle into a lively frame
  render();
} else {
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (game.state === 'play' && !game.paused) update(dt);
    else game.time += dt;
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
