'use client';

import { useMemo, useState } from 'react';
import './grinchGoldenGift.css';

type Prize = 'cane' | 'empty' | 'grinch';
type Stocking = { id: number; prize: Prize; opened: boolean };
type Player = { name: string; canes: number; color: string };

const makeBoard = (): Stocking[] => {
  const prizes: Prize[] = [
    ...Array.from({ length: 12 }, () => 'cane' as const),
    ...Array.from({ length: 6 }, () => 'empty' as const),
    'grinch', 'grinch',
  ];
  return prizes
    .map((prize, id) => ({ prize, id, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map(({ prize, id }) => ({ prize, id, opened: false }));
};

export default function GrinchGoldenGift({ onComplete }: { onComplete?: (score: number, accuracy: number) => void }) {
  const [players, setPlayers] = useState<Player[]>([
    { name: 'Player 1', canes: 0, color: 'mint' },
    { name: 'Player 2', canes: 0, color: 'berry' },
  ]);
  const [board, setBoard] = useState<Stocking[]>(makeBoard);
  const [turn, setTurn] = useState(0);
  const [message, setMessage] = useState('Pick a stocking. There are 2 Grinch traps hiding!');
  const [winner, setWinner] = useState<number | null>(null);
  const [picks, setPicks] = useState(0);

  const unopened = useMemo(() => board.filter((stocking) => !stocking.opened).length, [board]);

  function pickStocking(id: number) {
    if (winner !== null) return;
    const picked = board.find((stocking) => stocking.id === id);
    if (!picked || picked.opened) return;
    const nextPlayers = players.map((player) => ({ ...player }));
    const current = nextPlayers[turn];
    const nextTurn = (turn + 1) % nextPlayers.length;
    let nextMessage = '';

    if (picked.prize === 'cane') {
      current.canes += 1;
      nextMessage = `${current.name} found a candy cane! Sweet!`;
    } else if (picked.prize === 'grinch') {
      current.canes = Math.max(0, current.canes - 2);
      nextMessage = `Oh no! The Grinch woke up. ${current.name} lost 2 candy canes (minimum 0).`;
    } else {
      nextMessage = `Just fluff! ${current.name} found an empty stocking.`;
    }

    const nextBoard = board.map((stocking) => stocking.id === id ? { ...stocking, opened: true } : stocking);
    setBoard(nextBoard);
    setPlayers(nextPlayers);
    setPicks((count) => count + 1);

    if (current.canes >= 6) {
      setWinner(turn);
      setMessage(`${current.name} found all 6 candy canes and wins the Golden Gift!`);
      onComplete?.(current.canes, Math.round((nextPlayers.reduce((sum, player) => sum + player.canes, 0) / (picks + 1)) * 100));
      return;
    }

    if (!nextBoard.some((stocking) => !stocking.opened)) {
      // A fresh stocking round keeps play moving if both players are still below six.
      setBoard(makeBoard());
      nextMessage += ' New stockings have been hung!';
    }
    setTurn(nextTurn);
    setMessage(`${nextMessage} ${nextPlayers[nextTurn].name}, you’re up!`);
  }

  function resetGame() {
    setPlayers((current) => current.map((player) => ({ ...player, canes: 0 })));
    setBoard(makeBoard());
    setTurn(0);
    setWinner(null);
    setPicks(0);
    setMessage('Pick a stocking. There are 2 Grinch traps hiding!');
  }

  function renamePlayer(index: number, name: string) {
    setPlayers((current) => current.map((player, playerIndex) => playerIndex === index
      ? { ...player, name: name.trim() || `Player ${index + 1}` }
      : player));
  }

  return (
    <main className="ggg-root">
      <div className="ggg-snow" aria-hidden="true">
        <img src="/assets/games/grinch-golden-gift/snowy-pine-small.webp" alt="" />
        <img src="/assets/games/grinch-golden-gift/snow-drift.webp" alt="" />
        <img src="/assets/games/grinch-golden-gift/snowy-pine-medium.webp" alt="" />
        <img src="/assets/games/grinch-golden-gift/gold-sparkles.webp" alt="" />
      </div>
      <header className="ggg-header">
        <div className="ggg-title">
          <img className="ggg-title-elf" src="/assets/games/grinch-golden-gift/elf-red-happy.webp" alt="" aria-hidden="true" />
          <div><p>WHOVILLE WINTER GAME</p><h1>The Grinch’s Golden Gift</h1></div>
          <img className="ggg-title-elf" src="/assets/games/grinch-golden-gift/elf-happy.webp" alt="" aria-hidden="true" />
        </div>
        <p className="ggg-subtitle">Find six candy canes before the Grinch catches you!</p>
      </header>

      <section className="ggg-scoreboard" aria-label="Player scores">
        {players.map((player, index) => (
          <div className={`ggg-player-card ${player.color} ${turn === index && winner === null ? 'active' : ''}`} key={player.color}>
            <div className="ggg-player-avatar" aria-hidden="true">
              <img src={`/assets/games/grinch-golden-gift/${index === 0 ? 'elf-red-cane' : 'elf-cane'}.webp`} alt="" />
            </div>
            <div className="ggg-player-info"><label htmlFor={`ggg-name-${index}`}>PLAYER {index + 1}</label><input id={`ggg-name-${index}`} value={player.name} onChange={(event) => renamePlayer(index, event.target.value)} disabled={winner !== null} maxLength={16} /></div>
            <div className="ggg-score"><strong>{player.canes}</strong><img src="/assets/games/grinch-golden-gift/candy-cane.webp" alt="" /><small>/ 6</small></div>
            {turn === index && winner === null && <span className="ggg-turn-tag">YOUR TURN</span>}
          </div>
        ))}
      </section>

      <section className="ggg-scene" aria-label="Stocking game board">
        <div className="ggg-cave-glow" aria-hidden="true" />
        <div className="ggg-fireplace" aria-hidden="true"><small>GRINCH’S LAIR</small></div>
        <div className="ggg-grinch" aria-hidden="true">
          <img src="/assets/games/grinch-golden-gift/elf-red-shocked.webp" alt="" />
        </div>
        <div className="ggg-board-meta"><img src="/assets/games/grinch-golden-gift/snowy-holly.webp" alt="" /><span>STOCKING WALL</span><span>{unopened} stockings left</span></div>
        <div className="ggg-stockings">
          {board.map((stocking, index) => (
            <button
              className={`ggg-stocking ${stocking.opened ? `revealed ${stocking.prize}` : ''}`}
              key={stocking.id}
              type="button"
              onClick={() => pickStocking(stocking.id)}
              disabled={stocking.opened || winner !== null}
              aria-label={stocking.opened ? `Stocking ${index + 1}: ${stocking.prize === 'cane' ? 'candy cane' : stocking.prize === 'grinch' ? 'Grinch trap' : 'empty'}` : `Choose covered stocking ${index + 1}`}
            >
              {stocking.opened ? (
                stocking.prize === 'cane' ? (
                  <><img className="ggg-reveal-sprite" src="/assets/games/grinch-golden-gift/candy-cane.webp" alt="" /><small>CANE!</small></>
                ) : stocking.prize === 'grinch' ? (
                  <><span className="ggg-reveal-trap"><img src="/assets/games/grinch-golden-gift/grinch-stock-smoke.webp" alt="" /><img src="/assets/games/grinch-golden-gift/broken-candy-canes.webp" alt="" /></span><small>GRINCH!</small></>
                ) : (
                  <><img className="ggg-reveal-sprite ggg-reveal-empty" src="/assets/games/grinch-golden-gift/grinch-stock-top.webp" alt="" /><small>EMPTY</small></>
                )
              ) : (
                <>
                  <img
                    className="ggg-covered-sprite"
                    src={`/assets/games/grinch-golden-gift/${['red', 'green', 'gold'][index % 3]}-stocking.webp`}
                    alt=""
                  />
                  <small>{String(index + 1).padStart(2, '0')}</small>
                </>
              )}
            </button>
          ))}
        </div>
        <div className="ggg-scene-floor" aria-hidden="true" />
      </section>

      <footer className="ggg-footer">
        <div className="ggg-feedback" role="status"><img src="/assets/games/grinch-golden-gift/gold-sparkles.webp" alt="" aria-hidden="true" />{message}</div>
        <div className="ggg-rules">
          <span><img src="/assets/games/grinch-golden-gift/candy-cane.webp" alt="" /> Cane = +1</span>
          <span><img src="/assets/games/grinch-golden-gift/grinch-stock-smoke.webp" alt="" /> Grinch = −2</span>
          <span><img src="/assets/games/grinch-golden-gift/grinch-stock-top.webp" alt="" /> Empty = no change</span>
        </div>
        <button type="button" className="ggg-reset" onClick={resetGame}>{winner === null ? '↻  New game' : '↻  Play again'}</button>
      </footer>
    </main>
  );
}
