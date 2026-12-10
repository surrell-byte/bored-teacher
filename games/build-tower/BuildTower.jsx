'use client';

import { useEffect, useState } from 'react';
import ProfileNameAutofill from '../shared/ProfileNameAutofill';

const COLORS = [
  ['#f72585', '#b5179e'],
  ['#4361ee', '#3a0ca3'],
  ['#4cc9f0', '#0096c7'],
  ['#f8961e', '#f3722c'],
  ['#43aa8b', '#277da1'],
  ['#e63946', '#c1121f'],
];

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function makeRound() {
  const start = randomBetween(1, 6);
  const count = randomBetween(4, 6);
  const numbers = Array.from({ length: count }, (_, index) => start + index).sort(() => Math.random() - 0.5);
  return { numbers, towerOrder: [] };
}

export default function BuildTower({ onComplete, profileName }) {
  const [screen, setScreen] = useState('welcome');
  const [playerName, setPlayerName] = useState(profileName || '');
  const [level, setLevel] = useState(1);
  const [round, setRound] = useState(1);
  const [numbers, setNumbers] = useState(() => makeRound().numbers);
  const [towerOrder, setTowerOrder] = useState([]);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    const menu = () => setScreen('welcome');
    window.addEventListener('build-tower:main-menu', menu);
    return () => window.removeEventListener('build-tower:main-menu', menu);
  }, []);

  const restartRound = () => {
    const nextRound = makeRound();
    setNumbers(nextRound.numbers);
    setTowerOrder(nextRound.towerOrder);
    setFeedback('');
  };

  const moveToTower = (number) => {
    if (towerOrder.includes(number)) return;

    setNumbers((current) => current.filter((value) => value !== number));
    setTowerOrder((current) => [...current, number]);
    setFeedback('');
  };

  const removeFromTower = (index) => {
    const number = towerOrder[index];
    setTowerOrder((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setNumbers((current) => [...current, number]);
    setFeedback('');
  };

  const checkTower = () => {
    if (towerOrder.length < 2) {
      setFeedback('Add more blocks first!');
      return;
    }

    const sorted = [...towerOrder].sort((a, b) => a - b);
    const isCorrect = JSON.stringify(towerOrder) === JSON.stringify(sorted);

    if (isCorrect) {
      const nextScore = score + 10;
      setScore(nextScore);
      setFeedback('🎉 Perfect tower! Smallest to biggest!');
      onComplete?.(nextScore, 100);
      return;
    }

    setFeedback('🤔 Not quite! Try smallest first!');
  };

  if (screen === 'welcome') return <main className="build-tower-game build-tower-welcome" style={{ backgroundImage: "url('/assets/games/build-the-tower/build-the-tower-welcome-screen.webp')" }}><style>{STYLES}</style><button className="build-tower-welcome-start" type="button" onClick={() => setScreen('player-info')}><span aria-hidden="true">▶</span> Start Building</button></main>;
  if (screen === 'player-info') return <main className="build-tower-game build-tower-player-info" style={{ backgroundImage: "linear-gradient(rgba(34,12,72,.28),rgba(34,12,72,.28)), url('/assets/games/build-the-tower/build-the-tower-floating-islands-bg.webp')" }}><style>{STYLES}</style><div className="build-tower-menu"><div className="build-tower-menu-icon">👷</div><h2>Builder info</h2><label><span>Your name</span><input value={playerName} onChange={event => setPlayerName(event.target.value)} placeholder="Enter your name" /></label><ProfileNameAutofill name={profileName} onSelect={setPlayerName} /><button type="button" disabled={!playerName.trim()} onClick={() => setScreen('levels')}>Continue</button></div></main>;
  if (screen === 'levels') return <main className="build-tower-game" style={{ backgroundImage: "linear-gradient(rgba(34,12,72,.28),rgba(34,12,72,.28)), url('/assets/games/build-the-tower/build-the-tower-jungle-bg.webp')" }}><style>{STYLES}</style><div className="build-tower-menu"><div className="build-tower-menu-icon">🎯</div><h2>Choose a level</h2><div className="build-tower-levels"><button type="button" onClick={() => { setLevel(1); setScreen('game'); restartRound(); }}>Level 1<small>Available now</small></button><button type="button" disabled>Level 2<small>Coming soon</small></button><button type="button" disabled>Level 3<small>Coming soon</small></button></div></div></main>;

  return (
    <main className="build-tower-game build-tower-play-screen" style={{ backgroundImage: "linear-gradient(rgba(34,12,72,.28),rgba(34,12,72,.28)), url('/assets/games/build-the-tower/build-the-tower-game-bg.webp')" }}>
      <style>{STYLES}</style>

      <div className="build-tower-shell">
        <div className="build-tower-instruction">Click blocks to stack them from <strong>smallest → biggest</strong>!</div>

        <div className="build-tower-layout">
          <div className={`build-tower-pool-panel${numbers.length === 0 ? ' is-empty' : ''}`}>
            <div className="build-tower-label">🧱 Pick a block:</div>
            <div className="build-tower-pool">
              {numbers.map((number) => (
                <button key={number} type="button" className="build-tower-block" style={{ '--block-width': `${60 + number * 16}px`, '--block-height': `${44 + number * 7}px`, background: `linear-gradient(135deg, ${COLORS[number % COLORS.length][0]}, ${COLORS[number % COLORS.length][1]})` }} onClick={() => moveToTower(number)}>
                  {number}
                </button>
              ))}
            </div>
          </div>

          <div className="build-tower-tower-panel">
            <div className="build-tower-tower-label">🏰 Your Tower</div>
            <div className="build-tower-tower">
              {towerOrder.map((number, index) => (
                <button key={`${number}-${index}`} type="button" className="build-tower-block in-tower" style={{ '--block-width': `${60 + number * 16}px`, '--block-height': `${44 + number * 7}px`, background: `linear-gradient(135deg, ${COLORS[number % COLORS.length][0]}, ${COLORS[number % COLORS.length][1]})` }} onClick={() => removeFromTower(index)}>
                  {number}
                </button>
              ))}
            </div>
            <div className="build-tower-base" />
          </div>
        </div>

        <div className="build-tower-feedback">{feedback}</div>

        <div className="build-tower-actions">
          <button type="button" className="build-tower-check" onClick={checkTower}>Check Tower ✅</button>
          <button type="button" className="build-tower-new" onClick={() => { setRound((value) => value + 1); restartRound(); }}>New Blocks 🎲</button>
        </div>

      </div>
    </main>
  );
}

const STYLES = `
.build-tower-game {
  height: 100%;
  min-height: 0;
  width: 100%;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: linear-gradient(180deg, #2c1654 0%, #4a0e8f 40%, #7b2ff7 100%);
  color: white;
  font-family: 'Nunito', var(--font-body), sans-serif;
}
.build-tower-shell {
  width: 100%;
  height: 100%;
  min-height: 0;
  padding: clamp(8px, 1.5vh, 16px) clamp(10px, 2vw, 24px);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  text-align: center;
}
.build-tower-welcome { position:relative; height:100%; min-height:0; background-position:center; background-size:cover; background-repeat:no-repeat; }
.build-tower-welcome-start { position:absolute; left:28.8%; top:59.5%; width:46%; height:25.5%; min-height:0; border:0; border-radius:28px; padding:12px 24px; display:flex; align-items:center; justify-content:center; gap:14px; background:transparent; box-shadow:none; color:#fffdf0; font-family:'Fredoka One','Trebuchet MS',sans-serif; font-size:clamp(1.15rem,2.4vw,2rem); font-weight:900; text-shadow:0 3px 2px #6e3214,0 0 12px rgba(255,224,126,.8); cursor:pointer; transition:box-shadow .18s ease,background .18s ease; }
.build-tower-welcome-start:hover { background:rgba(255,255,255,.08); box-shadow:0 0 22px rgba(255,190,58,.38); }
.build-tower-welcome-start:active { background:rgba(255,255,255,.12); }
.build-tower-welcome-start:focus-visible { outline:4px solid white; outline-offset:5px; }
.build-tower-menu { width:min(100%,560px); padding:36px 28px; border-radius:24px; background:rgba(255,255,255,.08); text-align:center; box-shadow:0 14px 40px rgba(0,0,0,.2); }
.build-tower-menu-icon { font-size:4rem; }
.build-tower-menu h2 { margin:8px 0; color:#ffe66d; font-size:2rem; }
.build-tower-menu p { color:#eadfff; }
.build-tower-menu label { display:grid; gap:8px; margin:20px 0; color:#fff; font-weight:700; text-align:left; }
.build-tower-menu input { padding:12px 14px; border:0; border-radius:10px; font:inherit; }
.build-tower-menu button { padding:12px 22px; border:0; border-radius:999px; background:#6be585; color:#174b27; font-weight:800; cursor:pointer; }
.build-tower-menu button:disabled { opacity:.45; cursor:not-allowed; }
.build-tower-levels { display:grid; gap:10px; margin:20px 0; }
.build-tower-levels button { display:grid; gap:3px; width:100%; }
.build-tower-levels small { font-weight:600; opacity:.75; }
.build-tower-shell h1 {
  margin: 0 0 8px;
  font-family: 'Fredoka One', 'Trebuchet MS', sans-serif;
  color: #ffe66d;
  font-size: clamp(2rem, 3vw, 2.8rem);
  text-shadow: 3px 3px 0 #f72585;
}
.build-tower-instruction {
  color: #c8b6ff;
  font-size: 1.15rem;
  font-weight: 700;
  margin-bottom: 6px;
}
.build-tower-score,
.build-tower-round {
  font-family: 'Fredoka One', 'Trebuchet MS', sans-serif;
  color: #ffe66d;
  font-size: 1.2rem;
  margin-top: 8px;
}
.build-tower-layout {
  width: 100%;
  flex: 1;
  min-height: 0;
  display: flex;
  gap: clamp(8px, 2vw, 28px);
  align-items: stretch;
  flex-wrap: nowrap;
  justify-content: center;
  margin-top: 8px;
}
.build-tower-pool-panel,
.build-tower-tower-panel {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.build-tower-label,
.build-tower-tower-label {
  color: rgba(255,255,255,0.7);
  font-size: 0.9rem;
  font-weight: 700;
  margin-bottom: 8px;
}
.build-tower-pool {
  display: flex;
  flex: 1;
  width: 100%;
  flex-wrap: wrap;
  gap: clamp(4px, 1vw, 12px);
  justify-content: center;
  align-items: flex-end;
  align-content: center;
  max-width: 100%;
  min-height: 0;
  padding: clamp(6px, 1vh, 14px);
  background: rgba(255,255,255,0.08);
  border-radius: 20px;
  border: 2px dashed rgba(255,255,255,0.3);
}
.build-tower-tower {
  display: flex;
  flex: 1;
  width: 100%;
  flex-direction: column-reverse;
  align-items: center;
  gap: clamp(2px, .5vh, 4px);
  min-height: 0;
  justify-content: flex-start;
  overflow: hidden;
}
.build-tower-pool-panel.is-empty { display: none; }
.build-tower-block {
  appearance: none;
  border: none;
  border-radius: 10px;
  display: flex;
  flex: 0 1 auto;
  width: clamp(88px, min(var(--block-width), 190px, 28vw), 190px);
  max-width: 100%;
  height: min(var(--block-height), 8vh);
  min-height: 0;
  max-height: 64px;
  align-items: center;
  justify-content: center;
  font-family: 'Fredoka One', 'Trebuchet MS', sans-serif;
  font-size: 1.4rem;
  color: white;
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
  box-shadow: 0 4px 12px rgba(0,0,0,0.3);
  user-select: none;
}
.build-tower-block:hover { transform: scale(1.08); }
.build-tower-base {
  width: min(160px, 58%);
  height: 12px;
  background: linear-gradient(135deg, #8b5e3c, #5d3a1a);
  border-radius: 8px;
  box-shadow: 0 6px 15px rgba(0,0,0,0.4);
  margin-top: 6px;
}
.build-tower-feedback {
  min-height: 1.5rem;
  margin-top: 6px;
  font-size: clamp(.85rem, 2vh, 1.25rem);
  font-weight: 900;
}
.build-tower-actions {
  display: flex;
  gap: .75rem;
  margin-top: 8px;
  flex-wrap: wrap;
  justify-content: center;
}
.build-tower-actions button {
  appearance: none;
  border: none;
  border-radius: 30px;
  padding: 10px 22px;
  font-family: 'Fredoka One', 'Trebuchet MS', sans-serif;
  font-size: 1.15rem;
  cursor: pointer;
  transition: transform 0.15s ease;
}
.build-tower-actions button:hover { transform: scale(1.05); }
.build-tower-check {
  background: linear-gradient(135deg, #6be585, #2ecc71);
  color: #1a5c2a;
}
.build-tower-new {
  background: linear-gradient(135deg, #f72585, #b5179e);
  color: white;
}
@media(max-width:700px){
  .build-tower-welcome,
  .build-tower-player-info,
  .build-tower-play-screen {
    background-position:center;
    background-repeat:no-repeat;
    background-size:cover;
  }
  .build-tower-welcome {
    background-image:url('/assets/games/build-the-tower/build-the-tower-welcome-phone-bg.webp')!important;
  }
  .build-tower-player-info {
    background-image:url('/assets/games/build-the-tower/build-the-tower-floating-islands-phone-bg.webp')!important;
  }
  .build-tower-play-screen {
    background-image:url('/assets/games/build-the-tower/build-the-tower-game-phone-bg.webp')!important;
  }
  .build-tower-layout { gap:8px; }
  .build-tower-welcome-start {
    left:13%;
    top:55%;
    width:75%;
    height:18%;
    padding:8px 12px;
    border-radius:18px;
    font-size:clamp(1.05rem,5vw,1.45rem);
  }
  .build-tower-actions { gap:8px; }
  .build-tower-actions button { padding:9px 14px; font-size:1rem; }
}
@media(max-height:560px){.build-tower-instruction{font-size:.9rem}.build-tower-feedback{min-height:1.1rem;margin-top:2px}.build-tower-actions{margin-top:4px}.build-tower-label,.build-tower-tower-label{margin-bottom:4px;font-size:.75rem}}
`;
