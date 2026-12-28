'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import TrophyClimbFlow from '@/games/trophy-climb/TrophyClimbFlow';
import TrophyClimbGameRoute from '@/games/trophy-climb/TrophyClimbGameRoute';

const FLOW_SCREENS = new Set(['menu', 'players', 'how-to-play']);

export default function TrophyClimbScreenPage() {
  const params = useParams<{ screen: string }>();
  const router = useRouter();
  const screen = params.screen;

  useEffect(() => {
    if (screen !== 'game' && !FLOW_SCREENS.has(screen)) router.replace('/games/trophyclimb');
  }, [router, screen]);

  if (screen === 'game') return <TrophyClimbGameRoute />;
  if (FLOW_SCREENS.has(screen)) return <TrophyClimbFlow key={screen} screen={screen as 'menu' | 'players' | 'how-to-play'} />;
  return null;
}
