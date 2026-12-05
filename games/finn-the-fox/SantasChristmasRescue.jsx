import React, { useEffect, useRef } from "react";

const CSS = `
.src-root{--bg:#050c20;--btn:#b5121b;--padh:clamp(76px,13dvh,104px);position:relative;box-sizing:border-box;width:100%;height:100%;min-height:0;background:var(--bg);color:#fff;font-family:"Courier New",monospace;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}
@media (prefers-color-scheme:dark){.src-root{--bg:#030816}}
@media (hover:hover) and (pointer:fine){.src-root{--padh:0px}.src-pad{display:none!important}}
.src-cv{width:min(100vw,calc((100dvh - var(--padh) - 82px)*.75));height:auto;max-height:calc(100% - var(--padh));aspect-ratio:3/4;image-rendering:pixelated;border:2px solid #b5121b;box-sizing:border-box}
.src-pad{flex:0 0 var(--padh);width:min(100%,480px);height:var(--padh);display:flex;justify-content:space-between;align-items:center;padding:0 10px;box-sizing:border-box}
.src-pad .g{display:flex;gap:clamp(4px,1vw,8px)}
.src-pad button{width:clamp(42px,14vw,56px);height:clamp(42px,14vw,56px);border-radius:12px;border:2px solid #fff3;background:#1a2a55;color:#fff;font:bold 22px "Courier New",monospace;touch-action:none}
.src-pad button:active{background:var(--btn)}
.src-pad .j{width:clamp(76px,24vw,92px);background:#1c7c3c;font-size:16px}
.src-exit{position:absolute;top:10px;left:10px;z-index:2;padding:8px 12px;border:1px solid #ffffff66;border-radius:10px;background:#111b38;color:#fff;font:700 13px system-ui,sans-serif;cursor:pointer}
.src-exit:focus-visible{outline:3px solid #ffe066;outline-offset:3px}
`;

export default function SantasChristmasRescue({ onExit }) {
  const cvRef = useRef(null);
  const io = useRef({ keys: {}, pad: {}, jump: false, action: () => {} }).current;

  useEffect(() => {
    const cv = cvRef.current, g = cv.getContext("2d"), W = 480, H = 640;
    const keys = io.keys, pad = io.pad;
    const onDown = (e) => {
      keys[e.code] = 1;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
      if (e.code === "Space" && !e.repeat) io.jump = true;
      if ((e.code === "Enter" || e.code === "Space") && !e.repeat) action();
    };
    const onUp = (e) => { keys[e.code] = 0; };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);

    let ac;
    function beep(f, d = .1, t = "square", v = .05) {
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        const o = ac.createOscillator(), n = ac.createGain();
        o.type = t; o.frequency.value = f; n.gain.value = v; o.connect(n); n.connect(ac.destination);
        o.start(); n.gain.exponentialRampToValueAtTime(.001, ac.currentTime + d); o.stop(ac.currentTime + d);
      } catch {}
    }

    /* ---- level ---- */
    const P = [
      { xa: 0, ya: 600, xb: 480, yb: 600, dir: -1 }, { xa: 0, ya: 515, xb: 430, yb: 530, dir: 1 },
      { xa: 50, ya: 445, xb: 480, yb: 430, dir: -1 }, { xa: 0, ya: 355, xb: 430, yb: 370, dir: 1 },
      { xa: 50, ya: 285, xb: 480, yb: 270, dir: -1 }, { xa: 0, ya: 195, xb: 430, yb: 210, dir: 1 },
      { xa: 130, ya: 110, xb: 350, yb: 110, dir: 1 },
    ];
    const surf = (p, x) => p.ya + (p.yb - p.ya) * (x - p.xa) / (p.xb - p.xa);
    const LD = [[60, 0], [400, 0], [100, 1], [300, 1], [380, 2], [150, 2], [100, 3], [300, 3], [380, 4], [150, 4], [250, 5]]
      .map(([x, lo]) => ({ x, lo, hi: lo + 1, top: surf(P[lo + 1], x), bot: surf(P[lo], x) }));
    const TAN = { x: 305 }, GX = 38, GCOL = ["#e63946", "#2a9d8f", "#f4a261", "#6a4c93", "#3a86ff", "#ffbe0b"];

    let state = "title", score = 0, hi = 0, lives = 3, level = 1, got = 0, bonus = 3000, frame = 0, deadT = 0, throwT = 0, spawnT = 0, winInfo = {};
    try { hi = +localStorage.getItem("src_hi") || 0; } catch {}
    let bar = [], gifts = [], hams = [], pops = [], pl, snow = [];
    for (let i = 0; i < 70; i++) snow.push({ x: Math.random() * W, y: Math.random() * H, s: 1 + Math.random() * 2, v: .4 + Math.random() * .8 });

    function resetPlayer() { pl = { x: 30, y: 600, vx: 0, vy: 0, st: "g", p: 0, face: 1, ladder: null, ham: 0, mv: false }; }
    function setup() {
      bar = []; pops = []; got = 0; bonus = 3000; spawnT = 90; throwT = 0;
      gifts = [[0, 300], [1, 230], [2, 400], [3, 90], [4, 420], [5, 330]].map(([p, x], i) => ({ p, x, c: GCOL[i], on: true }));
      hams = [{ p: 1, x: 25, on: true }, { p: 3, x: 360, on: true }]; resetPlayer();
    }
    function startGame() { score = 0; lives = 3; level = 1; setup(); io.jump = false; state = "play"; beep(523, .1); }
    function action() {
      if (state === "title" || state === "over") startGame();
      else if (state === "win") { level++; setup(); state = "play"; io.jump = false; }
    }
    io.action = action;
    function pop(x, y, s) { pops.push({ x, y, t: 40, s }); }
    function die() { if (state !== "play") return; state = "dead"; deadT = 110; lives--; pl.vy = -4; pl.ham = 0; beep(220, .5, "sawtooth", .07); }

    /* ---- player ---- */
    function updPlayer() {
      const L = +!!(keys.ArrowLeft || keys.KeyA || pad.l), R = +!!(keys.ArrowRight || keys.KeyD || pad.r),
        U = +!!(keys.ArrowUp || keys.KeyW || pad.u), D = +!!(keys.ArrowDown || keys.KeyS || pad.d);
      const sp = 2; if (pl.ham > 0) pl.ham--; pl.mv = false;
      if (pl.st === "c") {
        const ld = pl.ladder; pl.x = ld.x;
        if (U) { pl.y -= 1.6; pl.mv = true; } if (D) { pl.y += 1.6; pl.mv = true; }
        if (pl.y <= ld.top) { pl.y = ld.top; pl.st = "g"; pl.p = ld.hi; }
        else if (pl.y >= ld.bot) { pl.y = ld.bot; pl.st = "g"; pl.p = ld.lo; }
        else if (io.jump && (L || R)) { pl.st = "a"; pl.vy = -3.2; pl.vx = (R - L) * sp; beep(440, .08); }
        io.jump = false; return;
      }
      if (pl.st === "g") {
        const p = P[pl.p], dx = (R - L) * sp; if (dx) { pl.face = dx > 0 ? 1 : -1; pl.mv = true; }
        pl.x = Math.max(8, Math.min(W - 8, pl.x + dx));
        if (pl.x < p.xa || pl.x > p.xb) { pl.st = "a"; pl.vy = 0; pl.vx = dx; } else pl.y = surf(p, pl.x);
        if (pl.st === "g" && io.jump) { pl.st = "a"; pl.vy = -5.2; pl.vx = dx; beep(440, .08); }
        if (pl.st === "g" && (U || D) && !pl.ham) for (const ld of LD) if (Math.abs(ld.x - pl.x) < 9) {
          if (U && pl.p === ld.lo && Math.abs(pl.y - ld.bot) < 5) { pl.st = "c"; pl.ladder = ld; pl.x = ld.x; break; }
          if (D && pl.p === ld.hi && Math.abs(pl.y - ld.top) < 5) { pl.st = "c"; pl.ladder = ld; pl.x = ld.x; pl.y += 2; break; }
        }
      } else {
        const py = pl.y; pl.vy += .28; pl.y += pl.vy; pl.x = Math.max(8, Math.min(W - 8, pl.x + pl.vx));
        if (pl.vy > 0) for (let i = 0; i < P.length; i++) {
          const p = P[i];
          if (pl.x >= p.xa && pl.x <= p.xb) { const s = surf(p, pl.x); if (py <= s + 1 && pl.y >= s) { pl.y = s; pl.p = i; pl.st = "g"; pl.vy = 0; break; } }
        }
      }
      io.jump = false;
    }

    /* ---- coal ---- */
    function updBars() {
      const spd = 1.3 + level * .25;
      if (--spawnT <= 0) {
        spawnT = Math.max(60, 150 - level * 18) + (Math.random() * 40 | 0); throwT = 26;
        bar.push({ x: 76, y: surf(P[5], 76) - 7, p: 5, dir: 1, vy: 0, rot: 0, sc: 0, ld: null, lastL: null }); beep(140, .12, "sawtooth");
      }
      if (throwT > 0) throwT--;
      for (const b of bar) {
        b.rot += b.dir * .2;
        if (b.ld) { b.y += 2.2; b.x = b.ld.x; if (b.y + 7 >= b.ld.bot) { b.p = b.ld.lo; b.dir = P[b.p].dir; b.y = b.ld.bot - 7; b.ld = null; } continue; }
        if (b.p >= 0) {
          const p = P[b.p]; b.x += b.dir * spd;
          if (b.x < p.xa || b.x > p.xb) { b.p = -1; b.vy = 0; }
          else { b.y = surf(p, b.x) - 7; for (const ld of LD) if (ld.hi === b.p && b.lastL !== ld && Math.abs(b.x - ld.x) < spd) { b.lastL = ld; if (Math.random() < .2) b.ld = ld; } }
        } else {
          const py = b.y + 7; b.vy += .28; b.y += b.vy; b.x += b.dir * .9;
          if (b.vy > 0) for (let i = 0; i < P.length - 1; i++) {
            const p = P[i];
            if (b.x >= p.xa && b.x <= p.xb) { const s = surf(p, b.x); if (py <= s + 1 && b.y + 7 >= s) { b.p = i; b.dir = p.dir; b.y = s - 7; b.lastL = null; break; } }
          }
        }
      }
      bar = bar.filter(b => b.y < H + 30 && b.x > -30 && b.x < W + 30);
    }
    function checks() {
      const cx = pl.x, cy = pl.y - 12;
      for (const b of bar) {
        if (pl.ham > 0) { const hx = pl.x + pl.face * 15, hy = pl.y - 16; if (Math.abs(b.x - hx) < 22 && Math.abs(b.y - hy) < 20) { b.dead = 1; score += 300; pop(b.x, b.y, "300"); beep(660, .1); continue; } }
        if (Math.abs(b.x - cx) < 14 && Math.abs(b.y - cy) < 17) { die(); return; }
        if (!b.sc && pl.st === "a" && Math.abs(b.x - pl.x) < 13 && pl.y < b.y - 6 && pl.y > b.y - 52) { b.sc = 1; score += 100; pop(pl.x, pl.y - 20, "100"); beep(880, .06); }
      }
      bar = bar.filter(b => !b.dead);
      for (const q of gifts) if (q.on && Math.abs(pl.x - q.x) < 13 && Math.abs(pl.y - surf(P[q.p], q.x)) < 16) { q.on = false; got++; score += 200; pop(q.x, pl.y - 24, "200"); beep(988, .12, "triangle", .07); }
      for (const h of hams) if (h.on && Math.abs(pl.x - h.x) < 13 && Math.abs(pl.y - surf(P[h.p], h.x)) < 16) { h.on = false; pl.ham = 480; beep(784, .2, "triangle", .07); }
      if (pl.p === 5 && pl.st === "g" && Math.abs(pl.x - GX) < 20) { die(); return; }
      if (pl.p === 6 && pl.st === "g" && pl.x > TAN.x - 28) {
        state = "win"; const gb = got === 6 ? 1000 : 0; score += bonus + gb; winInfo = { bonus, gb };
        [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, .22, "triangle", .07), i * 160));
      }
    }
    function step() {
      frame++;
      for (const s of snow) { s.y += s.v; s.x += Math.sin((frame + s.y) / 40) * .3; if (s.y > H) { s.y = -4; s.x = Math.random() * W; } }
      pops.forEach(p => p.t--); pops = pops.filter(p => p.t > 0);
      if (state === "play") { updPlayer(); updBars(); checks(); if (frame % 30 === 0 && bonus > 0) bonus -= 10; }
      else if (state === "dead") {
        pl.vy += .25; pl.y += pl.vy;
        if (--deadT <= 0) {
          if (lives <= 0) { state = "over"; if (score > hi) { hi = score; try { localStorage.setItem("src_hi", hi); } catch {} } }
          else { bar = []; resetPlayer(); spawnT = 90; state = "play"; }
        }
      }
    }

    /* ---- drawing ---- */
    function tx(s, x, y, sz, c, al = "center") { g.font = "bold " + sz + 'px "Courier New",monospace'; g.textAlign = al; g.fillStyle = c; g.fillText(s, x, y); }
    function gift(x, y, c) { g.fillStyle = c; g.fillRect(x - 7, y - 12, 14, 12); g.fillStyle = "#fff"; g.fillRect(x - 1, y - 12, 2, 12); g.fillRect(x - 7, y - 7, 14, 2); g.fillRect(x - 4, y - 15, 3, 3); g.fillRect(x + 1, y - 15, 3, 3); }
    function hatIcon(x, y) { g.fillStyle = "#d62828"; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 12, y); g.lineTo(x + 13, y - 11); g.closePath(); g.fill(); g.fillStyle = "#fff"; g.fillRect(x - 1, y - 2, 14, 3); g.beginPath(); g.arc(x + 13, y - 11, 2.5, 0, 7); g.fill(); }
    function cane() { g.lineCap = "butt"; g.lineWidth = 4; g.strokeStyle = "#d62828"; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -16); g.arc(4, -16, 4, Math.PI, 0); g.stroke(); g.strokeStyle = "#fff"; g.setLineDash([3, 4]); g.stroke(); g.setLineDash([]); }
    function drawSanta() {
      const s = pl; g.save(); g.translate(s.x, s.y);
      if (state === "dead") { g.translate(0, -12); g.rotate(frame * .3); g.translate(0, 12); }
      const f = s.face, c = s.st === "c", a = s.mv ? ((frame >> 3) & 1 ? 2 : 0) : 0;
      if (!c) { g.fillStyle = "#8b5a2b"; g.beginPath(); g.arc(-f * 8, -12, 5, 0, 7); g.fill(); }
      g.fillStyle = "#222"; g.fillRect(-5, -4 - a, 4, 4); g.fillRect(1, -4 - (s.mv ? 2 - a : 0), 4, 4);
      g.fillStyle = "#d62828"; g.fillRect(-6, -16, 12, 13); g.fillStyle = "#fff"; g.fillRect(-6, -4, 12, 2);
      g.fillStyle = "#222"; g.fillRect(-6, -9, 12, 2); g.fillStyle = "#ffd166"; g.fillRect(-2, -9, 4, 2);
      g.fillStyle = "#d62828";
      if (c) { const k = (s.y >> 3) & 1; g.fillRect(-9, -24 + k * 3, 3, 10); g.fillRect(6, -21 - k * 3, 3, 10); g.fillStyle = "#ffd7b0"; g.fillRect(-9, -26 + k * 3, 3, 3); g.fillRect(6, -23 - k * 3, 3, 3); }
      else { g.fillRect(-9, -15, 3, 8); g.fillRect(6, -15, 3, 8); g.fillStyle = "#fff"; g.fillRect(-9, -8, 3, 2); g.fillRect(6, -8, 3, 2); }
      g.fillStyle = "#ffd7b0"; g.fillRect(-4, -23, 8, 7); g.fillStyle = "#fff"; g.fillRect(-4, -19, 8, 5);
      g.fillStyle = "#111"; g.fillRect(f * 2 - 1, -21, 2, 2);
      g.fillStyle = "#d62828"; g.beginPath(); g.moveTo(-5, -23); g.lineTo(5, -23); g.lineTo(f * 7, -31); g.closePath(); g.fill();
      g.fillStyle = "#fff"; g.fillRect(-5, -25, 10, 2); g.beginPath(); g.arc(f * 7, -31, 2.5, 0, 7); g.fill();
      if (s.ham > 0 && (s.ham > 90 || frame % 10 < 5)) { g.save(); g.translate(f * 8, -12); g.rotate(f * (-.5 + Math.sin(frame * .3) * .9)); cane(); g.restore(); }
      g.restore();
    }
    function drawGrinch() {
      const x = GX, y = surf(P[5], x), t = throwT > 0; g.save(); g.translate(x, y);
      g.fillStyle = "#4f8f2a"; g.fillRect(-10, -8, 7, 8); g.fillRect(3, -8, 7, 8);
      g.fillStyle = "#5fae33"; g.beginPath(); g.ellipse(0, -22, 15, 16, 0, 0, 7); g.fill();
      g.fillStyle = "#8fcf5a"; g.beginPath(); g.ellipse(0, -18, 9, 10, 0, 0, 7); g.fill();
      g.strokeStyle = "#5fae33"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(-12, -28); g.lineTo(-18, -16); g.moveTo(12, -28); g.lineTo(t ? 20 : 18, t ? -46 : -16); g.stroke();
      if (t) { g.fillStyle = "#222"; g.beginPath(); g.arc(21, -50, 5, 0, 7); g.fill(); }
      g.fillStyle = "#6fc23c"; g.beginPath(); g.ellipse(0, -42, 12, 11, 0, 0, 7); g.fill();
      g.fillStyle = "#ffe600"; g.fillRect(-8, -46, 6, 5); g.fillRect(2, -46, 6, 5); g.fillStyle = "#c00"; g.fillRect(-5, -45, 2, 4); g.fillRect(5, -45, 2, 4);
      g.strokeStyle = "#1d3a14"; g.lineWidth = 2; g.beginPath(); g.moveTo(-9, -50); g.lineTo(-1, -47); g.moveTo(9, -50); g.lineTo(1, -47); g.stroke();
      g.beginPath(); g.arc(0, -38, 6, .1, Math.PI - .1); g.stroke();
      g.fillStyle = "#d62828"; g.beginPath(); g.moveTo(-11, -51); g.lineTo(11, -51); g.lineTo(14, -66); g.closePath(); g.fill();
      g.fillStyle = "#fff"; g.fillRect(-12, -53, 24, 4); g.beginPath(); g.arc(14, -66, 3, 0, 7); g.fill(); g.restore();
    }
    function drawTanya(free) {
      const y = 110; g.save(); g.translate(TAN.x, y);
      g.fillStyle = "#ffd7b0"; g.fillRect(-5, -6, 3, 6); g.fillRect(2, -6, 3, 6);
      g.fillStyle = "#3a7bd5"; g.beginPath(); g.moveTo(-5, -26); g.lineTo(5, -26); g.lineTo(9, -6); g.lineTo(-9, -6); g.fill();
      g.fillStyle = "#fff"; g.fillRect(-4, -26, 8, 2);
      g.strokeStyle = "#ffd7b0"; g.lineWidth = 3; g.lineCap = "round"; g.beginPath(); g.moveTo(5, -24); g.lineTo(12, -34 + Math.sin(frame / 6) * 5); g.moveTo(-5, -24); g.lineTo(-10, -14); g.stroke();
      g.fillStyle = "#ffd7b0"; g.beginPath(); g.arc(0, -32, 7, 0, 7); g.fill();
      g.fillStyle = "#5a3a22"; g.beginPath(); g.arc(0, -34, 8, Math.PI, 0); g.fill(); g.fillRect(-8, -34, 3, 10); g.fillRect(5, -34, 3, 10);
      g.strokeStyle = "#222"; g.lineWidth = 1; g.strokeRect(-5.5, -33, 4, 4); g.strokeRect(1.5, -33, 4, 4);
      g.fillStyle = "#222"; g.fillRect(-4, -32, 1, 1); g.fillRect(3, -32, 1, 1); g.fillStyle = "#c0392b"; g.fillRect(-2, -28, 4, 1);
      if (!free) {
        g.strokeStyle = "#ffd166"; g.lineWidth = 2; g.beginPath(); for (let i = -14; i <= 14; i += 7) { g.moveTo(i, 0); g.lineTo(i, -42); } g.moveTo(-14, -42); g.lineTo(14, -42); g.stroke();
        g.fillStyle = "#d62828"; g.fillRect(-4, -46, 8, 4);
        g.fillStyle = "#fff"; g.fillRect(16, -62, 46, 18); g.fillRect(14, -48, 4, 4);
        if (frame % 40 < 28) tx("HELP!", 39, -49, 13, "#d62828");
      } else { g.fillStyle = "#ff4d6d"; for (let i = 0; i < 3; i++) { const hy = -50 - ((frame + i * 20) % 60) * .5; g.fillRect(-12 + i * 12, hy, 5, 5); } }
      g.restore(); tx("TEACHER TANYA", TAN.x, 48, 11, "#ffe066");
    }
    function draw() {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#06102b"); gr.addColorStop(1, "#1c3a6b"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = "#fff"; for (let i = 0; i < 30; i++) { g.globalAlpha = .4 + .4 * Math.sin(frame / 30 + i); g.fillRect((i * 97) % W, (i * 53) % 300 + 40, 2, 2); } g.globalAlpha = 1;
      g.fillStyle = "#fdf6c3"; g.beginPath(); g.arc(435, 95, 20, 0, 7); g.fill(); g.fillStyle = "#06102b"; g.beginPath(); g.arc(443, 90, 18, 0, 7); g.fill();
      g.fillStyle = "#fff"; for (const s of snow) g.fillRect(s.x, s.y, s.s, s.s);
      for (const l of LD) { g.strokeStyle = "#d4a373"; g.lineWidth = 3; g.beginPath(); g.moveTo(l.x - 8, l.top); g.lineTo(l.x - 8, l.bot); g.moveTo(l.x + 8, l.top); g.lineTo(l.x + 8, l.bot); g.stroke(); g.lineWidth = 2; g.beginPath(); for (let y = l.top + 6; y < l.bot; y += 9) { g.moveTo(l.x - 8, y); g.lineTo(l.x + 8, y); } g.stroke(); }
      for (const p of P) {
        g.lineWidth = 10; g.strokeStyle = "#b5121b"; g.beginPath(); g.moveTo(p.xa, p.ya + 5); g.lineTo(p.xb, p.yb + 5); g.stroke();
        g.strokeStyle = "rgba(255,255,255,.85)"; g.setLineDash([6, 10]); g.stroke(); g.setLineDash([]);
        g.lineWidth = 3; g.strokeStyle = "#e8f4ff"; g.beginPath(); g.moveTo(p.xa, p.ya + 1.5); g.lineTo(p.xb, p.yb + 1.5); g.stroke();
      }
      gift(150, 110, "#e63946"); gift(168, 110, "#2a9d8f"); gift(159, 98, "#ffbe0b"); gift(186, 110, "#3a86ff");
      drawTanya(state === "win"); drawGrinch();
      for (const q of gifts) if (q.on) gift(q.x, surf(P[q.p], q.x), q.c);
      for (const h of hams) if (h.on) { g.save(); g.translate(h.x, surf(P[h.p], h.x)); cane(); g.restore(); }
      for (const b of bar) { g.save(); g.translate(b.x, b.y); g.rotate(b.rot); g.fillStyle = "#1c1c1c"; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); g.fillStyle = "#666"; g.fillRect(-4, -4, 3, 3); g.fillRect(1, 1, 3, 2); g.restore(); }
      drawSanta();
      for (const p of pops) { g.globalAlpha = Math.min(1, p.t / 20); tx(p.s, p.x, p.y - (40 - p.t) * .6, 12, "#ffe066"); g.globalAlpha = 1; }
      g.fillStyle = "rgba(3,8,22,.7)"; g.fillRect(0, 0, W, 44);
      tx("SCORE " + String(score).padStart(6, "0"), 10, 18, 14, "#fff", "left"); tx("HI " + String(Math.max(hi, score)).padStart(6, "0"), W / 2 + 10, 18, 14, "#ffd166"); tx("LV " + level, W - 10, 18, 14, "#5fe38a", "right");
      for (let i = 0; i < lives; i++) hatIcon(10 + i * 20, 38);
      tx("GIFTS " + got + "/6", 90, 38, 12, "#ff8fa3", "left"); tx("BONUS " + bonus, W - 10, 38, 12, "#fff", "right");
      if (state === "title") {
        g.fillStyle = "rgba(4,10,28,.7)"; g.fillRect(0, 0, W, H);
        tx("SANTA’S", W / 2, 170, 48, "#ff4d4d"); tx("CHRISTMAS RESCUE", W / 2, 214, 29, "#5fe38a");
        ["The Grinch has kidnapped Teacher Tanya", "and stolen all of the class’s gifts!", "", "Climb the candy-cane girders to the top,", "dodge his lumps of coal and save her.", "", "Grab the gifts for bonus points.", "Candy canes smash coal for 8 seconds.", "", "ARROWS / WASD  move and climb", "SPACE  jump"].forEach((s, i) => tx(s, W / 2, 262 + i * 20, 14, i > 8 ? "#ffd166" : "#fff"));
        if (frame % 60 < 40) tx("PRESS ENTER OR TAP TO START", W / 2, 540, 16, "#ffe066");
      }
      if (state === "over") {
        g.fillStyle = "rgba(4,10,28,.78)"; g.fillRect(0, 0, W, H); tx("GAME OVER", W / 2, 260, 44, "#ff4d4d"); tx("Tanya is still waiting…", W / 2, 300, 15, "#fff");
        tx("SCORE " + score, W / 2, 350, 20, "#ffd166"); tx("BEST " + hi, W / 2, 380, 16, "#5fe38a"); if (frame % 60 < 40) tx("PRESS ENTER OR TAP TO RETRY", W / 2, 450, 16, "#ffe066");
      }
      if (state === "win") {
        g.fillStyle = "rgba(4,10,28,.7)"; g.fillRect(40, 230, W - 80, 230); g.strokeStyle = "#ffd166"; g.lineWidth = 3; g.strokeRect(40, 230, W - 80, 230);
        tx("TANYA IS FREE!", W / 2, 276, 30, "#5fe38a"); tx("Santa saved Teacher Tanya", W / 2, 306, 14, "#fff"); tx("and the class’s gifts!", W / 2, 326, 14, "#fff");
        tx("Time bonus  +" + winInfo.bonus, W / 2, 366, 15, "#ffd166"); tx(winInfo.gb ? "All gifts found  +" + winInfo.gb : "Gifts found " + got + "/6", W / 2, 390, 15, "#ff8fa3");
        if (frame % 60 < 40) tx("ENTER OR TAP: LEVEL " + (level + 1), W / 2, 436, 15, "#ffe066");
      }
    }

    resetPlayer(); setup();
    let last = 0, acc = 0, raf = 0;
    function loop(ts) {
      acc += Math.min(50, ts - last); last = ts;
      while (acc >= 16.67) { step(); acc -= 16.67; }
      draw(); raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame((t) => { last = t; loop(t); });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      try { if (ac) ac.close(); } catch {}
    };
  }, [io]);

  const btn = (k, label, cls) => (
    <button
      key={k}
      className={cls}
      onPointerDown={(e) => { e.preventDefault(); io.pad[k] = 1; if (k === "j") { io.jump = true; io.action(); } }}
      onPointerUp={() => { io.pad[k] = 0; }}
      onPointerCancel={() => { io.pad[k] = 0; }}
      onPointerLeave={() => { io.pad[k] = 0; }}
      onContextMenu={(e) => e.preventDefault()}
    >{label}</button>
  );

  return (
    <div className="src-root">
      <style>{CSS}</style>
      <button type="button" className="src-exit" onClick={onExit}>← Reading Rescue</button>
      <canvas ref={cvRef} className="src-cv" width={480} height={640} onPointerDown={() => io.action()} />
      <div className="src-pad">
        <div className="g">{btn("l", "◀")}{btn("r", "▶")}{btn("u", "▲")}{btn("d", "▼")}</div>
        {btn("j", "JUMP", "j")}
      </div>
    </div>
  );
}