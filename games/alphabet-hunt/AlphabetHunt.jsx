import { useEffect, useMemo, useState } from 'react';
import './alphabetHunt.css';
import { GameHelpText } from '@/engine/layout/GameTranslationContext';

const AVATARS = ['🚗', '🐱', '⭐', '🚀', '🐸', '🍩', '🎈', '🦖', '⚽', '🌵', '🐳', '🎧', '🍕', '🦋', '🐧', '🍄', '🎩', '🐝', '🌙', '🎲', '🦉', '🍉', '🐢', '🎯', '🐙', '🍦'];
const CELEBRATION_PIECES = ['🎉', '⭐', '✨', '🎊', '🏆', '🎈'];
const AVATARS_TO_WIN = 7;
const EVENT_TILE_COUNT = 12;
const POINTS_PER_BONUS_REVEAL = 1000;
const DEFAULT_THEME = { name: 'Classroom', paper: '#eee8da', panel: '#fffaf0', ink: '#1b1b1f', p1: '#2f6f4f', p2: '#5b3ea8', gold: '#c98a2c', p1Soft: '#dcebe1', p2Soft: '#e6ddf6', muted: '#5a5a52', tileHover: '#303037' };
const THEMES = {
  classroom: { name: 'Classroom', paper: '#eee8da', panel: '#fffaf0', ink: '#1b1b1f', p1: '#2f6f4f', p2: '#5b3ea8', gold: '#c98a2c', p1Soft: '#dcebe1', p2Soft: '#e6ddf6', muted: '#5a5a52', tileHover: '#303037' },
  ocean: { name: 'Ocean', paper: '#dff4f2', panel: '#f7fffe', ink: '#123844', p1: '#087f8c', p2: '#d45a3d', gold: '#e5a83b', p1Soft: '#d5f2f1', p2Soft: '#fde1da', muted: '#355661', tileHover: '#0b6d78' },
  arcade: { name: 'Arcade', paper: '#24183d', panel: '#352354', ink: '#fff7e6', p1: '#5de2a7', p2: '#ff71ce', gold: '#ffd166', p1Soft: '#1f5b4c', p2Soft: '#6f2d62', muted: '#f6d9ef', tileHover: '#453064' },
};
const resolveTheme = (themeId) => ({ ...DEFAULT_THEME, ...(THEMES[themeId] || {}) });
const EFFECTS = [
  { type: 'loss', emoji: '💥', label: 'Lost 300 points' },
  { type: 'reward', emoji: '💰', label: 'Gained 500 points' },
  { type: 'steal', emoji: '🥷', label: 'Stole 100 points' },
];
const PORTRAIT_KEY_ROWS = ['QWERTY', 'UIOPA', 'SDFGH', 'JKLZX', 'CVBNM'];
const QWERTY_KEYS = PORTRAIT_KEY_ROWS.join('').split('');
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export default function AlphabetHunt({ onComplete, themeId = 'classroom', profileName = '' }) {
  const [screen, setScreen] = useState('welcome');
  const [gameMode, setGameMode] = useState('emoji');
  const [name1, setName1] = useState(profileName || '');
  const [name2, setName2] = useState('');
  const [av1, setAv1] = useState(null);
  const [av2, setAv2] = useState(null);
  const [tiles, setTiles] = useState([]);
  const [current, setCurrent] = useState(1);
  const [lock, setLock] = useState(false);
  const [found1, setFound1] = useState(0);
  const [found2, setFound2] = useState(0);
  const [misses1, setMisses1] = useState(0);
  const [misses2, setMisses2] = useState(0);
  const [turnNumber, setTurnNumber] = useState(1);
  const [statusLine, setStatusLine] = useState('');
  const [showRoundOverlay, setShowRoundOverlay] = useState(false);
  const [roundMessage, setRoundMessage] = useState('Get ready!');
  const [confetti, setConfetti] = useState([]);
  const [hardRules, setHardRules] = useState(false);
  const [scores, setScores] = useState({ 1: 0, 2: 0 });
  const [bonusReveals, setBonusReveals] = useState({ 1: 0, 2: 0 });
  const [bonusMilestones, setBonusMilestones] = useState({ 1: 0, 2: 0 });
  const [wins, setWins] = useState({ 1: 0, 2: 0 });
  const [streaks, setStreaks] = useState({ 1: 0, 2: 0 });
  const [lastCorrectPlayer, setLastCorrectPlayer] = useState(null);
  const [winningPlayer, setWinningPlayer] = useState(null);
  const theme = resolveTheme(themeId);
  const isLetterMode = gameMode === 'letter';
  const targetOptions = isLetterMode ? LETTERS : AVATARS;
  const targetPhrase = isLetterMode ? 'a letter' : 'an emoji avatar';

  useEffect(() => {
    const returnToMainMenu = () => setScreen('welcome');
    window.addEventListener('alphabet-hunt:main-menu', returnToMainMenu);
    return () => window.removeEventListener('alphabet-hunt:main-menu', returnToMainMenu);
  }, []);

  const selectMode = (mode) => {
    setGameMode(mode);
    setAv1(null);
    setAv2(null);
    setScreen('setup');
  };

  const awardPoints = (player, points) => {
    const nextScore = scores[player] + points;
    setScores(value => ({ ...value, [player]: value[player] + points }));
    const reachedMilestone = Math.floor(Math.max(0, nextScore) / POINTS_PER_BONUS_REVEAL);
    const earnedReveals = Math.max(0, reachedMilestone - bonusMilestones[player]);
    if (earnedReveals > 0) {
      setBonusMilestones(value => ({ ...value, [player]: Math.max(value[player], reachedMilestone) }));
      setBonusReveals(value => ({ ...value, [player]: value[player] + earnedReveals }));
    }
    return earnedReveals;
  };

  const skipTurn = () => {
    if (lock) return;
    const nextCurrent = current === 1 ? 2 : 1;
    const nextName = nextCurrent === 1 ? name1 : name2;
    setLock(true);
    setTurnNumber(value => value + 1);
    setCurrent(nextCurrent);
    setStatusLine(`${current === 1 ? name1 : name2} skipped. ${nextName}'s turn in 3 seconds.`);
    setTimeout(() => {
      setStatusLine(`${nextName}'s turn!`);
      setTimeout(() => { setStatusLine(''); setLock(false); }, 900);
    }, 3000);
  };

  const chooseAvatar = (playerNum, avatar) => {
    const other = playerNum === 1 ? av2 : av1;
    if (avatar === other) return;
    if (playerNum === 1) setAv1(avatar);
    else setAv2(avatar);
  };

  const shuffle = (arr) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const startGame = () => {
    const tileLabels = isLetterMode ? AVATARS : QWERTY_KEYS;

    const contents = [];
    for (let a = 0; a < AVATARS_TO_WIN; a++) contents.push('p1');
    for (let b = 0; b < AVATARS_TO_WIN; b++) contents.push('p2');
    for (let c = 0; c < EVENT_TILE_COUNT; c++) contents.push(EFFECTS[c % EFFECTS.length]);
    const shuffledContents = shuffle(contents);

    const newTiles = tileLabels.map((label, idx) => ({
      letter: label,
      content: shuffledContents[idx],
      revealed: false,
      matched: false,
    }));

    setTiles(newTiles);
    setCurrent(1);
    setLock(false);
    setFound1(0);
    setFound2(0);
    setMisses1(0);
    setMisses2(0);
    setTurnNumber(1);
    setStatusLine('');
    setScores({ 1: 0, 2: 0 });
    setBonusReveals({ 1: 0, 2: 0 });
    setBonusMilestones({ 1: 0, 2: 0 });
    setStreaks({ 1: 0, 2: 0 });
    setLastCorrectPlayer(null);
    setWinningPlayer(null);
    setScreen('game');

    setTimeout(() => {
      setRoundMessage(`${name1} starts!`);
      setShowRoundOverlay(true);
      setLock(true);

      setTimeout(() => {
        setRoundMessage(isLetterMode ? 'Find your letter!' : 'Find your emoji avatar!');
      }, 700);

      setTimeout(() => {
        setShowRoundOverlay(false);
        setStatusLine(`${name1}'s turn!`);
        setLock(false);
        setTimeout(() => setStatusLine(''), 900);
      }, 1400);
    }, 150);
  };

  const handleBegin = () => {
    if (!name1.trim() || !name2.trim()) return;
    if (!av1 || !av2) return;
    if (av1 === av2) return;
    startGame();
  };

  const handleTileClick = (idx) => {
    if (lock || !tiles[idx] || tiles[idx].revealed || tiles[idx].matched) return;

    const newTiles = [...tiles];
    const tile = newTiles[idx];
    tile.revealed = true;
    setTiles(newTiles);

    const owner = tile.content === 'p1' ? 1 : tile.content === 'p2' ? 2 : null;
    const mine = owner === current;
    const usesBonusReveal = bonusReveals[current] > 0;
    let earnedBonusReveals = 0;
    if (usesBonusReveal) setBonusReveals(value => ({ ...value, [current]: value[current] - 1 }));

    if (owner) {
      tile.matched = true;
      const newFound1 = owner === 1 ? found1 + 1 : found1;
      const newFound2 = owner === 2 ? found2 + 1 : found2;
      setFound1(newFound1);
      setFound2(newFound2);
      setTiles(newTiles);

      const ownerName = owner === 1 ? name1 : name2;
      const ownerAvatar = owner === 1 ? av1 : av2;

      if (mine) {
        const nextStreak = lastCorrectPlayer === current ? streaks[current] + 1 : 1;
        const points = 100 + nextStreak * 100;
        setStreaks(value => ({ ...value, [current]: nextStreak }));
        earnedBonusReveals = awardPoints(current, points);
        setLastCorrectPlayer(current);
        setStatusLine(`${ownerName} found ${isLetterMode ? 'the letter' : 'the avatar'} ${ownerAvatar}! +${points} points${nextStreak > 1 ? ` (${nextStreak} streak)` : ''}${earnedBonusReveals ? ` — earned ${earnedBonusReveals} bonus reveal${earnedBonusReveals === 1 ? '' : 's'}` : ''}`);
      } else {
        setLastCorrectPlayer(null);
        setStatusLine(`${current === 1 ? name1 : name2} found ${isLetterMode ? 'the letter' : 'the avatar'} ${ownerAvatar} — that's ${ownerName}'s tile!`);
      }

      if ((owner === 1 && newFound1 >= AVATARS_TO_WIN) || (owner === 2 && newFound2 >= AVATARS_TO_WIN)) {
        setTimeout(() => showWin(owner, ownerName, ownerAvatar), 500);
        return;
      }

      if (!mine) {
        setLock(true);
        setTimeout(() => {
          const nextCurrent = current === 1 ? 2 : 1;
          setCurrent(nextCurrent);
          setTurnNumber(value => value + 1);
          setStatusLine(`${nextCurrent === 1 ? name1 : name2}'s turn!`);
          setTimeout(() => {
            setStatusLine('');
            setLock(false);
          }, 650);
        }, 3000);
      }
    } else {
      setLock(true);
      const newMisses1 = current === 1 ? misses1 + 1 : misses1;
      const newMisses2 = current === 2 ? misses2 + 1 : misses2;
      setMisses1(newMisses1);
      setMisses2(newMisses2);

      const wasOpponentAvatar = tile.content === 'p1' || tile.content === 'p2';
      const name = current === 1 ? name1 : name2;
      const opponentName = current === 1 ? name2 : name1;
      const opponentAv = current === 1 ? av2 : av1;

      setLastCorrectPlayer(null);
      if (wasOpponentAvatar) {
        setStatusLine(`${name} found ${isLetterMode ? 'the letter' : 'the avatar'} ${opponentAv} — that's ${opponentName}'s tile!`);
      } else {
        if (tile.content.type === 'reward') earnedBonusReveals = awardPoints(current, 500);
        if (tile.content.type === 'loss') earnedBonusReveals = awardPoints(current, -300);
        if (tile.content.type === 'steal') {
          earnedBonusReveals = awardPoints(current, 100);
          awardPoints(current === 1 ? 2 : 1, -100);
        }
        setStatusLine(`${name}: ${tile.content.emoji} ${tile.content.label}${earnedBonusReveals ? ` — earned ${earnedBonusReveals} bonus reveal${earnedBonusReveals === 1 ? '' : 's'}` : ''}.`);
      }

        setTimeout(() => {
          if (earnedBonusReveals > 0) {
            setStatusLine(`${name} has ${earnedBonusReveals} bonus reveal${earnedBonusReveals === 1 ? '' : 's'}! Choose another tile.`);
            setLock(false);
            return;
          }
        const nextCurrent = current === 1 ? 2 : 1;
        setCurrent(nextCurrent);
        setTurnNumber(turnNumber + 1);

        const nextName = nextCurrent === 1 ? name1 : name2;
        setStatusLine(`${nextName}'s turn!`);

        setTimeout(() => {
          setStatusLine('');
          setLock(false);
        }, 650);
      }, 3000);
    }

    if (mine && !hardRules) {
      setLock(true);
      setTimeout(() => {
        if (earnedBonusReveals > 0) {
          setStatusLine(`${current === 1 ? name1 : name2} has ${earnedBonusReveals} bonus reveal${earnedBonusReveals === 1 ? '' : 's'}! Choose another tile.`);
          setLock(false);
          return;
        }
        setCurrent(current === 1 ? 2 : 1);
        setTurnNumber(value => value + 1);
        setLock(false);
      }, 700);
    }
  };

  const showWin = (winner, name, avatar) => {
    const misses = winner === 1 ? misses1 : misses2;
    const accuracy = Math.round((AVATARS_TO_WIN / Math.max(turnNumber, 1)) * 100);

    setWinningPlayer(winner);

    // Trigger confetti
    const pieces = [];
    for (let i = 0; i < 35; i++) {
      pieces.push({
        id: `${i}-${Date.now()}`,
        emoji: CELEBRATION_PIECES[Math.floor(Math.random() * CELEBRATION_PIECES.length)],
        left: Math.random() * 100,
        delay: Math.random() * 0.6,
        size: 0.8 + Math.random() * 1.2,
      });
    }
    setConfetti(pieces);
    setWins(value => ({ ...value, [winner]: value[winner] + 1 }));

    setTimeout(() => {
      setConfetti([]);
      setScreen('win');
      // Call onComplete with accuracy score
      onComplete?.(accuracy, accuracy);
    }, 500);
  };

  const handleRestart = () => {
    if (lock) return;
    if (window.confirm('Restart this game?')) {
      setName1(profileName || '');
      setName2('');
      setAv1(null);
      setAv2(null);
      setStatusLine('');
      setWinningPlayer(null);
      startGame();
    }
  };

  const handlePlayAgain = () => {
    setStatusLine('');
    setConfetti([]);
    setWinningPlayer(null);
    startGame();
  };

  // Main menu
  if (screen === 'welcome') {
    return (
      <div className="alphabet-hunt ah-screen ah-welcome-screen" style={{ '--paper': theme.paper, '--panel': theme.panel, '--ink': theme.ink, '--p1': theme.p1, '--p2': theme.p2, '--p1-soft': theme.p1Soft, '--p2-soft': theme.p2Soft, '--muted': theme.muted, '--tile-hover': theme.tileHover, '--gold': theme.gold }}>
        <div className="ah-card">
          <h1>Alphabet Hunt</h1>
          <p className="ah-tag">Choose a game mode to get started</p>
          <div className="ah-mode-options">
            <button className="ah-mode-card" onClick={() => selectMode('emoji')}>
              <span className="ah-mode-icon" aria-hidden="true">🐸</span>
              <strong>Emoji mode</strong>
              <span>Choose an emoji avatar, then find it under the letter tiles.</span>
            </button>
            <button className="ah-mode-card" onClick={() => selectMode('letter')}>
              <span className="ah-mode-icon" aria-hidden="true">A</span>
              <strong>Letter mode</strong>
              <span>Choose a letter, then find it under the emoji tiles.</span>
            </button>
          </div>
          <label className="ah-mode-toggle"><input type="checkbox" checked={hardRules} onChange={(event) => setHardRules(event.target.checked)} /> Hard rules: correct picks earn another turn</label>
          <button className="ah-btn" onClick={() => setScreen('howto')}><GameHelpText english="How to play" /></button>
        </div>
      </div>
    );
  }

  if (screen === 'howto') {
    return (
      <div className="alphabet-hunt ah-screen ah-welcome-screen" style={{ '--paper': theme.paper, '--panel': theme.panel, '--ink': theme.ink, '--p1': theme.p1, '--p2': theme.p2, '--p1-soft': theme.p1Soft, '--p2-soft': theme.p2Soft, '--muted': theme.muted, '--tile-hover': theme.tileHover, '--gold': theme.gold }}>
        <div className="ah-card">
          <h1><GameHelpText english="How to play" /></h1>
          <p className="ah-tag"><GameHelpText english="Find your seven matching tiles before your opponent." /></p>
          <div className="ah-howto-grid">
            <section className="ah-howto-mode">
              <h2><GameHelpText english="Emoji mode" /></h2>
              <p>Choose an emoji for each player. Reveal letter tiles to find your own emoji; your opponent&apos;s emoji ends your turn.</p>
            </section>
            <section className="ah-howto-mode">
              <h2><GameHelpText english="Letter mode" /></h2>
              <p>Choose a different letter for each player. Reveal emoji tiles to find your own letter.</p>
            </section>
            <section className="ah-howto-mode ah-howto-effects">
              <h2>Turns &amp; special tiles</h2>
              <p>Find your target to score and keep your turn. In Hard Rules, every correct pick earns another turn. Each 1,000 net points earns a bonus reveal; use Skip to pass.</p>
              <div><span>💥</span> Lose 300 points <span>💰</span> Gain 500 points <span>🥷</span> Steal 100 points</div>
            </section>
          </div>
          <button className="ah-btn" onClick={() => setScreen('welcome')}><GameHelpText english="Choose a mode" /></button>
        </div>
      </div>
    );
  }

  // Setup screen
  if (screen === 'setup') {
    const errorMsg = !name1.trim() || !name2.trim()
      ? 'Both players need a name.'
      : !av1 || !av2
        ? `Both players need to pick ${targetPhrase}.`
        : av1 === av2
            ? `Players need different ${isLetterMode ? 'letters' : 'avatars'}.`
          : '';

    return (
      <div className="alphabet-hunt ah-screen ah-setup-screen" style={{ '--paper': theme.paper, '--panel': theme.panel, '--ink': theme.ink, '--p1': theme.p1, '--p2': theme.p2, '--p1-soft': theme.p1Soft, '--p2-soft': theme.p2Soft, '--muted': theme.muted, '--tile-hover': theme.tileHover, '--gold': theme.gold }}>
        <div className="ah-card">
          <h1 style={{ fontSize: '2rem' }}>Who's playing?</h1>
          <p className="ah-tag">Enter a name and pick {targetPhrase} for each player</p>

          <div className="ah-setup-players">
            <div className="ah-player-block ah-p1">
              <h2>Player One</h2>
              <input
                type="text"
                maxLength={16}
                placeholder="Enter name"
                value={name1}
                onChange={(e) => setName1(e.target.value)}
              />
              <div className="ah-avatar-grid">
                {targetOptions.map((a) => (
                  <button
                    key={a}
                    className={`ah-avatar-choice ${av1 === a ? 'selected p1sel' : ''} ${av2 === a ? 'taken' : ''}`}
                    onClick={() => chooseAvatar(1, a)}
                    aria-label={`${a}${isLetterMode ? ' letter' : ''}`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>

            <div className="ah-player-block ah-p2">
              <h2>Player Two</h2>
              <input
                type="text"
                maxLength={16}
                placeholder="Enter name"
                value={name2}
                onChange={(e) => setName2(e.target.value)}
              />
              <div className="ah-avatar-grid">
                {targetOptions.map((a) => (
                  <button
                    key={a}
                    className={`ah-avatar-choice ${av2 === a ? 'selected p2sel' : ''} ${av1 === a ? 'taken' : ''}`}
                    onClick={() => chooseAvatar(2, a)}
                    aria-label={`${a}${isLetterMode ? ' letter' : ''}`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="ah-setup-error">{errorMsg}</div>
          <div className="ah-setup-actions">
            <button className="ah-btn ah-secondary" onClick={() => setScreen('welcome')}>Back</button>
            <button className="ah-btn" onClick={handleBegin} disabled={!!errorMsg}>Start game</button>
          </div>
        </div>
      </div>
    );
  }

  // Game screen
  if (screen === 'game') {
    const data = {
      found1,
      found2,
      misses1,
      misses2,
      turnNumber,
      current,
      statusLine,
      av1,
      av2,
      name1,
      name2,
      tiles,
    };

    return (
      <div className="alphabet-hunt ah-screen ah-game-screen" style={{ '--paper': theme.paper, '--panel': theme.panel, '--ink': theme.ink, '--p1': theme.p1, '--p2': theme.p2, '--p1-soft': theme.p1Soft, '--p2-soft': theme.p2Soft, '--muted': theme.muted, '--tile-hover': theme.tileHover, '--gold': theme.gold }}>
        <div className="ah-card">
          {showRoundOverlay && (
            <div className="ah-round-overlay show">
              <div className="ah-round-message">{roundMessage}</div>
            </div>
          )}

          <div className="ah-status-line ah-status-panel" role="status" aria-live="polite">{statusLine}</div>

          <div className="ah-hud">
            <div className={`ah-hud-player ah-p1 ${current === 1 ? 'active' : ''}`}>
              <div className="ah-hud-name">
                <span>{av1}</span>
                <span>{name1}</span>
              </div>
              <div className="ah-hud-turn">{current === 1 ? 'Your turn' : ''}</div>
              <div className="ah-hud-found">
                {[...Array(AVATARS_TO_WIN)].map((_, i) => (
                  <div key={i} className={`ah-hud-slot ${i < found1 ? 'filled' : ''}`}>
                    {i < found1 ? av1 : ''}
                  </div>
                ))}
              </div>
              <div className="ah-hud-score"><span>Points</span><strong>{scores[1]}</strong><small>Wins {wins[1]} · Bonus reveals {bonusReveals[1]}</small></div>
            </div>

            <div className={`ah-hud-player ah-p2 ${current === 2 ? 'active' : ''}`}>
              <div className="ah-hud-name">
                <span>{av2}</span>
                <span>{name2}</span>
              </div>
              <div className="ah-hud-turn">{current === 2 ? 'Your turn' : ''}</div>
              <div className="ah-hud-found">
                {[...Array(AVATARS_TO_WIN)].map((_, i) => (
                  <div key={i} className={`ah-hud-slot ${i < found2 ? 'filled' : ''}`}>
                    {i < found2 ? av2 : ''}
                  </div>
                ))}
              </div>
              <div className="ah-hud-score"><span>Points</span><strong>{scores[2]}</strong><small>Wins {wins[2]} · Bonus reveals {bonusReveals[2]}</small></div>
            </div>
          </div>

          <div className="ah-grid">
            {tiles.map((tile, idx) => {
              const tileAvatar = tile.content === 'p1' ? av1 : tile.content === 'p2' ? av2 : null;
              const contentLabel = tile.content === 'p1' ? av1 : tile.content === 'p2' ? av2 : typeof tile.content === 'string' ? tile.content : `${tile.content.emoji} ${tile.content.label}`;
              return (
                <button
                  key={idx}
                  className={`ah-tile ${tile.revealed ? 'flipped' : ''} ${tile.matched ? 'matched' : ''}`}
                  onClick={() => handleTileClick(idx)}
                  disabled={lock || tile.matched}
                  aria-label={tile.revealed ? `${tile.letter}: ${contentLabel}` : `Choose ${isLetterMode ? 'emoji' : 'letter'} ${tile.letter}`}
                >
                  <div className="ah-tile-inner">
                    <div className="ah-tile-face ah-tile-front" aria-hidden={tile.revealed}>{tile.letter}</div>
                    <div className="ah-tile-face ah-tile-back" aria-hidden={!tile.revealed}>
                      {tileAvatar !== null
                        ? isLetterMode ? tileAvatar : <span className="ah-event-emoji">{tileAvatar}</span>
                        : typeof tile.content === 'string' ? tile.content : <span className="ah-event-emoji">{tile.content.emoji}</span>}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="ah-game-stats">
            <div><span className="ah-stat-label">P1 WINS</span><strong>{wins[1]}</strong></div>
            <div><span className="ah-stat-label">P2 WINS</span><strong>{wins[2]}</strong></div>
            <button className="ah-mini-btn" onClick={handleRestart}>↻ Restart</button>
            <button className="ah-mini-btn" onClick={skipTurn} disabled={lock}>Skip turn</button>
          </div>
        </div>

        <div className="ah-celebration">
          {confetti.map((piece) => (
            <span
              key={piece.id}
              className="ah-confetti"
              style={{
                left: `${piece.left}%`,
                animationDelay: `${piece.delay}s`,
                fontSize: `${piece.size}rem`,
              }}
            >
              {piece.emoji}
            </span>
          ))}
        </div>
      </div>
    );
  }

  // Win screen
  if (screen === 'win') {
    const winnerNumber = winningPlayer ?? current;
    const misses = winnerNumber === 1 ? misses1 : misses2;
    const accuracy = Math.round((AVATARS_TO_WIN / Math.max(turnNumber, 1)) * 100);
    const avatar = winnerNumber === 1 ? av1 : av2;
    const name = winnerNumber === 1 ? name1 : name2;

    return (
      <div className="alphabet-hunt ah-screen ah-win-screen" style={{ '--paper': theme.paper, '--panel': theme.panel, '--ink': theme.ink, '--p1': theme.p1, '--p2': theme.p2, '--p1-soft': theme.p1Soft, '--p2-soft': theme.p2Soft, '--muted': theme.muted, '--tile-hover': theme.tileHover, '--gold': theme.gold }}>
        <div className="ah-card ah-win-card">
          <div className="ah-win-avatar">{avatar}</div>
          <h1 className="ah-win-title">{name} wins!</h1>
          <p className="ah-tag">Found all seven of your {isLetterMode ? 'letter' : 'emoji'} tiles first.</p>

          <div className="ah-win-stats">
            <div>
              <strong>{turnNumber}</strong>
              <span>Turns</span>
            </div>
            <div>
              <strong>{misses}</strong>
              <span>Misses</span>
            </div>
            <div>
              <strong>{accuracy}%</strong>
              <span>Accuracy</span>
            </div>
          </div>

          <button className="ah-btn" onClick={handlePlayAgain}>Play again</button>
        </div>
      </div>
    );
  }

  return null;
}
