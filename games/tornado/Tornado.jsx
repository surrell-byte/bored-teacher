import React, { useState } from 'react';

const POINT_VALUES = [200, 800, 1000, 400, 300, 600, 100, 700];

export default function TornadoGame() {
  // --- State ---
  const [screen, setScreen] = useState('start'); // 'start', 'input', 'game'
  const [names, setNames] = useState(['', '']);
  const [players, setPlayers] = useState([
    { name: 'Player 1', score: 0, shields: 0 },
    { name: 'Player 2', score: 0, shields: 0 }
  ]);
  const [current, setCurrent] = useState(0);
  const [deck, setDeck] = useState([]);
  const [revealed, setRevealed] = useState(Array(16).fill(false));
  const [locked, setLocked] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [message, setMessage] = useState({ text: 'Choose a tile — good luck!', type: '' });

  // --- Helpers ---
  const buildDeck = () => {
    const d = [];
    for (let i = 0; i < 2; i++) d.push({ type: 'tornado' });
    for (let i = 0; i < 4; i++) d.push({ type: 'steal' });
    for (let i = 0; i < 2; i++) d.push({ type: 'dog' });
    POINT_VALUES.forEach(v => d.push({ type: 'points', value: v }));

    // Fisher-Yates shuffle
    for (let i = d.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [d[i], d[j]] = [d[j], d[i]];
    }
    return d;
  };

  const startGame = () => {
    const n0 = names[0].trim() || 'Player 1';
    const n1 = names[1].trim() || 'Player 2';

    setPlayers([
      { name: n0, score: 0, shields: 0 },
      { name: n1, score: 0, shields: 0 }
    ]);
    setDeck(buildDeck());
    setRevealed(Array(16).fill(false));
    setCurrent(0);
    setGameOver(false);
    setLocked(false);
    setMessage({ text: 'Choose a tile — good luck!', type: '' });
    setScreen('game');
  };

  const handleTileClick = (index) => {
    if (locked || gameOver || revealed[index]) return;

    setLocked(true);
    const newRevealed = [...revealed];
    newRevealed[index] = true;
    setRevealed(newRevealed);

    const tile = deck[index];
    const me = current;
    const opp = 1 - me;

    // Create deep copies for state updates
    const newPlayers = players.map(p => ({ ...p }));
    const p = newPlayers[me];
    const o = newPlayers[opp];

    let msg = '';
    let msgType = '';

    if (tile.type === 'points') {
      p.score += tile.value;
      msg = `💰 ${p.name} found +${tile.value} points!`;
      msgType = 'good';
    }
    else if (tile.type === 'tornado') {
      p.score -= 500;
      msg = `🌪️ TORNADO! ${p.name} loses 500 points.`;
      msgType = 'bad';
    }
    else if (tile.type === 'dog') {
      p.shields += 1;
      msg = `🐕 ${p.name} found a Guard Dog! ${p.shields > 1 ? 'Double protection — next 2 steals blocked!' : 'Next steal against them is blocked!'}`;
      msgType = 'good';
    }
    else if (tile.type === 'steal') {
      if (o.shields > 0) {
        o.shields -= 1;
        msg = `🛡️ ${o.name}'s Guard Dog blocked ${p.name}'s steal! ${o.shields > 0 ? `(${o.shields} protection left)` : '(no protection left)'}`;
        msgType = 'block';
      } else {
        o.score -= 300;
        p.score += 300;
        msg = `🥷 ${p.name} stole 300 points from ${o.name}!`;
        msgType = 'bad';
      }
    }

    setPlayers(newPlayers);
    setMessage({ text: msg, type: msgType });

    // Check for game over
    if (newRevealed.every(Boolean)) {
      setGameOver(true);
      setTimeout(() => {
        const a = newPlayers[0];
        const b = newPlayers[1];
        let finalMsg = '';

        if (a.score > b.score) finalMsg = `🏆 ${a.name} wins with ${a.score} points!`;
        else if (b.score > a.score) finalMsg = `🏆 ${b.name} wins with ${b.score} points!`;
        else finalMsg = `🤝 It's a tie at ${a.score} points!`;

        setMessage({ text: finalMsg, type: 'final' });
      }, 750);
    } else {
      // Change turn after delay
      setTimeout(() => {
        setCurrent(1 - current);
        setLocked(false);
      }, 950);
    }
  };

  const renderTileContent = (tile) => {
    switch (tile.type) {
      case 'points': return <><span className="ico">💰</span><span className="val">+{tile.value}</span></>;
      case 'tornado': return <><span className="ico">🌪️</span><span className="val">-500</span></>;
      case 'steal': return <><span className="ico">🥷</span><span className="val">STEAL 300</span></>;
      case 'dog': return <><span className="ico">🐕</span><span className="val">GUARD</span></>;
      default: return null;
    }
  };

  return (
    <>
      <style>{`
        :root {
          --p1: #38bdf8;
          --p2: #f472b6;
        }
        .tornado-app {
          min-height: 100vh;
          font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
          background: radial-gradient(circle at 20% 0%, #1e1b4b 0%, #0b1020 45%, #05070f 100%);
          color: #e8eefc;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 20px;
          overflow-x: hidden;
          position: relative;
        }
        .swirl {
          position: fixed;
          inset: -40%;
          background: conic-gradient(from 0deg, transparent 0deg, rgba(167,139,250,.13) 60deg, transparent 130deg, rgba(56,189,248,.10) 220deg, transparent 300deg);
          animation: spin 40s linear infinite;
          pointer-events: none;
          z-index: 0;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .app-content {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 950px;
        }
        .screen {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          width: 100%;
          animation: fadeIn 0.4s ease;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .title-logo {
          font-size: clamp(2.5rem, 8vw, 4rem);
          letter-spacing: .08em;
          text-transform: uppercase;
          font-weight: 800;
          background: linear-gradient(90deg, #67e8f9, #a78bfa, #f472b6);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          margin-bottom: 8px;
          text-align: center;
        }
        .sub {
          font-size: .9rem;
          letter-spacing: .14em;
          text-transform: uppercase;
          color: rgba(232,238,252,.45);
          margin-bottom: 30px;
          text-align: center;
        }
        .btn-main {
          padding: 14px 36px;
          border-radius: 999px;
          border: 1px solid rgba(255,255,255,.18);
          background: rgba(255,255,255,.08);
          color: #fff;
          font: inherit;
          font-weight: 800;
          letter-spacing: .1em;
          text-transform: uppercase;
          cursor: pointer;
          transition: .2s;
          font-size: 1rem;
        }
        .btn-main:hover {
          background: rgba(255,255,255,.15);
          border-color: rgba(103,232,249,.6);
          box-shadow: 0 0 24px -10px #22d3ee;
          transform: translateY(-2px);
        }
        .input-group {
          display: flex;
          flex-direction: column;
          gap: 16px;
          width: 100%;
          max-width: 340px;
          margin-bottom: 24px;
        }
        .input-group input {
          padding: 14px 18px;
          border-radius: 12px;
          border: 1px solid rgba(255,255,255,.15);
          background: rgba(255,255,255,.05);
          color: #fff;
          font: inherit;
          font-size: 1rem;
          outline: none;
          transition: .2s;
        }
        .input-group input:focus {
          border-color: var(--p1);
          box-shadow: 0 0 0 2px rgba(56,189,248,.2);
          background: rgba(255,255,255,.08);
        }
        .input-group input::placeholder { color: rgba(255,255,255,.3); }

        /* Game Layout */
        .game-layout {
          display: grid;
          grid-template-columns: 320px 1fr;
          gap: 30px;
          align-items: start;
          width: 100%;
        }
        .sidebar {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .scores {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .player {
          border-radius: 16px;
          padding: 12px 16px;
          background: rgba(255,255,255,.04);
          border: 1px solid rgba(255,255,255,.08);
          transition: background .25s, border-color .25s, box-shadow .25s, transform .25s;
        }
        .player.p0 { color: var(--p1); }
        .player.p1 { color: var(--p2); }
        .player.active {
          background: rgba(255,255,255,.09);
          border-color: currentColor;
          box-shadow: 0 0 0 1px currentColor, 0 10px 30px -14px currentColor;
          transform: translateY(-2px);
        }
        .pname {
          font-size: .75rem;
          letter-spacing: .12em;
          text-transform: uppercase;
          opacity: .85;
          font-weight: 700;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .pscore {
          font-size: 2.2rem;
          font-weight: 800;
          line-height: 1.15;
          font-variant-numeric: tabular-nums;
          color: #fff;
        }
        .pscore.neg { color: #fb7185; }
        .shields {
          min-height: 1.15em;
          font-size: .75rem;
          letter-spacing: .06em;
          color: #93c5fd;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .turn {
          text-align: center;
          font-weight: 700;
          font-size: 1.1rem;
          letter-spacing: .06em;
          padding: 10px;
          background: rgba(255,255,255,.03);
          border-radius: 12px;
          border: 1px solid rgba(255,255,255,.06);
          margin-top: 4px;
        }
        .message {
          min-height: 80px;
          display: flex;
          align-items: center;
          justify-content: center;
          text-align: center;
          padding: 12px 14px;
          border-radius: 14px;
          font-size: .95rem;
          line-height: 1.35;
          background: rgba(255,255,255,.05);
          border: 1px solid rgba(255,255,255,.08);
          transition: color .2s, border-color .2s, background .2s;
        }
        .message.good { color: #5eead4; border-color: rgba(45,212,191,.4); }
        .message.bad { color: #fda4af; border-color: rgba(251,113,133,.4); }
        .message.block { color: #93c5fd; border-color: rgba(96,165,250,.4); }
        .message.final {
          color: #fde68a;
          border-color: rgba(251,191,36,.45);
          background: rgba(251,191,36,.08);
          font-weight: 700;
          font-size: 1.05rem;
        }
        .btn-reset {
          margin-top: 8px;
          padding: 11px 26px;
          border-radius: 12px;
          border: 1px solid rgba(255,255,255,.15);
          background: rgba(255,255,255,.06);
          color: #e8eefc;
          font: inherit;
          font-weight: 700;
          letter-spacing: .1em;
          text-transform: uppercase;
          font-size: .75rem;
          cursor: pointer;
          transition: .2s;
          width: 100%;
        }
        .btn-reset:hover {
          background: rgba(255,255,255,.12);
          border-color: rgba(103,232,249,.6);
        }

        /* Grid */
        .grid-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          width: 100%;
        }
        .grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 12px;
          width: 100%;
          max-width: 500px;
        }
        .tile {
          aspect-ratio: 1;
          border-radius: 16px;
          border: 1px solid rgba(255,255,255,.10);
          background: linear-gradient(160deg,#1a2340,#131a30);
          font: inherit;
          font-weight: 700;
          color: #fff;
          padding: 4px;
          cursor: pointer;
          position: relative;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          transition: transform .15s ease, box-shadow .2s, border-color .2s, background .3s;
          -webkit-tap-highlight-color: transparent;
        }
        .tile-num {
          font-size: clamp(1.2rem, 4vw, 1.8rem);
          font-weight: 800;
          color: rgba(255,255,255,.25);
          transition: opacity 0.2s;
        }
        .tile:not(.revealed):hover {
          transform: translateY(-4px);
          border-color: rgba(103,232,249,.65);
          box-shadow: 0 12px 26px -14px #22d3ee;
        }
        .tile:not(.revealed):hover .tile-num {
          color: rgba(255,255,255,.6);
        }
        .tile:not(.revealed):active { transform: translateY(-2px) scale(.97); }
        .tile.revealed {
          cursor: default;
          animation: pop .35s cubic-bezier(.2,1.5,.5,1);
        }
        .tile.revealed .tile-num { display: none; }
        @keyframes pop {
          0% { transform: scale(.82); }
          60% { transform: scale(1.07); }
          100% { transform: scale(1); }
        }
        .ico { font-size: clamp(1.4rem, 5vw, 2rem); line-height: 1; }
        .val {
          font-size: clamp(.55rem, 2.1vw, .8rem);
          letter-spacing: .04em;
          white-space: nowrap;
          opacity: .95;
          font-weight: 700;
        }

        /* Tile Colors */
        .tile.points { background: linear-gradient(160deg,#134e4a,#0f766e); border-color: rgba(45,212,191,.5); box-shadow: 0 0 20px -8px #2dd4bf; }
        .tile.tornado { background: linear-gradient(160deg,#7f1d1d,#450a0a); border-color: rgba(239,68,68,.55); box-shadow: 0 0 20px -8px #ef4444; }
        .tile.steal { background: linear-gradient(160deg,#4c1d95,#2e1065); border-color: rgba(167,139,250,.55); box-shadow: 0 0 20px -8px #a78bfa; }
        .tile.dog { background: linear-gradient(160deg,#1e3a8a,#172554); border-color: rgba(96,165,250,.55); box-shadow: 0 0 20px -8px #60a5fa; }

        /* Legend */
        .legend {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 8px 16px;
          margin-top: 20px;
          font-size: .75rem;
          color: rgba(232,238,252,.55);
          letter-spacing: .03em;
          max-width: 500px;
          text-align: center;
        }
        .legend span { white-space: nowrap; }

        @media (max-width: 768px) {
          .game-layout { grid-template-columns: 1fr; gap: 20px; }
          .sidebar { display: grid; grid-template-columns: 1fr 1fr; grid-template-areas: "scores scores" "turn turn" "msg msg" "reset reset"; gap: 10px; }
          .scores { grid-area: scores; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
          .turn { grid-area: turn; }
          .message { grid-area: msg; min-height: 60px; }
          .btn-reset { grid-area: reset; margin-top: 0; }
          .legend { margin-top: 16px; }
          .tile-num { font-size: 1.4rem; }
        }
      `}</style>

      <div className="tornado-app">
        <div className="swirl"></div>

        <div className="app-content">
          {/* START SCREEN */}
          {screen === 'start' && (
            <div className="screen">
              <div className="title-logo">Tornado</div>
              <div className="sub">2 Players &middot; 4&times;4 Grid &middot; Take Turns</div>
              <button className="btn-main" onClick={() => setScreen('input')}>Start Game</button>
            </div>
          )}

          {/* INPUT SCREEN */}
          {screen === 'input' && (
            <div className="screen">
              <div className="title-logo" style={{ fontSize: '2.5rem' }}>Who&apos;s Playing?</div>
              <div className="sub">Enter Player Names</div>

              <div className="input-group">
                <input
                  type="text"
                  placeholder="Player 1 Name"
                  maxLength="15"
                  autoComplete="off"
                  value={names[0]}
                  onChange={(e) => setNames([e.target.value, names[1]])}
                />
                <input
                  type="text"
                  placeholder="Player 2 Name"
                  maxLength="15"
                  autoComplete="off"
                  value={names[1]}
                  onChange={(e) => setNames([names[0], e.target.value])}
                />
              </div>

              <button className="btn-main" onClick={startGame}>Play</button>
            </div>
          )}

          {/* GAME SCREEN */}
          {screen === 'game' && (
            <div className="screen game-layout">
              {/* Sidebar */}
              <div className="sidebar">
                <div className="scores">
                  <div className={`player p0 ${current === 0 && !gameOver ? 'active' : ''}`}>
                    <div className="pname">{players[0].name}</div>
                    <div className={`pscore ${players[0].score < 0 ? 'neg' : ''}`}>
                      {players[0].score > 0 ? '+' : ''}{players[0].score}
                    </div>
                    <div className="shields">
                      {players[0].shields > 0 ? '🛡️'.repeat(players[0].shields) + ' protected' : ''}
                    </div>
                  </div>
                  <div className={`player p1 ${current === 1 && !gameOver ? 'active' : ''}`}>
                    <div className="pname">{players[1].name}</div>
                    <div className={`pscore ${players[1].score < 0 ? 'neg' : ''}`}>
                      {players[1].score > 0 ? '+' : ''}{players[1].score}
                    </div>
                    <div className="shields">
                      {players[1].shields > 0 ? '🛡️'.repeat(players[1].shields) + ' protected' : ''}
                    </div>
                  </div>
                </div>

                <div className="turn" style={{ color: gameOver ? '#fff' : (current === 0 ? 'var(--p1)' : 'var(--p2)') }}>
                  {gameOver ? 'Game over' : `${players[current].name}'s turn`}
                </div>

                <div className={`message ${message.type}`}>
                  {message.text}
                </div>

                <button className="btn-reset" onClick={() => setScreen('start')}>New Game</button>
              </div>

              {/* Grid Area */}
              <div className="grid-container">
                <div className="grid">
                  {deck.map((tile, i) => (
                    <button
                      key={i}
                      className={`tile ${revealed[i] ? `revealed ${tile.type}` : ''}`}
                      onClick={() => handleTileClick(i)}
                      aria-label={`Hidden tile ${i + 1}`}
                      disabled={revealed[i] || locked}
                    >
                      {!revealed[i] ? (
                        <span className="tile-num">{i + 1}</span>
                      ) : (
                        renderTileContent(tile)
                      )}
                    </button>
                  ))}
                </div>

                <div className="legend">
                  <span>🌪️ Tornado -500</span>
                  <span>🥷 Steal 300</span>
                  <span>🐕 Guard Dog</span>
                  <span>💰 Bonus Points</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}