// Deterministic scenes for screenshots: ?shot=start|play|end&seed=1
// Each scene places the player, fireflies and moths at fixed positions
// (seeded RNG) and freezes the frame, so every screenshot is a real render
// of the game's own code and reproducible.
import { makeRng } from './rng.js';

export function setupShot(game, mode, seed) {
  const rng = makeRng(seed || 1);
  const g = game;
  g.state = mode === 'end' ? 'over' : 'play';
  g.score = mode === 'play' ? 1240 : mode === 'end' ? 2870 : 0;
  g.wave = mode === 'play' ? 3 : mode === 'end' ? 5 : 1;
  g.lives = mode === 'end' ? 0 : mode === 'play' ? 2 : 3;
  g.combo = mode === 'play' ? 4 : 0;
  g.comboTimer = mode === 'play' ? 1.4 : 0;
  g.quotaGot = mode === 'play' ? 7 : 0;
  g.quotaNeed = 12;
  g.best = 2870;

  g.player.reset(g.W / 2, g.H / 2 + 40);
  g.fireflies.clear();
  g.moths.clear();

  if (mode === 'start') {
    g.state = 'title';
    g.fireflies.spawn(9, [], 0);
    return;
  }
  if (mode === 'play') {
    // A busy mid-wave moment: fireflies scattered, three moths closing in,
    // one golden firefly glowing beside a moth.
    g.fireflies.spawn(8, g.moths.list, 0);
    g.moths.spawn(3, g.player, 70);
    g.fireflies.spawn(1, g.moths.list, 1);
    g.player.x = g.W / 2 - 60;
    g.player.y = g.H / 2 + 30;
    return;
  }
  // end: the game-over screen over a quiet field, score frozen.
  g.fireflies.spawn(4, [], 0);
  g.moths.spawn(1, g.player, 40);
}
