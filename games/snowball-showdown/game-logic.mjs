export const MAX_HEARTS = 5;

const OUTCOME_COUNTS = [
  ['hit', 3],
  ['sneak', 2],
  ['harmless', 5],
  ['cocoa', 2],
];

export function createSnowballTiles(random = Math.random) {
  const outcomes = OUTCOME_COUNTS.flatMap(([outcome, count]) =>
    Array.from({ length: count }, () => outcome),
  );

  for (let index = outcomes.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [outcomes[index], outcomes[swapIndex]] = [outcomes[swapIndex], outcomes[index]];
  }

  return outcomes.map((outcome, index) => ({ number: index + 1, outcome }));
}

export function resolveSnowballOutcome(outcome, activePlayer, hearts, names) {
  const nextHearts = [...hearts];
  const target = 1 - activePlayer;
  const playerName = names[activePlayer];
  const opponentName = names[target];

  switch (outcome) {
    case 'hit':
      nextHearts[target] = Math.max(0, nextHearts[target] - 1);
      return {
        hearts: nextHearts,
        message: `Direct hit! ${opponentName} loses 1 heart.`,
        icon: '🎯',
        label: 'Direct hit',
        affectedPlayer: target,
      };
    case 'sneak':
      nextHearts[activePlayer] = Math.max(0, nextHearts[activePlayer] - 2);
      return {
        hearts: nextHearts,
        message: `Sneak attack! ${playerName} is surprised and loses 2 hearts.`,
        icon: '💥',
        label: 'Sneak attack',
        affectedPlayer: activePlayer,
      };
    case 'harmless':
      return {
        hearts: nextHearts,
        message: 'Harmless snowball! No status change.',
        icon: '❄️',
        label: 'Harmless snowball',
        affectedPlayer: null,
      };
    case 'cocoa': {
      const hadRoom = nextHearts[activePlayer] < MAX_HEARTS;
      nextHearts[activePlayer] = Math.min(MAX_HEARTS, nextHearts[activePlayer] + 1);
      return {
        hearts: nextHearts,
        message: hadRoom
          ? `${playerName} warms up with cocoa and gains 1 heart!`
          : `${playerName} is already at full hearts. The cocoa is still cozy!`,
        icon: '☕',
        label: 'Warm cocoa',
        affectedPlayer: hadRoom ? activePlayer : null,
      };
    }
    default:
      throw new Error(`Unknown snowball outcome: ${outcome}`);
  }
}
