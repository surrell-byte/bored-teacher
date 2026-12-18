import { useEffect, useRef } from 'react';

const CHECKPOINT_INTERVAL_METERS = 100;
const HOLE_FALL_DURATION = 1;
const TITLE_FONT_STYLESHEET_ID = 'harare-run-title-font';

function loadTitleFont() {
  if (!document.fonts) return Promise.resolve(false);

  const fontSpec = '400 64px "Bebas Neue"';

  return new Promise((resolve) => {
    let stylesheet = document.getElementById(TITLE_FONT_STYLESHEET_ID);
    const loadFont = () => {
      document.fonts.load(fontSpec, 'HARARE RUN').then((loadedFonts) => {
        if (loadedFonts.length === 0) {
          stylesheet.dataset.failed = 'true';
          console.warn('Bebas Neue did not load for Harare Run; using the title fallback font.');
        }
        resolve(loadedFonts.length > 0);
      }).catch((error) => {
        stylesheet.dataset.failed = 'true';
        console.warn('Unable to load the Harare Run title font; using the title fallback font.', error);
        resolve(false);
      });
    };

    if (stylesheet?.dataset.failed === 'true') {
      resolve(false);
      return;
    }

    if (stylesheet?.dataset.loaded === 'true') {
      loadFont();
      return;
    }

    if (!stylesheet) {
      stylesheet = document.createElement('link');
      stylesheet.id = TITLE_FONT_STYLESHEET_ID;
      stylesheet.rel = 'stylesheet';
      stylesheet.href = 'https://fonts.googleapis.com/css2?family=Bebas+Neue&display=swap';
    }

    stylesheet.addEventListener('load', () => {
      stylesheet.dataset.loaded = 'true';
      loadFont();
    }, { once: true });
    stylesheet.addEventListener('error', () => {
      stylesheet.dataset.failed = 'true';
      console.warn('Unable to load the Harare Run title font stylesheet; using the title fallback font.');
      resolve(false);
    }, { once: true });

    if (!stylesheet.isConnected) document.head.appendChild(stylesheet);
  });
}

const styles = `
  .harare-run,.harare-run *{margin:0;padding:0;box-sizing:border-box;-webkit-tap-highlight-color:transparent}
  .harare-run{position:fixed;inset:0;overflow:hidden;background:#0b1a26;
    font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
    user-select:none;-webkit-user-select:none}
  .harare-run canvas{display:block;touch-action:none}
`;

export default function HarareRun({ onComplete }) {
  const canvasRef = useRef(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const listeners = new AbortController();
    const { signal } = listeners;

    /* ==================== CANVAS / RESIZE ==================== */
    const canvasElementRef = canvasRef.current;
    if (!canvasElementRef) return;
    const canvasElement = canvasElementRef;
    const drawingContextRef = canvasElement.getContext('2d');
    if (!drawingContextRef) return;
    const drawingContext = drawingContextRef;

    let W = 0, H = 0, DPR = 1, S = 540;
    let groundY = 0, PH = 80, PW = 42, playerX = 200;
    let skyGrad = null;
    let roadGrad = null;
    let titleFontFamily = 'Impact, "Arial Narrow", Arial, sans-serif';
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const spriteSources = {
      runnerRun: Array.from({ length: 6 }, (_, index) => `/assets/games/harare-run/sprites/runner-run-${index}.webp`),
      holeFall: Array.from({ length: 6 }, (_, index) => `/assets/games/harare-run/sprites/hole-fall-${index}.webp`),
      runnerJump: '/assets/games/harare-run/sprites/runner-jump-v2.webp',
      runnerSlide: '/assets/games/harare-run/sprites/runner-slide.webp',
      runnerFall: '/assets/games/harare-run/sprites/runner-fall.webp',
      policeStop: '/assets/games/harare-run/sprites/police-stop.webp',
      kombiMove: Array.from({ length: 6 }, (_, index) => `/assets/games/harare-run/sprites/kombi-move-${index}.webp`),
      obstacleProps: Array.from({ length: 6 }, (_, index) => `/assets/games/harare-run/sprites/obstacle-${['cone', 'bin', 'crate', 'ring', 'barrier', 'tires'][index]}.webp`),
      buildings: Array.from({ length: 6 }, (_, index) => `/assets/games/harare-run/sprites/building-${index}.webp`),
      clouds: Array.from({ length: 6 }, (_, index) => `/assets/games/harare-run/sprites/cloud-${index}.webp`),
      birds: Array.from({ length: 6 }, (_, index) => `/assets/games/harare-run/sprites/bird-fly-${index}.webp`),
      trees: Array.from({ length: 6 }, (_, index) => `/assets/games/harare-run/sprites/tree-${index}.webp`),
    };
    const loadSprite = src => {
      const image = new Image();
      image.decoding = 'async';
      image.src = src;
      return image;
    };
    const sprites = {
      runnerRun: spriteSources.runnerRun.map(loadSprite),
      holeFall: spriteSources.holeFall.map(loadSprite),
      runnerJump: loadSprite(spriteSources.runnerJump),
      runnerSlide: loadSprite(spriteSources.runnerSlide),
      runnerFall: loadSprite(spriteSources.runnerFall),
      policeStop: loadSprite(spriteSources.policeStop),
      kombiMove: spriteSources.kombiMove.map(loadSprite),
      obstacleProps: spriteSources.obstacleProps.map(loadSprite),
      buildings: spriteSources.buildings.map(loadSprite),
      clouds: spriteSources.clouds.map(loadSprite),
      birds: spriteSources.birds.map(loadSprite),
      trees: spriteSources.trees.map(loadSprite),
    };

    function drawSpriteFit(image, centerX, centerY, maxWidth, maxHeight){
      if (!image?.complete || !image.naturalWidth) return false;
      const scale = Math.min(maxWidth / image.naturalWidth, maxHeight / image.naturalHeight);
      const width = image.naturalWidth * scale;
      const height = image.naturalHeight * scale;
      drawingContext.drawImage(image, centerX - width / 2, centerY - height / 2, width, height);
      return true;
    }

    function drawSpriteGround(image, centerX, baseY, maxWidth, maxHeight){
      if (!image?.complete || !image.naturalWidth) return false;
      const scale = Math.min(maxWidth / image.naturalWidth, maxHeight / image.naturalHeight);
      const width = image.naturalWidth * scale;
      const height = image.naturalHeight * scale;
      drawingContext.drawImage(image, centerX - width / 2, baseY - height, width, height);
      return true;
    }

    function resize(){
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvasElement.width  = Math.round(W * DPR);
      canvasElement.height = Math.round(H * DPR);
      canvasElement.style.width  = W + 'px';
      canvasElement.style.height = H + 'px';
      drawingContext.setTransform(DPR, 0, 0, DPR, 0, 0);

      S = Math.min(H, W * 1.15);
      groundY = H * 0.80;
      PH = S * 0.15;
      PW = PH * 0.46;
      playerX = W * 0.22;

      skyGrad = drawingContext.createLinearGradient(0, 0, 0, groundY + S * 0.15);
      skyGrad.addColorStop(0.00, '#173c5e');
      skyGrad.addColorStop(0.28, '#2f6f97');
      skyGrad.addColorStop(0.58, '#7fb4c9');
      skyGrad.addColorStop(0.82, '#e8b98a');
      skyGrad.addColorStop(1.00, '#f6d9a8');

      roadGrad = drawingContext.createLinearGradient(0, groundY, 0, H);
      roadGrad.addColorStop(0, '#3a4047');
      roadGrad.addColorStop(0.35, '#2e333a');
      roadGrad.addColorStop(1, '#1c2025');
    }
    window.addEventListener('resize', resize, { signal });

    /* ==================== HELPERS ==================== */
    function hash(n){
      const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    }
    function roundRect(x, y, w, h, r){
      r = Math.min(r, Math.abs(w)/2, Math.abs(h)/2);
      drawingContext.beginPath();
      drawingContext.moveTo(x + r, y);
      drawingContext.arcTo(x + w, y, x + w, y + h, r);
      drawingContext.arcTo(x + w, y + h, x, y + h, r);
      drawingContext.arcTo(x, y + h, x, y, r);
      drawingContext.arcTo(x, y, x + w, y, r);
      drawingContext.closePath();
    }
    const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
    const hasTouchInput = () => navigator.maxTouchPoints > 0
      || 'ontouchstart' in window
      || window.matchMedia('(any-pointer: coarse)').matches;
    const obstacleSpriteIndexes = {
      cone: 0,
      bin: 1,
      crate: 2,
      ring: 3,
      barrier: 4,
      tires: 5,
    };

    /* ==================== GAME STATE ==================== */
    let state = 'menu';          // 'menu' | 'playing' | 'over'
    let elapsed = 0;
    let animationTime = 0;
    let scrollX = 0;
    let speed = 0;
    let cash = 0;
    let best = 0;
    let newBest = false;
    let checkpointDistance = 0;
    let bestCheckpointDistance = 0;
    let overTimer = 0;
    let holeFall = null;

    let objects = [];            // obstacles + cash
    let floaters = [];

    let nextSpawn = 0;
    let runPhase = 0;

    const player = {
      y: 0,            // height above ground
      vy: 0,
      onGround: true,
      sliding: false,
      slideTimer: 0
    };

    let jumpBuffer = 0;
    let coyote = 0;
    let swipeStart = null;

    function readStoredProgress(key) {
      try {
        return Math.max(0, Number.parseInt(localStorage.getItem(key) || '0', 10) || 0);
      } catch (error) {
        console.warn(`Unable to read Harare Run progress "${key}".`, error);
        return 0;
      }
    }
    best = readStoredProgress('harareRunBest');
    bestCheckpointDistance = Math.floor(
      readStoredProgress('harareRunBestCheckpoint') / CHECKPOINT_INTERVAL_METERS,
    ) * CHECKPOINT_INTERVAL_METERS;

    /* ==================== SOUND ==================== */
    let ac = null, slideHeld = false, kombiTimer = 16;
    function audio(){
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        if (ac.state !== 'running') ac.resume();
      } catch(e){}
    }
    function tone(from, to, dur, type, vol, delay = 0){
      if (!ac) return;
      const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(from, t);
      o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(ac.destination);
      o.start(t); o.stop(t + dur);
    }
    const sfx = {
      jump:  () => tone(280, 620, 0.14, 'triangle', 0.18),
      cash:  (gold) => { tone(988, 988, 0.07, 'square', 0.07);
                         tone(gold ? 1976 : 1319, gold ? 1976 : 1319, 0.14, 'square', 0.07, 0.07); },
      crash: () => { tone(220, 40, 0.45, 'sawtooth', 0.25); tone(90, 30, 0.35, 'square', 0.2); },
      hoot:  () => [0, 0.22].forEach(d => { tone(415, 415, 0.16, 'square', 0.09, d);
                                            tone(330, 330, 0.16, 'square', 0.09, d); })
    };
    window.addEventListener('touchend', audio, { signal });

    /* ==================== INPUT ==================== */
    function doJump(){
      audio();
      if (holeFall) return;
      if (state !== 'playing'){
        if (state === 'menu' || (state === 'over' && overTimer <= 0)) startGame();
        return;
      }
      jumpBuffer = 0.13;
    }
    function doSlide(){
      audio();
      if (state !== 'playing' || holeFall) return;
      slideHeld = true;
      if (player.onGround){
        player.sliding = true;
        player.slideTimer = 0.55;
      } else {
        player.vy = Math.min(player.vy, -2.4 * S);   // fast-fall
      }
    }

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const k = e.code;
      if (k === 'Space' || k === 'ArrowUp' || k === 'KeyW'){
        e.preventDefault();
        doJump();
      } else if (k === 'ArrowDown' || k === 'KeyS'){
        e.preventDefault();
        doSlide();
      } else if (k === 'Enter'){
        if (state !== 'playing') startGame();
      }
    }, { signal });
    const endSlide = () => { slideHeld = false; };
    window.addEventListener('blur', endSlide, { signal });
    window.addEventListener('blur', () => { swipeStart = null; }, { signal });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') endSlide();
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW'){
        if (state === 'playing' && player.vy > 0.5 * S) {
          player.vy = Math.max(player.vy, 1.4 * S);
        }
      }
    }, { signal });

    ['pointerup','pointercancel'].forEach(n => canvasElement.addEventListener(n, endSlide, { signal }));

    canvasElement.addEventListener('pointerdown', (e) => {
      if (state !== 'playing'){ doJump(); return; }
      if (hasTouchInput() || e.pointerType === 'touch' || e.pointerType === 'pen') {
        e.preventDefault();
        swipeStart = { pointerId: e.pointerId, x: e.clientX, y: e.clientY };
        return;
      }
      if (e.clientY > H * 0.66) doSlide(); else doJump();
    }, { signal });
    const finishSwipe = (e) => {
      if (!swipeStart || swipeStart.pointerId !== e.pointerId) return;
      const { x, y } = swipeStart;
      swipeStart = null;
      const dx = e.clientX - x;
      const dy = e.clientY - y;
      const threshold = Math.max(36, H * 0.05);
      if (Math.abs(dy) < threshold || Math.abs(dy) <= Math.abs(dx) * 1.25) return;
      if (dy < 0) doJump();
      else {
        doSlide();
        endSlide();
      }
    };
    window.addEventListener('pointerup', finishSwipe, { signal });
    window.addEventListener('pointercancel', () => { swipeStart = null; }, { signal });

    /* ==================== START / RESET ==================== */
    function startGame(){
      state = 'playing';
      elapsed = 0;
      animationTime = 0;
      scrollX = 0;
      cash = 0;
      newBest = false;
      checkpointDistance = 0;
      objects = [];
      floaters = [];
      speed = S * 0.8;
      nextSpawn = W + S * 2.0;
      runPhase = 0;

      player.y = 0;
      player.vy = 0;
      player.onGround = true;
      player.sliding = false;
      player.slideTimer = 0;

      jumpBuffer = 0;
      coyote = 0;
      slideHeld = false;
      kombiTimer = 16;
      overTimer = 0;
      holeFall = null;
    }

    /* ==================== SPAWNING ==================== */
    function spawnSegment(x){
      const gapTime = Math.max(0.95, 1.45 - elapsed * 0.010);
      const gap = speed * gapTime * (0.86 + Math.random() * 0.40);

      let hasObstacle = false;
      const kombiTime = kombiTimer <= 0 || objects.some(o => o.type === 'kombi');
      const difficulty = clamp(elapsed / 55, 0, 1);
      const obstacleChance = 0.12 + difficulty * 0.72;
      if (!kombiTime && Math.random() < obstacleChance){
        spawnObstacle(x, difficulty);
        hasObstacle = true;
      }

      if (Math.random() < 0.88){
        const startX = x + gap * 0.33;
        const avail  = gap * 0.46;
        spawnCashPattern(startX, avail, hasObstacle);
      }

      return gap;
    }

    function spawnObstacle(x, difficulty){
      const overheadChance = clamp((difficulty - 0.25) * 0.42, 0, 0.30);
      const overhead = Math.random() < overheadChance;

      if (overhead){
        const w = S * (0.26 + Math.random() * 0.16);
        const top = groundY - S * 0.33;
        const h = S * 0.195;
        objects.push({
          kind: 'obstacle',
          type: Math.random() < 0.55 ? 'branch' : 'banner',
          x, y: top, w, h, overhead: true
        });
      } else {
        const types = difficulty < 0.25
          ? ['hole', 'cone', 'crate']
          : difficulty < 0.55
            ? ['hole', 'cone', 'bin', 'crate', 'ring']
            : ['hole', 'cone', 'bin', 'crate', 'ring', 'barrier', 'tires', 'police'];
        const t = types[Math.floor(Math.random() * types.length)];
        let w, h;
        switch(t){
          case 'hole':    w = S*0.14; h = S*0.24; break;
          case 'cone':    w = S*0.16; h = S*0.16; break;
          case 'bin':     w = S*0.16; h = S*0.22; break;
          case 'crate':   w = S*0.16; h = S*0.16; break;
          case 'ring':    w = S*0.24; h = S*0.16; break;
          case 'barrier': w = S*0.18; h = S*0.18; break;
          case 'tires':   w = S*0.20; h = S*0.14; break;
          default:        w = S*0.13; h = S*0.24; break; // police
        }
        objects.push({
          kind: 'obstacle', type: t,
          x, y: groundY - h, w, h, overhead: false
        });
      }
    }

    function spawnCashPattern(startX, width, hasObstacle){
      const spacingX = S * 0.24;
      const count = clamp(Math.floor(width / spacingX) + 1, 2, 6);
      const actualSpacing = count > 1 ? width / count : 0;

      let pattern;
      const r = Math.random();
      if (hasObstacle && r < 0.55) pattern = 'arc';
      else if (r < 0.45) pattern = 'low';
      else if (r < 0.78) pattern = 'mid';
      else pattern = 'arc';

      for (let i = 0; i < count; i++){
        const t = count > 1 ? i / (count - 1) : 0.5;
        const x = startX + i * actualSpacing;

        let yOff;
        if (pattern === 'low')      yOff = S * 0.055;
        else if (pattern === 'mid') yOff = S * 0.165;
        else                        yOff = S * 0.06 + Math.sin(t * Math.PI) * S * 0.30;

        const gold = Math.random() < 0.10;
        objects.push({
          kind: 'cash',
          x, y: groundY - yOff,
          w: S * 0.075, h: S * 0.045,
          gold,
          phase: Math.random() * 6.28
        });
      }
    }

    /* ==================== UPDATE ==================== */
    function update(dt){
      // ambient animation
      animationTime += dt;
      runPhase += dt * (7 + (speed / S) * 9);

      if (state === 'over') overTimer -= dt;
      if (state === 'playing' && holeFall){
        holeFall.elapsed = Math.min(HOLE_FALL_DURATION, holeFall.elapsed + dt);
        if (holeFall.elapsed >= HOLE_FALL_DURATION) endGame();
        return;
      }

      if (state !== 'playing'){
        // idle drift for menu background
        scrollX += S * 0.12 * dt;
        return;
      }

      elapsed += dt;

      // speed ramp
      speed = S * (0.80 + Math.min(0.95, elapsed * 0.028));
      scrollX += speed * dt;
      const distance = Math.floor(scrollX / S);
      if (distance >= checkpointDistance + CHECKPOINT_INTERVAL_METERS) {
        checkpointDistance = Math.floor(distance / CHECKPOINT_INTERVAL_METERS) * CHECKPOINT_INTERVAL_METERS;
        if (checkpointDistance > bestCheckpointDistance) {
          bestCheckpointDistance = checkpointDistance;
          try {
            localStorage.setItem('harareRunBestCheckpoint', String(bestCheckpointDistance));
          } catch (error) {
            console.warn('Unable to save Harare Run checkpoint progress.', error);
          }
        }
      }

      /* ---- player physics ---- */
      jumpBuffer -= dt;
      coyote -= dt;

      if (player.onGround) coyote = 0.09;

      if (player.sliding){
        player.slideTimer -= dt;
        if (player.slideTimer <= 0 && !slideHeld) player.sliding = false;
      }

      if (jumpBuffer > 0 && coyote > 0){
        player.vy = 1.55 * S;
        player.onGround = false;
        player.sliding = false;
        player.slideTimer = 0;
        coyote = 0;
        jumpBuffer = 0;
        sfx.jump();
      }

      if (!player.onGround){
        player.vy -= 4.6 * S * dt;
        player.y += player.vy * dt;
        if (player.y <= 0){
          player.y = 0;
          player.vy = 0;
          player.onGround = true;
          if (slideHeld){ player.sliding = true; player.slideTimer = 0.2; }
        }
      }

      /* ---- kombi ---- */
      kombiTimer -= dt;
      if (kombiTimer <= 0 &&
          !objects.some(o => o.kind === 'obstacle' && o.x - scrollX + o.w > playerX - PW)){
        const vx = S * 0.30;
        const kombiHeight = PH * 1.55;
        objects.push({ kind:'obstacle', type:'kombi', vx, overhead:false,
          x: scrollX + W + (speed + vx) * 0.9, y: groundY - kombiHeight,
          w: kombiHeight * (350 / 241), h: kombiHeight });
        kombiTimer = 10 + Math.random() * 6;
        sfx.hoot();
      }

      /* ---- spawning ---- */
      while (nextSpawn - scrollX < W + S * 0.6){
        const gap = spawnSegment(nextSpawn);
        nextSpawn += gap;
      }

      /* ---- collisions ---- */
      const ph = player.sliding ? PH * 0.5 : PH;
      const pb = {
        x: playerX - PW * 0.42,
        y: groundY - player.y - ph,
        w: PW * 0.84,
        h: ph
      };

      for (const o of objects){
        if (o.dead) continue;
        if (o.vx) o.x -= o.vx * dt;
        if (o.kind === 'cash') o.phase += dt * 4;
        const sx = o.x - scrollX;
        if (sx > W + S || sx < -S) continue;

        if (o.kind === 'cash'){
          const cb = { x: sx - o.w/2 - S*0.015, y: o.y - o.h/2 - S*0.02,
                       w: o.w + S*0.03, h: o.h + S*0.04 };
          if (aabb(pb, cb)){
            o.dead = true;
            const val = o.gold ? 10 : 1;
            cash += val;
            sfx.cash(o.gold);
            floaters.push({
              x: sx, y: o.y, vy: -S * 0.28, life: 0.75,
              text: '+$' + val, gold: o.gold
            });
          }
        } else {
          const m = o.type === 'kombi' ? S * 0.012 : 0;
          const ob = { x: sx + m, y: o.y + m, w: o.w - m * 2, h: o.h - m };
          if (aabb(pb, ob)){
            if (o.type === 'hole'){
              holeFall = { elapsed: 0 };
              o.dead = true;
              player.y = 0;
              player.vy = 0;
              player.onGround = false;
              player.sliding = false;
              slideHeld = false;
              return;
            }
            endGame();
            return;
          }
        }
      }

      /* ---- cleanup ---- */
      if (objects.length > 0){
        objects = objects.filter(o => !o.dead && (o.x - scrollX) > -S * 0.8);
      }

      /* ---- floaters ---- */
      for (const f of floaters){
        f.life -= dt;
        f.y += f.vy * dt;
        f.x -= speed * dt * 0.35;
        f.vy *= 0.96;
      }
      floaters = floaters.filter(f => f.life > 0);
    }

    function aabb(a, b){
      return a.x < b.x + b.w && a.x + a.w > b.x &&
             a.y < b.y + b.h && a.y + a.h > b.y;
    }

    function endGame(){
      state = 'over';
      sfx.crash();
      overTimer = 0.45;
      if (cash > best){
        best = cash;
        newBest = true;
        try { localStorage.setItem('harareRunBest', String(best)); } catch(e){}
      }
      onCompleteRef.current?.(Math.max(0, Math.floor(cash)), cash > 0 ? 100 : 0);
    }

    /* ==================== BACKGROUND ==================== */
    function drawBackground(){
      // ---- sky ----
      drawingContext.fillStyle = skyGrad;
      drawingContext.fillRect(0, 0, W, groundY + S * 0.15);

      // ---- sun ----
      const sunX = W * 0.70, sunY = groundY - S * 0.34;
      const glow = drawingContext.createRadialGradient(sunX, sunY, 0, sunX, sunY, S * 0.55);
      glow.addColorStop(0, 'rgba(255,225,150,0.95)');
      glow.addColorStop(0.25, 'rgba(255,190,110,0.55)');
      glow.addColorStop(1, 'rgba(255,160,80,0)');
      drawingContext.fillStyle = glow;
      drawingContext.beginPath(); drawingContext.arc(sunX, sunY, S * 0.55, 0, Math.PI * 2); drawingContext.fill();

      drawingContext.fillStyle = '#fff2cc';
      drawingContext.beginPath(); drawingContext.arc(sunX, sunY, S * 0.085, 0, Math.PI * 2); drawingContext.fill();

      // ---- clouds ----
      drawClouds();
      drawCrows();

      // ---- distant hills ----
      drawingContext.fillStyle = 'rgba(42,74,85,0.85)';
      drawingContext.beginPath();
      drawingContext.moveTo(0, groundY);
      for (let x = 0; x <= W + 20; x += 20){
        const t = (x + scrollX * 0.03) * 0.0035;
        const y = groundY - S * 0.12
                - Math.sin(t) * S * 0.045
                - Math.sin(t * 2.7 + 1.3) * S * 0.022;
        drawingContext.lineTo(x, y);
      }
      drawingContext.lineTo(W, groundY);
      drawingContext.closePath();
      drawingContext.fill();

      // ---- far skyline ----
      drawSkyline(0.07, S * 0.10, S * 0.22,
        ['#2c4356', '#334c60', '#263c4d'], 'rgba(255,214,140,0.55)');

      // ---- mid buildings ----
      drawSkyline(0.20, S * 0.24, S * 0.31,
        ['#4a5a63', '#5a4a44', '#3f5a55', '#5c5158', '#46505c'],
        'rgba(255,205,120,0.85)');

      // ---- near: trees & lamps ----
      drawNearLayer();
    }

    function drawClouds(){
      const off = scrollX * 0.015;
      const spacing = S * 1.4;
      const start = Math.floor(off / spacing) - 1;
      const count = Math.ceil(W / spacing) + 3;

      for (let i = 0; i < count; i++){
        const idx = start + i;
        const r1 = hash(idx * 4.3 + 1.1);
        const r2 = hash(idx * 7.9 + 2.7);
        const x = idx * spacing - off + r1 * S * 0.5;
        const y = S * (0.08 + r2 * 0.26);
        const cloudWidth = S * (0.18 + r1 * 0.10);
        const cloud = sprites.clouds[Math.floor(hash(idx * 3.7 + 4.2) * sprites.clouds.length)];
        drawSpriteFit(cloud, x, y, cloudWidth, S * 0.15);
      }
    }

    function drawCrows(){
      const off = scrollX * 0.025;
      const spacing = S * 1.35;
      const start = Math.floor(off / spacing) - 1;
      const count = Math.ceil(W / spacing) + 3;
      for (let i = 0; i < count; i++){
        const idx = start + i;
        const r = hash(idx * 6.7 + 3.2);
        const x = idx * spacing - off + r * S * 0.22;
        const y = groundY - S * (0.50 + hash(idx * 9.1) * 0.22);
        const bob = reducedMotion ? 0 : Math.sin(animationTime * 2.2 + idx) * S * 0.012;
        const frame = reducedMotion ? 2 : Math.floor(animationTime * 9) % sprites.birds.length;
        drawSpriteFit(sprites.birds[frame], x, y + bob, S * 0.13, S * 0.09);
      }
    }

    function drawSkyline(parallax, spacing, baseH, colors, litColor){
      const off = scrollX * parallax;
      const startIdx = Math.floor(off / spacing) - 1;
      const count = Math.ceil(W / spacing) + 3;

      for (let i = 0; i < count; i++){
        const idx = startIdx + i;
        const r1 = hash(idx * 1.7 + 0.31);
        const r2 = hash(idx * 3.1 + 5.93);
        const r3 = hash(idx * 5.7 + 11.17);

        const bw = spacing * (0.50 + r1 * 0.42);
        const bh = baseH * (0.28 + r2 * 0.88);
        const x  = idx * spacing - off + (spacing - bw) * 0.5;
        const y  = groundY - bh;

        drawingContext.fillStyle = colors[Math.floor(r3 * colors.length) % colors.length];
        drawingContext.fillRect(x, y, bw, bh);

        // roof detail
        if (r1 > 0.62){
          drawingContext.fillRect(x + bw * 0.22, y - baseH * 0.06, bw * 0.28, baseH * 0.06);
        }
        // antenna
        if (r2 > 0.86){
          drawingContext.fillRect(x + bw * 0.5 - S * 0.004, y - baseH * 0.18, S * 0.008, baseH * 0.18);
        }

        // windows
        const cols = Math.max(1, Math.floor(bw / (spacing * 0.20)));
        const rows = Math.max(2, Math.floor(bh / (baseH * 0.16)));
        const cw = bw / cols;
        const ch = bh / rows;

        for (let c = 0; c < cols; c++){
          for (let r = 0; r < rows; r++){
            const lit = hash(idx * 31.7 + c * 7.3 + r * 13.1);
            if (lit > 0.62){
              drawingContext.globalAlpha = 0.30 + lit * 0.55;
              drawingContext.fillStyle = litColor;
              drawingContext.fillRect(x + c * cw + cw * 0.26, y + r * ch + ch * 0.26,
                           cw * 0.48, ch * 0.44);
            }
          }
        }
        drawingContext.globalAlpha = 1;
      }
    }

    function drawNearLayer(){
      const spacing = S * 0.78;
      const off = scrollX * 0.48;
      const startIdx = Math.floor(off / spacing) - 1;
      const count = Math.ceil(W / spacing) + 3;

      for (let i = 0; i < count; i++){
        const idx = startIdx + i;
        const r = hash(idx * 2.3 + 7.11);
        const x = idx * spacing - off + spacing * 0.5;
        if (x < -S * 0.6 || x > W + S * 0.6) continue;

        if (r < 0.55){
          const buildingIndex = Math.floor(hash(idx * 3.9 + 1.7) * sprites.buildings.length);
          drawSpriteGround(sprites.buildings[buildingIndex], x, groundY, S * 0.42, S * 0.54);
        } else {
          drawLamp(x, groundY, S * 0.46);
        }
      }

      const treeSpacing = S * 1.55;
      const treeOffset = scrollX * 0.30;
      const firstTree = Math.floor(treeOffset / treeSpacing) - 1;
      const treeCount = Math.ceil(W / treeSpacing) + 3;
      for (let i = 0; i < treeCount; i++){
        const index = firstTree + i;
        const x = index * treeSpacing - treeOffset + treeSpacing * 0.5;
        const tree = sprites.trees[Math.floor(hash(index * 4.7 + 2.3) * sprites.trees.length)];
        drawSpriteGround(tree, x, groundY, S * 0.38, S * 0.52);
      }
    }

    function drawLamp(x, baseY, h){
      drawingContext.strokeStyle = '#2b3238';
      drawingContext.lineWidth = S * 0.014;
      drawingContext.lineCap = 'round';
      drawingContext.beginPath();
      drawingContext.moveTo(x, baseY);
      drawingContext.lineTo(x, baseY - h);
      drawingContext.stroke();

      drawingContext.beginPath();
      drawingContext.moveTo(x, baseY - h);
      drawingContext.quadraticCurveTo(x + h * 0.22, baseY - h * 1.06, x + h * 0.30, baseY - h * 0.94);
      drawingContext.stroke();

      // lamp head + glow
      const lx = x + h * 0.30, ly = baseY - h * 0.92;
      const g = drawingContext.createRadialGradient(lx, ly, 0, lx, ly, S * 0.12);
      g.addColorStop(0, 'rgba(255,230,160,0.75)');
      g.addColorStop(1, 'rgba(255,230,160,0)');
      drawingContext.fillStyle = g;
      drawingContext.beginPath(); drawingContext.arc(lx, ly, S * 0.12, 0, Math.PI * 2); drawingContext.fill();

      drawingContext.fillStyle = '#ffe9a8';
      drawingContext.beginPath(); drawingContext.arc(lx, ly, S * 0.018, 0, Math.PI * 2); drawingContext.fill();
    }

    /* ==================== ROAD ==================== */
    function drawRoad(){
      // sidewalk edge
      drawingContext.fillStyle = '#5a6068';
      drawingContext.fillRect(0, groundY, W, S * 0.020);

      // asphalt
      drawingContext.fillStyle = roadGrad;
      drawingContext.fillRect(0, groundY + S * 0.020, W, H - groundY);

      // curb highlight
      drawingContext.fillStyle = 'rgba(255,255,255,0.10)';
      drawingContext.fillRect(0, groundY, W, S * 0.004);

      // dashes
      const dashY = groundY + (H - groundY) * 0.42;
      const dashW = S * 0.13, dashGap = S * 0.11;
      const period = dashW + dashGap;
      const off = -(scrollX % period);
      drawingContext.fillStyle = 'rgba(230,222,200,0.65)';
      for (let x = off - period; x < W + period; x += period){
        drawingContext.fillRect(x, dashY, dashW, S * 0.013);
      }

      // texture patches
      const patchPeriod = S * 1.0;
      const poff = -(scrollX % patchPeriod);
      const baseIdx = Math.floor(scrollX / patchPeriod);
      for (let i = -1; i < W / patchPeriod + 2; i++){
        const idx = baseIdx + i;
        const r1 = hash(idx * 5.3 + 2.1);
        const r2 = hash(idx * 7.7 + 4.3);
        const px = i * patchPeriod + poff + r1 * S * 0.4;
        const py = groundY + S * 0.06 + r2 * (H - groundY - S * 0.10);
        drawingContext.fillStyle = 'rgba(0,0,0,0.16)';
        drawingContext.beginPath();
        drawingContext.ellipse(px, py, S * (0.03 + r1 * 0.05), S * (0.010 + r2 * 0.014), 0, 0, Math.PI * 2);
        drawingContext.fill();
      }
    }

    /* ==================== OBSTACLES ==================== */
    function drawObstacle(o, x){
      const gy = groundY;
      const w = o.w, h = o.h;

      switch(o.type){
        case 'kombi': {
          const frame = reducedMotion ? 0 : Math.floor(animationTime * 12) % sprites.kombiMove.length;
          drawSpriteGround(sprites.kombiMove[frame], x + w * 0.5, gy, w, h);
          break;
        }
        case 'hole': {
          drawSpriteGround(sprites.holeFall[5], x + w * 0.5, gy, w, h);
          break;
        }
        case 'cone':
        case 'bin':
        case 'crate':
        case 'ring':
        case 'barrier':
        case 'tires': {
          const spriteIndex = obstacleSpriteIndexes[o.type];
          drawSpriteGround(sprites.obstacleProps[spriteIndex], x + w * 0.5, gy, w, h);
          break;
        }
        case 'police': {
          drawSpriteGround(sprites.policeStop, x + w * 0.5, gy, w, h);
          break;
        }
        case 'branch': {
          // foliage
          for (let i = 0; i < 6; i++){
            const fx = x + w * (0.10 + i * 0.16);
            const fy = o.y + h * 0.30 + Math.sin(i * 1.7 + o.x * 0.01) * h * 0.14;
            drawingContext.fillStyle = i % 2 ? '#6b4e97' : '#8a6cbb';
            drawingContext.beginPath();
            drawingContext.arc(fx, fy, h * 0.30, 0, Math.PI * 2);
            drawingContext.fill();
          }
          // branch
          drawingContext.strokeStyle = '#40332b';
          drawingContext.lineWidth = S * 0.024;
          drawingContext.lineCap = 'round';
          drawingContext.beginPath();
          drawingContext.moveTo(x - S * 0.01, o.y + h * 0.88);
          drawingContext.quadraticCurveTo(x + w * 0.5, o.y + h * 0.96, x + w + S * 0.01, o.y + h * 0.88);
          drawingContext.stroke();
          break;
        }
        case 'banner': {
          // ropes
          drawingContext.strokeStyle = '#6b5b4a';
          drawingContext.lineWidth = S * 0.009;
          drawingContext.beginPath();
          drawingContext.moveTo(x + w * 0.18, o.y); drawingContext.lineTo(x + w * 0.18, o.y + h * 0.12);
          drawingContext.moveTo(x + w * 0.82, o.y); drawingContext.lineTo(x + w * 0.82, o.y + h * 0.12);
          drawingContext.stroke();
          // banner body
          drawingContext.fillStyle = '#c62828';
          drawingContext.fillRect(x + w * 0.06, o.y + h * 0.10, w * 0.88, h * 0.84);
          drawingContext.fillStyle = '#fdd835';
          drawingContext.fillRect(x + w * 0.06, o.y + h * 0.30, w * 0.88, h * 0.09);
          drawingContext.fillStyle = '#2e7d32';
          drawingContext.fillRect(x + w * 0.06, o.y + h * 0.52, w * 0.88, h * 0.09);
          drawingContext.fillStyle = '#111';
          drawingContext.fillRect(x + w * 0.06, o.y + h * 0.74, w * 0.88, h * 0.09);
          break;
        }
      }
    }

    /* ==================== CASH ==================== */
    function drawNote(o, x){
      const y = o.y + Math.sin(o.phase) * S * 0.012;
      const w = o.w, h = o.h;

      drawingContext.save();
      drawingContext.translate(x, y);
      drawingContext.rotate(Math.sin(o.phase * 0.7) * 0.16);

      // glow
      const g = drawingContext.createRadialGradient(0, 0, 0, 0, 0, w * 0.9);
      if (o.gold) g.addColorStop(0, 'rgba(255,215,80,0.45)');
      else        g.addColorStop(0, 'rgba(120,220,140,0.35)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      drawingContext.fillStyle = g;
      drawingContext.beginPath(); drawingContext.arc(0, 0, w * 0.9, 0, Math.PI * 2); drawingContext.fill();

      // note body
      drawingContext.fillStyle = o.gold ? '#f5c542' : '#43a047';
      roundRect(-w / 2, -h / 2, w, h, h * 0.20);
      drawingContext.fill();

      drawingContext.fillStyle = o.gold ? '#ffe9a0' : '#a5d6a7';
      roundRect(-w / 2 + w * 0.12, -h / 2 + h * 0.16, w * 0.76, h * 0.68, h * 0.14);
      drawingContext.fill();

      // border
      drawingContext.strokeStyle = o.gold ? '#b8860b' : '#1b5e20';
      drawingContext.lineWidth = Math.max(1, h * 0.08);
      roundRect(-w / 2, -h / 2, w, h, h * 0.20);
      drawingContext.stroke();

      // dollar sign
      drawingContext.fillStyle = o.gold ? '#8d6e00' : '#1b5e20';
      drawingContext.font = 'bold ' + (h * 0.78) + 'px system-ui, sans-serif';
      drawingContext.textAlign = 'center';
      drawingContext.textBaseline = 'middle';
      drawingContext.fillText('$', 0, h * 0.05);

      drawingContext.restore();
    }

    /* ==================== PLAYER ==================== */
    function drawPlayer(){
      const feetY = groundY - player.y;
      const h = PH;

      // shadow
      const sh = clamp(1 - player.y / (S * 0.42), 0.35, 1);
      drawingContext.fillStyle = 'rgba(0,0,0,0.30)';
      drawingContext.beginPath();
      drawingContext.ellipse(playerX, groundY + S * 0.012,
                  PW * 0.80 * sh, S * 0.019 * sh, 0, 0, Math.PI * 2);
      drawingContext.fill();

      if (holeFall){
        const frame = state === 'over'
          ? 5
          : Math.min(4, Math.floor((holeFall.elapsed / HOLE_FALL_DURATION) * 5));
        drawSpriteGround(
          sprites.holeFall[frame],
          playerX,
          groundY,
          h * 2.45,
          h * 2.25,
        );
      } else if (state === 'over'){
        drawSpriteFit(sprites.runnerFall, playerX, feetY - h * 0.38, h * 1.55, h * 0.9);
      } else if (player.sliding){
        drawSpriteGround(sprites.runnerSlide, playerX, feetY, h * 1.35, h * 0.72);
      } else if (!player.onGround){
        drawSpriteFit(sprites.runnerJump, playerX, feetY - h * 0.56, h * 1.25, h * 1.12);
      } else {
        const frame = reducedMotion ? 0 : Math.floor(animationTime * 12) % sprites.runnerRun.length;
        drawSpriteFit(sprites.runnerRun[frame], playerX, feetY - h * 0.56, h * 1.25, h * 1.12);
      }
    }

    /* ==================== FLOATERS ==================== */
    function drawFloaters(){
      for (const f of floaters){
        const a = clamp(f.life / 0.75, 0, 1);
        drawingContext.globalAlpha = a;
        drawingContext.font = 'bold ' + (S * 0.045) + 'px system-ui, sans-serif';
        drawingContext.textAlign = 'center';
        drawingContext.textBaseline = 'middle';
        drawingContext.fillStyle = f.gold ? '#ffd54f' : '#7be08a';
        drawingContext.strokeStyle = 'rgba(0,0,0,0.55)';
        drawingContext.lineWidth = S * 0.008;
        drawingContext.strokeText(f.text, f.x, f.y);
        drawingContext.fillText(f.text, f.x, f.y);
      }
      drawingContext.globalAlpha = 1;
    }

    /* ==================== HUD ==================== */
    function drawHUD(){
      const pad = S * 0.045;
      const fs = Math.max(15, S * 0.048);
      const top = Math.max(64, H * 0.075);

      drawingContext.textBaseline = 'top';

      if (W < 520){
        const cardY = top - fs * 0.18;
        drawingContext.fillStyle = 'rgba(0,0,0,0.35)';
        roundRect(pad - fs * 0.2, cardY, W - pad * 2 + fs * 0.4, fs * 2.15, fs * 0.3);
        drawingContext.fill();

        drawingContext.textAlign = 'left';
        drawingContext.font = 'bold ' + (fs * 0.72) + 'px system-ui, sans-serif';
        drawingContext.fillStyle = '#7be08a';
        drawingContext.fillText('$' + cash, pad, top);

        drawingContext.textAlign = 'right';
        drawingContext.font = 'bold ' + (fs * 0.62) + 'px system-ui, sans-serif';
        drawingContext.fillStyle = 'rgba(255,255,255,0.85)';
        drawingContext.fillText(
          Math.floor(scrollX / S) + ' m  ·  BEST $' + best,
          W - pad,
          top + fs * 0.05,
        );
        drawingContext.textAlign = 'center';
        drawingContext.font = 'bold ' + (fs * 0.44) + 'px system-ui, sans-serif';
        drawingContext.fillStyle = 'rgba(255,255,255,0.7)';
        drawingContext.fillText(
          'CHECKPOINT ' + checkpointDistance + 'm  ·  BEST ' + bestCheckpointDistance + 'm',
          W / 2,
          top + fs * 1.05,
        );
        return;
      }

      // cash
      drawingContext.textAlign = 'left';
      drawingContext.font = 'bold ' + fs + 'px system-ui, sans-serif';
      drawingContext.fillStyle = 'rgba(0,0,0,0.35)';
      roundRect(pad - S * 0.018, top - S * 0.014, fs * 4.6, fs * 1.5, fs * 0.35);
      drawingContext.fill();

      drawingContext.fillStyle = '#7be08a';
      drawingContext.fillText('$' + cash, pad, top);

      // distance
      drawingContext.textAlign = 'right';
      const dist = Math.floor(scrollX / S);
      drawingContext.fillStyle = 'rgba(255,255,255,0.85)';
      drawingContext.font = 'bold ' + (fs * 0.78) + 'px system-ui, sans-serif';
      drawingContext.fillText(dist + ' m', W - pad, top + fs * 0.12);

      drawingContext.fillStyle = 'rgba(255,255,255,0.45)';
      drawingContext.font = 'bold ' + (fs * 0.52) + 'px system-ui, sans-serif';
      drawingContext.fillText('BEST $' + best, W - pad, top + fs * 1.0);
      drawingContext.fillStyle = 'rgba(255,255,255,0.7)';
      drawingContext.font = 'bold ' + (fs * 0.42) + 'px system-ui, sans-serif';
      drawingContext.fillText(
        'CHECKPOINT ' + checkpointDistance + 'm · BEST ' + bestCheckpointDistance + 'm',
        W - pad,
        top + fs * 1.48,
      );
    }

    /* ==================== OVERLAYS ==================== */
    function drawMenu(){
      drawingContext.fillStyle = 'rgba(8,18,28,0.55)';
      drawingContext.fillRect(0, 0, W, H);

      const cx = W / 2;
      const titleSize = Math.min(W * 0.10, S * 0.13);

      drawingContext.textAlign = 'center';
      drawingContext.textBaseline = 'middle';

      // title
      drawingContext.font = '400 ' + titleSize + 'px ' + titleFontFamily;
      drawingContext.fillStyle = 'rgba(0,0,0,0.5)';
      drawingContext.fillText('HARARE RUN', cx + S * 0.006, H * 0.30 + S * 0.008);

      const tg = drawingContext.createLinearGradient(0, H * 0.24, 0, H * 0.36);
      tg.addColorStop(0, '#ffe082');
      tg.addColorStop(0.5, '#ffb74d');
      tg.addColorStop(1, '#ef6c00');
      drawingContext.fillStyle = tg;
      drawingContext.fillText('HARARE RUN', cx, H * 0.30);

      // tagline
      drawingContext.font = '600 ' + Math.max(13, S * 0.042) + 'px system-ui, sans-serif';
      drawingContext.fillStyle = 'rgba(255,255,255,0.85)';
      drawingContext.fillText('Collect the cash. Dodge the kombis.', cx, H * 0.30 + titleSize * 0.78);

      // controls
      drawingContext.font = '600 ' + Math.max(12, Math.min(S * 0.036, W * 0.034)) + 'px system-ui, sans-serif';
      drawingContext.fillStyle = 'rgba(190,225,255,0.80)';
      drawingContext.fillText(
        hasTouchInput() ? 'SWIPE ↑ TO JUMP  ·  SWIPE ↓ TO SLIDE' : 'SPACE / ↑  —  JUMP        ↓  —  SLIDE',
        cx,
        H * 0.56,
      );

      // prompt
      const pulse = 0.55 + Math.sin(performance.now() * 0.005) * 0.45;
      drawingContext.globalAlpha = pulse;
      drawingContext.font = '800 ' + Math.max(15, S * 0.050) + 'px system-ui, sans-serif';
      drawingContext.fillStyle = '#7be08a';
      drawingContext.fillText(
        hasTouchInput() ? 'TAP TO RUN' : 'TAP / SPACE TO RUN',
        cx,
        hasTouchInput() ? H * 0.64 : H * 0.70,
      );
      drawingContext.globalAlpha = 1;
    }

    function drawGameOver(){
      drawingContext.fillStyle = 'rgba(8,18,28,0.68)';
      drawingContext.fillRect(0, 0, W, H);

      const cx = W / 2;
      drawingContext.textAlign = 'center';
      drawingContext.textBaseline = 'middle';

      const compact = W < 520 || H < 520;
      const titleY = compact ? Math.max(190, H * 0.25) : H * 0.36;
      const titleSize = Math.min(W * 0.14, S * (compact ? 0.14 : 0.11), compact ? 48 : Infinity);
      drawingContext.font = '900 ' + titleSize + 'px system-ui, sans-serif';
      drawingContext.fillStyle = '#ff5252';
      drawingContext.fillText('WAKOMBWA!', cx, titleY);

      drawingContext.font = '700 ' + Math.max(14, Math.min(S * 0.050, compact ? 20 : Infinity)) + 'px system-ui, sans-serif';
      drawingContext.fillStyle = 'rgba(255,255,255,0.8)';
      const subtitleY = titleY + titleSize * 0.82;
      drawingContext.fillText('You got taken out', cx, subtitleY);

      // score panel
      const pw = Math.min(W * (compact ? 0.88 : 0.70), S * 0.95);
      const phh = compact ? Math.min(S * 0.34, H * 0.24) : S * 0.31;
      const px = cx - pw / 2;
      const py = compact ? Math.max(subtitleY + 24, H * 0.38) : H * 0.52;

      drawingContext.fillStyle = 'rgba(255,255,255,0.08)';
      roundRect(px, py, pw, phh, S * 0.04);
      drawingContext.fill();
      drawingContext.strokeStyle = 'rgba(255,255,255,0.18)';
      drawingContext.lineWidth = Math.max(1, S * 0.004);
      drawingContext.stroke();

      drawingContext.font = '600 ' + Math.max(12, S * 0.032) + 'px system-ui, sans-serif';
      drawingContext.fillStyle = 'rgba(255,255,255,0.55)';
      drawingContext.fillText('CASH COLLECTED', cx, py + phh * 0.19);

      drawingContext.font = '900 ' + Math.max(26, S * 0.095) + 'px system-ui, sans-serif';
      drawingContext.fillStyle = '#7be08a';
      drawingContext.fillText('$' + cash, cx, py + phh * 0.45);

      drawingContext.font = '600 ' + Math.max(12, S * 0.034) + 'px system-ui, sans-serif';
      drawingContext.fillStyle = newBest ? '#ffd54f' : 'rgba(255,255,255,0.5)';
      drawingContext.fillText(newBest ? '★ NEW BEST! ★' : 'BEST  $' + best, cx, py + phh * 0.69);
      drawingContext.font = '600 ' + Math.max(11, Math.min(S * 0.027, compact ? 13 : Infinity)) + 'px system-ui, sans-serif';
      drawingContext.fillStyle = 'rgba(255,255,255,0.65)';
      drawingContext.fillText(
        'CHECKPOINT ' + checkpointDistance + 'm · BEST ' + bestCheckpointDistance + 'm',
        cx,
        py + phh * 0.87,
      );

      if (overTimer <= 0){
        const pulse = 0.55 + Math.sin(performance.now() * 0.005) * 0.45;
        drawingContext.globalAlpha = pulse;
        drawingContext.font = '800 ' + Math.max(15, Math.min(S * 0.050, compact ? 20 : Infinity)) + 'px system-ui, sans-serif';
        drawingContext.fillStyle = '#ffffff';
        const promptY = Math.min(
          H - Math.max(24, H * 0.05),
          py + phh + Math.max(20, H * 0.05),
        );
        drawingContext.fillText(
          hasTouchInput() ? 'TAP TO RUN AGAIN' : 'TAP / SPACE TO RUN AGAIN',
          cx,
          promptY,
        );
        drawingContext.globalAlpha = 1;
      }
    }

    /* ==================== RENDER ==================== */
    function render(){
      drawBackground();
      drawRoad();

      // world objects
      for (const o of objects){
        if (o.dead) continue;
        const x = o.x - scrollX;
        if (x < -S * 0.8 || x > W + S * 0.8) continue;
        if (o.kind === 'cash') drawNote(o, x);
        else drawObstacle(o, x);
      }

      drawPlayer();
      drawFloaters();

      if (state === 'playing' && objects.some(o => o.type === 'kombi' && o.x - scrollX > W)){
        drawingContext.font = '900 ' + Math.max(16, S * 0.055) + 'px system-ui, sans-serif';
        drawingContext.textAlign = 'right';
        drawingContext.textBaseline = 'middle';
        drawingContext.fillStyle = '#ffd54f';
        drawingContext.fillText('KOMBI! ▶', W - S * 0.03, groundY - S * 0.20);
      }

      // vignette
      const vg = drawingContext.createRadialGradient(W/2, H/2, Math.min(W,H)*0.35,
                                          W/2, H/2, Math.max(W,H)*0.75);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,0.42)');
      drawingContext.fillStyle = vg;
      drawingContext.fillRect(0, 0, W, H);

      if (state === 'playing') drawHUD();
      if (state === 'menu') drawMenu();
      if (state === 'over') drawGameOver();
    }

    /* ==================== MAIN LOOP ==================== */
    let lastTime = performance.now();
    let frame = 0;
    function loop(now){
      let dt = (now - lastTime) / 1000;
      lastTime = now;
      if (dt > 1/30) dt = 1/30;

      update(dt);
      render();

      frame = requestAnimationFrame(loop);
    }

    /* ==================== BOOT ==================== */
    resize();
    loadTitleFont().then((fontLoaded) => {
      if (signal.aborted) return;
      if (fontLoaded) titleFontFamily = '"Bebas Neue", Impact, "Arial Narrow", Arial, sans-serif';
      lastTime = performance.now();
      frame = requestAnimationFrame(loop);
    });

    // Pause audio/animations if tab hidden
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) lastTime = performance.now();
    }, { signal });

    return () => {
      cancelAnimationFrame(frame);
      listeners.abort();
      if (ac) ac.close();
    };
  }, []);

  return (
    <div className="harare-run">
      <style>{styles}</style>
      <canvas ref={canvasRef} />
    </div>
  );
}