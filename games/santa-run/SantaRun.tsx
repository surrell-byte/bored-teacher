'use client';

import { useEffect, useRef } from 'react';

type SantaRunProps = {
  onComplete?: (score: number, accuracy: number) => void;
  startAtMenu?: boolean;
};

export default function SantaRun({ onComplete, startAtMenu = false }: SantaRunProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin || event.source !== frameRef.current?.contentWindow) return;
      if (typeof event.data !== 'object' || event.data === null) return;

      const message = event.data as { type?: unknown; score?: unknown };
      if (message.type !== 'santa-run:complete' || typeof message.score !== 'number' || !Number.isFinite(message.score)) return;

      onComplete?.(Math.max(0, Math.floor(message.score)), 100);
    };

    const handleMainMenu = () => {
      frameRef.current?.contentWindow?.postMessage({ type: 'santa-run:main-menu' }, window.location.origin);
    };

    const handleGameSession = (event: Event) => {
      const detail = (event as CustomEvent<{ gameId?: unknown; event?: unknown }>).detail;
      if (detail?.gameId !== 'santarun' || (detail.event !== 'paused' && detail.event !== 'resumed')) return;
      frameRef.current?.contentWindow?.postMessage(
        { type: detail.event === 'paused' ? 'santa-run:pause' : 'santa-run:resume' },
        window.location.origin,
      );
    };

    window.addEventListener('message', handleMessage);
    window.addEventListener('santa-run:main-menu', handleMainMenu);
    window.addEventListener('esl-game-session', handleGameSession);
    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('santa-run:main-menu', handleMainMenu);
      window.removeEventListener('esl-game-session', handleGameSession);
    };
  }, [onComplete]);

  return (
    <iframe
      ref={frameRef}
      title="Santa Run gameplay"
      src="/games/santa-run/index.html?v=11"
      onLoad={() => {
        if (startAtMenu) {
          frameRef.current?.contentWindow?.postMessage({ type: 'santa-run:main-menu' }, window.location.origin);
        }
      }}
      style={{ display: 'block', width: '100%', height: '100%', minWidth: 0, minHeight: 0, border: 0 }}
    />
  );
}
