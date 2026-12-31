'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useGame } from '@/lib/gameState';
import GameShell, { type GameSessionEvent } from '@/engine/layout/GameShell';
import TrophyClimb from './TrophyClimb';
import { readSavedSetup, type TrophyClimbSetup } from './TrophyClimbFlow';

export default function TrophyClimbGameRoute() {
  const router = useRouter();
  const { completeGame } = useGame();
  const [setup, setSetup] = useState<TrophyClimbSetup | null>(null);
  const [gameSession, setGameSession] = useState(0);
  const [gamePaused, setGamePaused] = useState(false);
  const completed = useRef(false);

  useEffect(() => {
    const savedSetup = readSavedSetup();
    if (!savedSetup) {
      router.replace('/games/trophyclimb');
      return;
    }
    setSetup(savedSetup);
  }, [router]);

  const handleComplete = useCallback((_score: number, accuracy: number) => {
    if (completed.current) return;
    completed.current = true;
    const result = Math.max(0, Math.min(100, accuracy));
    completeGame('trophyclimb', result, 1, Math.round(result / 2), Math.round(result / 10));
  }, [completeGame]);

  const openHelp = () => router.push('/games/trophyclimb/how-to-play');
  const openMainMenu = () => router.push('/games/trophyclimb/menu');
  const restartGame = useCallback(() => {
    completed.current = false;
    setGameSession(session => session + 1);
  }, []);
  const handleSessionEvent = useCallback((event: GameSessionEvent) => {
    if (event === 'paused') setGamePaused(true);
    else if (event === 'resumed') setGamePaused(false);
  }, []);

  if (!setup) {
    return <main className="tc-game-loading" role="status">Loading Trophy Climb…</main>;
  }

  return (
    <GameShell
      gameId="trophyclimb"
      title="Trophy Climb"
      icon="🏆"
      sessionKey={gameSession}
      onRestart={restartGame}
      onMainMenu={openMainMenu}
      mainMenuInDropdownOnly
      headerExtra={
        <span className="game-shell-topbar-stats tc-navbar-actions">
          <button type="button" className="game-shell-header-action" aria-label="How to play" title="How to play" onClick={openHelp}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M2 12h20M12 2a15.3 15.3 0 0 1 0 20M12 2a15.3 15.3 0 0 0 0 20" />
            </svg>
          </button>
          <button
            type="button"
            className="game-shell-header-action"
            aria-label={gamePaused ? 'New game' : 'Restart'}
            title={gamePaused ? 'New game' : 'Restart'}
            onClick={gamePaused ? openMainMenu : restartGame}
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
            </svg>
          </button>
        </span>
      }
      mobileMenuExtra={
        <>
          <button type="button" role="menuitem" onClick={openMainMenu}>
            <span aria-hidden="true">↻</span>
            <span>New game</span>
          </button>
          <button type="button" role="menuitem" onClick={openHelp}>
            <span aria-hidden="true">ⓘ</span>
            <span>How to play</span>
          </button>
        </>
      }
      onSessionEvent={handleSessionEvent}
      themeVars={{
        nav: '#75444d',
        navRaised: '#9a5963',
        navText: '#fff',
        navMuted: '#f5d6d6',
      }}
    >
      <TrophyClimb
        key={gameSession}
        mode={setup.mode}
        players={setup.players}
        onComplete={handleComplete}
        onMainMenu={openMainMenu}
      />
    </GameShell>
  );
}
