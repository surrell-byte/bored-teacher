'use client';

import { useCallback, useEffect, useRef, useState } from "react";

/* ------------------------------------------------------------------ helpers */
const BEST_KEY = "mathpay-best";
function getBestScore() {
  try { return Number(localStorage.getItem(BEST_KEY) || 0); } catch { return 0; }
}
function saveBestScore(v) {
  try { localStorage.setItem(BEST_KEY, String(v)); } catch { /* storage unavailable */ }
}

let AC = null;
let MUTED = false;
function ac() {
  if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
  if (AC.state === "suspended") AC.resume();
  return AC;
}
function tone(freq, dur = 0.08, type = "square", vol = 0.05, delay = 0) {
  if (MUTED) return;
  try {
    const c = ac();
    const t0 = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.03);
  } catch { /* audio unavailable */ }
}
const sKey = () => tone(920, 0.045, "square", 0.035);
const sOk = () => { tone(660, 0.08, "triangle", 0.06); tone(880, 0.08, "triangle", 0.06, 0.08); tone(1320, 0.14, "triangle", 0.06, 0.16); };
const sErr = () => { tone(170, 0.16, "sawtooth", 0.055); tone(120, 0.24, "sawtooth", 0.055, 0.13); };
const sStart = () => [440, 554, 659, 880].forEach((f, i) => tone(f, 0.09, "triangle", 0.05, i * 0.075));
const sLevel = () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.1, "triangle", 0.06, i * 0.07));
const sOver = () => [660, 520, 400, 300, 200].forEach((f, i) => tone(f, 0.16, "sawtooth", 0.05, i * 0.11));

function genProblem(level) {
  const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  let ops;
  if (level <= 2) ops = ["+", "-"];
  else if (level <= 4) ops = ["+", "-", "×"];
  else if (level <= 7) ops = ["+", "-", "×", "÷"];
  else ops = ["+", "-", "×", "÷", "×"];

  const op = ops[rnd(0, ops.length - 1)];
  let a, b, ans;
  if (op === "+") {
    const max = Math.min(9 + level * 4, 70);
    a = rnd(2, max); b = rnd(2, max); ans = a + b;
  } else if (op === "-") {
    const max = Math.min(9 + level * 4, 70);
    a = rnd(3, max); b = rnd(1, a - 1); ans = a - b;
  } else if (op === "×") {
    const max = Math.min(2 + level, 12);
    a = rnd(2, max); b = rnd(2, Math.min(max, 9)); ans = a * b;
  } else {
    const max = Math.min(2 + level, 12);
    b = rnd(2, Math.min(max, 9));
    ans = rnd(2, max);
    a = b * ans;
  }
  return { text: `${a} ${op} ${b} =`, ans };
}

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "del", "0", "ok"];

/* ---------------------------------------------------------------- component */
export default function MathPay({ onComplete }) {
  const g = useRef(null);
  if (g.current === null) {
    g.current = {
      phase: "idle", locked: false,
      score: 0, lives: 3, level: 1, streak: 0, maxStreak: 0, solved: 0, attempts: 0,
      answer: null, input: "", time: 0, maxTime: 12, raf: 0, last: 0,
      best: 0, timers: [], flashN: 0, comboN: 0,
    };
  }

  const [ui, setUi] = useState(() => ({
    screen: "welcome", lives: 3, level: 1, score: 0, best: g.current.best,
    problem: "", input: "", muted: false, swiped: false,
    receipt: null, showReceipt: false, verdict: null,
    combo: 0, comboKey: 0, flash: null,
  }));
  const patch = useCallback((p) => setUi((u) => ({ ...u, ...p })), []);

  const barRef = useRef(null);
  const terminalRef = useRef(null);
  const pressRef = useRef(null);

  const later = (fn, ms) => {
    const id = setTimeout(fn, ms);
    g.current.timers.push(id);
  };

  const updateBar = () => {
    const s = g.current;
    const el = barRef.current;
    if (!el) return;
    const p = Math.max(0, Math.min(1, s.time / s.maxTime));
    el.style.width = p * 100 + "%";
    el.style.background =
      p > 0.5 ? "linear-gradient(90deg,#2ee87a,#7dffb0)"
      : p > 0.25 ? "linear-gradient(90deg,#f5c542,#ffd97a)"
      : "linear-gradient(90deg,#ff4d4d,#ff8080)";
  };

  const shake = () => {
    const el = terminalRef.current;
    if (!el) return;
    el.classList.remove("mp-shake");
    void el.offsetWidth;
    el.classList.add("mp-shake");
  };

  const showVerdict = (text, cls, sub) => {
    patch({ verdict: { text, cls, sub } });
    later(() => patch({ verdict: null }), 900);
  };

  const startGame = () => {
    const s = g.current;
    cancelAnimationFrame(s.raf);
    Object.assign(s, {
      phase: "playing", locked: true, score: 0, lives: 3, level: 1,
      streak: 0, maxStreak: 0, solved: 0, attempts: 0, input: "", time: 0, maxTime: 12,
    });
    patch({
      screen: "reading", showReceipt: false, swiped: true, verdict: null,
      lives: 3, level: 1, score: 0, input: "", combo: 0,
    });
    if (barRef.current) barRef.current.style.width = "0%";
    sStart();
    later(() => { if (s.phase === "playing") nextRound(); }, 1000);
  };

  const nextRound = () => {
    const s = g.current;
    if (s.phase !== "playing") return;
    const p = genProblem(s.level);
    s.answer = p.ans;
    s.input = "";
    s.maxTime = Math.max(4.5, 12 - s.level * 0.6);
    s.time = s.maxTime;
    s.locked = false;
    patch({ screen: "round", problem: p.text, input: "", level: s.level, lives: s.lives, score: s.score });
    updateBar();
    startTimer();
  };

  const startTimer = () => {
    const s = g.current;
    cancelAnimationFrame(s.raf);
    s.last = performance.now();
    const loop = (t) => {
      const dt = (t - s.last) / 1000;
      s.last = t;
      s.time -= dt;
      if (s.time <= 0) {
        s.time = 0;
        updateBar();
        onTimeout();
        return;
      }
      updateBar();
      s.raf = requestAnimationFrame(loop);
    };
    s.raf = requestAnimationFrame(loop);
  };

  const onCorrect = () => {
    const s = g.current;
    if (s.locked || s.phase !== "playing") return;
    s.locked = true;
    cancelAnimationFrame(s.raf);

    s.streak++; s.solved++; s.attempts++;
    s.maxStreak = Math.max(s.maxStreak, s.streak);

    const earn = s.level + Math.min(s.streak - 1, 5) * 0.5;
    s.score += earn;
    const prevLevel = s.level;
    s.level = 1 + Math.floor(s.solved / 4);

    showVerdict("APPROVED", "ok", "+$" + earn.toFixed(2));
    sOk();

    const p = { score: s.score, level: s.level };
    if (s.streak >= 2) { s.comboN++; p.combo = s.streak; p.comboKey = s.comboN; }
    else p.combo = 0;
    if (s.level > prevLevel) {
      s.flashN++;
      p.flash = { n: s.flashN, level: s.level };
      sLevel();
    }
    patch(p);

    later(() => { if (s.phase === "playing") nextRound(); }, 950);
  };

  const onWrong = (reason) => {
    const s = g.current;
    if (s.locked || s.phase !== "playing") return;
    s.locked = true;
    cancelAnimationFrame(s.raf);

    s.streak = 0;
    s.lives--;
    s.attempts++;

    showVerdict(reason, "err", "ANSWER: " + s.answer);
    sErr();
    shake();
    patch({ lives: s.lives, combo: 0 });

    later(() => {
      if (s.lives <= 0) { gameOver(); return; }
      if (s.phase === "playing") nextRound();
    }, 1250);
  };

  const onTimeout = () => {
    const s = g.current;
    if (s.locked || s.phase !== "playing") return;
    onWrong("TIMEOUT");
  };

  const gameOver = () => {
    const s = g.current;
    s.phase = "over";
    s.locked = true;
    cancelAnimationFrame(s.raf);
    sOver();

    if (s.score > s.best) {
      s.best = s.score;
      saveBestScore(s.best);
    }
    if (barRef.current) barRef.current.style.width = "0%";

    const accuracy = s.attempts ? Math.round((s.solved / s.attempts) * 100) : 0;
    patch({
      screen: "over", swiped: false, best: s.best, combo: 0,
      receipt: {
        solved: s.solved, level: s.level, streak: s.maxStreak,
        acc: accuracy,
        best: s.best, total: s.score,
      },
    });
    onComplete?.(s.score, accuracy);
    later(() => patch({ showReceipt: true }), 350);
  };

  const submit = () => {
    const s = g.current;
    if (s.input === "") { sErr(); shake(); return; }
    if (parseInt(s.input, 10) === s.answer) onCorrect();
    else onWrong("DECLINED");
  };

  const press = (k) => {
    const s = g.current;
    if (s.phase === "idle" || s.phase === "over") {
      if (k === "ok") startGame();
      return;
    }
    if (s.phase !== "playing" || s.locked) return;

    if (k === "del") s.input = s.input.slice(0, -1);
    else if (k === "ok") { submit(); return; }
    else if (s.input.length < 6) s.input += k;
    sKey();
    patch({ input: s.input });
  };
  pressRef.current = { press, startGame };

  /* keyboard + cleanup */
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat) return;
      const { press: pr, startGame: sg } = pressRef.current;
      const s = g.current;
      if (e.key >= "0" && e.key <= "9") { pr(e.key); e.preventDefault(); }
      else if (e.key === "Backspace") { pr("del"); e.preventDefault(); }
      else if (e.key === "Enter") { pr("ok"); e.preventDefault(); }
      else if (e.key === "Escape") { s.input = ""; patch({ input: "" }); e.preventDefault(); }
      else if (e.key === " ") { if (s.phase !== "playing") { sg(); e.preventDefault(); } }
    };
    window.addEventListener("keydown", onKey);
    const s = g.current;
    s.best = getBestScore();
    patch({ best: s.best });
    return () => {
      window.removeEventListener("keydown", onKey);
      cancelAnimationFrame(s.raf);
      s.timers.forEach(clearTimeout);
      s.timers = [];
    };
  }, [patch]);

  const toggleMute = () => {
    MUTED = !MUTED;
    patch({ muted: MUTED });
    if (!MUTED) sKey();
  };

  const lives = Math.max(0, ui.lives);
  const livesText = "♥".repeat(lives) + "♡".repeat(Math.max(0, 3 - lives));
  const r = ui.receipt;

  return (
    <div className="mp">
      <style>{CSS}</style>

      <div className="mp-terminal" ref={terminalRef}>
        {/* card + slot */}
        <div className="mp-slot-area">
          <div className={"mp-card" + (ui.swiped ? " swiped" : "")}>
            <div className="mp-row">
              <div className="mp-chip" />
              <div className="mp-brand">MATHPAY</div>
            </div>
            <div className="mp-num">•••• •••• •••• 0000</div>
            <div className="mp-row">
              <div className="mp-name">VALUED CUSTOMER</div>
              <div className="mp-name">∞/∞</div>
            </div>
          </div>
          <div className="mp-slot-mouth" />
        </div>

        {/* screen */}
        <div className="mp-bezel">
          <div className="mp-screen">
            <div className="mp-screen-head">
              <span className="mp-dot" />
              <span>MATHPAY</span>
              <button
                type="button"
                className="mp-mute"
                onClick={toggleMute}
                aria-label={ui.muted ? "Enable sound" : "Mute sound"}
                title="Toggle sound"
              >
                {ui.muted ? "🔇" : "🔊"}
              </button>
              <span className="mp-lives">{livesText}</span>
            </div>

            <div className="mp-main">
              {ui.screen === "welcome" && (
                <>
                  <div className="mp-label">WELCOME</div>
                  <div className="mp-big2">MATHPAY</div>
                  <div className="mp-sub">MATH PAYMENT TERMINAL</div>
                  <div className="mp-blink">PRESS ⏎ TO START</div>
                </>
              )}
              {ui.screen === "reading" && (
                <>
                  <div className="mp-label">PLEASE WAIT</div>
                  <div className="mp-big2">READING CARD</div>
                  <div className="mp-sub">DO NOT REMOVE</div>
                </>
              )}
              {ui.screen === "round" && (
                <>
                  <div className="mp-label">AMOUNT DUE</div>
                  <div className="mp-problem">{ui.problem}</div>
                  <div className="mp-inputline">
                    <span>{ui.input}</span>
                    <span className="mp-caret">▌</span>
                  </div>
                </>
              )}
              {ui.screen === "over" && (
                <>
                  <div className="mp-label">SESSION ENDED</div>
                  <div className="mp-big2">${ui.score.toFixed(2)}</div>
                  <div className="mp-sub">{r ? r.solved : 0} SOLVED · LV {ui.level}</div>
                  <div className="mp-blink">PRESS ⏎ TO REPLAY</div>
                </>
              )}
            </div>

            <div className="mp-screen-foot">
              <div className="mp-timerbar"><i ref={barRef} /></div>
              <div className="mp-footrow">
                <span>LV.{ui.level}</span>
                <span className="mp-best">BEST ${ui.best.toFixed(2)}</span>
                <span>${ui.score.toFixed(2)}</span>
              </div>
            </div>

            <div className={"mp-verdict" + (ui.verdict ? " show " + ui.verdict.cls : "")}>
              {ui.verdict && (
                <>
                  <div className="mp-vtext">{ui.verdict.text}</div>
                  <div className="mp-vsub">{ui.verdict.sub}</div>
                </>
              )}
            </div>

            {ui.combo >= 2 && (
              <div key={ui.comboKey} className="mp-combo">COMBO x{ui.combo}</div>
            )}
            {ui.flash && (
              <div key={ui.flash.n} className="mp-flash">
                LEVEL UP!<br /><span style={{ fontSize: 11 }}>LV.{ui.flash.level}</span>
              </div>
            )}
          </div>
        </div>

        {/* keypad */}
        <div className="mp-keypad">
          {KEYS.map((k) => (
            <button
              key={k}
              type="button"
              className={"mp-key" + (k === "del" ? " del" : k === "ok" ? " ok" : "")}
              onPointerDown={(e) => { e.preventDefault(); press(k); }}
            >
              {k === "del" ? "⌫" : k === "ok" ? "⏎" : k}
            </button>
          ))}
        </div>

        {/* printer */}
        <div className="mp-printer">
          <div className={"mp-receipt" + (ui.showReceipt ? " show" : "")}>
            <div className="mp-r-title">MATHPAY</div>
            <div className="mp-r-sub">TRANSACTION RECEIPT</div>
            <div className="mp-r-row"><span>SOLVED</span><span>{r ? r.solved : 0}</span></div>
            <div className="mp-r-row"><span>LEVEL</span><span>{r ? r.level : 1}</span></div>
            <div className="mp-r-row"><span>BEST STREAK</span><span>{r ? r.streak : 0}</span></div>
            <div className="mp-r-row"><span>ACCURACY</span><span>{r ? r.acc : 0}%</span></div>
            <div className="mp-r-row"><span>PERSONAL BEST</span><span>${(r ? r.best : ui.best).toFixed(2)}</span></div>
            <div className="mp-r-total"><span>TOTAL</span><span>${(r ? r.total : 0).toFixed(2)}</span></div>
            <div className="mp-r-thanks">THANK YOU!</div>
          </div>
        </div>
      </div>

      <p className="mp-hint">
        SOLVE THE AMOUNT DUE AND PRESS ⏎ TO PAY<br />USE THE KEYPAD OR YOUR KEYBOARD
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------------- css */
const CSS = `
.mp, .mp *{box-sizing:border-box}
.mp{
  position:relative;min-height:100dvh;
  display:flex;flex-direction:column;align-items:center;justify-content:center;
  gap:16px;padding:24px 12px 40px;
  background:#080b10 url('/assets/games/math-pay/math-pay-game-bg.webp') center / cover no-repeat;
  font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;
  color:#8b96a8;overflow-x:hidden;-webkit-tap-highlight-color:transparent;
}
.mp-terminal{
  position:relative;width:min(370px,calc(100vw - 28px));
  padding:14px 14px 16px;border-radius:32px;
  background:linear-gradient(168deg,#565d67 0%,#3a4048 18%,#252a31 55%,#171b20 100%);
  border:1px solid rgba(255,255,255,.12);
  box-shadow:0 1px 0 rgba(255,255,255,.35) inset,0 -3px 8px rgba(0,0,0,.55) inset,
    0 0 0 1px rgba(0,0,0,.8),0 25px 60px rgba(0,0,0,.75),0 0 40px rgba(75,255,150,.035);
  animation:mp-float 6s ease-in-out infinite;
}
@keyframes mp-float{50%{transform:translateY(-4px)}}

.mp-slot-area{position:relative;height:130px;overflow:hidden;margin-bottom:4px}
.mp-card{
  position:absolute;left:50%;top:6px;width:200px;height:104px;margin-left:-100px;
  border-radius:9px;padding:10px 12px;
  background:linear-gradient(150deg,#3b6fd4 0%,#1e3a7a 45%,#0e1f45 100%);
  box-shadow:0 12px 22px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.16) inset,0 1px 0 rgba(255,255,255,.4) inset;
  color:rgba(255,255,255,.92);font-size:8.5px;letter-spacing:.09em;
  transition:transform .95s cubic-bezier(.65,0,.35,1);
  display:flex;flex-direction:column;justify-content:space-between;
}
.mp-card.swiped{transform:translateY(155px)}
.mp-chip{width:26px;height:19px;border-radius:4px;
  background:linear-gradient(135deg,#f8dc7a,#c9a227 60%,#a8851c);
  box-shadow:inset 0 0 0 1px rgba(0,0,0,.3),0 1px 0 rgba(255,255,255,.5) inset}
.mp-row{display:flex;align-items:center;justify-content:space-between}
.mp-brand{font-weight:700;letter-spacing:.18em;opacity:.95}
.mp-num{font-size:10px;letter-spacing:.14em;opacity:.85}
.mp-name{opacity:.7;font-size:7.5px;letter-spacing:.16em}
.mp-slot-mouth{position:absolute;left:50%;transform:translateX(-50%);bottom:4px;
  width:232px;height:14px;border-radius:7px;background:linear-gradient(#080a0d,#1a1e24);
  box-shadow:inset 0 3px 7px rgba(0,0,0,.95),0 1px 0 rgba(255,255,255,.16)}

.mp-bezel{border-radius:16px;padding:10px;background:linear-gradient(#14171c,#0b0d10);
  box-shadow:inset 0 2px 9px rgba(0,0,0,.9),0 1px 0 rgba(255,255,255,.13)}
.mp-screen{
  position:relative;height:190px;border-radius:10px;overflow:hidden;
  border:1px solid rgba(100,255,170,.15);
  background:radial-gradient(ellipse at 50% 15%,#123d29 0%,#07170e 65%,#020805 100%);
  box-shadow:inset 0 0 35px rgba(0,0,0,.95),inset 0 0 15px rgba(60,255,140,.08),0 0 12px rgba(60,255,140,.06);
  color:#6dffa8;text-shadow:0 0 8px rgba(70,255,150,.45);
  display:flex;flex-direction:column;padding:8px 10px;font-size:11px;
}
.mp-screen::after{content:'';position:absolute;inset:0;pointer-events:none;z-index:4;
  background:repeating-linear-gradient(0deg,rgba(0,0,0,.22) 0 1px,transparent 1px 4px);opacity:.55}
.mp-screen-head{display:flex;align-items:center;gap:6px;font-size:9px;letter-spacing:.14em;opacity:.9}
.mp-dot{width:6px;height:6px;border-radius:50%;background:#3dff8b;box-shadow:0 0 8px #3dff8b;animation:mp-pulse 2s infinite}
@keyframes mp-pulse{50%{opacity:.2}}
.mp-mute{margin-left:auto;margin-right:8px;border:0;padding:0;background:none;color:inherit;font:inherit;cursor:pointer;opacity:.55;font-size:11px;pointer-events:auto;transition:opacity .15s}
.mp-mute:hover{opacity:1}
.mp-mute:focus-visible{outline:2px solid #9dffc6;outline-offset:3px}
.mp-lives{color:#ff7a8a;text-shadow:0 0 9px rgba(255,90,120,.7);font-size:11px;letter-spacing:.06em}
.mp-main{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;
  gap:5px;text-align:center;position:relative;z-index:2}
.mp-label{font-size:9px;font-weight:700;letter-spacing:.24em;color:#91bca2}
.mp-problem{font-size:clamp(25px,7vw,31px);font-weight:800;letter-spacing:.04em;line-height:1.1;
  text-shadow:0 0 12px rgba(100,255,160,.4)}
.mp-big2{font-size:24px;font-weight:700;letter-spacing:.09em}
.mp-sub{font-size:8.5px;letter-spacing:.15em;opacity:.62}
.mp-blink{font-size:10px;letter-spacing:.13em;animation:mp-blink 1.1s steps(2,end) infinite}
@keyframes mp-blink{50%{opacity:.12}}
.mp-inputline{font-size:22px;font-weight:700;min-height:28px;letter-spacing:.1em;
  display:flex;align-items:center;justify-content:center}
.mp-caret{animation:mp-blink 1s steps(2,end) infinite;color:#9dffc6;font-weight:400}
.mp-screen-foot{display:flex;flex-direction:column;gap:5px;position:relative;z-index:2}
.mp-timerbar{height:6px;border-radius:3px;background:rgba(255,255,255,.08);overflow:hidden}
.mp-timerbar i{display:block;height:100%;width:0%;border-radius:3px;
  background:linear-gradient(90deg,#2ee87a,#7dffb0);transition:width .06s linear,background .3s}
.mp-footrow{display:flex;justify-content:space-between;font-size:9px;letter-spacing:.15em;opacity:.82}
.mp-best{opacity:.7}

.mp-verdict{position:absolute;inset:0;z-index:3;display:grid;place-content:center;gap:2px;text-align:center;
  opacity:0;pointer-events:none;transition:opacity .16s;font-weight:700;letter-spacing:.12em}
.mp-verdict.show{opacity:1}
.mp-verdict.ok{background:rgba(8,58,32,.93);color:#4dffa0;text-shadow:0 0 14px rgba(80,255,160,.95)}
.mp-verdict.err{background:rgba(66,8,8,.93);color:#ff6b6b;text-shadow:0 0 14px rgba(255,80,80,.95)}
.mp-vtext{font-size:25px}
.mp-vsub{font-size:10px;opacity:.85;letter-spacing:.08em}

.mp-combo{position:absolute;top:28px;right:10px;z-index:5;font-size:10px;font-weight:700;
  letter-spacing:.12em;color:#ffd97a;text-shadow:0 0 10px rgba(255,200,80,.8);
  pointer-events:none;animation:mp-pop .35s ease}
@keyframes mp-pop{0%{transform:scale(.6)}60%{transform:scale(1.25)}100%{transform:scale(1)}}
.mp-flash{position:absolute;inset:0;z-index:6;pointer-events:none;opacity:0;
  display:grid;place-content:center;text-align:center;font-weight:700;letter-spacing:.14em;
  color:#eafff3;text-shadow:0 0 16px rgba(120,255,190,1);font-size:22px;
  background:radial-gradient(circle,rgba(110,255,180,.55),rgba(20,90,55,.15) 70%);
  animation:mp-lvl 1.1s ease-out}
@keyframes mp-lvl{0%{opacity:0}15%{opacity:1}100%{opacity:0}}

.mp-keypad{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin-top:16px}
.mp-key{
  height:50px;display:flex;align-items:center;justify-content:center;
  border:0;padding:0;font-family:inherit;border-radius:13px;cursor:pointer;
  user-select:none;-webkit-user-select:none;touch-action:manipulation;
  font-size:19px;font-weight:700;color:#e9eef5;
  background:linear-gradient(180deg,#5a626c 0%,#3c434c 45%,#2b3138 100%);
  box-shadow:0 3px 0 #111418,0 1px 0 rgba(255,255,255,.26) inset,0 -2px 4px rgba(0,0,0,.35) inset;
  transition:transform .08s ease,filter .15s ease,box-shadow .08s ease;
}
.mp-key:hover{filter:brightness(1.15)}
.mp-key:active{transform:translateY(2px);box-shadow:0 1px 0 #111418,0 1px 0 rgba(255,255,255,.16) inset;filter:brightness(1.22)}
.mp-key:focus-visible{outline:2px solid #9dffc6;outline-offset:3px}
.mp-key.ok{background:linear-gradient(180deg,#54ed91 0%,#24ae60 55%,#13743e 100%);
  box-shadow:0 4px 0 #083b20,0 1px 0 rgba(255,255,255,.4) inset,0 0 14px rgba(40,255,130,.12);
  color:#fff;font-size:21px}
.mp-key.ok:active{box-shadow:0 1px 0 #083b20,0 1px 0 rgba(255,255,255,.2) inset}
.mp-key.del{background:linear-gradient(180deg,#e0604b,#b03422 60%,#8a2517);
  box-shadow:0 3px 0 #4a1109,0 1px 0 rgba(255,255,255,.28) inset,0 -2px 4px rgba(0,0,0,.3) inset;
  color:#fff;font-size:17px}
.mp-key.del:active{box-shadow:0 1px 0 #4a1109,0 1px 0 rgba(255,255,255,.18) inset}

.mp-printer{position:relative;margin-top:14px;height:14px;border-radius:8px;
  background:linear-gradient(#07090c,#1b1f25);
  box-shadow:inset 0 3px 7px rgba(0,0,0,.95),0 1px 0 rgba(255,255,255,.15)}
.mp-receipt{
  position:absolute;top:7px;left:50%;width:236px;margin-left:-118px;
  background:#f7f4ea;color:#22242a;padding:13px 14px 16px;border-radius:3px;
  font-size:10px;line-height:1.65;letter-spacing:.05em;
  transform:translateY(-110%);opacity:0;pointer-events:none;z-index:9;
  transition:transform .75s cubic-bezier(.2,.9,.3,1),opacity .35s;
  box-shadow:0 14px 30px rgba(0,0,0,.6);
}
.mp-receipt.show{transform:translateY(0);opacity:1;pointer-events:auto}
.mp-receipt::after{content:'';position:absolute;left:0;right:0;bottom:-7px;height:7px;
  background:radial-gradient(circle at 50% 0,#f7f4ea 3.6px,transparent 4px);
  background-size:9px 7px;background-repeat:repeat-x}
.mp-r-title{text-align:center;font-weight:700;letter-spacing:.3em;font-size:12px}
.mp-r-sub{text-align:center;font-size:8px;letter-spacing:.2em;opacity:.6;margin-bottom:8px}
.mp-r-row{display:flex;justify-content:space-between}
.mp-r-row span:last-child{font-weight:700}
.mp-r-total{display:flex;justify-content:space-between;border-top:1px dashed #b9b4a5;
  margin-top:6px;padding-top:6px;font-weight:700;font-size:12px}
.mp-r-thanks{text-align:center;margin-top:9px;font-size:8px;letter-spacing:.24em;opacity:.6}
.mp-hint{margin:0;font-size:10px;letter-spacing:.12em;text-align:center;color:#a7b3c5;max-width:340px;line-height:1.7}

@keyframes mp-shake{
  0%,100%{transform:translateX(0)}15%{transform:translateX(-7px)}
  35%{transform:translateX(7px)}55%{transform:translateX(-5px)}75%{transform:translateX(4px)}}
.mp-terminal.mp-shake{animation:mp-shake .42s ease}

@media (prefers-reduced-motion:reduce){
  .mp *,.mp *::before,.mp *::after{animation-duration:.01ms !important;animation-iteration-count:1 !important;transition-duration:.01ms !important}}
@media (max-width:768px),(orientation:portrait){
  .mp{background-image:url('/assets/games/math-pay/math-pay-game-phone-bg.webp')}
}
@media (max-height:700px){
  .mp{justify-content:flex-start;padding-top:12px;padding-bottom:16px}
  .mp-terminal{animation:none}.mp-screen{height:160px}.mp-key{height:43px}.mp-keypad{margin-top:10px}}
`;