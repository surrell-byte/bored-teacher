const CARD_MOVES = [-3, -2, -1, 1, 2, 3, 4, 5];
const PLATFORM_BASE_CENTERS = [130, 310, 490, 670, 850];
const PLATFORM_LANES = [0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3];
const PLATFORM_ART_OVERHANG = 4;
const PLATFORM_LEVEL_SPACING = 26;
const PLATFORM_X_RANGE = 870;
const PLATFORM_X_SPACING = 180;

function shuffle(values, random) {
  const shuffled = [...values];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

export function createMovementDeck(random = Math.random) {
  const negativeMoves = CARD_MOVES.filter(move => move < 0);
  const positiveMoves = CARD_MOVES.filter(move => move > 0);
  const negative = negativeMoves[Math.floor(random() * negativeMoves.length)];
  const positive = positiveMoves[Math.floor(random() * positiveMoves.length)];
  const remaining = CARD_MOVES.filter(move => move !== negative && move !== positive);
  const variedMoves = shuffle(remaining, random).slice(0, 3);

  return shuffle([0, negative, positive, ...variedMoves], random);
}

export function createPlatformLayout(worldWidth, groundY) {
  const platformWidth = Math.min(
    90,
    worldWidth * 0.22,
    Math.max(1, PLATFORM_X_SPACING * worldWidth / (PLATFORM_X_RANGE + PLATFORM_X_SPACING) - PLATFORM_ART_OVERHANG * 2),
  );
  const platformSpan = worldWidth - platformWidth - PLATFORM_ART_OVERHANG * 2;
  const horizontalFactor = platformSpan / PLATFORM_X_RANGE;
  const centerFor = baseX => platformWidth / 2 + PLATFORM_ART_OVERHANG + ((baseX - 45) / PLATFORM_X_RANGE) * platformSpan;
  const platforms = PLATFORM_LANES.map((lane, index) => {
    const center = centerFor(PLATFORM_BASE_CENTERS[lane]);
    return {
      x: center - platformWidth / 2,
      y: groundY - 27 - index * PLATFORM_LEVEL_SPACING,
      w: platformWidth,
      n: index + 1,
    };
  });
  const lastPlatform = platforms[platforms.length - 1];

  return {
    horizontalFactor,
    platforms,
    trophy: { x: lastPlatform.x + lastPlatform.w / 2, y: lastPlatform.y - 18 },
  };
}
