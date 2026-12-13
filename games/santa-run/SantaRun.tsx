'use client';

import { useEffect, useRef } from 'react';

type SantaRunProps = {
  onComplete?: (score: number, accuracy: number) => void;
};

export default function SantaRun({ onComplete }: SantaRunProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<unknown>) => {
      if (event.origin !== window.location.origin || event.source !== frameRef.current?.contentWindow) return;
      if (typeof event.data !== 'object' || event.data === null) return;

      const message = event.data as { type?: unknown; score?: unknown };
      if (message.type !== 'santa-run:complete' || typeof message.score !== 'number' || !Number.isFinite(message.score)) return;

      onComplete?.(Math.max(0, Math.floor(message.score)), 100);
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onComplete]);

  return (
    <iframe
      ref={frameRef}
      title="Santa Run gameplay"
      src="/games/santa-run/index.html"
      style={{ display: 'block', width: '100%', height: '100%', minWidth: 0, minHeight: 0, border: 0 }}
    />
  );
}
