'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useGame } from '@/lib/gameState';
import TrophyClimb from './TrophyClimb';
import { readSavedSetup, type TrophyClimbSetup } from './TrophyClimbFlow';

export default function TrophyClimbGameRoute() {
  const router = useRouter();
  const { completeGame } = useGame();
  const [setup, setSetup] = useState<TrophyClimbSetup | null>(null);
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

  if (!setup) {
    return <main className="tc-game-loading" role="status">Loading Trophy Climb…</main>;
  }

  return (
    <TrophyClimb
      mode={setup.mode}
      players={setup.players}
      onComplete={handleComplete}
      onMainMenu={() => router.push('/games/trophyclimb/menu')}
    />
  );
}
