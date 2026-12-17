// MISMATCH: a tiny game on the right edge of the home page.
// Blocks fall down three lanes. Catch every one, and match its colour.
// Keys (once the game has focus): ← → move, Space/↑/↓ swap colour, Esc leaves.
// Mouse: click a lane to move there, click your own lane to swap colour.
//
// SPRITES live in assets/mismatch/ and can be swapped for your own PNGs:
//   block-a.png, block-b.png      the two kinds of falling block       slot 8x8
//   catcher-a.png, catcher-b.png  your catcher while matching a / b    slot 10x6 (blocks land on row 4)
//   life.png                      one life in the score panel          slot 8x8
// Each sprite is stretched to fill its slot, so keep the slot's proportions.
// Draw at 1x (8x8) or at 2x / 4x (16x16, 32x32) for more detail; transparency works.
// Sparks and your lane's glow take their colour from the middle pixel of block-a / block-b.
(() => {
  const SPRITE_DIR = new URL('mismatch/', document.currentScript.src);
  const rail = document.querySelector('.rail');
  if (!rail) return;
  const canvas = rail.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const screen = rail.querySelector('.rail-screen');
  const overlay = rail.querySelector('.rail-overlay');
  const msg = rail.querySelector('.rail-msg');
  const btn = rail.querySelector('.rail-overlay button');
  const scoreEl = rail.querySelector('[data-score]');
  const bestEl = rail.querySelector('[data-best]');
  const livesEl = rail.querySelector('[data-lives]');

  const SCALE = 4, LANES = 3, LANE_W = 10, TILE = 8, W = LANES * LANE_W + 2;
  const COLORS = ['#5fd86f', '#e07a5f'];  // used until the sprites load, or if one is missing
  const BG = '#0b0e0b', DOTS = '#1d251d', HURT = 'rgba(224, 122, 95, 0.25)';
  const KEY_BEST = 'gm-mismatch-best';

  let H = 40, catchY = 34;
  let state = 'idle';  // idle | play | pause | over
  let tiles = [], sparks = [], lane = 1, color = 0, score = 0, lives = 3, spawnIn = 0, hurt = 0, last = 0;
  let best = 0;
  try { best = +localStorage.getItem(KEY_BEST) || 0; } catch { /* storage blocked: best just won't persist */ }

  const laneX = (l) => 1 + l * LANE_W;

  const sprite = (name) => {
    const img = new Image();
    img.onload = () => { sampleInk(); draw(); };
    img.src = new URL(name, SPRITE_DIR).href;
    return img;
  };
  const blocks = [sprite('block-a.png'), sprite('block-b.png')];
  const catchers = [sprite('catcher-a.png'), sprite('catcher-b.png')];
  rail.style.setProperty('--life', `url("${new URL('life.png', SPRITE_DIR).href}")`);
  const ink = [...COLORS];  // colour of each kind, read from its block sprite

  const ready = (img) => img.complete && img.naturalWidth > 0;

  function sampleInk() {
    blocks.forEach((img, i) => {
      if (!ready(img)) return;
      try {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        const g = c.getContext('2d');
        g.drawImage(img, 0, 0);
        const [r, gr, b, a] = g.getImageData(c.width >> 1, c.height >> 1, 1, 1).data;
        if (a > 0) ink[i] = `rgb(${r}, ${gr}, ${b})`;
      } catch { /* opened from file:// the canvas is locked: keep the default colour */ }
    });
  }

  // draw a sprite into its slot, or a plain block in its colour if the file is missing
  function put(img, x, y, w, h, fallback) {
    if (ready(img)) ctx.drawImage(img, x, y, w, h);
    else { ctx.fillStyle = fallback; ctx.fillRect(x, y, w, h); }
  }

  function hud() {
    scoreEl.textContent = score;
    bestEl.textContent = best;
    livesEl.innerHTML = '<i></i>'.repeat(Math.max(lives, 0));
    livesEl.setAttribute('aria-label', `${lives} lives`);
  }

  const topbar = document.querySelector('.topbar');
  const footer = document.querySelector('.footer');
  const head = rail.querySelector('.rail-head');
  const navH = () => (topbar ? topbar.offsetHeight : 0);

  // The board is sized to the full height under the nav bar and stays that size,
  // so play isn't disturbed when the rail shrinks near the footer (see fit()).
  function size() {
    if (getComputedStyle(rail).display === 'none') return;
    H = Math.max(40, Math.floor((innerHeight - navH() - head.offsetHeight) / SCALE));
    // real pixels = game units x SCALE, so detailed sprites keep their detail
    canvas.width = W * SCALE;
    canvas.height = H * SCALE;
    canvas.style.height = H * SCALE + 'px';
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.imageSmoothingEnabled = false;
    catchY = H - 6;
    draw();
  }

  function burst(x, y, c) {
    for (let i = 0; i < 10; i++) {
      sparks.push({ x, y, vx: (Math.random() - 0.5) * 40, vy: -Math.random() * 40, life: 0.5, c });
    }
  }

  function update(dt) {
    // difficulty climbs with score: faster falls, closer blocks
    const speed = H * Math.min(0.33 + score * 0.012, 0.9);
    spawnIn -= dt;
    if (spawnIn <= 0) {
      tiles.push({ lane: (Math.random() * LANES) | 0, c: (Math.random() * 2) | 0, y: -TILE });
      spawnIn = Math.max(0.3, 1.0 - score * 0.02);
    }
    for (const t of tiles) t.y += speed * dt;
    while (tiles.length && tiles[0].y + TILE >= catchY + 2) {
      const t = tiles.shift();
      const cx = laneX(t.lane) + LANE_W / 2;
      if (t.lane === lane && t.c === color) {
        score++;
        burst(cx, catchY, ink[t.c]);
      } else {
        lives--;
        hurt = 0.3;
        burst(cx, catchY, '#ffffff');
      }
    }
    for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 120 * dt; s.life -= dt; }
    sparks = sparks.filter((s) => s.life > 0);
    hurt = Math.max(0, hurt - dt);
    hud();
    if (lives <= 0) end();
  }

  function draw() {
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, W, H);
    // your lane, faintly lit in your colour
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = ink[color];
    ctx.fillRect(laneX(lane), 0, LANE_W, H);
    ctx.globalAlpha = 1;
    if (hurt > 0) { ctx.fillStyle = HURT; ctx.fillRect(0, 0, W, H); }
    // dotted lane dividers
    ctx.fillStyle = DOTS;
    for (let l = 1; l < LANES; l++) for (let y = 0; y < H; y += 4) ctx.fillRect(laneX(l), y, 1, 2);
    // blocks
    for (const t of tiles) put(blocks[t.c], laneX(t.lane) + 1, Math.round(t.y), TILE, TILE, COLORS[t.c]);
    // catcher: blocks land on its base, 4 rows down
    put(catchers[color], laneX(lane), catchY - 2, LANE_W, 6, COLORS[color]);
    for (const s of sparks) {
      ctx.globalAlpha = Math.min(1, s.life * 2);
      ctx.fillStyle = s.c;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    if (state !== 'play') return;
    update(Math.min(0.05, (now - last) / 1000));
    last = now;
    draw();
    requestAnimationFrame(loop);
  }

  function run() {
    state = 'play';
    overlay.hidden = true;
    canvas.focus();
    last = performance.now();
    requestAnimationFrame(loop);
  }

  function start() {
    tiles = []; sparks = []; lane = 1; color = 0; score = 0; lives = 3; spawnIn = 0.6; hurt = 0;
    hud();
    run();
  }

  function show(text, label) {
    msg.innerHTML = text;
    btn.textContent = label;
    overlay.hidden = false;
  }

  function pause() {
    if (state !== 'play') return;
    state = 'pause';
    show('Paused.', 'RESUME');
  }

  function end() {
    state = 'over';
    if (score > best) {
      best = score;
      try { localStorage.setItem(KEY_BEST, best); } catch { /* ignore */ }
    }
    hud();
    draw();
    show(`Game over.<br>Score ${score}.`, 'AGAIN');
  }

  btn.addEventListener('click', () => (state === 'pause' ? run() : start()));

  canvas.addEventListener('keydown', (e) => {
    const k = e.key;
    if (k === 'Escape') { canvas.blur(); return; }
    if (state !== 'play') {
      if (k === ' ' || k === 'Enter') { e.preventDefault(); state === 'pause' ? run() : start(); }
      return;
    }
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') lane = Math.max(0, lane - 1);
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') lane = Math.min(LANES - 1, lane + 1);
    else if ([' ', 'ArrowUp', 'ArrowDown', 'w', 'W', 's', 'S'].includes(k)) color ^= 1;
    else return;
    e.preventDefault();  // keep arrows and space from scrolling the page
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (state !== 'play') return;
    const l = Math.min(LANES - 1, Math.max(0, Math.floor((e.offsetX / SCALE - 1) / LANE_W)));
    if (l === lane) color ^= 1; else lane = l;
  });

  // keys go back to the page when the game loses focus, so pause it
  canvas.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  // Keep the rail between the nav bar and the footer: it sticks under the nav,
  // and shrinks (instead of sliding under the nav) once the footer scrolls into view.
  function fit() {
    const top = navH();
    document.documentElement.style.setProperty('--topbar-h', top + 'px');
    const bottom = footer ? Math.min(innerHeight, footer.getBoundingClientRect().top) : innerHeight;
    rail.style.height = Math.max(0, bottom - top) + 'px';
  }
  addEventListener('scroll', fit, { passive: true });
  addEventListener('resize', () => { fit(); size(); });
  addEventListener('load', () => { fit(); size(); });  // fonts can change the nav bar's height
  fit();
  size();
  hud();
})();
